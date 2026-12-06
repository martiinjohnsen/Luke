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
/** Knappen som nettopp ble trykket (innen `maxAge` ms), brukt som utgangspunkt for vinduer som åpnes. */
export function recentTrigger(maxAge = 1500): Element | null {
  if (!lastTrigger || performance.now() - lastTrigger.at > maxAge) return null;
  return lastTrigger.element.isConnected ? lastTrigger.element : null;
}

/** Knappen spretter litt når noe lander i den. */
export function bump(element: Element | null | undefined, delay = 0) {
  if (!element || reducedMotion() || !(element instanceof HTMLElement || element instanceof SVGElement)) return;
  try {
    // Litt for langt, litt tilbake, og på plass (som en fjær).
    element.animate([{ scale: "1" }, { scale: "1.07", offset: 0.35 }, { scale: "0.975", offset: 0.7 }, { scale: "1" }], { duration: 480, delay, easing: "ease-out" });
  } catch { /* Eldre nettlesere: ingen sprett. */ }
}

/* ---------------- Vinduer: fra knappen og tilbake ---------------- */

/** transform-verdier som legger elementet (med sin egen transform fra CSS) over `target`. */
function transformTo(element: HTMLElement, target: Box) {
  const base = getComputedStyle(element).transform;
  const now = element.getBoundingClientRect();
  const previous = element.style.transform;
  element.style.transform = "none";
  const layout = element.getBoundingClientRect();
  element.style.transform = previous;
  const baseText = base && base !== "none" ? ` ${base}` : "";
  const layoutCenter = centerOf(layout), visual = centerOf(now), goal = centerOf(target);
  const shift = { x: visual.x - layoutCenter.x, y: visual.y - layoutCenter.y };
  const sx = Math.max(0.02, target.width / Math.max(1, now.width)), sy = Math.max(0.02, target.height / Math.max(1, now.height));
  const tx = goal.x - layoutCenter.x - sx * shift.x, ty = goal.y - layoutCenter.y - sy * shift.y;
  return {
    start: `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})${baseText}`,
    end: `translate(0px, 0px) scale(1, 1)${baseText}`,
  };
}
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
    + `color:${style.color};background-color:${style.backgroundColor};background-image:${style.backgroundImage};border:${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor};border-radius:${style.borderRadius};padding:${style.paddingTop} ${style.paddingRight} ${style.paddingBottom} ${style.paddingLeft};box-shadow:${style.boxShadow};font:${style.font}`;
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

/** Et vindu som nettopp ble lukket i samme oppdatering (byttes ut med et nytt: «neste steg»). */
let closing: { at: number; swap: boolean } | null = null;
const MORPH_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
/** Åpningen baklengs (speilet kurve). */
const CLOSE_EASE = "cubic-bezier(0.55, 0.05, 0.8, 0.4)";
const radiusOf = (element: Element) => parseFloat(getComputedStyle(element).borderTopLeftRadius) || 12;
const boxFrame = (box: Box, radius: number) => ({ left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, borderRadius: `${radius}px` });

/**
 * En enkel ramme med vinduets farge, kant og runde hjørner. Den endrer størrelse direkte (bredde, høyde og hjørner)
 * fra knappen til vinduet og tilbake, så den aldri strekkes eller får skarpe hjørner. Innholdet tones inn og ut over den.
 * `top`: i øverste lag (over et åpent vindu), der nettleseren støtter det.
 */
