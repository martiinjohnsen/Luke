const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Nærmeste beholder som ruller (luka er en dialog med egen rulling), ellers selve siden. */
function scrollerOf(element: Element): HTMLElement {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}
const isPage = (scroll: HTMLElement) => scroll === document.scrollingElement || scroll === document.documentElement;
/**
 * Hvor elementet står i innholdet (endres ikke av rulling, bare av at innhold over vokser eller krymper).
 * Måles mot et element som ruller sammen med innholdet, ikke mot scrollTop: på iPhone henger scrollTop etter under
 * glidende rulling, og da trodde låsen at konkurransen flyttet seg og dro siden tilbake.
 */
function offsetIn(element: Element, scroll: HTMLElement) {
  const reference = isPage(scroll) ? document.body
    : [...scroll.children].find((child) => !/^(sticky|fixed)$/.test(getComputedStyle(child).position)) ?? null;
  if (!reference) return element.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop;
  return element.getBoundingClientRect().top - reference.getBoundingClientRect().top;
}
/** Spillebrettene: alle har fast form (bredden bestemmer høyden), så de kan gjøres smalere til konkurransen får plass. */
const BOARDS = ".puzzle-board, .memory-board, .whack-board, .rhythm-board, .tower-board, .punch-board, .ring-board, .reaction-board, .shell-table, .luck-cards, .spot-pair, .connect-board, .stack-board, .sleigh-board, .higher-table, .dice-table";
/** Selve konkurransevinduet: alt i boksen unntatt overskriften over (ikon, navn, «Maks 100 p»). */
function frameOf(box: Element) {
  const parts = [...box.children].filter((child) => !child.classList.contains("competition-heading"));
  const rects = (parts.length ? parts : [box]).map((part) => part.getBoundingClientRect()).filter((rect) => rect.height > 0);
  if (!rects.length) return box.getBoundingClientRect();
  const top = Math.min(...rects.map((rect) => rect.top)), bottom = Math.max(...rects.map((rect) => rect.bottom));
  return { top, bottom, height: bottom - top };
}
/*
 * Bredden settes på boksen (--fit-width), ikke på brettet: brettet byttes ut når spillet går fra stokking til spill
 * (puslespillet ble lite under stokkingen og stort igjen da spillet startet).
 */
function fitBoards(box: HTMLElement, view: number, margin: number, extra = 0) {
  const boards = [...box.querySelectorAll<HTMLElement>(BOARDS)];
  // extra: rammen vokser fortsatt; regn med sluttstørrelsen, ellers ble brettet krympet en gang til litt etter (hopp).
  const over = frameOf(box).height + extra + margin * 2 - view;
  if (!boards.length || over <= 1) return;
  const total = boards.reduce((sum, board) => sum + board.getBoundingClientRect().height, 0);
  const width = Math.max(...boards.map((board) => board.getBoundingClientRect().width));
  if (total <= 0 || width <= 0) return;
  // Aldri mindre enn 45 % av den opprinnelige bredden (da er det bedre at litt stikker under), også om det sjekkes flere ganger.
  const base = Number(box.dataset.fitBase) || width;
  box.dataset.fitBase = String(base);
  const factor = Math.max(0.45, 1 - over / total);
  box.style.setProperty("--fit-width", `${Math.floor(Math.max(base * 0.45, width * factor))}px`);
  box.dataset.fit = "";
}
function place(box: HTMLElement, smooth: boolean, recheck = false) {
  if (!box.isConnected) return;
  const scroll = scrollerOf(box);
  const page = isPage(scroll);
  const view = page ? window.innerHeight : scroll.clientHeight;
  const margin = page ? 72 : 10;
  // Rammen vokser nå: regn med høyden den får, så man dras dit mens den vokser (ikke etterpå).
  const growth = () => (growing && growing.box === box && growing.frame.isConnected ? Math.max(0, growing.to - growing.frame.getBoundingClientRect().height) : 0);
  fitBoards(box, view, margin, growth());
  const measured = frameOf(box);
  const extra = growth();
  const rect = { top: measured.top, bottom: measured.bottom + extra, height: measured.height + extra };
  const top = page ? 0 : scroll.getBoundingClientRect().top;
  const fits = rect.height + margin * 2 <= view;
  // Senere sjekker: flytt bare hvis noe er utenfor (lite vindu) eller toppen ikke står øverst (stort vindu).
  if (recheck && (fits ? rect.top >= top + 2 && rect.bottom <= top + view - 2 : Math.abs(rect.top - top - margin) <= 4)) return;
  // Lite vindu: midt i feltet. Stort vindu: toppen helt øverst i luka.
  const target = rect.top - top + scroll.scrollTop - (fits ? (view - rect.height) / 2 : margin);
  scroll.scrollTo({ top: Math.max(0, target), behavior: smooth && !reduced() ? "smooth" : "auto" });
}

