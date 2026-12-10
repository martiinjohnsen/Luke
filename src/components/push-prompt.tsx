"use client";
import { useEffect, useState } from "react";
import { rpcForUser, supabase } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
import { Icon } from "./icons";
import { Dialog } from "./dialog";

const DISMISSED = "luke:push-dismissed", INVITED = "luke:push-invited", OFF = "luke:push-off";
/** Åpnet fra hjemskjermen (lagt til som app). */
function homeScreenApp() {
  return window.matchMedia("(display-mode: standalone)").matches || !!(navigator as Navigator & { standalone?: boolean }).standalone;
}
export function pushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
/** Abonnerer denne enheten og lagrer abonnementet på kontoen. Må startes av et trykk (krav på iPhone). */
export async function enablePush(userId: string, ask = true): Promise<boolean> {
  if (!pushSupported()) return false;
  const permission = ask ? await Notification.requestPermission() : Notification.permission;
  if (permission !== "granted") return false;
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const response = await fetch("/api/push/key");
    const { key } = await response.json() as { key?: string };
    if (!key) return false;
    const raw = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)) });
  }
  try { localStorage.removeItem(OFF); } catch {}
  const json = subscription.toJSON();
  const { error } = await rpcForUser(userId, "save_luke_push", { p_endpoint: json.endpoint, p_p256dh: json.keys?.p256dh, p_auth: json.keys?.auth });
  return !error;
}

/** Er varsler slått på for denne enheten (abonnementet finnes og tillatelsen er gitt)? */
export async function pushEnabledHere(): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const registration = await navigator.serviceWorker.ready;
  return !!(await registration.pushManager.getSubscription());
}
/** Skru av varsler på denne enheten: abonnementet slettes på kontoen og i nettleseren. */
export async function disablePush(userId: string): Promise<void> {
  if (!pushSupported()) return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;
  await rpcForUser(userId, "delete_luke_push", { p_endpoint: subscription.endpoint });
  await subscription.unsubscribe();
  try { localStorage.setItem(OFF, "1"); } catch {}
  // Ikke spør igjen automatisk (kortet eller vinduet) når man selv har skrudd av.
  try { localStorage.setItem(INVITED, String(Date.now())); localStorage.setItem(DISMISSED, String(Date.now() + 1000 * 60 * 60 * 24 * 3650)); } catch {}
}

/** Spør om varsler (kort øverst). Har enheten allerede sagt ja, lagres abonnementet stille på kontoen. */
export function PushPrompt() {
  const { user } = useAccount();
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!user || !pushSupported()) return;
    // Har enheten sagt ja, lagres abonnementet stille på kontoen (men ikke når varsler er skrudd av under Innstillinger).
    if (Notification.permission === "granted") { let off = false; try { off = localStorage.getItem(OFF) === "1"; } catch {} if (!off) void enablePush(user.id, false).catch(() => {}); return; }
    // På hjemskjermen spør vinduet (PushInvite) i stedet for kortet.
    if (homeScreenApp()) return;
    let dismissed = false;
    try { dismissed = Number(localStorage.getItem(DISMISSED) ?? 0) > Date.now() - 1000 * 60 * 60 * 24 * 7; } catch { /* Vis kortet. */ }
    setShow(Notification.permission === "default" && !dismissed);
  }, [user?.id]);
  if (!show || !user) return null;
  async function turnOn() {
    setBusy(true); setFailed(false);
    try { const ok = await enablePush(user!.id); if (ok || Notification.permission !== "default") setShow(false); else setFailed(true); }
    catch { setFailed(true); } finally { setBusy(false); }
  }
  return (
    <div className="push-prompt" role="region" aria-label="Varsler">
      <Icon name="bell" size={18} />
      <p><strong>Slå på varsler</strong><span>{failed ? "Varsler kunne ikke slås på. Prøv igjen." : "Få beskjed når dagens luke venter, og når noen sender deg en hilsen eller en utfordring."}</span></p>
      <button type="button" className="button secondary small-button" onClick={() => { try { localStorage.setItem(DISMISSED, String(Date.now())); } catch {} setShow(false); }}>Ikke nå</button>
      <button type="button" className="button primary small-button" disabled={busy} onClick={() => void turnOn()}>{busy ? "Slår på …" : "Slå på"}</button>
    </div>
  );
}