function morphFrame(dialog: HTMLElement, box: Box, top: boolean): HTMLElement {
  const style = getComputedStyle(dialog);
  const frame = document.createElement("div");
  frame.setAttribute("data-motion-ghost", "");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = `position:fixed;inset:auto;margin:0;padding:0;box-sizing:border-box;pointer-events:none;z-index:2147483000;`
    + `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;`
    + `background-color:${style.backgroundColor};background-image:${style.backgroundImage};border:${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor};`
    + `box-shadow:0 18px 60px #24152f26;overflow:hidden;`
    // Samme glass som vinduet (uten uskarpheten bak ser glasset gjennomsiktig ut).
    + (() => { const blur = style.getPropertyValue("backdrop-filter") || style.getPropertyValue("-webkit-backdrop-filter"); return blur && blur !== "none" ? `backdrop-filter:${blur};-webkit-backdrop-filter:${blur};` : ""; })();
  document.body.appendChild(frame);
  if (top && typeof frame.showPopover === "function") {
    frame.setAttribute("popover", "manual");
    try { frame.showPopover(); } catch { /* Vanlig lag. */ }
  }
  return frame;
}

export type DialogEnter = "origin" | "zoom";
/**
 * Vinduet åpnes. Fra en knapp: knappen vokser litt og tones over i en ramme som vokser fra knappens form til
 * vinduets (litt for langt, og tilbake), og vinduet med innholdet tones fram over rammen.
 * «zoom»: kommer fram fra midten (inn i luka eller gaven).
 */
