"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import { SHARE_PLANS, type ShareOrder } from "@/lib/billing";
import { billingRequest } from "@/lib/billing-client";
import { authMessage, rpcForUser } from "@/lib/cloud/client";
import { emailInvitation, groupEmailInvitation, invitationEmails, type SharingKind } from "@/lib/personal-sharing";
import type { AdventCalendar } from "@/lib/model";
import type { ShareOrdersSource } from "./share-orders";
import { useAccount } from "./account-provider";
import { useStore } from "./provider";
import { Dialog } from "./dialog";
import { Icon } from "./icons";
import { AutoTextarea } from "./auto-textarea";

export function SharePurchaseFlow({ calendar, source, initialOrderId, onBack, onDone }: {
  calendar: AdventCalendar; source: ShareOrdersSource; initialOrderId?: string; onBack: () => void; onDone: () => void;
}) {
  const [kind, setKind] = useState<SharingKind | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(initialOrderId ?? null);
  const { user } = useAccount();
  const [codeInput, setCodeInput] = useState(""), [coupon, setCoupon] = useState(""), [checkingCode, setCheckingCode] = useState(false), [codeError, setCodeError] = useState("");
  const [preferPayment, setPreferPayment] = useState(false);
  const selected = source.data?.orders.find(o => o.id === selectedId);
  const chosenKind = selected?.kind ?? kind;
  const paid = selected?.status === "paid" ? selected : null;
  function choose(value: SharingKind) {
    setKind(value);
    setSelectedId(coupon || preferPayment ? null : source.data?.orders.find(o => o.kind === value && o.status === "paid" && !o.emails)?.id ?? null);
  }
  async function checkCode() {
    if (!codeInput.trim() || checkingCode) return;
    setCheckingCode(true); setCodeError(""); setCoupon("");
    try {
      if (!user) throw new Error("Logg inn før du bruker rabattkode.");
      await billingRequest<{valid:boolean}>(user.id,"check-code",{code:codeInput});
      setCoupon(codeInput.trim()); setPreferPayment(false);
    } catch (error) { setCodeError(authMessage(error)); }
    finally { setCheckingCode(false); }
  }
  function removeCode() { setCoupon(""); setCodeInput(""); setCodeError(""); }
  const close = () => { void source.refresh().catch(() => {}); onBack(); };
  if (!chosenKind) return <Dialog title="Del kalenderen" onClose={close} wide footer={<div className="dialog-actions"><button type="button" className="button secondary" onClick={close}>Tilbake</button></div>}>
    <div className="share-plans-content">
      <p className="share-plan-intro">Velg en delingspakke for <strong>{calendar.title}</strong>.</p>
      {initialOrderId && !source.data && <p role="status">Kontrollerer kjøpet …</p>}
      <div className="share-plans">{(["person", "group"] as const).map(value => {
        const plan = SHARE_PLANS[value], owned = !coupon && !preferPayment && source.data?.orders.some(o => o.kind === value && o.status === "paid" && !o.emails);
        return <button type="button" key={value} className="share-plan" onClick={() => choose(value)}>
          <span className="share-plan-icon"><Icon name={value === "person" ? "user" : "pair"} size={21} /></span>
          <span className="share-plan-name">{plan.name}</span>
          <span className="share-plan-price">{coupon ? <><s>{plan.price}</s> 0 kr</> : plan.price}</span><span className="share-plan-once">{coupon ? "Gratis med rabattkode" : "Engangsbetaling"}</span>
          <span className="share-plan-detail">{plan.detail}</span>
          <span className="share-plan-features">{plan.features.map(feature => <span key={feature}><Icon name="check" size={15} />{feature}</span>)}</span>
          <span className="share-plan-action">{owned ? "Klar til deling" : coupon ? "Del gratis" : "Velg"}<Icon name="arrow" size={16} /></span>
        </button>;
      })}</div>
      <form className="share-code-form" onSubmit={event=>{event.preventDefault();void checkCode();}}>
        <label>Rabattkode<input type="text" autoComplete="off" maxLength={128} value={codeInput} disabled={checkingCode} onChange={event=>{setCodeInput(event.target.value);setCoupon("");setCodeError("");}} placeholder="Skriv inn rabattkode" /></label>
        {coupon ? <button type="button" className="button secondary" onClick={removeCode}>Fjern rabattkode</button> : <button type="submit" className="button secondary" disabled={checkingCode || !codeInput.trim()}>{checkingCode ? "Kontrollerer …" : "Bruk kode"}</button>}
      </form>
      {codeError && <p className="form-error" role="alert">{codeError}</p>}
      <p className="share-purchase-note"><Icon name="lock" size={15} />Delingen lagres på kontoen din. Du kan sende kalenderen senere.</p>
      {source.error && <p className="form-error" role="alert">{source.error}</p>}
    </div>
  </Dialog>;
  const tabs = <div className="share-package-tabs" role="group" aria-label="Delingspakke">{(["person", "group"] as const).map(value => <button type="button" key={value} className="button secondary" aria-pressed={chosenKind === value} onClick={() => choose(value)}>{SHARE_PLANS[value].name}<strong>{coupon ? "0 kr" : SHARE_PLANS[value].price}</strong></button>)}</div>;
  if (paid) return <PaidInvitationComposer key={paid.id} calendar={calendar} order={paid} automaticEmail={!!source.data?.emailConfigured} onBack={close} onPayInstead={paid.discountAmount ? ()=>{setKind(paid.kind);setSelectedId(null);setPreferPayment(true);removeCode();} : undefined} onDone={() => { void source.refresh().catch(() => {}); onDone(); }} />;
  return <Dialog title="Del kalenderen" onClose={close} wide footer={<div className="dialog-actions"><button type="button" className="button secondary" onClick={() => { setKind(null); setSelectedId(null); }}>Tilbake</button><span className="field-help">{coupon ? <><s>{SHARE_PLANS[chosenKind].price}</s> 0 kr · rabattkode</> : `${SHARE_PLANS[chosenKind].price} · rabattkode kan gi gratis deling`}</span></div>}>
    <div className="share-checkout-content">{tabs}
      {source.error && <p className="form-error" role="alert">{source.error}<button type="button" className="text-link" onClick={() => void source.refresh().catch(() => {})}>Kontroller på nytt</button></p>}
      <CodeOrCheckout key={`${chosenKind}:${coupon}:${preferPayment}`} calendar={calendar} kind={chosenKind} initialCode={coupon} paymentConfigured={source.data?.configured !== false} onRemoveCode={removeCode} onReady={async order => {
          const orders = await source.refresh();
          const ready = orders.find(o => o.id === order.id && o.status === "paid");
          if (!ready) throw new Error("Delingen kontrolleres fortsatt. Vent litt og prøv igjen.");
          setSelectedId(ready.id);
        }} />
    </div>
  </Dialog>;
}

