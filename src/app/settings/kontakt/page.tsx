"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { SettingsNav } from "@/components/settings-nav";
import { useAccount } from "@/components/account-provider";
import { faq } from "@/lib/faq";

/**
 * Kontakt: e-post øverst og ofte stilte spørsmål (folder seg ut som «Personer»).
 * Adressen settes i Vercel (NEXT_PUBLIC_LUKE_CONTACT_EMAIL), så den ikke ligger i koden; mangler den, viser knappen
 * til personvernsiden, der kontaktadressen står.
 */
const CONTACT = process.env.NEXT_PUBLIC_LUKE_CONTACT_EMAIL ?? "";
export default function ContactPage() {
  const { user } = useAccount();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="page-enter settings-page">
      <div className="page-heading"><h1>Kontakt</h1></div>
      {user && <SettingsNav />}
      <div className="settings-stack">
        <section className="settings-card contact-card">
          <div className="settings-card-heading"><span className="soft-icon"><Icon name="message" size={24} /></span><div><h2>Ta kontakt</h2><p>Spørsmål, noe som ikke virker, eller et ønske til Luke? Send en e-post, så svarer vi så fort vi kan.</p></div></div>
          {CONTACT ? <a className="button primary" href={`mailto:${CONTACT}?subject=${encodeURIComponent("Luke")}`}><Icon name="message" size={17} />Send e-post til Luke</a>
            : <Link className="button primary" href="/privacy"><Icon name="message" size={17} />Send e-post til Luke</Link>}
        </section>
        <section className="settings-card faq-card" aria-labelledby="faq-title">
          <h2 id="faq-title">Ofte stilte spørsmål</h2>
          <div className="faq-list">
            {faq.map((item, index) => (
              <div className="faq-item" key={item.question}>
                <button type="button" className="button secondary participants-toggle faq-toggle" aria-expanded={open === index} onClick={() => setOpen(open === index ? null : index)}>
                  <strong>{item.question}</strong><Icon name="chevron" size={16} />
                </button>
                {open === index && <div className="participants-content faq-answer" data-expand><p>{item.answer}{index === faq.length - 1 && <> <Link href="/privacy">Personvern</Link>.</>}</p></div>}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
