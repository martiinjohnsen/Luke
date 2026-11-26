import { BillingError, paymentUser } from "@/lib/server/billing";
import { invitationEmailConfigured, sendInvitationEmails } from "@/lib/server/invitation-email";
import { recipientEmail } from "@/lib/personal-sharing";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (!invitationEmailConfigured()) throw new BillingError("Automatisk e-post er ikke klar ennå.", 503);
    const { client } = await paymentUser(request);
    const body = await request.json();
    const calendarId = typeof body.calendarId === "string" ? body.calendarId : "";
    const email = typeof body.email === "string" ? recipientEmail(body.email) : null;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!/^[a-zA-Z0-9-]{1,80}$/.test(calendarId) || !email ||
        typeof body.message !== "string" || message.length > 1000) {
      throw new BillingError("Kontroller e-postadressen og hilsenen.");
    }
    const { data: calendar, error: calendarError } = await client.from("luke_calendars")
      .select("document").eq("id", calendarId).single();
    if (calendarError || !calendar?.document) throw new BillingError("Bare kalenderens eier kan invitere samarbeidspartnere.", 403);
    const { data: token, error: invitationError } = await client.rpc("create_luke_collaborator_invite", {
      p_calendar_id: calendarId, p_email: email,
    });
    if (invitationError || typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
      throw new BillingError("Samarbeidsinvitasjonen kunne ikke klargjøres.", 503);
    }
    const document = calendar.document as { title?: unknown; sender?: unknown };
    const title = typeof document.title === "string" ? document.title : "Julekalender";
    const sender = typeof document.sender === "string" ? document.sender : "";
    const origin = new URL(process.env.LUKE_APP_URL || "https://luke-kalender.vercel.app").origin;
    const result = await sendInvitationEmails({
      orderId: `collaborator-${calendarId}-${email}`,
      emails: [email], title, sender, message, role: "collaborator",
      link: `${origin}/receive#invite=${token}&role=collaborator`,
    });
    return Response.json(result, { status: result.failed.length ? 503 : 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const failure = error instanceof BillingError ? error : new BillingError("Samarbeidsinvitasjonen kunne ikke sendes. Prøv igjen.", 503);
    return Response.json({ error: failure.message }, { status: failure.status });
  }
}