/**
 * «Slå på varsler» som et vindu (10. des. 2026): første gang appen åpnes fra hjemskjermen (innlogget og ikke spurt før).
 * Sier man «Ikke nå» (eller lukker vinduet), kommer det ikke igjen; kortet på Mine kalendere vises da heller ikke i appen.
 */
export function PushInvite() {
  const { user } = useAccount();
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!user || !pushSupported() || !homeScreenApp() || Notification.permission !== "default") return;
    try { if (localStorage.getItem(INVITED)) return; } catch { return; }
    const timer = window.setTimeout(() => setShow(true), 1200);
    return () => clearTimeout(timer);
  }, [user?.id]);
  if (!show || !user) return null;
  const close = () => { try { localStorage.setItem(INVITED, String(Date.now())); } catch {} setShow(false); };
  async function turnOn() {
    setBusy(true); setFailed(false);
    try { const ok = await enablePush(user!.id); if (ok || Notification.permission !== "default") close(); else setFailed(true); }
    catch { setFailed(true); } finally { setBusy(false); }
  }
  return (
    <Dialog title="Slå på varsler?" onClose={close} origin={null}>
      <div className="dialog-content">
        <p>{failed ? "Varsler kunne ikke slås på. Prøv igjen." : "Få beskjed når dagens luke venter, og når noen sender deg en hilsen eller en utfordring."}</p>
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={close}>Ikke nå</button>
          <button type="button" className="button primary" disabled={busy} onClick={() => void turnOn()}><Icon name="bell" size={17} />{busy ? "Slår på …" : "Slå på"}</button>
        </div>
      </div>
    </Dialog>
  );
}

/** Eieren sender en påminnelse til de valgte deltakerne (bare de som har slått på varsler, høyst hver andre time). */
export async function sendReminder(userId: string, calendarId: string, userIds: string[]) {
  const { data, error } = await supabase().auth.getSession();
  if (error || !data.session || data.session.user.id !== userId) throw new Error("Innloggingen har endret seg. Åpne siden på nytt.");
  const response = await fetch("/api/push/remind", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(45000),
    headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ calendarId, userIds }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Påminnelsen kunne ikke sendes. Prøv igjen.");
  return result as { sent: number; waiting: number; missing: number };
}

/** Deltakeren har sendt en hilsen eller utfordringen: be tjeneren varsle eieren (feil ignoreres, innsendingen er lagret). */
export function notifyOwner(userId: string, calendarId: string, kind: "greeting" | "challenge", day: number) {
  void (async () => {
    const { data } = await supabase().auth.getSession();
    if (!data.session || data.session.user.id !== userId) return;
    await fetch("/api/push/owner", {
      method: "POST", cache: "no-store", keepalive: true,
      headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ calendarId, kind, day }),
    });
  })().catch(() => {});
}

/** Tallet på appikonet (som andre apper): alt nytt eieren ikke har sett, hilsener og innsendinger til utfordringen. */
export function useAppBadge(trigger: unknown) {
  const { user } = useAccount();
  useEffect(() => {
    const nav = navigator as Navigator & { setAppBadge?: (count?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    if (!user || !nav.setAppBadge) return;
    let alive = true;
    const update = () => void Promise.resolve(rpcForUser(user.id, "get_luke_owner_unseen", {})).then(({ data, error }) => {
      if (!alive || error || typeof data !== "number") return;
      void (data > 0 ? nav.setAppBadge!(data) : nav.clearAppBadge?.())?.catch(() => {});
    }).catch(() => {});
    update();
    const visible = () => { if (document.visibilityState === "visible") update(); };
    document.addEventListener("visibilitychange", visible);
    return () => { alive = false; document.removeEventListener("visibilitychange", visible); };
  }, [user?.id, trigger]);
}
