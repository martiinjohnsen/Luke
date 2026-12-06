import { BillingError, admin, paymentUser } from "@/lib/server/billing";
import { sendPush, type PushTarget } from "@/lib/server/push";

export const runtime = "nodejs";

/**
 * En deltaker har sendt en hilsen eller sendt inn utfordringen: eieren får et varsel (hvis eieren har slått på varsler)
 * med antall nye ting på appikonet. Tjeneren sjekker at innsendingen faktisk er ny og sender høyst ett varsel hvert 10. minutt.
 */
export async function POST(request: Request) {
  try {
    const { user } = await paymentUser(request);
    const body = await request.json();
    const kind = body.kind === "greeting" || body.kind === "challenge" ? body.kind as "greeting" | "challenge" : null;
    if (!kind || typeof body.calendarId !== "string" || body.calendarId.length > 80 || !Number.isInteger(body.day) || body.day < 1 || body.day > 24) throw new BillingError("Ugyldig varsel.");
    const service = admin();
    const { data, error } = await service.rpc("luke_owner_push_targets", { p_user_id: user.id, p_calendar_id: body.calendarId, p_kind: kind, p_day: body.day });
    if (error) throw new BillingError("Varselet kunne ikke sendes.", 503);
    if (!data) return Response.json({ sent: 0 }, { headers: { "Cache-Control": "no-store" } });
    const result = data as { targets: PushTarget[]; name: string; title: string; badge: number };
    if (!result.targets.length) return Response.json({ sent: 0 }, { headers: { "Cache-Control": "no-store" } });
    const sent = await sendPush(result.targets, {
      // Tittelen er appnavnet: iPhone legger til «from <tittel ≠ appnavn>»-linjen («Martins Julekalender from Luke»),
      // så kalendernavnet står i meldingen i stedet.
      title: "Luke",
      body: kind === "greeting" ? `${result.title}: ${result.name} har sendt deg en hilsen (luke ${body.day}).` : `${result.title}: ${result.name} har sendt inn utfordringen i luke ${body.day}.`,
      url: kind === "greeting" ? `/calendar/${body.calendarId}#hilsen-${user.id}` : `/calendar/${body.calendarId}#utfordring-${body.day}-${user.id}`,
      tag: `luke-owner-${body.calendarId}-${kind}-${body.day}-${user.id}`,
      count: result.badge,
    });
    if (sent.gone.length) await service.rpc("luke_push_drop", { p_endpoints: sent.gone });
    return Response.json({ sent: sent.reached.length }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const failure = error instanceof BillingError ? error : new BillingError("Varselet kunne ikke sendes.", 503);
    return Response.json({ error: failure.message }, { status: failure.status });
  }
}
