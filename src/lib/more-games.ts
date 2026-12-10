/*
 * Koble gavene, Gavestabling, Nissesleden, Høyere eller lavere og Terningkast (9. des. 2026): reglene som ikke er tegning.
 * Brettene i Koble gavene og Gavestabling lages fra et frø (samme brett for alle den dagen) og kan alltid løses.
 */

/** Fast tilfeldighet fra et frø (mulberry32). */
export function seededRandom(seed: number) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Et tall fra tekst (kalender, luke og spill), så alle får samme brett samme dag. */
export function seedOf(...parts: (string | number)[]) {
  let hash = 2166136261;
  for (const char of parts.join(":")) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  return Math.imul(hash ^ (hash >>> 15), 2246822507) >>> 0;
}

/* ---------------- Koble gavene ---------------- */
export const CONNECT_SIZES = [5, 6, 7, 8, 9, 10] as const;
export const CONNECT_MIN_PAIRS = 3;
/** Flest gavepar på et brett (hver vei må ha minst tre ruter, og fargene må være lette å skille). */
export function connectMaxPairs(size: number) { return Math.min(12, size + 2); }
/** Standard antall par: litt under det største. */
export function connectDefaultPairs(size: number) { return Math.max(CONNECT_MIN_PAIRS, Math.min(connectMaxPairs(size), size)); }
/** Gavefargene (lette å skille fra hverandre, også i mørk modus). */
export const CONNECT_COLORS = ["#d64550", "#3f8f5f", "#4a78c2", "#e0a83a", "#9a5bbf", "#e07a3a", "#2fa3a8", "#d65c9b", "#7d5a3c", "#8fb83a", "#5a5fd6", "#a3a3a3"] as const;
export type ConnectPuzzle = { size: number; ends: [number, number][]; solution: number[][] };
/**
 * Lager et brett: én vei gjennom alle rutene (stokket med «backbite»), delt i like mange biter som gavepar.
 * Endene av hver bit er gavene, så brettet kan alltid løses (bitene er en løsning der alle ruter er brukt).
 * Vanskelig (10. des. 2026): mange kandidater lages, og den der selv de korteste veiene mellom gavene må dekke flest
 * ruter velges (summen av korteste vei per par, med de andre gavene som hinder). Da må nesten hele brettet fylles,
 * og man kan ikke ta snarveier over tomme ruter.
 */
export function connectPuzzle(size: number, pairs: number, seed: number): ConnectPuzzle {
  const random = seededRandom(seed);
  const n = size * size;
  const count = Math.max(CONNECT_MIN_PAIRS, Math.min(connectMaxPairs(size), Math.floor(n / 3), pairs));
  let best: ConnectPuzzle | null = null, bestScore = -Infinity;
  for (let walk = 0; walk < 8; walk++) {
    const path = hamiltonPath(size, random);
    for (let cut = 0; cut < 14; cut++) {
      const puzzle = cutPath(size, path, count, random);
      const score = connectForced(puzzle);
      if (score > bestScore) { best = puzzle; bestScore = score; }
    }
  }
  return best!;
}
const gridNeighbors = (size: number, cell: number) => {
  const row = Math.floor(cell / size), col = cell % size, list: number[] = [];
  if (row > 0) list.push(cell - size); if (row < size - 1) list.push(cell + size);
  if (col > 0) list.push(cell - 1); if (col < size - 1) list.push(cell + 1);
  return list;
};
/** En vei gjennom alle rutene: slangevei rad for rad, stokket med mange «backbite»-steg. */
function hamiltonPath(size: number, random: () => number): number[] {
  const n = size * size;
  let path: number[] = [];
  for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) path.push(row * size + (row % 2 ? size - 1 - col : col));
  const index = new Array<number>(n);
  path.forEach((cell, at) => { index[cell] = at; });
  for (let step = 0; step < n * 40; step++) {
    if (random() < 0.5) { path.reverse(); path.forEach((cell, at) => { index[cell] = at; }); }
    const head = path[0], options = gridNeighbors(size, head).filter((cell) => index[cell] > 1);
    if (!options.length) continue;
    const at = index[options[Math.floor(random() * options.length)]];
    // Hodet kobles til naboen; biten foran snus, så det nye hodet blir ruta rett før naboen.
    path = [...path.slice(0, at).reverse(), ...path.slice(at)];
    for (let i = 0; i < at; i++) index[path[i]] = i;
  }
  return path;
}
/** Deler veien i biter (minst 3 ruter hver, resten fordelt tilfeldig, men ikke for ujevnt) med tilfeldige farger. */
function cutPath(size: number, path: number[], count: number, random: () => number): ConnectPuzzle {
  const n = path.length;
  const lengths = Array.from({ length: count }, () => 3);
  const weights = lengths.map(() => 0.4 + random());
  const extra = n - 3 * count, total = weights.reduce((sum, value) => sum + value, 0);
  let left = extra;
  weights.forEach((weight, i) => { const add = Math.floor(extra * weight / total); lengths[i] += add; left -= add; });
  for (let i = 0; left > 0; i = (i + 1) % count, left--) lengths[i] += 1;
  const solution: number[][] = [];
  let at = 0;
  for (const length of lengths) { solution.push(path.slice(at, at + length)); at += length; }
  for (let i = solution.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [solution[i], solution[j]] = [solution[j], solution[i]]; }
  return { size, ends: solution.map((part) => [part[0], part[part.length - 1]]), solution };
}
/**
 * Hvor mye av brettet veiene minst må dekke (0–1): summen av korteste vei for hvert par, der de andre gavene er hinder.
 * Høyt = man kan ikke ta snarveier, nesten alle rutene må brukes. Gaver rett ved siden av hverandre trekker mye ned.
 */