/**
 * Når en konkurranse startes: hele konkurransevinduet (tid, brett og knapper under) skal stå i feltet.
 * Er det for høyt, gjøres spillebrettet smalere (og dermed lavere) til alt får plass. Får det plass, midtstilles det;
 * ellers står toppen av vinduet helt øverst i luka (overskriften med poeng over trenger ikke vises).
 * Målt mot feltet som faktisk ruller (luka-dialogen). Sjekkes på nytt litt etter (quizen lastes, brettet byttes ut).
 */
export function centerCompetition(element: Element | null) {
  // Forhåndsvisningene i «Legg til»-velgeren rulles aldri fram.
  if (!element || element.closest("[data-demo]")) return;
  const box = (element.closest(".competition-block") ?? element.closest(".door-quiz-player") ?? element) as HTMLElement;
  const timers = [setTimeout(() => place(box, true), 80)];
  // Blar man selv (f.eks. ved siden av konkurransen), stoppes de senere sjekkene, så man ikke dras tilbake.
  const stop = () => { timers.forEach(clearTimeout); window.removeEventListener("touchstart", stop); window.removeEventListener("wheel", stop); };
  setTimeout(() => { window.addEventListener("touchstart", stop, { passive: true }); window.addEventListener("wheel", stop, { passive: true }); }, 60);
  for (const wait of [700, 1500, 2500, 4000]) timers.push(setTimeout(() => place(box, wait < 2000, true), wait));
  timers.push(setTimeout(stop, 4100));
}

/*
 * Når konkurransen er ferdig, krymper (eller vokser) rammen rundt spillet synlig fra spillets størrelse til poengboksens
 * (6. des. 2026), i stedet for at brettet bare forsvinner. Rammen holdes i spillets høyde til poengene er klare, glir så
 * til riktig høyde, og poengboksen spretter fram. Det er rammen (.timed-quiz) som animeres, ikke hele seksjonen.
 */
const RESULT = ".quiz-result-message, .quiz-block-score";
const frameIn = (box: Element, inner: Element | null) =>
  (inner?.isConnected ? inner.closest<HTMLElement>(".timed-quiz") : null) ?? box.querySelector<HTMLElement>(".timed-quiz");