export function openDialog(dialog: HTMLDialogElement, from: Element | null, enter: DialogEnter = "origin") {
  if (reducedMotion()) return;
  dialog.style.animation = "none";
  if (closing?.swap && performance.now() - closing.at < 250) {
    // Neste steg i samme vindu: det gamle tones ut, det nye tones inn på samme sted.
    dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EASE_OUT });
    return;
  }
  const rect = dialog.getBoundingClientRect();
  const source = enter === "origin" ? visibleRect(from) : null;
  try {
    if (!source || !(from instanceof HTMLElement)) {
      const duration = enter === "zoom" ? 560 : ENTER_MS;
      const start = transformTo(dialog, scaled(rect, enter === "zoom" ? 0.55 : 0.9)).start;
      const pop = transformTo(dialog, scaled(rect, 1.015)).start, end = transformTo(dialog, rect).end;
      dialog.animate([
        { transform: start, transformOrigin: "50% 50%", opacity: 0 },
        { opacity: 1, offset: 0.35 },
        { transform: pop, transformOrigin: "50% 50%", offset: 0.75 },
        { transform: end, transformOrigin: "50% 50%", opacity: 1 },
      ], { duration, easing: MORPH_EASE });
      for (const child of Array.from(dialog.children)) {
        if (child instanceof HTMLElement && !child.classList.contains("dialog-effects"))
          child.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration * 0.5, delay: duration * 0.2, easing: EASE_OUT, fill: "backwards" });
      }
      return;
    }
    const duration = 540;
    const radius = radiusOf(dialog), buttonRadius = Math.max(12, radiusOf(from));
    // Rammen ligger over vinduet (øverste lag) til vinduet er tonet fram.
    const frame = morphFrame(dialog, source, true);
    // Form og størrelse følger fartskurven; synligheten går på vanlig tid, så rammen og vinduet alltid dekker sammen.
    frame.animate([
      boxFrame(source, buttonRadius),
      { ...boxFrame(scaled(rect, 1.02), radius), offset: 0.72 },
      boxFrame(rect, radius),
    ], { duration, easing: MORPH_EASE, fill: "forwards" });
    // Rammen er tett hele veien; til slutt tones fargen, kanten og uskarpheten bort (ikke opacity: glass som
    // tones med opacity blir gjennomsiktig og kan blinke), og vinduet står ferdig under.
    const frameStyle = getComputedStyle(frame);
    const glass = frameStyle.getPropertyValue("backdrop-filter");
    frame.animate([
      { backgroundColor: frameStyle.backgroundColor, borderColor: frameStyle.borderTopColor, ...(glass && glass !== "none" ? { backdropFilter: glass } : {}) },
      { backgroundColor: frameStyle.backgroundColor, borderColor: frameStyle.borderTopColor, ...(glass && glass !== "none" ? { backdropFilter: glass } : {}), offset: 0.8 },
      { backgroundColor: "rgba(0, 0, 0, 0)", borderColor: "rgba(0, 0, 0, 0)", boxShadow: "none", backgroundImage: "none", ...(glass && glass !== "none" ? { backdropFilter: "blur(0px)" } : {}) },
    ], { duration, easing: "linear", fill: "forwards" }).finished.then(remove(frame), remove(frame));
    setTimeout(remove(frame), duration + 300);
    // Vinduet er skjult til rammen dekker hele vinduet, og står så ferdig (helt tett) under rammen.
    dialog.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1, offset: 0.551 }, { opacity: 1 }], { duration, easing: "linear" });
    // Selve knappen vokser bare litt i starten og tones over i rammen.
    from.animate([{ opacity: 0 }, { opacity: 0 }], { duration });
    const copy = buttonCopy(from);
    if (copy) {
      const center = centerOf(source), final = centerOf(rect);
      const grow = Math.min(1.12, rect.width / source.width), growY = Math.min(1.12, rect.height / source.height);
      copy.animate([
        { transform: "translate(0px, 0px) scale(1, 1)", opacity: 1 },
        { transform: `translate(${(final.x - center.x) * 0.12}px, ${(final.y - center.y) * 0.12}px) scale(${grow}, ${growY})`, opacity: 0 },
      ], { duration: duration * 0.26, easing: "ease-out", fill: "forwards" }).finished.then(remove(copy), remove(copy));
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
  if (reducedMotion() || !dialog.isConnected) return;
  const rect = dialog.getBoundingClientRect();
  if (rect.width < 4) return;
  const backdrop = getComputedStyle(dialog, "::backdrop");
  const backdropStyle = { background: backdrop.backgroundColor, filter: backdrop.getPropertyValue("backdrop-filter") || backdrop.getPropertyValue("-webkit-backdrop-filter") };
  const scrolls = Array.from(dialog.querySelectorAll<HTMLElement>(".dialog-scroll")).map((node) => node.scrollTop);
  const ghost = quietClone(dialog);
  // Kopien legges rett på siden (så ingen forelder klipper eller flytter den), i en usynlig ramme med
  // kalenderens temaklasser, så den får samme farger.
  const palette = dialog.closest(".calendar-palette");
  const themeClasses = palette ? Array.from(palette.classList).filter((name) => name === "calendar-palette" || name.startsWith("theme-")).join(" ") : "";
  const mark = { at: performance.now(), swap: false };
  closing = mark;
  queueMicrotask(() => {
    if (dialog.isConnected) return;
    // Et nytt vindu er satt inn i samme oppdatering (neste steg): bare kryssfade, ingen ny bakgrunn.
    if (document.querySelector("dialog.dialog:not([open])")) mark.swap = true;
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
    pinTo(ghost, rect);
    ghost.querySelectorAll<HTMLElement>(".dialog-scroll").forEach((node, index) => { node.scrollTop = scrolls[index] ?? 0; });
    // Mot slutten blir vinduet til knappen igjen (en kopi av knappen tones inn over; den ekte står under hele tiden).
    const hidden = target && button instanceof HTMLElement ? button : null;
    const copy = hidden ? buttonCopy(hidden) : null;
    // Den ekte knappen (eller luka) er borte til vinduet har landet; går tilbake av seg selv om noe skulle feile.
    const hide = hidden?.animate([{ opacity: 0 }, { opacity: 0 }], { duration: EXIT_MS + 700 });
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      frame.remove();
      copy?.remove();
      hide?.cancel();
    };
    // Sikring: kopien fjernes uansett, også om animasjonen aldri blir ferdig.
    setTimeout(done, EXIT_MS + 500);
    try {
      if (mark.swap) {
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: EASE_OUT, fill: "forwards" }).finished.then(done, done);
        return;
      }
      const duration = target ? 480 : EXIT_MS;
      let animation: Animation;
      if (target) {
        // Åpningen baklengs: innholdet tones bort, og en ramme med vinduets farge og runde hjørner går litt ut,
        // så inn til knappens form og plass (bredde, høyde og hjørner endres direkte, ingenting strekkes).
        const box = morphFrame(dialog, rect, false);
        frame.insertBefore(box, ghost);
        const radius = radiusOf(dialog), buttonRadius = Math.max(12, radiusOf(hidden!));
        animation = box.animate([
          boxFrame(rect, radius),
          { ...boxFrame(scaled(rect, 1.02), radius), offset: 0.22 },
          boxFrame(target, buttonRadius),
        ], { duration, easing: CLOSE_EASE, fill: "forwards" });
        // Kopien viser bare innholdet (rammen under er boksen med glasset), og innholdet tones bort.
        ghost.style.background = "none";
        ghost.style.borderColor = "transparent";
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.3, easing: "ease-in", fill: "forwards" });
        // Knappen kommer til syne helt på slutten, fra litt større ned på plass.
        const grow = Math.min(1.06, rect.width / target.width), growY = Math.min(1.06, rect.height / target.height);
        copy?.animate([
          { transform: `scale(${grow}, ${growY})`, opacity: 0 },
          { transform: `scale(${grow}, ${growY})`, opacity: 0, offset: 0.92 },
          { transform: "scale(1, 1)", opacity: 1 },
        ], { duration, easing: "linear", fill: "forwards" });
        bump(hidden, duration - 10);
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