export function connectForced(puzzle: Pick<ConnectPuzzle, "size" | "ends">): number {
  const { size, ends } = puzzle, n = size * size;
  const blocked = new Set(ends.flat());
  let covered = 0, touching = 0;
  for (const [a, b] of ends) {
    const distance = new Int32Array(n).fill(-1);
    distance[a] = 0;
    const queue = [a];
    for (let head = 0; head < queue.length && distance[b] < 0; head++) {
      const cell = queue[head];
      for (const next of gridNeighbors(size, cell)) {
        if (distance[next] >= 0 || (blocked.has(next) && next !== b)) continue;
        distance[next] = distance[cell] + 1;
        queue.push(next);
      }
    }
    const length = distance[b] < 0 ? n : distance[b] + 1;
    if (length <= 2) touching++;
    covered += length;
  }
  return Math.min(1, covered / n) - touching * 0.2;
}
/** Er alle gavene koblet (hver vei går fra den ene gaven til den andre i samme farge)? */
export function connectSolved(puzzle: Pick<ConnectPuzzle, "ends">, paths: readonly (readonly number[])[]) {
  return puzzle.ends.every(([a, b], color) => {
    const path = paths[color] ?? [];
    return path.length >= 2 && ((path[0] === a && path[path.length - 1] === b) || (path[0] === b && path[path.length - 1] === a));
  });
}

/* ---------------- Gavestabling ---------------- */
export const STACK_COUNTS = [3, 4, 5, 6] as const;
/** Høyden på stablene følger antallet farger (3 farger: 3 høye, 6 farger: 6 høye). */
export function stackHeight(colors: number) { return Math.max(3, Math.min(6, colors)); }
/** To tomme stabler i tillegg til de med gaver. */
export const STACK_EMPTY = 2;
export type Stacks = number[][];
export function stackSolved(stacks: Stacks, height: number) {
  return stacks.every((stack) => stack.length === 0 || (stack.length === height && stack.every((gift) => gift === stack[0])));
}
/** Kan gaven øverst i «from» flyttes til «to»? (Bare oppå samme farge eller i en tom stabel, og aldri over toppen.) */
export function stackCanMove(stacks: Stacks, from: number, to: number, height: number) {
  if (from === to) return false;
  const source = stacks[from], target = stacks[to];
  if (!source?.length || !target || target.length >= height) return false;
  return target.length === 0 || target[target.length - 1] === source[source.length - 1];
}
/** Finnes det en løsning? Dybde-først med husking av stillinger (fargene er like, så rekkefølgen på stablene spiller ingen rolle). */
export function stackSolvable(start: Stacks, height: number, budget = 80000) {
  const seen = new Set<string>();
  const key = (stacks: Stacks) => stacks.map((stack) => stack.join(",")).sort().join("|");
  const todo: Stacks[] = [start];
  while (todo.length && seen.size < budget) {
    const stacks = todo.pop()!;
    const id = key(stacks);
    if (seen.has(id)) continue;
    seen.add(id);
    if (stackSolved(stacks, height)) return true;
    const moves: [number, number, number][] = [];
    stacks.forEach((source, from) => {
      if (!source.length) return;
      const top = source[source.length - 1];
      const pure = source.every((gift) => gift === top);
      stacks.forEach((target, to) => {
        if (!stackCanMove(stacks, from, to, height)) return;
        if (pure && target.length === 0) return; // Å flytte en ensfarget stabel til en tom stabel hjelper aldri.
        moves.push([from, to, target.length ? 2 : 0]);
      });
    });
    // Best først (oppå samme farge), så de prøves sist inn / først ut.
    moves.sort((a, b) => a[2] - b[2]);
    for (const [from, to] of moves) {
      const next = stacks.map((stack) => [...stack]);
      next[to].push(next[from].pop()!);
      todo.push(next);
    }
  }
  return false;
}
/** Brettet: gavene stokket i stablene (og to tomme), alltid mulig å løse og aldri nesten ferdig. */
export function stackPuzzle(colors: number, seed: number): Stacks {
  const height = stackHeight(colors);
  for (let attempt = 0; attempt < 60; attempt++) {
    const random = seededRandom(seed + attempt * 7919);
    const gifts = Array.from({ length: colors * height }, (_, i) => i % colors);
    for (let i = gifts.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [gifts[i], gifts[j]] = [gifts[j], gifts[i]]; }
    const stacks: Stacks = Array.from({ length: colors }, (_, i) => gifts.slice(i * height, (i + 1) * height));
    for (let i = 0; i < STACK_EMPTY; i++) stacks.push([]);
    // Ingen stabel skal være ferdig (eller nesten: alle unntatt én like) fra start.
    const easy = stacks.some((stack) => stack.length && stack.filter((gift) => gift === stack[0]).length >= height - 1);
    if (easy && attempt < 59) continue;
    if (stackSolvable(stacks, height)) return stacks;
  }
  // Nødløsning (skjer i praksis aldri): bytt to og to gaver fra ferdig sortert, det kan alltid løses med de tomme stablene.
  const stacks: Stacks = Array.from({ length: colors }, (_, i) => Array.from({ length: height }, () => i));
  for (let i = 0; i + 1 < colors; i += 2) { const a = stacks[i].pop()!, b = stacks[i + 1].pop()!; stacks[i].push(b); stacks[i + 1].push(a); }
  for (let i = 0; i < STACK_EMPTY; i++) stacks.push([]);
  return stacks;
}

