/** Når en konkurranse startes, midtstilles den i luka (eller toppen vises, hvis den er høyere enn skjermen). */
export function centerCompetition(element: Element | null) {
  if (!element) return;
  setTimeout(() => {
    if (!element.isConnected) return;
    const tall = element.getBoundingClientRect().height > window.innerHeight * 0.85;
    element.scrollIntoView({ block: tall ? "start" : "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, 80);
}

let lastStart = 0;
/**
 * Startknapper: når en konkurranse startes, flytter oppsettet seg, og et dobbelttrykk kan treffe startknappen til neste
 * konkurranse (1. desember 2026 startet setningsgåten 0,5 s etter quizen). Trykk på en startknapp innen 1,5 s etter
 * forrige start ignoreres.
 */
export function startAllowed(): boolean {
  const now = Date.now();
  if (now - lastStart < 1500) return false;
  lastStart = now;
  return true;
}

/**
 * Før en konkurranse startes: bekreft at instruksene er lest (samme type melding som ved sletting av kalender).
 * Sperren mot dobbelttrykk gjelder også her, og regnes fra meldingen lukkes.
 */
export function confirmStart(): boolean {
  if (Date.now() - lastStart < 1500) return false;
  const ok = typeof window === "undefined" || window.confirm("Er du sikker på at du har lest instruksene nøye og vil starte?");
  lastStart = Date.now();
  return ok;
}
