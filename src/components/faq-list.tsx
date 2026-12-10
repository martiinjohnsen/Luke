"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "./icons";
import { faq } from "@/lib/faq";
import { searchFaq } from "@/lib/faq-search";

/**
 * Ofte stilte spørsmål med søk (10. des. 2026). Søket tåler bøyninger, skrivefeil og ord med lik betydning.
 * «all»: alle spørsmålene vises, og søket sorterer ut de som passer. «search»: bare de 4 beste treffene (hjelpen).
 */
export function FaqList({ mode = "all", onNavigate }: { mode?: "all" | "search"; onNavigate?: () => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const hits = useMemo(() => searchFaq(faq, query, mode === "search" ? 4 : Infinity), [query, mode]);
  const searching = query.trim().length > 0;
  const shown = searching ? hits : mode === "all" ? faq : [];
  return (
    <div className="faq-search">
      <div className="list-tools faq-tools"><div className="search-field">
        <Icon name="search" size={16} />
        <input type="search" aria-label="Søk i spørsmålene" placeholder="Søk, f.eks. «dele», «pris» eller «varsler»" value={query} autoComplete="off" spellCheck={false}
          onChange={(event) => { setQuery(event.target.value); setOpen(null); }} />
        {query && <button type="button" className="icon-button" aria-label="Tøm søk" onClick={() => setQuery("")}><Icon name="close" size={14} /></button>}
      </div></div>
      {searching && !hits.length && <p className="field-help faq-none">Fant ingen spørsmål om det. Prøv et annet ord{mode === "search" ? <>, eller <Link href="/settings/kontakt" onClick={onNavigate}>skriv til oss</Link></> : ", eller skriv til oss i skjemaet over"}.</p>}
      {shown.length > 0 && (
        <div className="faq-list" aria-live="polite">
          {shown.map((item) => (
            <div className="faq-item" key={item.question}>
              <button type="button" className="button secondary participants-toggle faq-toggle" aria-expanded={open === item.question} onClick={() => setOpen(open === item.question ? null : item.question)}>
                <strong>{item.question}</strong><Icon name="chevron" size={16} />
              </button>
              {open === item.question && <div className="participants-content faq-answer" data-expand><p>{item.answer}</p></div>}
            </div>
          ))}
        </div>
      )}
      {mode === "search" && <Link className="text-link faq-all" href="/settings/kontakt" onClick={onNavigate}>Se alle spørsmålene</Link>}
    </div>
  );
}
