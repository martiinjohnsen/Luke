import test from "node:test";
import assert from "node:assert/strict";
import { invitationEmailConfigured, sendInvitationEmails } from "../src/lib/server/invitation-email.ts";

test("automatic invitations send separately and report failed recipients", async () => {
  const previous = { key: process.env.RESEND_API_KEY, from: process.env.LUKE_EMAIL_FROM, fetch: globalThis.fetch };
  const requests: Array<{ to: string[]; text: string; key: string }> = [];
  try {
    process.env.RESEND_API_KEY = "re_test";
    process.env.LUKE_EMAIL_FROM = "Luke <hei@example.no>";
    globalThis.fetch = async (_url, options) => {
      const payload = JSON.parse(String(options?.body));
      requests.push({ to: payload.to, text: payload.text, key: new Headers(options?.headers).get("Idempotency-Key")! });
      return payload.to[0] === "bad@example.no"
        ? new Response(null, { status: 422 })
        : Response.json({ id: "email-1" });
    };
    assert.equal(invitationEmailConfigured(), true);
    const result = await sendInvitationEmails({ orderId: "order-1", emails: ["one@example.no", "bad@example.no"],
      title: "Julekalender", message: "God jul", sender: "Martin", link: `https://luke.example/receive#invite=${"a".repeat(64)}` });
    assert.deepEqual(result, { sent: 1, failed: ["bad@example.no"] });
    assert.deepEqual(requests.map(item => item.to), [["one@example.no"], ["bad@example.no"]]);
    assert.ok(requests.every(item => item.text.includes("God jul") && item.text.includes("#invite=")));
    assert.notEqual(requests[0].key, requests[1].key);
  } finally {
    globalThis.fetch = previous.fetch;
    if (previous.key === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = previous.key;
    if (previous.from === undefined) delete process.env.LUKE_EMAIL_FROM; else process.env.LUKE_EMAIL_FROM = previous.from;
  }
});
