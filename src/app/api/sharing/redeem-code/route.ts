import { createHash, timingSafeEqual } from "node:crypto";
import { sharingKind } from "@/lib/billing";
import { billingFailure, BillingError, paymentUser, redeemFreeShare } from "@/lib/server/billing";
import { PAID_SHARING_ENABLED } from "@/lib/sharing-mode";

export const runtime = "nodejs";

const digest = (value: string) => createHash("sha256").update(value.trim().toLocaleUpperCase("en")).digest();

export async function POST(request: Request) {
  try {
    if (!PAID_SHARING_ENABLED) throw new BillingError("Kalenderdeling er allerede gratis.", 409);
    const { user } = await paymentUser(request);
    const body = await request.json();
    if (!sharingKind(body.kind) || typeof body.calendarId !== "string" || body.calendarId.length > 80 ||
        typeof body.code !== "string" || body.code.length > 128) throw new BillingError("Skriv inn en gyldig rabattkode.");
    const configured = process.env.LUKE_FREE_SHARE_CODE;
    if (!configured) throw new BillingError("Rabattkoder er ikke tilgjengelige akkurat nå.", 503);
    if (!timingSafeEqual(digest(body.code), digest(configured))) throw new BillingError("Rabattkoden er ikke gyldig.");
    const order = await redeemFreeShare(user.id, body.calendarId, body.kind);
    return Response.json({ order }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return billingFailure(error); }
}
