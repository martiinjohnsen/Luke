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
