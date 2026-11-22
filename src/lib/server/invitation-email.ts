import { emailInvitation } from "../personal-sharing.ts";
import { createHash } from "node:crypto";

export const invitationEmailConfigured = () =>
  !!(process.env.RESEND_API_KEY?.startsWith("re_") && process.env.LUKE_EMAIL_FROM?.includes("@"));

export async function sendInvitationEmails(input: {
  orderId: string;
  emails: string[];
  title: string;
  message: string;
  sender: string;
  link: string;
}) {
  if (!invitationEmailConfigured()) throw new Error("Automatisk e-post er ikke konfigurert.");
  const failed: string[] = [];
  const send = async (email: string) => {
    const draft = emailInvitation({ ...input, email });
    const subject = `En julekalender til deg: ${input.title.replace(/[\r\n]/g, " ").slice(0, 100)}`;
    const payload = { from: process.env.LUKE_EMAIL_FROM, to: [email], subject, text: draft.text };
    const fingerprint = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `luke-invite-${input.orderId}-${fingerprint}`,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });
      const receipt = response.ok ? await response.json().catch(() => null) : null;
      if (!response.ok || !receipt || typeof receipt.id !== "string") {
        console.error("Invitation email rejected", { status: response.status });
        failed.push(email);
      }
    } catch (error) {
      console.error("Invitation email failed", error instanceof Error ? error.name : "Unknown error");
      failed.push(email);
    }
  };
  for (let index = 0; index < input.emails.length; index += 5) {
    await Promise.all(input.emails.slice(index, index + 5).map(send));
  }
  return { sent: input.emails.length - failed.length, failed };
}
