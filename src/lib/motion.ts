/**
 * Felles bevegelser i hele appen, så alt som åpnes og lukkes oppfører seg likt:
 *  - vinduer (Dialog) kommer ut av knappen som åpnet dem, og krymper tilbake inn i den når de lukkes;
 *  - innhold som foldes ut ([data-expand]) vokser fram fra knappen, og foldes sammen inn i den igjen;
 *  - nye rader i lister ([data-stagger-list]) kommer én etter én, og rader som fjernes, glir bort;
 *  - lister i innhold som foldes ut ([data-stagger]) kommer fram én etter én.
 * Samme kurve og tider overalt. Ingenting animeres når systemet ber om redusert bevegelse.
 */
export const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
export const EASE_IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)";
export const ENTER_MS = 440;
export const EXIT_MS = 300;
export const STAGGER_MS = 38;
const MAX_STAGGER = 14;

export function reducedMotion(): boolean {
  return typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type Box = { left: number; top: number; width: number; height: number };
const centerOf = (box: Box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });

/** Rektangelet til et element som faktisk er synlig på skjermen (ellers null). */
export function visibleRect(element: Element | null | undefined): DOMRect | null {
  if (!element || !element.isConnected) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return null;
  if (rect.bottom < 0 || rect.right < 0 || rect.top > window.innerHeight || rect.left > window.innerWidth) return null;
  return rect;
}

/* ---------------- Knappen som sist ble trykket ---------------- */
let lastTrigger: { element: Element; at: number } | null = null;
/** Om siste handling var med mus/finger (ikke tastatur): da vises ingen fokusring når et vindu lukkes. */
let pointerInput = true;
export function usedPointer() { return pointerInput; }
/** Knappen som nettopp ble trykket (innen `maxAge` ms), brukt som utgangspunkt for vinduer som åpnes. */
export function recentTrigger(maxAge = 1500): Element | null {
  if (!lastTrigger || performance.now() - lastTrigger.at > maxAge) return null;
  return lastTrigger.element.isConnected ? lastTrigger.element : null;
}

/** Knappen spretter litt når noe lander i den. */
export function bump(element: Element | null | undefined, delay = 0) {
  if (!element || reducedMotion() || !(element instanceof HTMLElement || element instanceof SVGElement)) return;
  // Knapper som får sin egen sprett etterpå (f.eks. luka som skifter farge første gang), spretter ikke her.
  if (element.closest("[data-no-bump]")) return;
  try {
    // Litt for langt, litt tilbake, og på plass (som en fjær).
    // Spretten er omtrent like mange piksler uansett størrelse (7 % på en bred knapp er altfor mye).
    const rect = element.getBoundingClientRect();
    const amount = Math.min(0.07, 7 / Math.max(1, rect.width, rect.height));
    element.animate([{ scale: "1" }, { scale: String(1 + amount), offset: 0.35 }, { scale: String(1 - amount * 0.35), offset: 0.7 }, { scale: "1" }], { duration: 480, delay, easing: "ease-out" });
  } catch { /* Eldre nettlesere: ingen sprett. */ }
}

/* ---------------- Vinduer: fra knappen og tilbake ---------------- */

const scaled = (box: Box, factor: number): Box => ({
  left: box.left + (box.width * (1 - factor)) / 2,
  top: box.top + (box.height * (1 - factor)) / 2,
  width: box.width * factor,
  height: box.height * factor,
});

/**
 * En kopi av knappen (samme farge, ikon og tekst) som ligger øverst over alt, også over vinduet.
 * Den vokser sammen med vinduet og går gradvis over i det (og motsatt når vinduet lukkes).
 */
function buttonCopy(button: HTMLElement): HTMLElement | null {
  const rect = button.getBoundingClientRect();
  if (!button.parentNode || rect.width < 4) return null;
  const copy = quietClone(button);
  const style = getComputedStyle(button);
  copy.style.cssText += `;position:fixed;inset:auto;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;min-width:0;min-height:0;max-width:none;max-height:none;margin:0;box-sizing:border-box;pointer-events:none;transform:none;translate:none;scale:none;rotate:none;transform-origin:50% 50%;z-index:2147483001;transition:none;animation:none;overflow:hidden;`
    + `color:${style.color};background-color:${style.backgroundColor};background-image:${style.backgroundImage};border:${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor};border-radius:${style.borderRadius};padding:${style.paddingTop} ${style.paddingRight} ${style.paddingBottom} ${style.paddingLeft};box-shadow:${style.boxShadow}`;
  button.parentNode.insertBefore(copy, button.nextSibling);
  // Øverste lag (over vinduet) der nettleseren støtter det.
  if (typeof copy.showPopover === "function") {
    copy.setAttribute("popover", "manual");
    try { copy.showPopover(); } catch { /* Vises i vanlig lag. */ }
  }
  pinTo(copy, rect);
  return copy;
}
const remove = (element: Element | null) => () => element?.remove();
/** Et fast plassert element kan havne feil når en forelder har filter/transform (glasskort). Flytt det dit det skal. */
function pinTo(element: HTMLElement, rect: Box) {
  const now = element.getBoundingClientRect();
  const dx = rect.left - now.left, dy = rect.top - now.top;
  if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
    element.style.left = `${parseFloat(element.style.left) + dx}px`;
    element.style.top = `${parseFloat(element.style.top) + dy}px`;
  }
}

