import { BillingError, paymentUser } from "@/lib/server/billing";
import { invitationEmailConfigured } from "@/lib/server/invitation-email";
import { CONTACT_MAX_BYTES, attachmentName, sendContactEmail } from "@/lib/server/contact-email";

export const runtime = "nodejs";

/** Høyst fem meldinger per bruker hvert tiende minutt (per tjenerinstans). */
const recent = new Map<string, number[]>();
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/;

/** Kontaktskjemaet: innlogget bruker sender en melding (og eventuelt ett vedlegg) til Luke. */
export async function POST(request: Request) {
  try {
    if (!invitationEmailConfigured()) throw new BillingError("E-post er ikke klar ennå. Prøv igjen senere.", 503);
    const { user } = await paymentUser(request);
    const now = Date.now(), times = (recent.get(user.id) ?? []).filter((time) => now - time < 600000);
    if (times.length >= 5) throw new BillingError("Du har sendt flere meldinger nå. Vent litt før du sender en ny.", 429);
    const form = await request.formData();
    const email = String(form.get("email") ?? "").trim(), message = String(form.get("message") ?? "").trim();
    if (!EMAIL.test(email) || email.length > 254) throw new BillingError("Skriv en gyldig e-postadresse, så vi kan svare deg.");
    if (message.length < 3 || message.length > 5000) throw new BillingError("Skriv en melding (høyst 5000 tegn).");
    const file = form.get("file");
    let attachment;
    if (file instanceof File && file.size > 0) {
      const name = attachmentName(file.name);
      if (!name) throw new BillingError("Vedlegget må være et bilde (JPG, PNG, GIF), en PDF eller en tekstfil.");
      if (file.size > CONTACT_MAX_BYTES) throw new BillingError("Vedlegget kan være høyst 3 MB.");
      attachment = { name, content: Buffer.from(await file.arrayBuffer()) };
    }
    const name = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : typeof user.user_metadata?.name === "string" ? user.user_metadata.name : "";
    await sendContactEmail({ replyTo: email, name, userId: user.id, message, attachment });
    recent.set(user.id, [...times, now]);
    return Response.json({ sent: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const failure = error instanceof BillingError ? error : new BillingError(error instanceof Error ? error.message : "Meldingen kunne ikke sendes. Prøv igjen.", 503);
    return Response.json({ error: failure.message }, { status: failure.status });
  }
}
