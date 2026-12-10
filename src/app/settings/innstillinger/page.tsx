"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { SettingsNav } from "@/components/settings-nav";
import { SignedInOnly } from "@/components/signed-in-only";
import { ShareDialog } from "@/components/share-dialog";
import { useShareOrders } from "@/components/share-orders";
import { useAccount } from "@/components/account-provider";
import { useStore } from "@/components/provider";
import { disablePush, enablePush, pushEnabledHere, pushSupported } from "@/components/push-prompt";
import { askConfirm } from "@/lib/confirm";
import { SHARE_PLANS } from "@/lib/billing";
import { isReceived } from "@/lib/calendar-library";
import { PAID_SHARING_ENABLED } from "@/lib/sharing-mode";
import { downloadJson } from "@/lib/storage";
import { authMessage } from "@/lib/cloud/client";
import type { AdventCalendar } from "@/lib/model";

/**
 * Innstillinger (10. des. 2026): varsler på denne enheten, kjøp og deling per kalender (samme vindu som «Del»),
 * en kopi av dataene, tilbakestilling av visningsvalg og personvern. Kortene starter lukket og åpnes med «Vis».
 * «Ta Luke med deg» ligger i profilmenyen.
 */
export default function PreferencesPage() {
  return (
    <div className="page-enter settings-page">
      <div className="page-heading"><h1>Innstillinger</h1></div>
      <SignedInOnly>
        <SettingsNav />
        <div className="settings-stack">
          <NotificationSettings />
          <Purchases />
          <DataSettings />
        </div>
      </SignedInOnly>
    </div>
  );
}

function NotificationSettings() {
  const { user } = useAccount();
  const [state, setState] = useState<"loading" | "on" | "off" | "denied" | "unsupported">("loading");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => {
    if (!pushSupported()) { setState("unsupported"); return; }
    if (Notification.permission === "denied") { setState("denied"); return; }
    void pushEnabledHere().then((on) => setState(on ? "on" : "off")).catch(() => setState("off"));
  }, []);
  async function toggle(next: boolean) {
    if (!user) return;
    setBusy(true); setError("");
    try {
      if (next) {
        const ok = await enablePush(user.id);
        setState(ok ? "on" : Notification.permission === "denied" ? "denied" : "off");
        if (!ok && Notification.permission !== "denied") setError("Varsler kunne ikke slås på. Prøv igjen.");
      } else { await disablePush(user.id); setState("off"); }
    } catch (failure) { setError(authMessage(failure)); } finally { setBusy(false); }
  }
  return (
    <SettingsSection id="notice-settings" icon="bell" title="Varsler" text="Få beskjed når noen sender deg en hilsen, sender inn en utfordring eller blir minnet på dagens luke. Alle varsler ligger også i bjella øverst.">
      <div className="setting-toggle settings-toggle-row">
        <div><strong>Varsler på denne enheten</strong>
          <p>{state === "unsupported" ? "Denne nettleseren støtter ikke varsler. På iPhone må Luke først legges til på hjemskjermen."
            : state === "denied" ? "Varsler er blokkert. Slå dem på for Luke i innstillingene på enheten, og prøv igjen."
            : state === "on" ? "På. Du får varsler her." : state === "loading" ? "Sjekker …" : "Av."}</p>
        </div>
        <label className="switch-label"><input type="checkbox" aria-label="Varsler på denne enheten" checked={state === "on"} disabled={busy || state === "loading" || state === "unsupported" || state === "denied"} onChange={(event) => void toggle(event.target.checked)} /><span className="switch" /></label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </SettingsSection>
  );
}

function Purchases() {
  const { data } = useStore();
  const own = data.calendars.filter((calendar) => !isReceived(calendar) && calendar.access !== "collaborator");
  const [sharing, setSharing] = useState<AdventCalendar | null>(null);
  return (
    <SettingsSection id="purchases" className="purchases-card" icon="share" title="Kjøp og deling" text="Se hva du har kjøpt, og administrer hvem hver kalender er delt med. Du kan fjerne mottakere, slå av lenker eller stoppe delingen.">
      {!own.length ? <p className="field-help">Du har ingen egne kalendere ennå.</p>
        : <ul className="purchase-list">{own.map((calendar) => <PurchaseRow key={calendar.id} calendar={calendar} onManage={() => setSharing(calendar)} />)}</ul>}
      {sharing && <ShareDialog calendar={sharing} onClose={() => setSharing(null)} />}
    </SettingsSection>
  );
}

