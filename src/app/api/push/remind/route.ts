import { BillingError, admin, paymentUser } from "@/lib/server/billing";
import { sendPush, type PushTarget } from "@/lib/server/push";

export const runtime = "nodejs";

/** Eieren minner deltakere på dagens luke. Tjeneren velger hvem som kan få varsel (medlemmer, høyst hver andre time). */
export async function POST(request: Request) {
  try {
    const { client } = await paymentUser(request);
    const body = await request.json();
    if (typeof body.calendarId !== "string" || body.calendarId.length > 80 || !Array.isArray(body.userIds) || body.userIds.length > 500
      || !body.userIds.every((id: unknown) => typeof id === "string" && /^[0-9a-f-]{36}$/.test(id))) throw new BillingError("Ugyldig påminnelse.");
    const { data: calendar, error: calendarError } = await client.from("luke_calendars").select("document").eq("id", body.calendarId).single();
    if (calendarError || !calendar?.document) throw new BillingError("Kalenderen kunne ikke hentes.", 403);
    const { data, error } = await client.rpc("luke_push_targets", { p_calendar_id: body.calendarId, p_user_ids: body.userIds });
    if (error) throw new BillingError(error.message || "Påminnelsen kunne ikke sendes.", 403);
    const result = data as { targets: PushTarget[]; waiting: number; missing: number };
    const title = typeof (calendar.document as { title?: unknown }).title === "string" ? (calendar.document as { title: string }).title : "Julekalenderen";
    const text = "Dagens luke venter på deg. Du har ikke fullført konkurransen i dag ennå.", url = `/calendar/${body.calendarId}/preview`, tag = `luke-remind-${body.calendarId}`;
    // Påminnelsen lagres også i appen (bjella) hos hver mottaker.
    const service = admin();
    await Promise.all([...new Set(result.targets.map((target) => target.userId))].map((id) =>
      service.rpc("luke_add_notification", { p_user: id, p_heading: title, p_body: text, p_url: url, p_tag: tag })));
    const sent = result.targets.length ? await sendPush(result.targets, { title: "Luke", body: `${title}: ${text}`, url, tag }) : { reached: [], gone: [] };
    if (sent.gone.length) await client.rpc("luke_push_gone", { p_calendar_id: body.calendarId, p_endpoints: sent.gone });
    return Response.json({ sent: sent.reached.length, waiting: result.waiting, missing: result.missing + new Set(result.targets.map((t) => t.userId)).size - sent.reached.length }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const failure = error instanceof BillingError ? error : new BillingError(error instanceof Error ? error.message : "Påminnelsen kunne ikke sendes. Prøv igjen.", 503);
    return Response.json({ error: failure.message }, { status: failure.status });
  }
}
