import { orderId, type ShareOrder } from "@/lib/billing";
import { BillingError, paymentUser } from "@/lib/server/billing";
import { invitationEmailConfigured, sendInvitationEmails } from "@/lib/server/invitation-email";
import { invitationEmails } from "@/lib/personal-sharing";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (!invitationEmailConfigured()) throw new BillingError("Automatisk e-post er ikke klar ennå.", 503);
    const { client } = await paymentUser(request);
    const body = await request.json();
    if (!orderId(body.orderId) || typeof body.calendarId !== "string" || body.calendarId.length > 80 ||
        typeof body.message !== "string" || body.message.length > 1000 || typeof body.emails !== "string") {
      throw new BillingError("Kontroller mottakerne og hilsenen.");
    }
    const { data: orders, error: ordersError } = await client.rpc("get_luke_share_orders", { p_calendar_id: body.calendarId });
    if (ordersError) throw new BillingError("Delingskjøpet kunne ikke kontrolleres.", 403);
    const order = (orders as ShareOrder[]).find(item => item.id === body.orderId);
    if (!order || order.status !== "paid") throw new BillingError("Delingen må være betalt først.", 403);
    const emails = invitationEmails(body.emails, order.kind);
    const replace = body.replace === true;
    if (replace && (order.kind !== "person" || !order.emails)) throw new BillingError("Bare en sendt enkeltperson-deling kan få ny e-postadresse.");
    const message = order.emails ? order.message : body.message;
    const { data: calendar, error: calendarError } = await client.from("luke_calendars")
      .select("document").eq("id", body.calendarId).single();
    if (calendarError || !calendar?.document) throw new BillingError("Kalenderen kunne ikke hentes.", 403);
    // Ny adresse: den gamle trekkes tilbake og en ny lenke lages på samme kjøp.
    const { data: invitation, error: invitationError } = replace
      ? await client.rpc("change_luke_share_email", { p_order_id: order.id, p_email: emails[0] })
      : await client.rpc("create_luke_paid_invitation", { p_order_id: order.id, p_emails: emails, p_message: message });
    if (invitationError) throw new BillingError(invitationError.message || "Invitasjonen kunne ikke klargjøres.", 409);
    if (!invitation || !/^[a-f0-9]{64}$/.test(invitation.token)) {
      throw new BillingError("Invitasjonen kunne ikke klargjøres.", 503);
    }
    const document = calendar.document as { title?: unknown; sender?: unknown };
    const title = typeof document.title === "string" ? document.title : "Julekalender";
    const sender = typeof document.sender === "string" ? document.sender : "";
    const origin = new URL(process.env.LUKE_APP_URL || "https://luke-kalender.vercel.app").origin;
    const result = await sendInvitationEmails({ orderId: order.id, emails, title, sender,
      message, link: `${origin}/receive#invite=${invitation.token}` });
    return Response.json(result, { status: result.failed.length ? 207 : 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const failure = error instanceof BillingError ? error : new BillingError("Invitasjonen kunne ikke sendes. Prøv igjen.", 503);
    return Response.json({ error: failure.message }, { status: failure.status });
  }
}