function PurchaseRow({ calendar, onManage }: { calendar: AdventCalendar; onManage: () => void }) {
  const orders = useShareOrders(calendar.id, PAID_SHARING_ENABLED);
  const paid = (orders.data?.orders ?? []).filter((order) => order.status === "paid" || order.status === "refunded");
  return (
    <li className="purchase-row">
      <div className="purchase-row-head">
        <strong>{calendar.title || "Uten navn"}</strong>
        <button type="button" className="button secondary small-button" onClick={onManage}><Icon name="share" size={15} />Administrer deling</button>
      </div>
      {PAID_SHARING_ENABLED && (orders.error ? <p className="field-help">{orders.error}</p>
        : !orders.data ? <p className="field-help" role="status">Henter kjøp …</p>
        : !paid.length ? <p className="field-help">Ingen kjøp ennå.</p>
        : <ul className="purchase-orders">{paid.map((order) => (
          <li key={order.id}>
            <span>{SHARE_PLANS[order.kind].name}{order.emails?.length ? ` · ${order.emails.length} ${order.emails.length === 1 ? "mottaker" : "mottakere"}` : ""}</span>
            <span>{new Date(order.createdAt).toLocaleDateString("nb-NO", { day: "numeric", month: "short", year: "numeric" })}</span>
            <span>{order.status === "refunded" ? "Refundert" : `${Math.round((order.amount - order.discountAmount) / 100)} kr`}</span>
          </li>))}</ul>)}
    </li>
  );
}

function DataSettings() {
  const store = useStore();
  async function download() {
    try { await downloadJson(store.data, `luke-kopi-${new Date().toISOString().slice(0, 10)}.json`); }
    catch (error) { store.toast(authMessage(error)); }
  }
  async function reset() {
    if (!(await askConfirm({ title: "Tilbakestille visningsvalgene?", message: "Sorteringen i listene og tips du har lukket, går tilbake til det vanlige. Kalenderne og innstillingene på kontoen endres ikke.", confirm: "Tilbakestill" }))) return;
    try {
      for (const key of Object.keys(localStorage)) if (key.startsWith("luke:sort:") || key === "luke:add-recent" || key === "luke:push-dismissed") localStorage.removeItem(key);
      store.toast("Visningsvalgene er tilbakestilt.");
    } catch { store.toast("Visningsvalgene kunne ikke tilbakestilles."); }
  }
  return (
    <SettingsSection id="data-settings" icon="lock" title="Data og personvern" text="Kalenderne og bildene dine lagres på kontoen. Her kan du laste ned en kopi og lese hvordan opplysningene brukes.">
      <div className="account-action-row settings-actions">
        <button type="button" className="button secondary" onClick={() => void download()}><Icon name="download" size={17} />Last ned en kopi</button>
        <button type="button" className="button secondary" onClick={() => void reset()}><Icon name="back" size={17} />Tilbakestill visningsvalg</button>
        <Link className="button secondary" href="/privacy"><Icon name="lock" size={17} />Personvern</Link>
      </div>
    </SettingsSection>
  );
}

/** Et kort som starter lukket. Hele overskriften kan trykkes, og «Vis»/«Skjul» viser tydelig at det kan åpnes. */
function SettingsSection({ id, icon, title, text, className = "", children }: { id: string; icon: IconName; title: string; text: string; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={`settings-card settings-collapsible${open ? " is-open" : ""} ${className}`} aria-labelledby={`${id}-title`}>
      <button type="button" className="settings-card-toggle" aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen(!open)}>
        <span className="soft-icon"><Icon name={icon} size={24} /></span>
        <span className="settings-card-toggle-text"><h2 id={`${id}-title`}>{title}</h2><p>{text}</p></span>
        <span className="button secondary small-button settings-card-open" aria-hidden="true">{open ? "Skjul" : "Vis"}<Icon name="chevron" size={15} /></span>
      </button>
      {open && <div id={`${id}-body`} className="settings-card-body" data-expand>{children}</div>}
    </section>
  );
}