/** Innhold foldes ut: rulles ned ut av knappen (ovenfra og ned), og lister inni kommer én etter én. */
export function expand(element: HTMLElement) {
  if (reducedMotion() || element.hidden) return;
  running.get(element)?.cancel();
  const frame = sizeFrame(element);
  if (parseFloat(frame.height) < 1) return;
  // Stort innhold (lange lister): bare tones inn ovenfra. Å animere høyden gir hakking.
  if (parseFloat(frame.height) > window.innerHeight * 0.6) {
    element.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: ENTER_MS, easing: EASE_OUT });
    return;
  }
  const animation = element.animate([
    { ...ZERO, opacity: 0, transform: "translateY(-8px)" },
    { ...frame, opacity: 1, transform: "none" },
  ], { duration: ENTER_MS, easing: EASE_OUT });
  clipWhile(element, animation);
  const lists = [...(element.matches("[data-stagger]") ? [element] : []), ...Array.from(element.querySelectorAll<HTMLElement>("[data-stagger]"))];
  for (const list of lists) staggerIn(Array.from(list.children) as HTMLElement[], 90);
}

/** Innhold foldes sammen: en kopi rulles opp inn i knappen og tar med seg plassen; knappen spretter når den er inne. */
function collapseGhost(ghost: HTMLElement) {
  const frame = sizeFrame(ghost);
  const toggle = toggleFor(ghost);
  // Kopien isoleres fra resten av siden (innholdet regnes ikke ut på nytt i hvert bilde, så store lister hakker ikke).
  ghost.style.contain = "strict";
  const tall = parseFloat(frame.height) > window.innerHeight * 0.6;
  const animation = ghost.animate([
    { ...frame, opacity: 1, transform: "none" },
    { opacity: 0, offset: 0.8 },
    { ...ZERO, opacity: 0, transform: "translateY(-8px)" },
  ], { duration: tall ? EXIT_MS + 120 : EXIT_MS, easing: EASE_IN_OUT, fill: "forwards" });
  ghost.style.overflow = "clip";
  const done = () => ghost.remove();
  animation.finished.then(done, done);
  bump(toggle, EXIT_MS * 0.6);
}

