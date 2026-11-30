import { whackCounts } from "./model.ts";

export type Pop = { at: number; dur: number; slot: number; elf: boolean };
export function seeded(seed: number) {
  let t = seed >>> 0 || 1;
  return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
/** Når og hvor nissene og alvene dukker opp: samme rekkefølge for samme start (så spillet kan fortsette etter at luka lukkes). */
export function whackSchedule(seed: number, slots: number, limit: number): Pop[] {
  const random = seeded(seed);
  const { santas, elves } = whackCounts(limit);
  const total = santas + elves;
  const kinds = Array.from({ length: total }, (_, index) => index >= santas);
  // De tre første er alltid nisser.
  for (let i = total - 1; i > 3; i--) { const j = 3 + Math.floor(random() * (i - 2)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  // Litt pause etter start, så starter det rolig og går gradvis fortere (tempoet følger spilletiden,
  // så et 10-sekunders spill øker raskere enn et på 30). Mot slutten kommer de litt tettere enn snittet.
  const start = limit <= 10 ? 1.5 : 2, end = limit - 0.3, span = end - start - 1;
  const curve = (p: number) => Math.pow(p, 0.6);
  const [slowDur, fastDur] = limit <= 15 ? [1.1, 0.62] : [1.25, 0.68];
  const busy = new Array<number>(slots).fill(-1);
  const pops: Pop[] = [];
  let last = -1;
  for (let i = 0; i < total; i++) {
    const p = total > 1 ? i / (total - 1) : 0;
    const localGap = span * (curve(Math.min(1, p + 1 / total)) - curve(p));
    // Synlig lenge i starten, kortere mot slutten (de siste litt ekstra korte, opptil 15 %).
    // Med få gaver blir de kortere synlige, så de alltid får plass (aldri to i samme gave samtidig).
    let dur = Math.min((slowDur - (slowDur - fastDur) * p) * (1 - 0.15 * p * p), Math.max(0.42, localGap * slots * 0.8));
    let at = start + span * curve(p) + (random() - 0.5) * localGap * 0.7;
    if (at < start) at = start + random() * 0.2;
    const free = Array.from({ length: slots }, (_, slot) => slot).filter((slot) => busy[slot] < at - 0.15);
    const choices = free.length > 1 ? free.filter((slot) => slot !== last) : free;
    let slot: number;
    if (choices.length) slot = choices[Math.floor(random() * choices.length)];
    else { slot = busy.indexOf(Math.min(...busy)); at = busy[slot] + 0.15; }
    dur = Math.max(0.42, Math.min(dur, end - at));
    busy[slot] = at + dur; last = slot;
    pops.push({ at, dur, slot, elf: kinds[i] });
  }
  return pops;
}

/** Tilfeldige farger på gavene (5 farger), uten like farger ved siden av hverandre eller rett over. */
export function giftColors(seed: number, slots: number, columns: number, colors = 5): number[] {
  const random = seeded(seed * 7 + 3);
  const result: number[] = [];
  for (let slot = 0; slot < slots; slot++) {
    const left = slot % columns ? result[slot - 1] : -1, above = slot >= columns ? result[slot - columns] : -1;
    const options = Array.from({ length: colors }, (_, index) => index).filter((index) => index !== left && index !== above);
    result.push(options[Math.floor(random() * options.length)]);
  }
  return result;
}
