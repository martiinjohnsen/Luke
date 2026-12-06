const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Nærmeste beholder som ruller (luka er en dialog med egen rulling), ellers selve siden. */
function scrollerOf(element: Element): HTMLElement {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}
const isPage = (scroll: HTMLElement) => scroll === document.scrollingElement || scroll === document.documentElement;
/** Hvor elementet står i beholderen (endres ikke av rulling, bare av at innhold over vokser eller krymper). */
function offsetIn(element: Element, scroll: HTMLElement) {
  return element.getBoundingClientRect().top - (isPage(scroll) ? 0 : scroll.getBoundingClientRect().top) + scroll.scrollTop;
}

/** Spillebrettene: alle har fast form (bredden bestemmer høyden), så de kan gjøres smalere til konkurransen får plass. */
const BOARDS = ".puzzle-board, .memory-board, .whack-board, .rhythm-board, .tower-board, .punch-board, .ring-board, .reaction-board, .shell-table, .luck-cards, .spot-pair";
function fitBoards(box: Element, view: number, margin: number) {
  const boards = [...box.querySelectorAll<HTMLElement>(BOARDS)];
  const over = box.getBoundingClientRect().height + margin * 2 - view;
  if (!boards.length || over <= 1) return;
  const total = boards.reduce((sum, board) => sum + board.getBoundingClientRect().height, 0);
  if (total <= 0) return;
  // Ikke mindre enn 45 % (da er det bedre å vise toppen og la resten stikke litt under).
  const factor = Math.max(0.45, 1 - over / total);
  for (const board of boards) {
    const width = board.getBoundingClientRect().width;
    if (width <= 0) continue;
    // Aldri mindre enn 45 % av den opprinnelige bredden, også om det sjekkes flere ganger.
    const base = Number(board.dataset.fitWidth) || width;
    board.dataset.fitWidth = String(base);
    board.style.maxWidth = `${Math.floor(Math.max(base * 0.45, width * factor))}px`;
    board.style.marginInline = "auto";
  }
}
function place(box: Element, smooth: boolean, onlyIfHidden = false) {
  if (!box.isConnected) return;
  const scroll = scrollerOf(box);
  const page = isPage(scroll);
  const view = page ? window.innerHeight : scroll.clientHeight;
  const margin = page ? 72 : 10;
  fitBoards(box, view, margin);
  const rect = box.getBoundingClientRect();
  const top = page ? 0 : scroll.getBoundingClientRect().top;
  if (onlyIfHidden && rect.top >= top + 2 && rect.bottom <= top + view - 2) return;
  const target = offsetIn(box, scroll) - (rect.height + margin * 2 <= view ? (view - rect.height) / 2 : margin);
  scroll.scrollTo({ top: Math.max(0, target), behavior: smooth && !reduced() ? "smooth" : "auto" });
}

/**
 * Når en konkurranse startes: hele konkurransevinduet (overskrift, tid, brett og knapper under) skal stå i feltet.
 * Er det for høyt, gjøres spillebrettet smalere (og dermed lavere) til alt får plass; så midtstilles det.
 * Målt mot feltet som faktisk ruller (luka-dialogen), ikke hele vinduet. Sjekkes på nytt litt etter
 * (brettet kan dukke opp eller vokse etter starten).
 */
export function centerCompetition(element: Element | null) {
  if (!element) return;
  const box = element.closest(".competition-block") ?? element;
  setTimeout(() => place(box, true), 80);
  setTimeout(() => place(box, true, true), 700);
  setTimeout(() => place(box, false, true), 1500);
}

/*
 * Lås mens en konkurranse pågår (6. desember 2026: «Slå nissen» og «Reaksjonstid» flyttet seg midt i spillet, så trykk bommet).
 * - Berøring som starter inne i konkurransevinduet ruller ikke siden (rulling ved siden av vinduet virker som før).
 * - Vokser eller krymper innhold over (deltakere, lagkamp, reaksjoner som lastes på nytt), rulles feltet like mye,
 *   så konkurransen står stille på skjermen.
 * - Andre automatiske rullinger (f.eks. fram til en hilsen) venter til konkurransen er ferdig.
 */
const RUNNING = ".timed-quiz.is-running, .reaction-board";
let active: HTMLElement | null = null;
/** Pågår en konkurranse nå? */
export function competitionRunning() { return !!active?.isConnected; }
export function installCompetitionLock(): () => void {
  let frame = 0, pending = 0, scroll: HTMLElement | null = null, anchor = 0;
  const stopTouch = (event: TouchEvent) => { if (event.cancelable) event.preventDefault(); };
  function release() {
    cancelAnimationFrame(frame);
    if (active) { active.classList.remove("is-locked"); active.removeEventListener("touchmove", stopTouch); }
    active = null; scroll = null;
  }
  function keep() {
    if (!active || !scroll) return;
    if (!active.isConnected) { release(); check(); return; }
    const now = offsetIn(active, scroll);
    if (Math.abs(now - anchor) >= 1) scroll.scrollTop += now - anchor;
    anchor = now;
    frame = requestAnimationFrame(keep);
  }
  function hold(element: HTMLElement) {
    release();
    active = element;
    element.classList.add("is-locked");
    element.addEventListener("touchmove", stopTouch, { passive: false });
    scroll = scrollerOf(element);
    anchor = offsetIn(element, scroll);
    frame = requestAnimationFrame(keep);
  }
  function check() {
    pending = 0;
    const inner = document.querySelector<HTMLElement>(RUNNING);
    const box = inner ? inner.closest<HTMLElement>(".competition-block") ?? inner.closest<HTMLElement>(".door-quiz-player") ?? inner : null;
    if (box === active) return;
    if (box) hold(box); else release();
  }
  const observer = new MutationObserver(() => { if (!pending) pending = requestAnimationFrame(check); });
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  check();
  return () => { observer.disconnect(); cancelAnimationFrame(pending); release(); };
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
