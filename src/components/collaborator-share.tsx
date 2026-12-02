"use client";
import { useEffect, useId, useState } from "react";
import { askConfirm } from "@/lib/confirm";
import type { AdventCalendar } from "@/lib/model";
import { billingRequest } from "@/lib/billing-client";
import { authMessage, rpcForUser } from "@/lib/cloud/client";
import { recipientEmail } from "@/lib/personal-sharing";
import { useAccount } from "./account-provider";
import { useStore } from "./provider";
import { Dialog } from "./dialog";
import { Icon } from "./icons";

type Collaborator = { email: string; accepted: boolean; hasAccess: boolean };

export function CollaboratorList({ calendarId }: { calendarId: string }) {
  const { user } = useAccount();
  const store = useStore();
  const [items, setItems] = useState<Collaborator[] | null>(null);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState("");
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const load = async () => {
      const { data, error } = await rpcForUser(user.id, "get_luke_collaborators", { p_calendar_id: calendarId });
      if (!alive) return;
      if (error) setError(authMessage(error));
      else { setItems(data as Collaborator[]); setError(""); }
    };
    void load();
    const refresh = () => { if (document.visibilityState === "visible") void load(); };
    window.addEventListener("focus", refresh);
    const timer = setInterval(refresh, 15000);
    return () => { alive = false; clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [user?.id, calendarId]);
  async function revoke(email: string) {
    if (!user || removing || !(await askConfirm({ title: "Fjerne samarbeidspartneren?", message: `${email} mister redigeringstilgangen.`, confirm: "Fjern", danger: true }))) return;
    setRemoving(email);
    try {
      const { error } = await rpcForUser(user.id, "revoke_luke_collaborator", { p_calendar_id: calendarId, p_email: email });
      if (error) throw error;
      setItems(previous => previous?.filter(item => item.email !== email) ?? []);
      store.toast("Samarbeidspartneren er fjernet.");
    } catch (error) { setError(authMessage(error)); }
    finally { setRemoving(""); }
  }
  if (!items?.length && !error) return null;
  return <section className="invitation-list-section" aria-label="Samarbeidspartnere">
    <h4>Samarbeidspartnere <span>{items?.length ?? ""}</span></h4>
    {error && <p className="form-error" role="alert">{error}</p>}
    {!!items?.length && <ul className="invitation-list">{items.map(item => <li key={item.email}>
      <div><strong>{item.email}</strong><span>{item.hasAccess ? "Kan redigere" : item.accepted ? "Kan åpne invitasjonen igjen" : "Ikke åpnet"}</span></div>
      <button className="icon-button invitation-remove" type="button" aria-label={`Fjern ${item.email} som samarbeidspartner`}
        disabled={!!removing} onClick={() => void revoke(item.email)}><Icon name="trash" size={16}/></button>
    </li>)}</ul>}
  </section>;
}

export function CollaboratorComposer({ calendar, onBack, onDone }: {
  calendar: AdventCalendar; onBack: () => void; onDone: () => void;
}) {
  const { user } = useAccount();
  const store = useStore();
  const formId = useId();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    if (!user || busy) return;
    setBusy(true); setError("");
    try {
      const address = recipientEmail(email);
      if (!address) throw new Error("Skriv én gyldig e-postadresse.");
      if (address === user.email?.toLowerCase()) throw new Error("Du kan ikke invitere deg selv.");
      await store.syncNow();
      const result = await billingRequest<{ sent: number; failed: string[] }>(user.id, "send-collaborator", {
        calendarId: calendar.id, email: address, message,
      });
      if (result.sent !== 1) throw new Error("E-posten kunne ikke sendes. Prøv igjen.");
      store.toast("Invitasjon til samarbeidspartner er sendt.");
      onDone();
    } catch (error) { setError(authMessage(error)); }
    finally { setBusy(false); }
  }
  return <Dialog title="Inviter samarbeidspartner" onClose={() => { if (!busy) onBack(); }}
    footer={<div className="dialog-actions"><button className="button secondary" type="button" disabled={busy} onClick={onBack}>Tilbake</button>
      <button className="button primary" type="submit" form={formId} disabled={busy}><Icon name="share" size={17}/>{busy ? "Sender …" : "Send invitasjon"}</button></div>}>
    <form id={formId} className="invitation-composer personal-share-form" onSubmit={event => { event.preventDefault(); void send(); }}>
      <p>Inviter én person gratis. Dere kan begge redigere den samme kalenderen. Invitasjonen sendes automatisk på e-post.</p>
      <label>Samarbeidspartnerens e-post<input type="email" autoComplete="email" inputMode="email" maxLength={254}
        required placeholder="navn@eksempel.no" value={email} disabled={busy} onChange={event => setEmail(event.target.value)}/></label>
      <label>En personlig hilsen (valgfritt)<textarea rows={3} maxLength={1000}
        placeholder="Vil du lage denne kalenderen sammen med meg?" value={message} disabled={busy}
        onChange={event => setMessage(event.target.value)}/></label>
      <p className="field-help">Personen må åpne lenken med Google-kontoen som har denne e-postadressen. Kalenderen vises under «Laget av meg».</p>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  </Dialog>;
}
