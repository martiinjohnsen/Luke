/** Når en konkurranse startes, midtstilles den i luka (eller toppen vises, hvis den er høyere enn skjermen). */
export function centerCompetition(element: Element | null) {
  if (!element) return;
  setTimeout(() => {
    if (!element.isConnected) return;
    // Selve spillet (ikke overskriften over) midt på skjermen.
    const target = element.querySelector(".timed-quiz.is-running") ?? element;
    const tall = target.getBoundingClientRect().height > window.innerHeight * 0.85;
    target.scrollIntoView({ block: tall ? "start" : "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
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

let confirmHandler: (() => Promise<boolean>) | null = null;
let asking = false;
/** Dialogen (StartConfirmHost) registrerer seg her. */
export function setStartConfirmHandler(handler: () => Promise<boolean>) {
  confirmHandler = handler;
  return () => { if (confirmHandler === handler) confirmHandler = null; };
}
/**
 * Før en konkurranse startes: bekreft at instruksene er lest («Start oppgaven?», samme stil som de andre dialogene).
 * Sperren mot dobbelttrykk gjelder også her, og regnes fra dialogen lukkes.
 */
export async function confirmStart(): Promise<boolean> {
  if (asking || Date.now() - lastStart < 1500) return false;
  asking = true;
  try {
    return confirmHandler ? await confirmHandler() : typeof window === "undefined" || window.confirm("Er du sikker på at du har lest instruksene nøye og vil starte?");
  } finally { asking = false; lastStart = Date.now(); }
}
