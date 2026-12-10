import { GAMBLE_ROUNDS, LUCK_CARDS, LUCK_GOLD, SHELL_SWAPS } from "./model.ts";
import { diceGroup, higherWins } from "./more-games.ts";

export type GambleKind = "luck" | "shell" | "higher" | "dice";
/** ball: gullklumpen (koppelek) eller kortet som ligger oppe (høyere eller lavere). cards: kortene som er trukket. */
export type GambleGame = { round: number; status: "playing" | "stopped" | "won" | "lost"; ball: number | null; swaps: [number, number][] | null; cards?: number[] | null };
/** at: der gullklumpen lå, kortet som ble trukket eller terningen (1–6). */
export type GambleOutcome = { win: boolean; at?: number };
export type GambleAction = "state" | "start" | "stop" | "pick" | "shuffle";
/** Hvor gullklumpen havner etter byttene (byttene gjelder plassene, ikke koppene). */
export function shellEnd(ball: number, swaps: readonly (readonly [number, number])[]) {
  let at = ball;
  for (const [a, b] of swaps) at = at === a ? b : at === b ? a : at;
  return at;
}
/** Forhåndsvisning: samme regler som tjeneren, men på denne enheten. */
export function localGamble(block: GambleKind, game: GambleGame | null, action: GambleAction, pick?: number, random = Math.random, total = GAMBLE_ROUNDS): { game: GambleGame | null; outcome: GambleOutcome | null } {
  if (action === "state") return { game, outcome: null };
  if (block === "higher" || block === "dice") return localCardsAndDice(block, game, action, pick, random, total);
  // Koppelek: gullklumpens startplass bestemmes når runden er klar (vises før man spiller), byttene når man spiller.
  // Neste runde starter gullklumpen der den lå etter forrige runde.
  const fresh = (round: number, at?: number): GambleGame => ({ round, status: "playing", ball: block === "shell" ? at ?? Math.floor(random() * 3) : null, swaps: null });
  if (action === "start") return { game: game ?? fresh(0), outcome: null };
  if (!game || game.status !== "playing") throw new Error("Spillet er ferdig.");
  if (action === "stop") return { game: { ...game, status: "stopped", ball: null, swaps: null }, outcome: null };
  if (action === "shuffle") {
    if (game.swaps) return { game, outcome: null };
    const swaps = Array.from({ length: SHELL_SWAPS[game.round] }, () => { const a = Math.floor(random() * 3); return [a, (a + 1 + Math.floor(random() * 2)) % 3] as [number, number]; });
    return { game: { ...game, ball: game.ball ?? Math.floor(random() * 3), swaps }, outcome: null };
  }
  let outcome: GambleOutcome;
  // Første runde i Prøv lykken gir alltid gull (samme som tjeneren).
  if (block === "luck") outcome = { win: game.round === 0 || random() < LUCK_GOLD[game.round] / LUCK_CARDS[game.round] };
  else { const at = shellEnd(game.ball ?? 0, game.swaps ?? []); outcome = { win: pick === at, at }; }
  const round = game.round + (outcome.win ? 1 : 0);
  const status = !outcome.win ? "lost" : round >= GAMBLE_ROUNDS ? "won" : "playing";
  return { game: status === "playing" ? fresh(round, outcome.at) : { round, status, ball: null, swaps: null }, outcome };
}


/** Høyere eller lavere og Terningkast på denne enheten (samme regler som tjeneren). */
function localCardsAndDice(block: "higher" | "dice", game: GambleGame | null, action: GambleAction, pick: number | undefined, random: () => number, total: number): { game: GambleGame | null; outcome: GambleOutcome | null } {
  const rounds = block === "dice" ? GAMBLE_ROUNDS : total;
  if (action === "start") {
    if (game) return { game, outcome: null };
    const first = Math.floor(random() * 52);
    return { game: { round: 0, status: "playing", ball: block === "higher" ? first : null, swaps: null, cards: block === "higher" ? [first] : null }, outcome: null };
  }
  if (!game || game.status !== "playing") throw new Error("Spillet er ferdig.");
  if (action === "stop") return { game: { ...game, status: "stopped" }, outcome: null };
  if (action !== "pick") return { game, outcome: null };
  let outcome: GambleOutcome;
  let cards = game.cards ?? [];
  if (block === "higher") {
    const current = game.ball ?? 0, guess = pick === 1 ? 1 : 0;
    const left = Array.from({ length: 52 }, (_, card) => card).filter((card) => !cards.includes(card));
    // Første runde klarer man alltid når det går (samme som tjeneren; ikke «lavere» på ess eller «høyere» på konge).
    const winning = game.round === 0 ? left.filter((card) => higherWins(current, card, guess)) : [];
    const pool = winning.length ? winning : left;
    const next = pool[Math.floor(random() * pool.length)] ?? left[0];
    cards = [...cards, next];
    outcome = { win: higherWins(current, next, guess), at: next };
  } else {
    // Første kast klares alltid (samme som tjeneren): terningen lander på et av de fem andre tallene.
    const roll = game.round === 0 ? ((pick ?? 1) + Math.floor(random() * 5)) % 6 + 1 : 1 + Math.floor(random() * 6);
    outcome = { win: !diceGroup(game.round, pick ?? 1).includes(roll), at: roll };
  }
  const round = game.round + (outcome.win ? 1 : 0);
  const status = !outcome.win ? "lost" : round >= rounds ? "won" : "playing";
  return { game: { round, status, ball: block === "higher" && outcome.win ? outcome.at! : null, swaps: null, cards: block === "higher" ? cards : null }, outcome };
}
