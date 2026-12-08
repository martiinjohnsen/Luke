"use client";
import { useState, type CSSProperties } from "react";
import { Icon } from "./icons";
import type { DoorEffect, Theme } from "@/lib/model";
import { EASE_OUT, reducedMotion, visibleRect } from "@/lib/motion";

/** Når innholdet i luka begynner å komme fram, og når overgangen er helt ferdig (ms). */
const REVEAL_AT = 1120;
const DONE_AT = 1560;
/**
 * Luka du trykket på, blir dratt inn til midten av skjermen, svinger opp som en dør, og man dras inn i den.
 * Kopien av knappen har kalenderens farger og lys eller mørk modus. Innholdet (vinduet) kommer fram mens man
 * fortsatt zoomes inn, så det blir ingen pause.
 *
 * Bygges direkte på siden (ikke som en React-komponent) og fjerner seg selv når den er ferdig: en overgang som
 * React ikke ryddet bort, ble liggende igjen og avsluttet de neste overgangene for tidlig (blinking).
 * Returnerer en funksjon som avbryter og fjerner overgangen.
 */
export function playDoorOpening({
  day,
  theme,
  source,
  copy,
  onReveal,
  onDone,
}: {
  day: number;
  theme: Theme;
  /** Luka i kalenderen (knappen). Uten: en luke kommer fram midt på skjermen. */
  source: HTMLElement | null;
  /** Kopi av luka tatt da den ble trykket på (før den ble merket som åpnet). */
  copy: HTMLElement | null;
  onReveal: () => void;
  onDone: () => void;
}): () => void {
  if (reducedMotion()) { onReveal(); onDone(); return () => {}; }
  // Bare én overgang om gangen.
  document.querySelectorAll(".door-opening").forEach((node) => node.remove());
  const overlay = document.createElement("div");
  overlay.className = `door-opening calendar-palette theme-${theme}`;
  overlay.setAttribute("role", "status");
  overlay.setAttribute("aria-label", `Åpner luke ${day}`);
  overlay.innerHTML = '<div class="luke-shade"></div><div class="luke-flight"><div class="luke-zoom"><div class="luke-inside"></div><div class="recipient-door-cell luke-cell"></div></div></div>';
  document.body.appendChild(overlay);
  const flight = overlay.querySelector<HTMLElement>(".luke-flight")!;
  const zoom = overlay.querySelector<HTMLElement>(".luke-zoom")!;
  const cell = overlay.querySelector<HTMLElement>(".luke-cell")!;
  const inside = overlay.querySelector<HTMLElement>(".luke-inside")!;
  const shade = overlay.querySelector<HTMLElement>(".luke-shade")!;
  const width = window.innerWidth, height = window.innerHeight;
  const rect = visibleRect(source);
  const box = rect ?? { left: width / 2 - 40, top: height / 2 - 47, width: 80, height: 94 };
  // Størrelsen midt på skjermen. Luka tegnes i full størrelse (zoom), så den er skarp, og krympes ned til knappen ved start.
  const scale = Math.min(250, width * 0.56, (height * 0.5) / (box.height / box.width)) / box.width;
  const big = { width: box.width * scale, height: box.height * scale };
  Object.assign(flight.style, { left: `${(width - big.width) / 2}px`, top: `${(height - big.height) / 2}px`, width: `${big.width}px`, height: `${big.height}px` });
  Object.assign(cell.style, { width: `${box.width}px`, height: `${box.height}px`, zoom: String(scale) });
  // Luka selv: kopien av knappen fra før den ble trykket på (samme farge, tall og form), ellers en enkel luke med tallet.
  let front: HTMLElement;
  if (copy && rect) {
    front = copy;
    front.querySelectorAll(".door-chain").forEach((node) => node.remove());
    front.classList.remove("lock-attempt");
    front.removeAttribute("aria-label");
    front.removeAttribute("data-day");
    front.setAttribute("aria-hidden", "true");
    front.tabIndex = -1;
  } else {
    front = document.createElement("span");
    front.className = "recipient-door";
    const number = document.createElement("strong");
    number.textContent = String(day);
    front.appendChild(number);
  }
  front.classList.add("luke-front");
  cell.appendChild(front);
  // Innsiden får samme runding som luka (som tegnes forstørret). Uten knappen å fly fra (f.eks. åpnet fra en oversikt)
  // brukes lukas egen runding, ellers ble innsiden spiss når luka åpnet seg.
  const radius = parseFloat(getComputedStyle(source && rect ? source : front).borderRadius) || 13;
  inside.style.borderRadius = `${radius * scale}px`;
  const dx = box.left + box.width / 2 - width / 2, dy = box.top + box.height / 2 - height / 2;
  const animations: Animation[] = [
    // 1) Dras inn til midten og blir stor (med en liten løft-sprett på slutten).
    flight.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${1 / scale})` },
      { transform: "translate(0px, 0px) scale(1.04)", offset: 0.78 },
      { transform: "translate(0px, 0px) scale(1)" },
    ], { duration: 640, easing: EASE_OUT, fill: "forwards" }),
    // 2) Svinger opp, slår litt for langt, fjærer tilbake og legger seg (som en ekte dør på hengsler).
    front.animate([
      { transform: "rotateY(0deg)", easing: "cubic-bezier(0.55, 0, 0.6, 1)" },
      { transform: "rotateY(-8deg)", offset: 0.14, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
      { transform: "rotateY(-122deg)", offset: 0.62, easing: "ease-in-out" },
      { transform: "rotateY(-98deg)", offset: 0.8, easing: "ease-in-out" },
      { transform: "rotateY(-108deg)", offset: 0.92, easing: "ease-out" },
      { transform: "rotateY(-105deg)" },
    ], { duration: 640, delay: 600, fill: "both" }),
    // Innsiden synes først når luka begynner å åpne seg (ellers en kant rundt luka).
    inside.animate([{ opacity: 0, transform: "scale(0.94)" }, { opacity: 1, transform: "scale(1)" }], { duration: 360, delay: 620, easing: EASE_OUT, fill: "both" }),
    // 3) Man dras inn i luka.
    zoom.animate([
      { transform: "scale(1)", opacity: 1 },
      { opacity: 0.6, offset: 0.4 },
      { transform: "scale(2.2)", opacity: 0 },
    ], { duration: 560, delay: 1000, easing: "cubic-bezier(0.6, 0, 0.4, 1)", fill: "both" }),
  ];
  let finished = false, frame = 0;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const finish = () => {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    cancelAnimationFrame(frame);
    animations.forEach((animation) => animation.cancel());
    overlay.remove();
  };
  // Bakgrunnen kommer med en gang og er lik hele veien (samme som vinduets). Den tas bort i det bildet vinduet
  // faktisk er åpent, så det aldri er null eller to bakgrunner.
  const watch = () => {
    if (finished) return;
    if (document.querySelector("dialog.dialog[open]")) {
      shade.style.visibility = "hidden";
      // Resten av overgangen (luka som zoomes inn) tones bort over vinduets bakgrunn, og så er overgangen ferdig.
      animations.push(overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DONE_AT - REVEAL_AT - 60, easing: EASE_OUT, fill: "forwards" }));
      timers.push(setTimeout(() => { finish(); onDone(); }, DONE_AT - REVEAL_AT));
      return;
    }
    frame = requestAnimationFrame(watch);
  };
  timers.push(setTimeout(() => { onReveal(); frame = requestAnimationFrame(watch); }, REVEAL_AT));
  // Sikring: overgangen er alltid borte etter 2,6 s.
  timers.push(setTimeout(() => { if (!finished) { finish(); onDone(); } }, 2600));
  return finish;
}

export function Celebration({ effect }: { effect?: DoorEffect }) {
  if (!effect || effect === "none") return null;
  return <ParticleBurst key={effect} effect={effect} />;
}

type ActiveEffect = Exclude<DoorEffect, "none">;
const particleCounts: Record<ActiveEffect, number> = {
  snow: 150,
  sparkles: 85,
  confetti: 150,
  hearts: 60,
  fireworks: 144,
  glow: 50,
};
const particleSizes: Record<ActiveEffect, [number, number]> = {
  snow: [3, 10],
  sparkles: [15, 36],
  confetti: [5, 12],
  hearts: [15, 36],
  fireworks: [3, 7],
  glow: [28, 76],
};
const colors = ["#d9ae65", "#f4d28c", "#cb82a5", "#71b9ac", "#a293dd", "#e58f73"];
const random = (min: number, max: number) => min + Math.random() * (max - min);

function createParticles(effect: ActiveEffect): CSSProperties[] {
  // Each replay gets fresh positions, speeds and three independent firework bursts.
  const bursts = Array.from({ length: 3 }, () => ({
    x: random(22, 78),
    y: random(23, 65),
    color: colors[Math.floor(random(0, colors.length))],
  }));
  const [minSize, maxSize] = particleSizes[effect];
  return Array.from({ length: particleCounts[effect] }, (_, index) => {
    const burstIndex = Math.floor(index / 48);
    const burst = bursts[burstIndex % bursts.length];
    const angle = random(0, Math.PI * 2);
    const distance = random(70, 240);
    const color = effect === "fireworks"
      ? burst.color
      : effect === "hearts"
        ? ["#c15e87", "#e593af", "#bd78a4"][index % 3]
        : colors[index % colors.length];
    return {
      "--x": `${effect === "fireworks" ? burst.x : random(0, 100)}%`,
      "--y": `${effect === "fireworks" ? burst.y : random(3, 97)}%`,
      "--size": `${random(minSize, maxSize)}px`,
      "--delay": `${effect === "fireworks" ? burstIndex * 0.65 + random(0, 0.12) : random(0, 1.5)}s`,
      "--duration": `${effect === "fireworks" ? random(1.6, 2.4) : random(2.8, 4.6)}s`,
      "--drift": `${random(-150, 150)}px`,
      "--rotation": `${random(-720, 720)}deg`,
      "--burst-x": `${Math.cos(angle) * distance}px`,
      "--burst-y": `${Math.sin(angle) * distance}px`,
      "--particle-color": color,
    } as CSSProperties;
  });
}

function ParticleBurst({ effect }: { effect: ActiveEffect }) {
  const [particles] = useState(() => createParticles(effect));
  return (
    <div className={`celebration effect-${effect}`} aria-hidden="true">
      {particles.map((style, index) => (
        <span key={index} style={style}>
          {effect === "sparkles" && <Icon name="sparkles" size={28} />}
          {effect === "hearts" && <Icon name="heart" size={28} />}
        </span>
      ))}
    </div>
  );
}