/** Rader som kommer til: én etter én ovenfra. */
function staggerIn(items: HTMLElement[], delay = 0) {
  items.slice(0, 40).forEach((item, index) => {
    if (!(item instanceof HTMLElement) || item.hasAttribute("data-motion-ghost")) return;
    try {
      item.animate([
        { opacity: 0, transform: "translateY(-8px) scale(0.98)" },
        { opacity: 1, transform: "none" },
      ], { duration: ENTER_MS, delay: delay + Math.min(index, MAX_STAGGER) * STAGGER_MS, easing: EASE_OUT, fill: "backwards" });
    } catch { /* Ingen animasjon. */ }
  });
}

/** En kopi av et element som akkurat ble fjernet, satt inn der det sto. */
function ghostAt(node: HTMLElement, parent: Node, after: Node | null, before: Node | null): HTMLElement | null {
  const ghost = quietClone(node);
  ghost.style.pointerEvents = "none";
  if (after && after.parentNode === parent) parent.insertBefore(ghost, after.nextSibling);
  else if (before && before.parentNode === parent) parent.insertBefore(ghost, before);
  else if (!after && !before && (parent as Element).isConnected) parent.appendChild(ghost);
  else return null;
  return ghost;
}

/** Starter de felles bevegelsene for hele appen. Returnerer en funksjon som stopper dem. */
/** Målte høyder for utfoldet innhold (se installMotion). */
const heights = new WeakMap<Element, number>();

/**
 * Stort innhold (lange lister) foldes sammen som en tom ramme med samme form, farge og høyde: billig å tegne,
 * så det ikke hakker. Innholdet er allerede borte under den.
 */
function collapseShell(node: HTMLElement, height: number, insert: (shell: HTMLElement) => boolean) {
  const shell = node.cloneNode(false) as HTMLElement;
  shell.setAttribute("data-motion-ghost", "");
  shell.setAttribute("aria-hidden", "true");
  shell.removeAttribute("id");
  shell.hidden = false;
  shell.style.cssText += `;pointer-events:none;overflow:hidden;box-sizing:border-box;height:${height}px`;
  if (!insert(shell)) return;
  const frame = sizeFrame(shell);
  const toggle = toggleFor(shell);
  const animation = shell.animate([
    { ...frame, height: `${height}px`, opacity: 1 },
    { opacity: 1, offset: 0.7 },
    { ...ZERO, opacity: 0 },
  ], { duration: EXIT_MS + 80, easing: EASE_IN_OUT, fill: "forwards" });
  const done = () => shell.remove();
  animation.finished.then(done, done);
  bump(toggle, (EXIT_MS + 80) * 0.6);
}
const isTall = (node: Element) => (heights.get(node) ?? 0) > window.innerHeight * 0.6;

export function installMotion(): () => void {
  const click = (event: Event) => {
    const target = (event.target as Element | null)?.closest?.("button, a, summary, [role=button], label, input[type=checkbox]");
    if (target) lastTrigger = { element: target, at: performance.now() };
    // Høyden på det som er foldet ut, måles før det fjernes (etterpå kan den ikke måles).
    if (target?.closest("[aria-expanded]")) document.querySelectorAll<HTMLElement>("[data-expand]").forEach((element) => heights.set(element, element.getBoundingClientRect().height));
  };
  document.addEventListener("click", click, true);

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
        else if (isTall(element)) collapseShell(element, heights.get(element)!, (shell) => { element.parentNode?.insertBefore(shell, element); return true; });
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
      if (!item.list && isTall(item.node)) {
        collapseShell(item.node, heights.get(item.node)!, (shell) => {
          if (anchor && anchor.parentNode === item.parent) item.parent.insertBefore(shell, anchor.nextSibling);
          else if (item.next && item.next.parentNode === item.parent) item.parent.insertBefore(shell, item.next);
          else if ((item.parent as Element).isConnected) item.parent.appendChild(shell);
          else return false;
          return true;
        });
        continue;
      }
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
  return () => { observer.disconnect(); document.removeEventListener("click", click, true); };
}