/** Bytte innhold i samme vindu (f.eks. neste luke i lukeredigeringen): det gamle forsvinner og det nye står uten animasjon. */
let swapAt = 0;
export function swapNext() { swapAt = performance.now(); }
/** Man går videre til noe annet (f.eks. en luke fra kalenderoversikten): vinduet som lukkes, tones bare bort. */
let leaveAt = 0;
export function leaveQuietly() { leaveAt = performance.now(); }
const leaving = () => performance.now() - leaveAt < 600;
const swapping = () => performance.now() - swapAt < 1500;

/** Et vindu som nettopp ble lukket i samme oppdatering (byttes ut med et nytt: «neste steg»). */
let closing: { at: number; swap: boolean } | null = null;
const MORPH_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
/** Åpningen baklengs (speilet kurve). */
const CLOSE_EASE = "cubic-bezier(0.45, 0, 0.55, 1)";
const radiusOf = (element: Element) => parseFloat(getComputedStyle(element).borderTopLeftRadius) || 12;

/** Vinduets farge, men tett (glass er delvis gjennomsiktig og trenger uskarpheten bak seg). */
function solid(color: string) {
  const match = color.match(/rgba?\(([^)]+)\)/);
  if (!match) return color;
  const [r, g, b, a = "1"] = match[1].split(/[ ,/]+/).filter(Boolean);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0.97, parseFloat(a))})`;
}

/** Utseendet til vinduet (leses mens det er på siden; etter at det er fjernet, har det ingen stil). */
type Look = { background: string; radius: number };
function lookOf(dialog: HTMLElement): Look {
  const style = getComputedStyle(dialog);
  return { background: solid(style.backgroundColor), radius: parseFloat(style.borderTopLeftRadius) || 20 };
}

/**
 * Hvor langt vinduets egen CSS-transform (f.eks. translate(-50%, -50%)) flytter midten. Animasjonene bruker de
 * egne egenskapene translate og scale, så vinduets transform virker hele tiden (også om vinduet blir høyere
 * mens innholdet lastes; med faste piksler hoppet vinduet på slutten).
 */
function baseShift(element: HTMLElement) {
  const now = element.getBoundingClientRect();
  const previous = element.style.transform;
  element.style.transform = "none";
  const layout = element.getBoundingClientRect();
  element.style.transform = previous;
  return { x: centerOf(now).x - centerOf(layout).x, y: centerOf(now).y - centerOf(layout).y };
}
/** translate/scale som gir midten flyttet `offset` fra der den ender, med størrelse `size`. */
const place = (shift: { x: number; y: number }, size: number, offset = { x: 0, y: 0 }) =>
  ({ translate: `${offset.x - (size - 1) * shift.x}px ${offset.y - (size - 1) * shift.y}px`, scale: String(size) });

export type DialogEnter = "origin" | "zoom";
/**
 * Vinduet åpnes. Fra en knapp: knappen vokser litt og tones over i en ramme som vokser fra knappens form til
 * vinduets (litt for langt, og tilbake), og vinduet med innholdet tones fram over rammen.
 * «zoom»: kommer fram fra midten (inn i luka eller gaven).
 */
/** Et annet vindu er allerede åpent (f.eks. «Start oppgaven?» inne i en luke): da vises og fjernes vinduet uten animasjon. */
const stacked = (dialog: HTMLDialogElement) => Array.from(document.querySelectorAll("dialog.dialog[open]")).some((other) => other !== dialog && !other.hasAttribute("data-motion-ghost"));

/**
 * Knappen et vindu kom ut av, er borte fra siden så lenge vinduet er åpent (knappen «blir» vinduet), og kommer
 * tilbake når vinduet lukkes inn i den igjen. Den beholder plassen sin, så ingenting flytter seg.
 */
const away = new WeakMap<HTMLDialogElement, Element>();
/** Gjennomsiktigheten til en knapp som er «borte» (ikke 0: da slutter nettleseren å tegne glasset, og det blinker når den kommer tilbake). */
const HIDDEN = 0.001;
/** Knappen til et vindu som byttes ut med neste steg: det nye vinduet overtar den. */
let handoff: Element | null = null;
function sendAway(dialog: HTMLDialogElement, button: Element) {
  button.setAttribute("data-motion-away", "");
  away.set(dialog, button);
}
function bringBack(button: Element | null | undefined) {
  if (button && button !== handoff) button.removeAttribute("data-motion-away");
}
/**
 * Legger et effektlag i nettleserens øverste lag (over vinduer som allerede er åpne). Brukes når et vindu åpnes eller
 * lukkes oppå et annet vindu: ellers havner rammen bak det første vinduet og synes ikke.
 */
function lift(element: HTMLElement) {
  if (typeof element.showPopover !== "function") return;
  element.style.cssText += ";right:auto;bottom:auto;max-width:none;max-height:none;overflow:visible;padding:0";
  // Nettleseren gir popover-lag en tykk ramme i tekstfargen (hvit i mørk modus); lag uten egen ramme får ingen.
  if (!element.style.borderStyle && !element.classList.contains("dialog")) element.style.border = "0";
  element.setAttribute("popover", "manual");
  try { element.showPopover(); } catch { /* Vises i vanlig lag. */ }
}

export function openDialog(dialog: HTMLDialogElement, from: Element | null, enter: DialogEnter = "origin") {
  if (reducedMotion()) return;
  dialog.style.animation = "none";
  // Neste steg i samme vindu: knappen fra forrige steg er fortsatt borte, og hører nå til dette vinduet.
  const inherited = handoff;
  handoff = null;
  const claim = () => { if (inherited?.isConnected) away.set(dialog, inherited); else bringBack(inherited); };
  // Oppå et annet vindu: animeres bare når det kommer ut av en synlig knapp (f.eks. «Legg til ting» i lukeredigeringen).
  const onTop = stacked(dialog);
  if (onTop && (enter !== "origin" || !visibleRect(from) || typeof dialog.showPopover !== "function")) { bringBack(inherited); dialog.dataset.motionStacked = ""; return; }
  if (swapping()) { swapAt = 0; claim(); return; }
  if (closing?.swap && performance.now() - closing.at < 250) {
    claim();
    // Neste steg i samme vindu: det gamle tones ut, det nye tones inn på samme sted.
    dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EASE_OUT });
    return;
  }
  bringBack(inherited);
  const rect = dialog.getBoundingClientRect();
  const source = enter === "origin" ? visibleRect(from) : null;
  try {
    if (!source || !(from instanceof HTMLElement)) {
      const duration = enter === "zoom" ? 560 : ENTER_MS;
      const shift = baseShift(dialog);
      dialog.animate([
        { ...place(shift, enter === "zoom" ? 0.55 : 0.9), transformOrigin: "50% 50%", opacity: 0 },
        { opacity: 1, offset: 0.35 },
        { ...place(shift, 1), transformOrigin: "50% 50%", opacity: 1 },
      ], { duration, easing: MORPH_EASE });
      for (const child of Array.from(dialog.children)) {
        if (child instanceof HTMLElement && !child.classList.contains("dialog-effects"))
          child.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration * 0.5, delay: duration * 0.2, easing: EASE_OUT, fill: "backwards" });
      }
      return;
    }
    // Lukkingen baklengs: en tett ramme i vinduets farge vokser ut av knappen (henger fast i den til den er helt ute,
    // litt for langt og tilbake), knappen tones over i rammen i starten, og innholdet kommer når rammen er nesten full.
    const duration = 250;
    const look = lookOf(dialog);
    const style = getComputedStyle(dialog);
    const backdrop = getComputedStyle(dialog, "::backdrop");
    const blur = backdrop.getPropertyValue("backdrop-filter") || backdrop.getPropertyValue("-webkit-backdrop-filter");
    // Vinduets egen bakgrunn (::backdrop) ligger i øverste lag over rammen, så den skjules mens rammen vokser;
    // en lik bakgrunn (samme farge og uskarphet, med en gang) står under rammen. De byttes i samme bilde.
    const shade = document.createElement("div");
    shade.setAttribute("data-motion-ghost", "");
    shade.setAttribute("aria-hidden", "true");
    shade.style.cssText = `position:fixed;inset:0;z-index:2147482999;pointer-events:none;background:${backdrop.backgroundColor};${blur && blur !== "none" ? `backdrop-filter:${blur};-webkit-backdrop-filter:${blur};` : ""}`;
    const buttonRadius = Math.max(12, radiusOf(from)) * 1.2;
    const plate = document.createElement("div");
    plate.setAttribute("data-motion-ghost", "");
    plate.setAttribute("aria-hidden", "true");
    plate.style.cssText = `position:fixed;margin:0;pointer-events:none;z-index:2147483000;box-sizing:border-box;background:${look.background};`
      + `border:${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor};`
      + `left:${source.left}px;top:${source.top}px;width:${source.width}px;height:${source.height}px;border-radius:${buttonRadius}px`;
    // Oppå et annet vindu står vinduets egen bakgrunn som den er, og rammen legges i øverste lag (over begge vinduene).
    if (onTop) document.body.append(plate); else document.body.append(shade, plate);
    if (onTop) lift(plate);
    else dialog.classList.add("motion-opening");
    // Vinduet er tett (ingen glass) og skjult til rammen er nesten full; så tones det inn oppå rammen (samme farge,
    // så bare innholdet synes å komme fram).
    dialog.style.backgroundColor = look.background;
    dialog.style.setProperty("backdrop-filter", "none");
    dialog.style.setProperty("-webkit-backdrop-filter", "none");
    dialog.style.boxShadow = "none";
    const settle = () => {
      dialog.classList.remove("motion-opening");
      shade.remove();
      plate.remove();
      for (const name of ["background-color", "backdrop-filter", "-webkit-backdrop-filter", "box-shadow"]) dialog.style.removeProperty(name);
    };
    // Rett ut til vinduets størrelse (ikke litt for langt og tilbake: det så ut som en skygge som tøt ut).
    const box = (b: Box, radius: number) => ({ left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`, borderRadius: `${radius}px` });
    plate.animate([
      box(source, buttonRadius),
      box(rect, look.radius),
    ], { duration, easing: EASE_OUT, fill: "forwards" }).finished.then(settle, settle);
    setTimeout(settle, duration + 200);
    dialog.animate([{ opacity: 0 }, { opacity: 0, offset: 0.72 }, { opacity: 1, offset: 0.95 }, { opacity: 1 }], { duration, easing: "linear" });
    // Rammen ligger over vinduet når den er i øverste lag: den tones bort mens vinduet tones inn (samme farge).
    if (onTop) plate.animate([{ opacity: 1 }, { opacity: 1, offset: 0.72 }, { opacity: 0, offset: 0.95 }, { opacity: 0 }], { duration, easing: "linear", fill: "forwards" });
    // Selve knappen blir til vinduet: den er borte fra siden til vinduet lukkes inn i den igjen.
    sendAway(dialog, from);
    const copy = buttonCopy(from);
    if (copy) {
      copy.animate([{ opacity: 1 }, { opacity: 0, offset: 0.12 }, { opacity: 0 }], { duration, easing: "linear", fill: "forwards" }).finished.then(remove(copy), remove(copy));
      setTimeout(remove(copy), duration + 300);
    }
  } catch { /* Nettleseren støtter ikke dette: vinduet vises bare. */ }
}