function shrinkToResult(box: HTMLElement, inner: Element | null, from: number) {
  const started = Date.now();
  let frame = frameIn(box, inner);
  const hold = (element: HTMLElement) => {
    element.style.boxSizing = "border-box"; element.style.overflow = "hidden"; element.style.transition = "none";
    element.style.height = `${from}px`;
  };
  const clear = (element: HTMLElement | null) => {
    if (!element) return;
    for (const key of ["height", "overflow", "transition", "boxSizing"] as const) element.style[key] = "";
  };
  if (frame) hold(frame);
  const go = () => {
    if (!box.isConnected) return;
    const results = box.querySelectorAll<HTMLElement>(RESULT);
    const result = results[results.length - 1];
    // Ingen poengboks (luka ble lukket, eller spillet fortsetter): slipp høyden uten animasjon.
    if (!result) { if (Date.now() - started < 4000) setTimeout(go, 100); else clear(frame); return; }
    // Rammen kan ha blitt byttet ut da resultatet kom.
    const target = result.closest<HTMLElement>(".timed-quiz") ?? frame;
    if (target !== frame) { clear(frame); frame = target; if (frame) hold(frame); }
    if (!frame) return;
    const element = frame;
    element.style.height = "auto";
    const to = element.getBoundingClientRect().height;
    element.style.height = `${from}px`;
    void element.offsetHeight;
    result.classList.add("is-popping");
    setTimeout(() => result.classList.remove("is-popping"), 900);
    if (Math.abs(to - from) < 8) { clear(element); return; }
    element.style.transition = "height 0.6s cubic-bezier(0.22, 1, 0.36, 1)";
    element.style.height = `${to}px`;
    setTimeout(() => clear(element), 680);
  };
  requestAnimationFrame(go);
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
  let frame = 0, pending = 0, scroll: HTMLElement | null = null, anchor = 0, height = 0, inner: Element | null = null;
  const stopTouch = (event: TouchEvent) => { if (event.cancelable) event.preventDefault(); };
  function release() {
    cancelAnimationFrame(frame);
    const ended = active;
    if (active) { active.classList.remove("is-locked"); active.removeEventListener("touchmove", stopTouch); }
    active = null; scroll = null;
    if (ended?.isConnected && height > 0) shrinkToResult(ended, inner, height);
    inner = null; height = 0;
  }
  function keep() {
    if (!active || !scroll) return;
    if (!active.isConnected) { release(); check(); return; }
    const now = offsetIn(active, scroll);
    if (Math.abs(now - anchor) >= 1) scroll.scrollTop += now - anchor;
    anchor = now;
    // Rammen rundt spillet (høyden den skal krympe fra når spillet er ferdig).
    const running = active.querySelector(RUNNING);
    if (running) { inner = running; height = (running.closest(".timed-quiz") ?? running).getBoundingClientRect().height; }
    frame = requestAnimationFrame(keep);
  }
  function hold(element: HTMLElement) {
    release();
    active = element;
    element.classList.add("is-locked");
    element.addEventListener("touchmove", stopTouch, { passive: false });
    scroll = scrollerOf(element);
    anchor = offsetIn(element, scroll);
    inner = element.querySelector(RUNNING);
    height = inner ? (inner.closest(".timed-quiz") ?? inner).getBoundingClientRect().height : 0;
    frame = requestAnimationFrame(keep);
  }
  function check() {
    pending = 0;
    // Forhåndsvisningene i «Legg til»-velgeren går hele tiden og skal ikke låse noe.
    const inner = [...document.querySelectorAll<HTMLElement>(RUNNING)].find((element) => !element.closest("[data-demo]")) ?? null;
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
    const ok = confirmHandler ? await confirmHandler() : typeof window === "undefined" || window.confirm("Er du sikker på at du har lest instruksene nøye og vil starte?");
    if (ok) armGrow();
    return ok;
  } finally { asking = false; lastStart = Date.now(); }
}

/*
 * Når en konkurranse startes, vokser rammen synlig fra startknappens størrelse til spillets (8. des. 2026), og spillet
 * tones inn når rammen nesten er ferdig (som når konkurransen er ferdig og rammen går over til poengboksen).
 * Startknappen som ble trykket huskes; når boksen skifter størrelse (spillet er tegnet), låses rammen i den gamle
 * høyden i samme bilde og glir til den nye, så spillet aldri vises i full størrelse først.
 */
