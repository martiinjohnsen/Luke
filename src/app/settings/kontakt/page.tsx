"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { SettingsNav } from "@/components/settings-nav";
import { useAccount } from "@/components/account-provider";
import { FaqList } from "@/components/faq-list";
import { Dialog } from "@/components/dialog";
import { supabase, authMessage } from "@/lib/cloud/client";

/** Til-adressen vises i skjemaet; selve sendingen skjer på tjeneren (/api/contact). */
const CONTACT_TO = "martin.johnsen@outlook.com";
const MAX_BYTES = 3 * 1024 * 1024;
const ACCEPT = ".jpg,.jpeg,.png,.gif,.pdf,.txt,image/jpeg,image/png,image/gif,application/pdf,text/plain";

/** Kontakt (10.–11. des. 2026): «Ta kontakt» åpner et vindu der man skriver til Luke (som «Del»), med valgfritt vedlegg; under ligger ofte stilte spørsmål. */
export default function ContactPage() {
  const { user } = useAccount();
  const [writing, setWriting] = useState(false);
  return (
    <div className="page-enter settings-page">
      <div className="page-heading"><h1>Kontakt</h1></div>
      {user && <SettingsNav />}
      <div className="settings-stack">
        <section className="settings-card contact-card" aria-labelledby="contact-title">
          <div className="settings-card-heading"><span className="soft-icon"><Icon name="message" size={24} /></span><div><h2 id="contact-title">Ta kontakt</h2><p>Spørsmål, noe som ikke virker, eller et ønske til Luke? Skriv til oss, så svarer vi på e-post så fort vi kan.</p></div></div>
          {user ? <button type="button" className="button primary" onClick={() => setWriting(true)}><Icon name="message" size={17} />Ta kontakt</button>
            : <p className="field-help">Logg inn for å sende en melding, eller skriv til <a href={`mailto:${CONTACT_TO}`}>{CONTACT_TO}</a>.</p>}
        </section>
        {user && writing && <Dialog title="Skriv til Luke" onClose={() => setWriting(false)}><ContactForm key={user.id} userId={user.id} initialEmail={user.email ?? ""} onDone={() => setWriting(false)} /></Dialog>}
        <section className="settings-card faq-card" aria-labelledby="faq-title">
          <h2 id="faq-title">Ofte stilte spørsmål</h2>
          <FaqList />
          <p className="field-help faq-privacy">Les også om <Link href="/privacy">personvern</Link>.</p>
        </section>
      </div>
    </div>
  );
}

function ContactForm({ userId, initialEmail, onDone }: { userId: string; initialEmail: string; onDone: () => void }) {
  const [email, setEmail] = useState(initialEmail), [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [sent, setSent] = useState(false);
  function pick(next?: File) {
    setError("");
    if (!next) return;
    if (next.size > MAX_BYTES) { setError("Vedlegget kan være høyst 3 MB."); return; }
    setFile(next);
  }
  async function send() {
    setBusy(true); setError("");
    try {
      const { data, error: sessionError } = await supabase().auth.getSession();
      if (sessionError || !data.session || data.session.user.id !== userId) throw new Error("Innloggingen har endret seg. Åpne siden på nytt.");
      const body = new FormData();
      body.set("email", email.trim()); body.set("message", message.trim());
      if (file) body.set("file", file);
      const response = await fetch("/api/contact", { method: "POST", cache: "no-store", body, signal: AbortSignal.timeout(45000),
        headers: { Authorization: `Bearer ${data.session.access_token}` } });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Meldingen kunne ikke sendes. Prøv igjen.");
      setSent(true); setMessage(""); setFile(null);
    } catch (failure) { setError(authMessage(failure)); } finally { setBusy(false); }
  }
  if (sent) return (
    <div className="contact-sent" role="status">
      <span className="soft-icon"><Icon name="check" size={22} /></span>
      <div><strong>Takk! Meldingen er sendt.</strong><p>Vi svarer til {email.trim()} så fort vi kan.</p></div>
      <button type="button" className="button secondary small-button" onClick={onDone}>Lukk</button>
    </div>
  );
  return (
    <form className="contact-form" onSubmit={(event) => { event.preventDefault(); void send(); }}>
      <p className="contact-to"><span>Til</span><strong>Luke</strong><small>{CONTACT_TO}</small></p>
      <label>Din e-post<input type="email" autoComplete="email" inputMode="email" maxLength={254} required placeholder="navn@eksempel.no" value={email} disabled={busy} onChange={(event) => setEmail(event.target.value)} /></label>
      <label>Melding<textarea rows={5} minLength={3} maxLength={5000} required placeholder="Skriv hva du lurer på, eller hva som ikke virker …" value={message} disabled={busy} onChange={(event) => setMessage(event.target.value)} /></label>
      <div className="contact-attachment">
        {file ? <span className="contact-file"><Icon name="note" size={15} /><span>{file.name}</span>
            <button type="button" className="icon-button" aria-label="Fjern vedlegget" disabled={busy} onClick={() => setFile(null)}><Icon name="close" size={14} /></button></span>
          : <label className="button secondary small-button"><Icon name="upload" size={15} />Legg ved en fil<input type="file" accept={ACCEPT} disabled={busy} onChange={(event) => { pick(event.target.files?.[0]); event.target.value = ""; }} /></label>}
        <small>Valgfritt. Bilde, PDF eller tekst, høyst 3 MB.</small>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="button primary" disabled={busy || !email.trim() || message.trim().length < 3}><Icon name="arrow" size={17} />{busy ? "Sender …" : "Send melding"}</button>
    </form>
  );
}
