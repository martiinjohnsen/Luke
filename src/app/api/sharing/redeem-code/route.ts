import { sharingKind } from "@/lib/billing";
import { billingFailure, BillingError, paymentUser, redeemFreeShare, checkFreeShareCode } from "@/lib/server/billing";
import { PAID_SHARING_ENABLED } from "@/lib/sharing-mode";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (!PAID_SHARING_ENABLED) throw new BillingError("Kalenderdeling er allerede gratis.", 409);
    const { user } = await paymentUser(request);
    const body = await request.json();
    if (!sharingKind(body.kind) || typeof body.calendarId !== "string" || body.calendarId.length > 80 ||
        typeof body.code !== "string" || body.code.length > 128) throw new BillingError("Skriv inn en gyldig rabattkode.");
    const codeType = await checkFreeShareCode(user.id, user.email, !!user.email_confirmed_at, body.code);
    const order = await redeemFreeShare(user.id, body.calendarId, body.kind, codeType);
    return Response.json({ order }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return billingFailure(error); }
}
