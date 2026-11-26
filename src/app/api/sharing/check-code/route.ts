import { billingFailure, BillingError, checkFreeShareCode, paymentUser } from "@/lib/server/billing";
import { PAID_SHARING_ENABLED } from "@/lib/sharing-mode";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    if (!PAID_SHARING_ENABLED) throw new BillingError("Kalenderdeling er allerede gratis.", 409);
    const { user } = await paymentUser(request);
    const body = await request.json();
    if (typeof body.code !== "string" || body.code.length > 128 || !body.code.trim()) throw new BillingError("Skriv inn en rabattkode.");
    await checkFreeShareCode(user.id, user.email, !!user.email_confirmed_at, body.code);
    return Response.json({ valid: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return billingFailure(error); }
}