/** En stille kopi: uten id-er, videoer som spilles av, eller noe som kan trykkes på. */
function quietClone<T extends Element>(element: T): T {
  const copy = element.cloneNode(true) as T;
  copy.setAttribute("data-motion-ghost", "");
  copy.setAttribute("aria-hidden", "true");
  copy.setAttribute("inert", "");
  copy.removeAttribute("id");
  copy.removeAttribute("data-motion-away");
  copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  copy.querySelectorAll("iframe, video, audio").forEach((node) => { node.removeAttribute("src"); node.removeAttribute("autoplay"); });
  copy.querySelectorAll("canvas").forEach((node) => node.remove());
  return copy;
}

/**
 * Vinduet lukkes: en kopi krymper tilbake inn i knappen (`to`), eller tones ut litt mindre midt på skjermen.
 * Kalles mens vinduet fortsatt er på siden (rett før det fjernes); kopien legges inn først når det faktisk er borte.
 */
export function closeDialog(dialog: HTMLDialogElement, to: () => Element | null) {
  const gone = away.get(dialog);
  away.delete(dialog);
  // Bytter til neste steg i samme vindu: knappen blir borte og går videre til det nye vinduet.
  if (gone && swapping()) { handoff = gone; setTimeout(() => { if (handoff === gone) { handoff = null; bringBack(gone); } }, 400); return; }
  if (reducedMotion() || !dialog.isConnected || "motionStacked" in dialog.dataset || swapping()) { bringBack(gone); return; }
  const rect = dialog.getBoundingClientRect();
  if (rect.width < 4) { bringBack(gone); return; }
  // Lukkes oppå et annet vindu: kopien og rammen må ligge i øverste lag for å synes.
  const onTop = stacked(dialog);
  const backdrop = getComputedStyle(dialog, "::backdrop");
  const backdropStyle = { background: backdrop.backgroundColor, filter: backdrop.getPropertyValue("backdrop-filter") || backdrop.getPropertyValue("-webkit-backdrop-filter") };
  const scrolls = Array.from(dialog.querySelectorAll<HTMLElement>(".dialog-scroll")).map((node) => node.scrollTop);
  const ghost = quietClone(dialog);
  const look = lookOf(dialog);
  // Kopien legges rett på siden (så ingen forelder klipper eller flytter den), i en usynlig ramme med
  // kalenderens temaklasser, så den får samme farger.
  const palette = dialog.closest(".calendar-palette");
  const themeClasses = palette ? Array.from(palette.classList).filter((name) => name === "calendar-palette" || name.startsWith("theme-")).join(" ") : "";
  const mark = { at: performance.now(), swap: false };
  closing = mark;
  queueMicrotask(() => {
    if (dialog.isConnected) return;
    // Et nytt vindu er satt inn i samme oppdatering (neste steg): bare kryssfade, ingen ny bakgrunn.
    // Det samme når man går videre et annet sted (f.eks. fra kalenderoversikten til en luke): vinduet tones bare bort,
    // i stedet for å gå tilbake i en knapp man forlater.
    if (document.querySelector("dialog.dialog:not([open])") || document.querySelector(".door-opening") || leaving()) mark.swap = true;
    // Neste steg i et nytt vindu: knappen er fortsatt borte og hører til det nye vinduet.
    if (mark.swap && gone) { handoff = gone; setTimeout(() => { if (handoff === gone) { handoff = null; bringBack(gone); } }, 400); }
    const button = mark.swap ? null : to();
    const target = visibleRect(button);
    ghost.removeAttribute("open");
    ghost.style.cssText += `;display:flex;flex-direction:column;position:fixed;inset:auto;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;max-height:none;margin:0;transform:none;animation:none;pointer-events:none;z-index:2147483000;transform-origin:0 0;backdrop-filter:none;-webkit-backdrop-filter:none;will-change:transform,opacity;box-shadow:none`;
    const shade = document.createElement("div");
    shade.setAttribute("data-motion-ghost", "");
    // Samme farge og uskarphet som vinduets bakgrunn, uendret til vinduet er nesten inne; tones bort helt på slutten.
    shade.style.cssText = `position:fixed;inset:0;z-index:2147482999;pointer-events:none;background:${backdropStyle.background};${backdropStyle.filter && backdropStyle.filter !== "none" ? `backdrop-filter:${backdropStyle.filter};-webkit-backdrop-filter:${backdropStyle.filter};` : ""}`;
    const frame = document.createElement("div");
    frame.setAttribute("data-motion-ghost", "");
    frame.setAttribute("aria-hidden", "true");
    frame.className = themeClasses;
    frame.style.cssText = "display:contents;background:none";
    if (!mark.swap) frame.appendChild(shade);
    frame.appendChild(ghost);
    document.body.appendChild(frame);
    if (onTop) { if (!mark.swap) lift(shade); lift(ghost); }
    pinTo(ghost, rect);
    ghost.querySelectorAll<HTMLElement>(".dialog-scroll").forEach((node, index) => { node.scrollTop = scrolls[index] ?? 0; });
    // Mot slutten blir vinduet til knappen igjen (en kopi av knappen tones inn over; den ekte står under hele tiden).
    const hidden = target && button instanceof HTMLElement ? button : null;
    const copy = hidden ? buttonCopy(hidden) : null;
    // Den ekte knappen (eller luka) er borte til vinduet har landet; går tilbake av seg selv om noe skulle feile.
    // Den ekte knappen (eller luka) er skjult nøyaktig like lenge som lukkingen varer, så den er tilbake i det vinduet
    // lander, selv om telefonen melder sent fra om at animasjonen er ferdig.
    const closeDuration = target ? 370 : EXIT_MS;
    // Kopien spretter etter landingen; den ekte knappen er skjult like lenge, så de to glasslagene aldri ligger oppå
    // hverandre (det gjorde knappen lysere en stund etter lukkingen).
    const bounce = !!(copy && hidden && !hidden.closest("[data-no-bump]"));
    const BOUNCE_MS = 500;
    // Nesten usynlig (ikke helt): da fortsetter nettleseren å tegne glasset (uskarpheten), og knappen blinker ikke lyst
    // i det første bildet etter at den vises igjen.
    // Skjulingen varer til den avsluttes i samme øyeblikk som kopien fjernes (fill), ikke på tid: løp den ut ett bilde
    // for tidlig, lå to glassknapper oppå hverandre og knappen blinket lyst.
    const hide = hidden?.animate([{ opacity: HIDDEN }, { opacity: HIDDEN }], { duration: closeDuration + (bounce ? BOUNCE_MS : 0), fill: "forwards" });
    // Knappen som var borte mens vinduet var åpent, er tilbake (skjult av animasjonen over til vinduet har landet i den).
    if (!mark.swap) bringBack(gone);
    let finished = false, bounced = false;
    const done = () => {
      if (finished) return;
      finished = true;
      frame.remove();
      // Kopien (som spretter) blir liggende til spretten er over. Den ekte knappen er da allerede synlig og tegnet
      // under den, så den aldri er borte et øyeblikk (iPhone i mørk modus kunne vise en tom plass rett etter lukkingen).
      // Den ekte knappen kommer tilbake i samme øyeblikk som kopien fjernes (etter spretten).
      const reveal = () => {
        copy?.remove();
        hide?.cancel();
        // Sikring (Safari på iPhone kunne la luka bli stående usynlig): alle skjulinger på knappen avsluttes.
        if (hidden) for (const animation of hidden.getAnimations()) {
          const frames = (animation.effect as KeyframeEffect | null)?.getKeyframes() ?? [];
          if (frames.length && frames.every((frame) => Number(frame.opacity) <= HIDDEN)) animation.cancel();
        }
      };
      if (copy && bounced) setTimeout(reveal, BOUNCE_MS); else reveal();
    };
    // Sikring: kopien fjernes uansett, også om animasjonen aldri blir ferdig.
    setTimeout(done, EXIT_MS + 500);
    // Flytter knappen seg mens vinduet går inn i den (man blar, eller siden bytter visning), følger ikke effekten med:
    // da tones alt bort med en gang, og den ekte knappen står der den står.
    if (hidden && copy) {
      const start = hidden.getBoundingClientRect();
      const until = performance.now() + closeDuration + 600;
      const watch = () => {
        if (!copy.isConnected || performance.now() > until) return;
        const now = hidden.getBoundingClientRect();
        if (Math.abs(now.top - start.top) > 2 || Math.abs(now.left - start.left) > 2) {
          copy.remove();
          if (!finished) {
            for (const node of Array.from(frame.children) as HTMLElement[]) for (const animation of node.getAnimations()) animation.pause();
            frame.childNodes.forEach((node) => { if (node instanceof HTMLElement) node.animate([{ opacity: getComputedStyle(node).opacity }, { opacity: 0 }], { duration: 140, easing: "ease-out", fill: "forwards" }); });
            hide?.cancel();
            setTimeout(done, 150);
          }
          return;
        }
        requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    }
    try {
      if (mark.swap) {
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: EASE_OUT, fill: "forwards" }).finished.then(done, done);
        return;
      }
      const duration = closeDuration;
      let animation: Animation;
      if (target) {
        // Åpningen baklengs: innholdet står stille og tones bort tidlig, og en tett plate i vinduets farge går litt ut
        // og så inn i knappen (litt lenger inn enn knappen), før knappen spretter ut til sin størrelse.
        ghost.style.background = "none";
        ghost.style.borderColor = "transparent";
        const plate = document.createElement("div");
        plate.setAttribute("data-motion-ghost", "");
        plate.style.cssText = `position:fixed;margin:0;pointer-events:none;z-index:2147483000;box-sizing:border-box;background:${look.background};`
          + `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;border-radius:${look.radius}px;will-change:left,top,width,height`;
        frame.insertBefore(plate, ghost);
        // Øverste lag i riktig rekkefølge: platen, så innholdet, så kopien av knappen øverst.
        if (onTop) { lift(plate); for (const node of [ghost, copy]) { if (!node?.hasAttribute("popover")) continue; try { node.hidePopover(); node.showPopover(); } catch { /* Uendret lag. */ } } }
        const buttonRadius = Math.max(12, radiusOf(hidden!)) * 1.2;
        const inner = target;
        const box = (b: Box, radius: number) => ({ left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`, borderRadius: `${radius}px` });
        animation = plate.animate([
          box(rect, look.radius),
          box(inner, buttonRadius),
        ], { duration, easing: CLOSE_EASE, fill: "forwards" });
        // Platen tones bort helt på slutten mens knappen tones inn (glassknapper og luker er delvis gjennomsiktige).
        plate.animate([{ opacity: 1 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }], { duration, easing: "linear", fill: "forwards" });
        ghost.animate([{ opacity: 1 }, { opacity: 0, offset: 0.22 }, { opacity: 0 }], { duration, easing: "linear", fill: "forwards" });
        copy?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.9 }, { opacity: 1 }], { duration, easing: "linear", fill: "forwards" });
        // Kopien spretter (den ligger allerede i sitt eget lag øverst); den ekte knappen står stille under.
        if (copy && !hidden!.closest("[data-no-bump]")) { bump(copy, duration - 10); bounced = true; }
      } else {
        animation = ghost.animate([
          { transform: "scale(1)", opacity: 1 },
          { transform: "scale(0.94)", opacity: 0 },
        ], { duration, easing: EASE_IN_OUT, fill: "forwards" });
        ghost.style.transformOrigin = "50% 50%";
        for (const child of Array.from(ghost.children)) {
          if (child instanceof HTMLElement) child.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.45, easing: "ease-in", fill: "forwards" });
        }
      }
      // Fargen og uskarpheten tones gradvis ned til null (å tone ut et uskarpt lag med opacity blinker av og til).
      const blur = backdropStyle.filter && backdropStyle.filter !== "none" ? backdropStyle.filter : "blur(0px)";
      shade.animate([
        { backgroundColor: backdropStyle.background, backdropFilter: blur },
        { backgroundColor: backdropStyle.background, backdropFilter: blur, offset: 0.75 },
        { backgroundColor: "rgba(0, 0, 0, 0)", backdropFilter: "blur(0px)" },
      ], { duration, easing: "linear", fill: "forwards" });
      animation.finished.then(done, done);
    } catch { done(); }
  });
}

/* ---------------- Innhold som foldes ut og inn ---------------- */

/** Knappen som styrer innholdet: den nærmeste [aria-expanded] foran elementet. */
function toggleFor(element: Element): Element | null {
  // Knappen som nettopp ble trykket, når den hører til samme del av siden (f.eks. en person i en liste).
  const pressed = recentTrigger(700);
  if (pressed && element.parentElement?.contains(pressed) && !element.contains(pressed)) return pressed;
  let node: Element | null = element;
  for (let depth = 0; node && depth < 4; depth++, node = node.parentElement) {
    for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
      if (sibling.hasAttribute("data-motion-ghost")) continue;
      if (sibling.matches("[aria-expanded]")) return sibling;
      const inside = sibling.querySelectorAll("[aria-expanded]");
      if (inside.length) return inside[inside.length - 1];
    }
  }
  return null;
}
const SIZE = ["height", "paddingTop", "paddingBottom", "marginTop", "marginBottom", "borderTopWidth", "borderBottomWidth"] as const;
function sizeFrame(element: HTMLElement) {
  const style = getComputedStyle(element);
  return Object.fromEntries(SIZE.map((key) => [key, style[key]])) as Record<(typeof SIZE)[number], string>;
}
const ZERO = Object.fromEntries(SIZE.map((key) => [key, "0px"]));
const running = new WeakMap<Element, Animation>();

function clipWhile(element: HTMLElement, animation: Animation) {
  const previous = element.style.overflow;
  element.style.overflow = "clip";
  const restore = () => { if (running.get(element) === animation) { element.style.overflow = previous; running.delete(element); } };
  running.set(element, animation);
  animation.finished.then(restore, restore);
}

/**
 * Mens noe foldes ut eller inn, flytter alt under seg i hvert bilde. Uskarpt glass (backdrop-filter) på siden må da
 * tegnes på nytt hver gang og halverer bildefrekvensen. Glasset gjøres skarpt så lenge (bak det er det stort sett en jevn
 * bakgrunn, så det synes ikke), og slås på igjen etterpå. Gjelder ikke vinduer (.dialog) og deres bakgrunn.
 */
let busy = 0;
function calmGlass(ms: number) {
  busy++;
  document.documentElement.classList.add("motion-busy");
  setTimeout(() => { if (--busy <= 0) { busy = 0; document.documentElement.classList.remove("motion-busy"); } }, ms);
}

/** Hvor mye av elementet som er på skjermen nedenfor toppen (resten animeres ikke: det synes ikke). */
function visibleHeight(element: HTMLElement, full: number) {
  const top = element.getBoundingClientRect().top;
  // Litt forbi skjermkanten, så bunnkanten ikke synes nederst og forsvinner brått når animasjonen er ferdig.
  return Math.max(24, Math.min(full, window.innerHeight - Math.max(0, top) + 80));
}

/** Innhold foldes ut: rulles ned ut av knappen (tett, ingen gjennomsiktighet), og lister inni kommer én etter én. */
export function expand(element: HTMLElement) {
  if (reducedMotion() || element.hidden) return;
  running.get(element)?.cancel();
  const frame = sizeFrame(element);
  const full = parseFloat(frame.height);
  if (full < 1) return;
  const shown = visibleHeight(element, full);
  calmGlass(ENTER_MS + 60);
  const animation = element.animate([
    { ...ZERO, opacity: 0 },
    { opacity: 1, offset: 0.25 },
    { ...frame, height: `${shown}px`, opacity: 1 },
  ], { duration: ENTER_MS, easing: EASE_OUT });
  clipWhile(element, animation);
  const lists = [...(element.matches("[data-stagger]") ? [element] : []), ...Array.from(element.querySelectorAll<HTMLElement>("[data-stagger]"))];
  for (const list of lists) staggerIn(Array.from(list.children) as HTMLElement[], 90);
}

/** Innhold foldes sammen: en kopi rulles opp inn i knappen (tett til det siste), og knappen spretter når den er inne. */
function collapseGhost(ghost: HTMLElement) {
  const frame = sizeFrame(ghost);
  const toggle = toggleFor(ghost);
  const shown = visibleHeight(ghost, parseFloat(frame.height));
  // Kopien isoleres fra resten av siden (innholdet regnes ikke ut på nytt i hvert bilde).
  ghost.style.contain = "strict";
  ghost.style.overflow = "clip";
  const duration = EXIT_MS + 40;
  calmGlass(duration + 60);
  const animation = ghost.animate([
    { ...frame, height: `${shown}px`, opacity: 1 },
    { opacity: 1, offset: 0.85 },
    { ...ZERO, opacity: 0 },
  ], { duration, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" });
  const done = () => ghost.remove();
  animation.finished.then(done, done);
  bump(toggle, duration * 0.85);
}

/** Rader som kommer til: én etter én ovenfra. */
function staggerIn(items: HTMLElement[], delay = 0) {
  // Én etter én, men hele lista er på plass på under et halvt sekund (lange lister går tettere).
  const step = Math.min(STAGGER_MS, 420 / Math.max(1, items.length));
  items.forEach((item, index) => {
    if (!(item instanceof HTMLElement) || item.hasAttribute("data-motion-ghost")) return;
    try {
      item.animate([
        { opacity: 0, transform: "translateY(-8px) scale(0.98)" },
        { opacity: 1, transform: "none" },
      ], { duration: ENTER_MS, delay: delay + index * step, easing: EASE_OUT, fill: "backwards" });
    } catch { /* Ingen animasjon. */ }
  });
}

/** En kopi av et element som akkurat ble fjernet, satt inn der det sto. */
function ghostAt(node: HTMLElement, parent: Node, after: Node | null, before: Node | null): HTMLElement | null {
  // Det fjernede elementet selv brukes (React er ferdig med det): å kopiere en lang liste kostet bilder i starten.
  // Det gjøres stille: ingen id-er, ingenting som kan trykkes på, og videoer/lyd tas ut (de ville lastet på nytt).
  const ghost = node;
  ghost.setAttribute("data-motion-ghost", "");
  ghost.setAttribute("aria-hidden", "true");
  ghost.setAttribute("inert", "");
  ghost.removeAttribute("id");
  ghost.querySelectorAll("[id]").forEach((child) => child.removeAttribute("id"));
  ghost.querySelectorAll("iframe, video, audio").forEach((media) => media.remove());
  ghost.style.pointerEvents = "none";
  if (after && after.parentNode === parent) parent.insertBefore(ghost, after.nextSibling);
  else if (before && before.parentNode === parent) parent.insertBefore(ghost, before);
  else if (!after && !before && (parent as Element).isConnected) parent.appendChild(ghost);
  else return null;
  return ghost;
}

/** Starter de felles bevegelsene for hele appen. Returnerer en funksjon som stopper dem. */
export function installMotion(): () => void {
  const click = (event: Event) => {
    const target = (event.target as Element | null)?.closest?.("button, a, summary, [role=button], label, input[type=checkbox]");
    if (target) lastTrigger = { element: target, at: performance.now() };
  };
  document.addEventListener("click", click, true);
  // Glasset gjøres skarpt allerede når man trykker ned på en knapp som folder ut eller inn: byttet koster et par bilder,
  // og da er det gjort før selve animasjonen starter (når man slipper).
  const keyboard = () => { pointerInput = false; };
  document.addEventListener("keydown", keyboard, true);
  const press = (event: Event) => {
    pointerInput = true;
    if ((event.target as Element | null)?.closest?.("[aria-expanded]") && !reducedMotion()) calmGlass(900);
  };
  document.addEventListener("pointerdown", press, true);

  const known = new WeakSet<Element>();
  const register = (root: Element) => {
    const lists = [...(root.matches("[data-stagger-list]") ? [root] : []), ...Array.from(root.querySelectorAll("[data-stagger-list]"))];
    for (const list of lists) { known.add(list); for (const child of Array.from(list.children)) known.add(child); }
  };
  register(document.body);

  const observer = new MutationObserver((records) => {
    const calm = reducedMotion();
    const added = new Map<Element, HTMLElement[]>();
    const removed: { node: HTMLElement; parent: Node; previous: Node | null; next: Node | null; list: boolean }[] = [];
    for (const record of records) {
      if (record.type === "attributes") {
        const element = record.target as HTMLElement;
        if (calm || !element.matches("[data-expand]") || element.hasAttribute("data-motion-ghost")) continue;
        const nowHidden = element.hidden, wasHidden = record.oldValue !== null;
        if (nowHidden === wasHidden) continue;
        if (!nowHidden) expand(element);
        else {
          const ghost = quietClone(element);
          ghost.hidden = false;
          ghost.style.pointerEvents = "none";
          element.parentNode?.insertBefore(ghost, element);
          collapseGhost(ghost);
        }
        continue;
      }
      const parent = record.target as Element;
      for (const node of Array.from(record.addedNodes)) {
        if (!(node instanceof HTMLElement) || node.hasAttribute("data-motion-ghost")) continue;
        const fresh = !known.has(node);
        if (known.has(parent) && parent.matches("[data-stagger-list]") && fresh) {
          const list = added.get(parent) ?? [];
          list.push(node);
          added.set(parent, list);
        }
        known.add(node);
        register(node);
        if (!calm && fresh && node.matches("[data-expand]")) expand(node);
      }
      for (const node of Array.from(record.removedNodes)) {
        if (calm || !(node instanceof HTMLElement) || node.isConnected || node.hasAttribute("data-motion-ghost")) continue;
        const list = parent.matches("[data-stagger-list]") && parent.isConnected;
        if (list || node.matches("[data-expand]")) removed.push({ node, parent, previous: record.previousSibling, next: record.nextSibling, list });
      }
    }
    if (calm) return;
    for (const [list, items] of added) if (list.isConnected) staggerIn(items);
    // Fjernede rader settes inn igjen som kopier i riktig rekkefølge og glir bort (nederste først).
    const lastAfter = new Map<Node, Node>();
    const ghosts: HTMLElement[] = [];
    for (const item of removed) {
      const anchor = item.previous ? lastAfter.get(item.previous) ?? item.previous : null;
      const ghost = ghostAt(item.node, item.parent, anchor, item.next);
      if (!ghost) continue;
      if (item.previous) lastAfter.set(item.previous, ghost);
      if (item.list) ghosts.push(ghost);
      else collapseGhost(ghost);
    }
    ghosts.reverse().slice(0, 60).forEach((ghost, index) => {
      ghost.style.overflow = "clip";
      const frame = sizeFrame(ghost);
      const animation = ghost.animate([
        { ...frame, opacity: 1, transform: "none" },
        { opacity: 0, offset: 0.6 },
        { ...ZERO, opacity: 0, transform: "translateY(-6px) scale(0.98)" },
      ], { duration: EXIT_MS, delay: Math.min(index, MAX_STAGGER) * (STAGGER_MS / 2), easing: EASE_IN_OUT, fill: "both" });
      const done = () => ghost.remove();
      animation.finished.then(done, done);
    });
    ghosts.slice(60).forEach((ghost) => ghost.remove());
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"], attributeOldValue: true });
  return () => { observer.disconnect(); document.removeEventListener("click", click, true); document.removeEventListener("pointerdown", press, true); document.removeEventListener("keydown", keyboard, true); };
}
