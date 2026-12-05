import { pushPublicKey } from "@/lib/server/push";

export const runtime = "nodejs";

/** Den offentlige push-nøkkelen enhetene abonnerer med. */
export async function GET() {
  const key = pushPublicKey();
  return Response.json(key ? { key } : { error: "Varsler er ikke klare ennå." }, { status: key ? 200 : 503, headers: { "Cache-Control": "public, max-age=3600" } });
}