/* ---------------- Nissesleden ---------------- */
/** Ruter på brettet (bredde og høyde). */
export const SLEIGH_SIZE = 13;
/** Fart i ruter per sekund: litt raskere for hver gave (bittelitt), opp til en grense. */
export function sleighSpeed(gifts: number) { return Math.min(9.5, 5.2 * Math.pow(1.018, gifts)); }

/* ---------------- Høyere eller lavere ---------------- */
export const HIGHER_ROUNDS = { min: 3, max: 20, standard: 10 } as const;
/** Kortet 0–51: verdi 1 (ess) til 13 (konge) og sort (♠ ♥ ♦ ♣). */
export const cardRank = (card: number) => (card % 13) + 1;
export const cardSuit = (card: number) => Math.floor(card / 13) % 4;
export const CARD_SUITS = ["♠", "♥", "♦", "♣"] as const;
export const cardLabel = (card: number) => ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"][cardRank(card) - 1];
export const cardRed = (card: number) => cardSuit(card) === 1 || cardSuit(card) === 2;
/** Riktig gjetning? Likt teller som riktig. pick 1 = høyere, 0 = lavere. */
export function higherWins(current: number, next: number, pick: number) {
  return pick === 1 ? cardRank(next) >= cardRank(current) : cardRank(next) <= cardRank(current);
}
/** Poeng etter et antall klarte runder: like mye per runde (samme som tjeneren). */
export function higherPoints(max: number, rounds: number, total: number) {
  const all = Math.max(1, total);
  return Math.round(max * Math.max(0, Math.min(all, rounds)) / all);
}

/* ---------------- Terningkast ---------------- */
/** Hva man kan gjette i hver runde: ett tall (to runder), par (én runde), så halvdeler (to runder). */
export const DICE_KINDS = ["single", "single", "pair", "half", "half"] as const;
export type DiceKind = (typeof DICE_KINDS)[number];
/** Tallene som utgjør et valg i en runde (valget er ett tall 1–6, par 0–2 eller halvdel 0–1). */
export function diceGroup(round: number, pick: number): number[] {
  const kind = DICE_KINDS[Math.max(0, Math.min(DICE_KINDS.length - 1, round))];
  if (kind === "single") return [pick];
  if (kind === "pair") return [pick * 2 + 1, pick * 2 + 2];
  return pick === 0 ? [1, 2, 3] : [4, 5, 6];
}
export function diceOptions(round: number): number[] {
  const kind = DICE_KINDS[Math.max(0, Math.min(DICE_KINDS.length - 1, round))];
  return kind === "single" ? [1, 2, 3, 4, 5, 6] : kind === "pair" ? [0, 1, 2] : [0, 1];
}
export function diceOptionLabel(round: number, pick: number) {
  const group = diceGroup(round, pick);
  return group.length === 1 ? `${group[0]}` : `${group[0]}–${group[group.length - 1]}`;
}
