/*
 * Fire nye spill mot en annen deltaker (11. des. 2026), samme oppskrift som Stein, saks, papir og Del eller stjel:
 * man trekkes mot en motstander, gjør ett skjult trekk, og resultatet kommer når begge har valgt eller dagen er over
 * (valgte ikke motstanderen, møter man en annen som har valgt). Uten motstander: halve potten.
 *
 *  - Snøballkrig (snowball): legg ut skjold på ditt felt og kast snøballer på motstanderens. Poeng etter andelen treff.
 *  - Kortduell (duel): begge får de samme kortene og legger dem i en rekkefølge. Høyere kort vinner, likt er tap for begge.
 *  - Nissens lager (store): ta en andel av lageret. Tar dere til sammen mer enn alt, får ingen noe.
 *  - Sledelasten (load): legg vekter (1–10 kg) i sleden. Vekter begge valgte, teller ikke. Tyngst slede tar potten.
 *
 * Trekket lagres som tekst i innsendingen (value.choice), så tjeneren kan bruke samme parring som Stein, saks, papir.
 * Poengene regnes likt her og i databasen (202612110001_duels.sql).
 */
import { seedOf, seededRandom } from "./more-games.ts";

export const DUEL_BLOCKS = ["snowball", "duel", "store", "load"] as const;
export type DuelBlock = (typeof DUEL_BLOCKS)[number];
export const isDuelBlock = (value: string): value is DuelBlock => (DUEL_BLOCKS as readonly string[]).includes(value);
const half = (max: number) => Math.round(max / 2);
const list = (text: string) => text === "" ? [] : text.split(".").map(Number);

/* ---------------- Snøballkrig ---------------- */
export const SNOWBALL_SIZES = [3, 4, 5] as const;
export type SnowballSize = (typeof SNOWBALL_SIZES)[number];
/** Skjold og snøballer hver: rett under halvparten av feltene (3 × 3: 4, 4 × 4: 7, 5 × 5: 12). */
/** Antall skjold og snøballer hver: to under halvparten av rutene (3 × 3: 3, 4 × 4: 6, 5 × 5: 11). */
export const snowballCount = (size: number) => Math.floor((size * size - 1) / 2) - 1;
export const snowballSize = (value: unknown): SnowballSize => (SNOWBALL_SIZES as readonly number[]).includes(Number(value)) ? Number(value) as SnowballSize : 3;
export type SnowballMove = { shields: number[]; balls: number[] };
export const encodeSnowball = (move: SnowballMove) => `${[...move.shields].sort((a, b) => a - b).join(".")};${[...move.balls].sort((a, b) => a - b).join(".")}`;
export function decodeSnowball(text: string | null | undefined): SnowballMove | null {
  const match = /^([0-9.]*);([0-9.]*)$/.exec(text ?? "");
  return match ? { shields: list(match[1]), balls: list(match[2]) } : null;
}
export function validSnowball(move: SnowballMove, size: number) {
  const count = snowballCount(size), ok = (cells: number[]) => cells.length === count && new Set(cells).size === count && cells.every((cell) => Number.isInteger(cell) && cell >= 0 && cell < size * size);
  return ok(move.shields) && ok(move.balls);
}
/** Snøballene som traff (ikke stoppet av et skjold). */
export const snowballHits = (mine: SnowballMove, other: SnowballMove) => mine.balls.filter((cell) => !other.shields.includes(cell));
export function snowballPoints(max: number, mine: SnowballMove, other: SnowballMove | null) {
  if (!other) return half(max);
  return Math.round(max * snowballHits(mine, other).length / Math.max(1, mine.balls.length));
}

/* ---------------- Kortduell ---------------- */
export const DUEL_CARD_COUNTS = [3, 4, 5, 6] as const;
export const duelCardCount = (value: unknown) => (DUEL_CARD_COUNTS as readonly number[]).includes(Number(value)) ? Number(value) : 5;
/** Kortene den dagen (lavest først): forskjellige verdier fra 2 til konge, med tilfeldig sort. Like for alle i kalenderen. */
/** Kortene i Kortduell: like for alle i kalenderen, spredt fra 2 til ess (ess er høyest).
 *  Verdiene 2–14 deles i like store bolker, og det trekkes ett kort fra hver, så man får både lave og høye kort. */
