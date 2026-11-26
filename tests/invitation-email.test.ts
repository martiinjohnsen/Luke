import test from "node:test";
import assert from "node:assert/strict";
import { invitationEmailConfigured, sendInvitationEmails } from "../src/lib/server/invitation-email.ts";

test("automatic invitations send separately and report failed recipients", async () => {
  const previous = { key: process.env.RESEND_API_KEY, brevo: process.env.BREVO_API_KEY, from: process.env.LUKE_EMAIL_FROM, fetch: globalThis.fetch };
  const requests: Array<{ to: string[]; text: string; key: string }> = [];
  try {
    process.env.RESEND_API_KEY = "re_test";
    delete process.env.BREVO_API_KEY;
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
    if (previous.brevo === undefined) delete process.env.BREVO_API_KEY; else process.env.BREVO_API_KEY = previous.brevo;
    if (previous.from === undefined) delete process.env.LUKE_EMAIL_FROM; else process.env.LUKE_EMAIL_FROM = previous.from;
  }
});

test("Brevo sends separate messages from a verified address", async () => {
  const previous = { key: process.env.BREVO_API_KEY, from: process.env.LUKE_EMAIL_FROM, fetch: globalThis.fetch };
  const requests: unknown[] = [];
  try {
    process.env.BREVO_API_KEY = "test-key";
    process.env.LUKE_EMAIL_FROM = "Luke <owner@example.no>";
    globalThis.fetch = async (url, options) => {
      assert.equal(url, "https://api.brevo.com/v3/smtp/email");
      assert.equal(new Headers(options?.headers).get("api-key"), "test-key");
      requests.push(JSON.parse(String(options?.body)));
      return Response.json({ messageId: "message-1" }, { status: 201 });
    };
    const result = await sendInvitationEmails({ orderId: "order-2", emails: ["one@example.no", "two@example.no"],
      title: "Julekalender", message: "", sender: "Martin", link: `https://luke.example/receive#invite=${"b".repeat(64)}` });
    assert.deepEqual(result, { sent: 2, failed: [] });
    assert.deepEqual(requests.map(value => (value as { to: { email: string }[] }).to[0].email), ["one@example.no", "two@example.no"]);
    assert.ok(requests.every(value => (value as { sender: { email: string } }).sender.email === "owner@example.no"));
  } finally {
    globalThis.fetch = previous.fetch;
    if (previous.key === undefined) delete process.env.BREVO_API_KEY; else process.env.BREVO_API_KEY = previous.key;
    if (previous.from === undefined) delete process.env.LUKE_EMAIL_FROM; else process.env.LUKE_EMAIL_FROM = previous.from;
  }
});

test("automatic collaborator emails use the editing invitation", async () => {
  const previous = { key: process.env.BREVO_API_KEY, from: process.env.LUKE_EMAIL_FROM, fetch: globalThis.fetch };
  try {
    process.env.BREVO_API_KEY = "test-key";
    process.env.LUKE_EMAIL_FROM = "Luke <owner@example.no>";
    globalThis.fetch = async (_url, options) => {
      const payload = JSON.parse(String(options?.body));
      assert.match(payload.subject, /Invitasjon til å redigere/);
      assert.match(payload.textContent, /Som samarbeidspartner kan du redigere luker/);
      assert.match(payload.textContent, /role=collaborator/);
      return Response.json({ messageId: "message-2" }, { status: 201 });
    };
    assert.deepEqual(await sendInvitationEmails({ orderId: "collab-1", emails: ["editor@example.no"],
      title: "Vår jul", message: "", sender: "Martin", role: "collaborator",
      link: `https://luke.example/receive#invite=${"c".repeat(64)}&role=collaborator` }), { sent: 1, failed: [] });
  } finally {
    globalThis.fetch = previous.fetch;
    if (previous.key === undefined) delete process.env.BREVO_API_KEY; else process.env.BREVO_API_KEY = previous.key;
    if (previous.from === undefined) delete process.env.LUKE_EMAIL_FROM; else process.env.LUKE_EMAIL_FROM = previous.from;
  }
});
