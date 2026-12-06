import { createECDH, createHmac } from "node:crypto";
import webpush from "web-push";

/** Push-nøkkelen (VAPID) avledes fra tjenerens hemmelige Supabase-nøkkel, så ingen ny hemmelighet må lagres.
 * Byttes den nøkkelen, må alle slå på varsler på nytt. */
function vapid() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return null;
  const privateKey = createHmac("sha256", secret).update("luke-web-push-vapid-v1").digest();
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(privateKey);
  return { publicKey: ecdh.getPublicKey().toString("base64url"), privateKey: privateKey.toString("base64url") };
}
export function pushPublicKey() { return vapid()?.publicKey ?? null; }

export type PushTarget = { userId: string; endpoint: string; p256dh: string; auth: string };
export type PushMessage = { title: string; body: string; url: string; tag?: string; count?: number };
/** Sender varselet til hver enhet. Returnerer hvem som fikk det og endepunktene som er borte (404/410). */
export async function sendPush(targets: PushTarget[], message: PushMessage) {
  const keys = vapid();
  if (!keys) throw new Error("Varsler er ikke klare ennå.");
  const origin = new URL(process.env.LUKE_APP_URL || "https://luke-kalender.vercel.app").origin;
  webpush.setVapidDetails(origin, keys.publicKey, keys.privateKey);
  const payload = JSON.stringify(message);
  const reached = new Set<string>(), gone: string[] = [];
  await Promise.all(targets.map(async (target) => {
    try {
      await webpush.sendNotification({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } }, payload, { TTL: 60 * 60 * 12, urgency: "normal", timeout: 10000 });
      reached.add(target.userId);
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) gone.push(target.endpoint);
    }
  }));
  return { reached: [...reached], gone };
}