let tapped: { box: HTMLElement; frame: number; height: number } | null = null;
let armedAt = 0;
if (typeof document !== "undefined") {
  document.addEventListener("click", (event) => {
    const tap = (event.target as Element | null)?.closest?.(".timed-quiz-tap");
    const box = tap ? (tap.closest<HTMLElement>(".competition-block") ?? tap.closest<HTMLElement>(".door-quiz-player")) : null;
    if (!tap || !box) return;
    const frame = (tap.closest<HTMLElement>(".timed-quiz") ?? tap as HTMLElement).offsetHeight;
    tapped = { box, frame, height: box.offsetHeight };
  }, true);
}
/** Hvor lenge klokka skal vente når et spill startes nå: til rammen har vokst ferdig og spillet vises (millisekunder). */
export function startDelay() { return Date.now() - armedAt < 3000 ? GROW_SHOWN : 0; }
/** Rammen vokser i 380 ms; først da tones spillet inn (200 ms), så det er helt synlig etter 580 ms. */
const GROW_MS = 380, REVEAL_MS = 200;
const GROW_SHOWN = GROW_MS + REVEAL_MS;
function armGrow() {
  const start = tapped;
  tapped = null;
  if (!start || !start.box.isConnected || reduced() || typeof ResizeObserver === "undefined") return;
  armedAt = Date.now();
  let done = false;
  const run = () => { if (done) return; done = true; observer.disconnect(); swapped.disconnect(); grow(start.box, start.frame); };
  const observer = new ResizeObserver(() => { if (Math.abs(start.box.offsetHeight - start.height) >= 4) run(); });
  // Spillet kan være nesten like høyt som startknappen (f.eks. Enten eller): da endres ikke størrelsen, men startknappen
  // forsvinner. Også da skal overgangen vises (spillet tones inn i rammen), ikke bare dukke opp.
  const swapped = new MutationObserver(() => { if (!start.box.querySelector(".timed-quiz-tap")) run(); });
  observer.observe(start.box);
  swapped.observe(start.box, { childList: true, subtree: true });
  setTimeout(() => { done = true; observer.disconnect(); swapped.disconnect(); }, 4000);
}
let growing: { box: HTMLElement; frame: HTMLElement; to: number } | null = null;
function grow(box: HTMLElement, from: number) {
  // Rammen rundt spillet; konkurranser uten (f.eks. Del eller stjel) har innholdet rett under overskriften.
  const frame = box.querySelector<HTMLElement>(".timed-quiz")
    ?? ([...box.children].find((child) => child instanceof HTMLElement && !child.classList.contains("competition-heading")) as HTMLElement | undefined);
  if (!frame) return;
  // Brettet gjøres smalt nok før sluttstørrelsen måles, så rammen vokser rett til riktig høyde (ikke forbi og tilbake).
  if (!box.closest("[data-demo]")) {
    const scroll = scrollerOf(box), page = isPage(scroll);
    fitBoards(box, page ? window.innerHeight : scroll.clientHeight, page ? 72 : 10);
  }
  const to = frame.offsetHeight;
  if (Math.abs(to - from) < 12) {
    // Nesten samme høyde: ingen vekst, men spillet tones inn som etter en vekst.
    frame.setAttribute("data-revealing", "");
    setTimeout(() => frame.removeAttribute("data-revealing"), REVEAL_MS + 50);
    place(box, true);
    return;
  }
  const duration = GROW_MS;
  const saved = { overflow: frame.style.overflow, boxSizing: frame.style.boxSizing };
  frame.style.overflow = "hidden";
  frame.style.boxSizing = "border-box";
  // Innholdet er skjult (med data-growing i CSS, så også deler spillet legger til underveis) til rammen har vokst ferdig,
  // og tones så inn. Før kom spillet halvveis i veksten, og det hakket.
  frame.removeAttribute("data-revealing");
  frame.setAttribute("data-growing", "");
  const animation = frame.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  const current = { box, frame, to };
  growing = current;
  // Man dras til konkurransen samtidig som rammen vokser.
  place(box, true);
  const clear = () => {
    frame.style.overflow = saved.overflow; frame.style.boxSizing = saved.boxSizing; if (growing === current) growing = null;
    frame.removeAttribute("data-growing");
    frame.setAttribute("data-revealing", "");
    setTimeout(() => frame.removeAttribute("data-revealing"), REVEAL_MS + 50);
  };
  animation.finished.then(clear, clear);
}
