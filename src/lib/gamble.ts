import { GAMBLE_ROUNDS, LUCK_GOLD, SHELL_SWAPS } from "./model.ts";

export type GambleKind = "luck" | "shell";
export type GambleGame = { round: number; status: "playing" | "stopped" | "won" | "lost"; ball: number | null; swaps: [number, number][] | null };
export type GambleOutcome = { win: boolean; at?: number };
export type GambleAction = "state" | "start" | "stop" | "pick" | "shuffle";
/** Hvor gullklumpen havner etter byttene (byttene gjelder plassene, ikke koppene). */
export function shellEnd(ball: number, swaps: readonly (readonly [number, number])[]) {
  let at = ball;
  for (const [a, b] of swaps) at = at === a ? b : at === b ? a : at;
  return at;
}
/** Forhåndsvisning: samme regler som tjeneren, men på denne enheten. */
export function localGamble(block: GambleKind, game: GambleGame | null, action: GambleAction, pick?: number, random = Math.random): { game: GambleGame | null; outcome: GambleOutcome | null } {
  if (action === "state") return { game, outcome: null };
  if (action === "start") return { game: game ?? { round: 0, status: "playing", ball: null, swaps: null }, outcome: null };
  if (!game || game.status !== "playing") throw new Error("Spillet er ferdig.");
  if (action === "stop") return { game: { ...game, status: "stopped", ball: null, swaps: null }, outcome: null };
  if (action === "shuffle") {
    if (game.swaps) return { game, outcome: null };
    const swaps = Array.from({ length: SHELL_SWAPS[game.round] }, () => { const a = Math.floor(random() * 3); return [a, (a + 1 + Math.floor(random() * 2)) % 3] as [number, number]; });
    return { game: { ...game, ball: Math.floor(random() * 3), swaps }, outcome: null };
  }
  let outcome: GambleOutcome;
  if (block === "luck") outcome = { win: random() < LUCK_GOLD[game.round] / 4 };
  else { const at = shellEnd(game.ball ?? 0, game.swaps ?? []); outcome = { win: pick === at, at }; }
  const round = game.round + (outcome.win ? 1 : 0);
  return { game: { round, status: !outcome.win ? "lost" : round >= GAMBLE_ROUNDS ? "won" : "playing", ball: null, swaps: null }, outcome };
}

