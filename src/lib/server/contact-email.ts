import { fromAddress, invitationEmailConfigured, provider } from "./invitation-email.ts";

/**
 * Kontaktskjemaet (10. des. 2026): meldingen går alltid til Luke, med avsenderens adresse som svar-til.
 * Adressen kan overstyres med LUKE_CONTACT_EMAIL i Vercel. Martin godkjente at standardadressen ligger i koden
 * (samme adresse som står på personvernsiden).
 */
export const contactAddress = () => process.env.LUKE_CONTACT_EMAIL?.trim() || "martin.johnsen@outlook.com";
export const CONTACT_MAX_BYTES = 3 * 1024 * 1024;
export const CONTACT_TYPES: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", pdf: "application/pdf", txt: "text/plain",
};

export type ContactAttachment = { name: string; content: Buffer };
export function attachmentName(name: string) {
  const clean = name.normalize("NFC").replace(/[^\p{L}\p{N}._ -]/gu, "").trim().slice(-80);
  const extension = clean.split(".").pop()?.toLowerCase() ?? "";
  return clean && CONTACT_TYPES[extension] && clean.includes(".") ? clean : null;
}

export async function sendContactEmail(input: { replyTo: string; name: string; userId: string; message: string; attachment?: ContactAttachment }) {
  if (!invitationEmailConfigured()) throw new Error("E-post er ikke konfigurert.");
  const subject = `Melding til Luke fra ${input.name.replace(/[\r\n]/g, " ").slice(0, 80) || input.replyTo}`;
  const text = `${input.message}\n\n—\nFra: ${input.name || "(uten navn)"} <${input.replyTo}>\nBruker-ID: ${input.userId}\nSendt fra kontaktskjemaet i Luke.`;
  const file = input.attachment ? { name: input.attachment.name, content: input.attachment.content.toString("base64") } : null;
  const service = provider();
  const payload = service === "brevo"
    ? { sender: { name: "Luke", email: fromAddress() }, to: [{ email: contactAddress() }], replyTo: { email: input.replyTo }, subject, textContent: text,
        ...(file ? { attachment: [{ name: file.name, content: file.content }] } : {}) }
    : { from: process.env.LUKE_EMAIL_FROM, to: [contactAddress()], reply_to: input.replyTo, subject, text,
        ...(file ? { attachments: [{ filename: file.name, content: file.content }] } : {}) };
  const response = await fetch(service === "brevo" ? "https://api.brevo.com/v3/smtp/email" : "https://api.resend.com/emails", {
    method: "POST",
    headers: service === "brevo"
      ? { "api-key": process.env.BREVO_API_KEY!, "Content-Type": "application/json", Accept: "application/json" }
      : { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    console.error("Contact email rejected", { status: response.status });
    throw new Error("Meldingen kunne ikke sendes. Prøv igjen litt senere.");
  }
}