function CodeOrCheckout({ calendar, kind, initialCode, paymentConfigured, onRemoveCode, onReady }: {
  calendar: AdventCalendar; kind: SharingKind; initialCode: string; paymentConfigured: boolean; onRemoveCode:()=>void; onReady: (order: ShareOrder) => Promise<void>;
}) {
  const { user } = useAccount(), store = useStore();
  const [code, setCode] = useState(initialCode), [redeeming, setRedeeming] = useState(false), [error, setError] = useState("");
  // Betalingen åpnes med en gang pakken er valgt (ingen ekstra «Fortsett»-steg).
  const checkoutStarted = true;
  async function redeem() {
    if (redeeming || !code.trim()) return;
    setRedeeming(true); setError("");
    try {
      if (!user) throw new Error("Logg inn før du deler kalenderen.");
      await store.syncNow();
      const result = await billingRequest<{ order: ShareOrder }>(user.id, "redeem-code", { calendarId: calendar.id, kind, code });
      await onReady(result.order);
    } catch (error) { setError(authMessage(error)); }
    finally { setRedeeming(false); }
  }
  return <div>
    <form className="share-code-form" onSubmit={event => { event.preventDefault(); void redeem(); }}>
      <label>Rabattkode<input type="text" autoComplete="off" maxLength={128} value={code} disabled={redeeming}
        onChange={event => setCode(event.target.value)} placeholder="Skriv inn rabattkode" /></label>
      <button type="submit" className="button secondary" disabled={redeeming || !code.trim()}>{redeeming ? "Kontrollerer …" : initialCode ? "Del gratis · 0 kr" : "Bruk kode"}</button>
    </form>
    {initialCode && <button type="button" className="text-link" disabled={redeeming} onClick={()=>{setCode("");onRemoveCode();}}>Fjern rabattkode og betal vanlig pris</button>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {initialCode ? null : paymentConfigured && checkoutStarted ? <ShareCheckout calendar={calendar} kind={kind} onPaid={onReady} /> :
      <div className="info-box" role="status">Betaling er ikke tilgjengelig ennå. Du kan fortsatt bruke en rabattkode.</div>}
  </div>;
}

function ShareCheckout({ calendar, kind, onPaid }: { calendar: AdventCalendar; kind: SharingKind; onPaid: (order: ShareOrder) => Promise<void> }) {
  const { user } = useAccount(), store = useStore();
  const mount = useRef<HTMLDivElement>(null), callback = useRef(onPaid), order = useRef<ShareOrder | null>(null);
  callback.current = onPaid;
  const [error, setError] = useState(""), [loading, setLoading] = useState(true), [attempt, setAttempt] = useState(0), [checking, setChecking] = useState(false);
  async function check() {
    if (!order.current || checking) return;
    setChecking(true); setError("");
    try { await callback.current(order.current); } catch (error) { setError(authMessage(error)); } finally { setChecking(false); }
  }
  useEffect(() => {
    if (!user) return;
    let alive = true, checkout: StripeEmbeddedCheckout | undefined;
    setLoading(true); setError("");
    void (async () => {
      await store.syncNow();
      const result = await billingRequest<{ order: ShareOrder; clientSecret?: string; publishableKey?: string }>(user.id, "checkout", { calendarId: calendar.id, kind });
      if (!alive) return;
      order.current = result.order;
      if (result.order.status === "paid") { await callback.current(result.order); return; }
      if (!result.clientSecret || !result.publishableKey) throw new Error("Betalingsskjemaet kunne ikke åpnes.");
      const { loadStripe } = await import("@stripe/stripe-js/pure");
      const stripe = await loadStripe(result.publishableKey);
      if (!alive) return;
      if (!stripe) throw new Error("Betalingsskjemaet kunne ikke lastes.");
      checkout = await stripe.createEmbeddedCheckoutPage({ fetchClientSecret: async () => result.clientSecret!, onComplete: () => { if (alive) void check(); } });
      if (!alive) { checkout.destroy(); return; }
      if (mount.current) checkout.mount(mount.current);
      setLoading(false);
    })().catch(error => { if (alive) { setError(authMessage(error)); setLoading(false); } });
    return () => { alive = false; checkout?.destroy(); };
  }, [calendar.id, kind, user?.id, attempt]);
  return <div className="share-checkout">
    {loading && <p role="status">Klargjør sikker betaling …</p>}
    <div ref={mount} />
    {checking && <p role="status">Kontrollerer betalingen …</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {error && <div className="account-action-row">{order.current && <button type="button" className="button secondary" disabled={checking} onClick={() => void check()}>Kontroller betalingen</button>}<button type="button" className="button secondary" disabled={checking} onClick={() => setAttempt(value => value + 1)}>Prøv igjen</button></div>}
  </div>;
}

function PaidInvitationComposer({ calendar, order, automaticEmail, onBack, onPayInstead, onDone }: {
  calendar: AdventCalendar; order: ShareOrder; automaticEmail: boolean; onBack: () => void; onPayInstead?:()=>void; onDone: () => void;
}) {
  const store = useStore(), { user } = useAccount(), formId = useId();
  const [email, setEmail] = useState(order.emails?.join("\n") ?? ""), [message, setMessage] = useState(order.message), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const locked = !!order.emails, busyRef = useRef(false);
  // Både enkeltperson og gruppe kan deles som lenke (enkeltperson: engangslenke for én konto).
  const canLink = !order.emails && !order.linkToken;
  const [mode, setMode] = useState<"email" | "link">("email");
  const person = order.kind === "person";
  const free = order.discountAmount === order.amount;
  async function shareLink() {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError("");
    try {
      await store.syncNow();
      const { data, error } = await rpcForUser(user?.id ?? null, "create_luke_share_link", { p_order_id: order.id });
      if (error) throw error;
      if (!data?.linkToken || !/^[a-f0-9]{64}$/.test(data.linkToken)) throw new Error("Lenken kunne ikke lages. Prøv igjen.");
      const link = `${location.origin}/receive#invite=${data.linkToken}`;
      try { await navigator.clipboard.writeText(link); store.toast(person ? "Engangslenken er laget og kopiert. Send den til mottakeren." : "Lenken er laget og kopiert. Del den med hvem du vil."); }
      catch { store.toast("Lenken er laget. Kopier den fra «Dine kjøp»."); }
      onDone();
    } catch (error) { setError(authMessage(error)); }
    finally { busyRef.current = false; setBusy(false); }
  }
  async function share() {
    if (mode === "link") return shareLink();
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError("");
    try {
      const emails = invitationEmails(email, order.kind);
      await store.syncNow();
      if (automaticEmail) {
        if (!user) throw new Error("Logg inn før du sender invitasjonen.");
        const result = await billingRequest<{ sent: number; failed: string[] }>(user.id, "send-invitation", {
          orderId: order.id, calendarId: calendar.id, emails: email, message,
        });
        if (result.failed.length) {
          setError(`${result.sent} e-post(er) ble godtatt. Kunne ikke sende til: ${result.failed.join(", ")}. Prøv igjen.`);
          return;
        }
        store.toast(`E-post godtatt for utsending til ${result.sent} mottaker${result.sent === 1 ? "" : "e"}.`);
        onDone();
        return;
      }
      const { data, error } = await rpcForUser(user?.id ?? null, "create_luke_paid_invitation", { p_order_id: order.id, p_emails: emails, p_message: message });
      if (error) throw error;
      if (!data || !/^[a-f0-9]{64}$/.test(data.token)) throw new Error("Invitasjonen kunne ikke klargjøres. Prøv igjen.");
      const content = { title: calendar.title, message, sender: calendar.sender || store.data.preferences.name, link: `${location.origin}/receive#invite=${data.token}` };
      const draft = order.kind === "person" ? emailInvitation({ ...content, email: emails[0] }) : groupEmailInvitation({ ...content, emails });
      location.assign(draft.href);
      onDone();
    } catch (error) { setError(authMessage(error)); }
    finally { busyRef.current = false; setBusy(false); }
  }
  return <Dialog title="Del kalenderen" onClose={() => { if (!busy) onBack(); }} wide footer={<div className="dialog-actions"><button type="button" className="button secondary" disabled={busy} onClick={onBack}>Tilbake</button><button type="submit" form={formId} className="button primary" disabled={busy}><Icon name={mode === "link" ? "copy" : "share"} size={17} />{mode === "link" ? <>{busy ? "Lager lenke …" : person ? "Lag og kopier engangslenke" : "Lag og kopier lenke"}</> : busy ? "Sender …" : automaticEmail ? "Send invitasjon" : "Åpne e-postutkast"}</button></div>}>
    <form id={formId} className="invitation-composer personal-share-form share-composer" onSubmit={event => { event.preventDefault(); void share(); }}>
      <div className="share-summary">
        <span className="share-summary-icon"><Icon name={person ? "user" : "pair"} size={20} /></span>
        <div><strong>{SHARE_PLANS[order.kind].name}</strong><span>{calendar.title}</span></div>
        <span className="share-summary-status"><Icon name="check" size={14} />{free ? "Gratis med rabattkode" : `Betalt ${SHARE_PLANS[order.kind].price}`}</span>
      </div>
      <p className="share-summary-note">Delingen er lagret på kontoen din. Du kan lukke vinduet og dele senere uten å betale på nytt.{onPayInstead && <> <button type="button" className="text-link" onClick={onPayInstead}>Fjern rabattkoden og betal i stedet</button></>}</p>
      {canLink && <div className="share-mode-choice" role="group" aria-label="Hvordan vil du dele?">
        <button type="button" className="button secondary" aria-pressed={mode === "email"} disabled={busy} onClick={() => setMode("email")}><Icon name="message" size={16} />Send på e-post</button>
        <button type="button" className="button secondary" aria-pressed={mode === "link"} disabled={busy} onClick={() => setMode("link")}><Icon name="copy" size={16} />{person ? "Del engangslenke" : "Del som lenke"}</button>
      </div>}
      {mode === "link" ? <div className="share-link-explainer">
        {person ? <>
          <p><strong>Én lenke til én mottaker.</strong> Den første som åpner lenken og logger inn med Google, får kalenderen. Etterpå virker lenken bare for den personen.</p>
          <p className="field-help">Send lenken på SMS, Messenger eller hvor du vil. Fjerner du lenken under «Invitasjoner», mister mottakeren tilgangen og kjøpet blir ledig igjen.</p>
        </> : <>
          <p><strong>Én lenke for hele gruppen.</strong> Alle som har lenken, kan logge inn med Google og koble kontoen sin til kalenderen.</p>
          <p className="field-help">Du kan slå lenken av og på under «Dine kjøp». Fjerner du lenken under «Invitasjoner», mister alle som kom inn via den tilgangen, og kjøpet blir ledig igjen.</p>
        </>}
      </div> : <>
      <label>{person ? "Mottakerens e-post" : "Mottakernes e-postadresser"}{person ? <input type="email" autoComplete="email" inputMode="email" maxLength={254} required placeholder="navn@eksempel.no" value={email} disabled={busy || locked} onChange={event => setEmail(event.target.value)} /> : <AutoTextarea rows={3} autoComplete="off" inputMode="email" maxLength={13000} required placeholder={"navn@eksempel.no\nvenn@eksempel.no"} value={email} disabled={busy || locked} onChange={event => setEmail(event.target.value)} />}</label>
      {!person && <p className="field-help">2–50 personer. Én adresse per linje, eller skill med komma. {automaticEmail ? "Hver mottaker får sin egen e-post." : "Adressene legges i blindkopi."}</p>}
      {locked && <p className="field-help">Invitasjonen er allerede klargjort til disse mottakerne. Du kan sende den på nytt.</p>}
      <label>En hilsen <span className="label-optional">(valgfritt)</span><AutoTextarea rows={2} maxLength={1000} placeholder="Jeg har laget en liten overraskelse til deg …" value={message} disabled={busy || locked} onChange={event => setMessage(event.target.value)} /></label>
      <p className="field-help">{automaticEmail ? "Luke sender invitasjonen til hver mottaker. Kalenderen åpnes med Google-kontoen til den inviterte e-postadressen." : "Åpne e-postutkastet og trykk Send i e-postappen. Kalenderen åpnes med Google-kontoen til den inviterte e-postadressen."}</p>
      </>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  </Dialog>;
}