export function duelCards(calendarId: string, day: number, count: number): number[] {
  const random = seededRandom(seedOf(calendarId, day, "duel-spread"));
  const values: number[] = [];
  for (let band = 0; band < count; band++) {
    const from = 2 + Math.round(band * 13 / count), to = 1 + Math.round((band + 1) * 13 / count);
    values.push(from + Math.floor(random() * (to - from + 1)));
  }
  // Ess (14) er kort 0 i bunken (A); de andre har kortnummer verdi − 1.
  return values.map((value) => Math.floor(random() * 4) * 13 + (value === 14 ? 0 : value - 1));
}
/** Verdien til et kort i Kortduell (2–14, ess høyest). */
export const duelValue = (card: number) => (card % 13 === 0 ? 14 : (card % 13) + 1);
/** Rekkefølgen er plassene til kortene (0 = laveste kort) fra venstre mot høyre. */
export const encodeDuel = (order: number[]) => order.join(".");
export function decodeDuel(text: string | null | undefined): number[] | null {
  return /^[0-9]+(\.[0-9]+)*$/.test(text ?? "") ? list(text!) : null;
}
export const validDuel = (order: number[], count: number) => order.length === count && [...order].sort((a, b) => a - b).every((value, index) => value === index);
/** Stikkene du vant (likt er tap for begge). */
export const duelWins = (mine: number[], other: number[]) => mine.filter((card, index) => other[index] !== undefined && card > other[index]).length;
export function duelPoints(max: number, mine: number[], other: number[] | null) {
  if (!other) return half(max);
  return Math.round(max * duelWins(mine, other) / Math.max(1, mine.length));
}

/* ---------------- Nissens lager ---------------- */
export const decodeStore = (text: string | null | undefined) => /^([0-9]|[1-9][0-9]|100)$/.test(text ?? "") ? Number(text) : null;
/** Andelen du tar. Til sammen over 100 %: ingen får noe. Uten motstander: høyst halvparten. */
export function storePoints(max: number, mine: number, other: number | null) {
  if (other === null) return Math.round(max * Math.min(mine, 50) / 100);
  return mine + other > 100 ? 0 : Math.round(max * mine / 100);
}

/* ---------------- Sledelasten ---------------- */
export const LOAD_COUNTS = [3, 4, 5] as const;
export const loadCount = (value: unknown) => (LOAD_COUNTS as readonly number[]).includes(Number(value)) ? Number(value) : 4;
export const LOAD_WEIGHTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export const encodeLoad = (weights: number[]) => [...weights].sort((a, b) => a - b).join(".");
export function decodeLoad(text: string | null | undefined): number[] | null {
  return /^[0-9]+(\.[0-9]+)*$/.test(text ?? "") ? list(text!) : null;
}
export const validLoad = (weights: number[], count: number) => weights.length === count && new Set(weights).size === count && weights.every((weight) => Number.isInteger(weight) && weight >= 1 && weight <= 10);
/** Vekten som teller: vekter begge valgte, faller av. */
export const loadTotal = (mine: number[], other: number[]) => mine.filter((weight) => !other.includes(weight)).reduce((sum, weight) => sum + weight, 0);
export function loadPoints(max: number, mine: number[], other: number[] | null) {
  if (!other) return half(max);
  const a = loadTotal(mine, other), b = loadTotal(other, mine);
  return a > b ? max : a === b ? half(max) : 0;
}

/** Poengene for et trekk mot motstanderens trekk (null: ingen motstander). */
export function duelBlockPoints(block: DuelBlock, max: number, mine: string, other: string | null) {
  switch (block) {
    case "snowball": { const a = decodeSnowball(mine); return a ? snowballPoints(max, a, other === null ? null : decodeSnowball(other) ?? { shields: [], balls: [] }) : 0; }
    case "duel": { const a = decodeDuel(mine); return a ? duelPoints(max, a, other === null ? null : decodeDuel(other) ?? []) : 0; }
    case "store": { const a = decodeStore(mine); return a === null ? 0 : storePoints(max, a, other === null ? null : decodeStore(other) ?? 0); }
    case "load": { const a = decodeLoad(mine); return a ? loadPoints(max, a, other === null ? null : decodeLoad(other) ?? []) : 0; }
  }
}

/** Fornavnet til motstanderen – motspillene skriver alltid fornavnet, aldri «motstanderen», når navnet er kjent. */
export const firstNameOf = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0] || null;
