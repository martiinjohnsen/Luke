/**
 * Poengsystemet (samme regler som luke_scores på tjeneren).
 *
 * Hver konkurranse har maks poeng (0–100, standard 100) og minuspoeng ved feil
 * eller ikke fullført (0–100, standard 0). Ytelsen P (0–1):
 *   quiz: andel riktige
 *   på tid: andel riktige × (0,2 + 0,8 × fart); de første 10 % av fristen er gratis (quiz: i tillegg opptil 3 s lesetid, høyst 15 % av fristen),
 *   deretter fart = (1+cos(π·x'^1,1))/2 med x' = (t/T − 0,1)/0,9
 * Er flere ferdige, justeres scoren med plasseringen: ×(1 + 0,1·(2r − 1)), dvs. ±10 %.
 * Poeng = maks × blanding − minus × andel feil (avrundet).
 * I forhåndsvisning og lokale kalendere er man alltid alene, så bare ytelsen teller.
 */
import {
  blockDoor,
  blockQuestionOffset,
  isQuestionComplete,
  isQuizResponseCorrect,
  questionsForDoor,
  validQuizResponse,
  type AdventCalendar,
  type Door,
  type DoorBlockId,
  type EntryBlock,
  type QuizQuestion,
  whackCounts,
} from "./model.ts";
import { questionKey, type QuizProgress } from "./quiz-progress.ts";

export const DEFAULT_MAX_SCORE = 100;
export type Scoring = { max: number; minus: number };
export type BlockScore = { points: number; done: boolean; failed?: boolean; seconds?: number | null; provisional?: boolean };
/** Poeng for alle konkurranser i én luke, med blokk-ID som nøkkel («quiz», «quiz:2», «memory» …). */
export type DayScores = Record<string, BlockScore>;

const clampScore = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100 ? value : fallback;

/** Innstillingene for en quizblokk ligger på hvert spørsmål (samme verdi); det første gjelder. */
export function quizScoring(questions: readonly QuizQuestion[]): Scoring {
  return { max: clampScore(questions[0]?.maxScore, DEFAULT_MAX_SCORE), minus: clampScore(questions[0]?.minusScore, 0) };
}
export function withScoring(questions: QuizQuestion[], scoring: Partial<Scoring>): QuizQuestion[] {
  return questions.map((question) => {
    const rest = { ...question };
    // Gamle innstillinger per spørsmål gjelder ikke lenger.
    delete rest.points; delete rest.penalty; delete rest.partialCredit; delete rest.exactOrder;
    const max = scoring.max ?? question.maxScore, minus = scoring.minus ?? question.minusScore;
    return { ...rest, ...(max !== undefined ? { maxScore: max } : {}), ...(minus !== undefined ? { minusScore: minus } : {}) };
  });
}
export function entryScoring(door: Door, block: EntryBlock): Scoring {
  const settings = door[block] as { maxScore?: number; minusScore?: number } | undefined;
  return { max: clampScore(settings?.maxScore, DEFAULT_MAX_SCORE), minus: hasMinus(block) ? clampScore(settings?.minusScore, 0) : 0 };
}
/** Kan man få minuspoeng i denne konkurransen? (Ikke i «Velg et tall», «Dagens utfordring» og «Poengsamling».) */
export function hasMinus(block: string) { return !["number", "challenge", "collect", "steal", "either", "luck", "shell", "rps", "tower", "punch", "ring", "rhythm", "bid", "middle", "sleigh", "higher", "dice", "snowball", "duel", "store", "load"].includes(block); }
/** Enten eller: færrest valgte gir alt, flest gir 0, likt gir halvparten. */
export function eitherPoints(max: number, counts: { a: number; b: number }, mine: "a" | "b") {
  const own = counts[mine], other = counts[mine === "a" ? "b" : "a"];
  return own === other ? Math.round(max / 2) : own < other ? max : 0;
}
/** Del eller stjel: del + del = halvparten hver, stjel + del = alt, ellers 0. */
export type RpsChoice = "rock" | "paper" | "scissors";
/** Stein, saks, papir: seier gir hele potten, uavgjort (eller ingen motstander) halvparten, tap 0. Samme som tjeneren. */
export function rpsPoints(max: number, mine: RpsChoice, other: RpsChoice | null) {
  if (other === null || other === mine) return Math.round(max / 2);
  return (mine === "rock" && other === "scissors") || (mine === "scissors" && other === "paper") || (mine === "paper" && other === "rock") ? max : 0;
}
/** Del eller stjel. «Gjett stjel»: riktig gjetning gir en tredjedel av potten; den som deler mot en gjetning, får halvparten. Samme som tjeneren. */
export type StealChoice = "share" | "steal" | "guess";
export function stealPoints(max: number, mine: StealChoice, other: StealChoice) {
  if (mine === "share") return other === "steal" ? 0 : Math.round(max / 2);
  if (mine === "steal") return other === "share" ? max : 0;
  return other === "steal" ? Math.round(max / 3) : 0;
}
/** Reaksjonstid: grensene følger antall figurer. Én figur: 170 ms gir full fart, 750 ms gir bunnen (1/4).
 *  Hver ekstra figur gir 18,7 ms mer til full fart og 50 ms mer til bunnen (16 figurer: 450 ms og 1,5 s). Samme som tjeneren. */
export function reactionPerformance(ms: number, count = 1) {
  const n = Math.max(1, count), fast = 0.17 + (n - 1) * 0.28 / 15, slow = 0.75 + (n - 1) * 0.05;
  return 0.25 + 0.75 * Math.min(1, Math.max(0, (slow - ms / 1000) / (slow - fast)));
}
/** Poengsamling: boksens verdi (skalert til maks) hvis man er alene om boksen, ellers 0. */
export function collectPoints(scoring: Scoring, boxes: Record<string, number>, box: number) {
  return (boxes[String(box)] ?? 0) === 1 ? Math.round(scoring.max * box / 100) : 0;
}

/** Treff nissen: andelen av nissene som ble truffet gir andelen av maks; hver alv gir minuspoengene (0–10 per alv). Samme som tjeneren. */
export function whackPoints(scoring: Scoring, hits: number, elves: number, limit: number) {
  const { santas, elves: total } = whackCounts(limit);
  return Math.round(scoring.max * Math.min(santas, Math.max(0, hits)) / santas - Math.min(10, scoring.minus) * Math.min(total, Math.max(0, elves)));
}
/** Fart 0–1: 1 ved 0 sekunder, 0 ved fristen. */
export function speedShare(seconds: number, limit: number): number {
  const x = Math.min(1, Math.max(0, limit > 0 ? seconds / limit : 1));
  // De første 10 % av fristen koster ingenting.
  const rest = Math.max(0, (x - 0.1) / 0.9);
  return (1 + Math.cos(Math.PI * Math.pow(rest, 1.1))) / 2;
}
export function timedPerformance(seconds: number, limit: number) { return 0.25 + 0.75 * speedShare(seconds, limit); }
/** Quiz og setnings-/ordgåte på tid: man trenger tid til å lese og svare, så de første sekundene (opptil 3, høyst 15 % av fristen) er gratis. Samme som tjeneren. */
export function quizGrace(limit: number) { return Math.min(3, 0.15 * limit); }
/** Quiz: riktig svar gir alltid minst halvparten; resten faller rett med tiden (samme som tjeneren). */
export function quizTimedPerformance(seconds: number, limit: number) { const grace = quizGrace(limit); return 0.5 + 0.5 * Math.max(0, 1 - Math.max(0, seconds - grace) / Math.max(1e-9, limit - grace)); }
/** Poeng ut fra ytelse, andel feil og (når flere er ferdige) plassering r (1 = best). */
export function competitionPoints(scoring: Scoring, performance: number, failShare: number, rank: number | null = null): number {
  if (performance <= 0) return Math.round(-scoring.minus * failShare);
  // Plasseringen endrer egen score med høyst ±10 %, aldri over maks og aldri under bunnen på 20 %.
  const blend = rank === null ? performance : Math.max(Math.min(performance, 0.25), Math.min(1, performance * (1 + 0.1 * (2 * rank - 1))));
  return Math.round(scoring.max * blend - scoring.minus * failShare);
}
/** «Velg et tall»: 100 minus andelen som valgte samme tall; har alle valgt likt, deles 100 på antallet. Skaleres til maks. */
export function numberShare(numbers: Record<string, number>, mine: number): number {
  const total = Object.values(numbers).reduce((sum, value) => sum + value, 0);
  const same = numbers[String(mine)] ?? 0;
  if (!total || !same) return 0;
  return same === total ? 100 / same : 100 - same / total * 100;
}

/** Quizblokkene i en luke med spørsmålene sine (samme rekkefølge og nummerering som tjeneren). */
export function quizBlocks(door: Door, calendar?: AdventCalendar) {
  return (["quiz", "quiz:2", "quiz:3"] as const).map((id) => {
    const source = id === "quiz" ? { ...door, extra: undefined } : door.extra?.[id];
    const questions = source ? questionsForDoor(source, calendar).filter(isQuestionComplete) : [];
    const offset = blockQuestionOffset(door, id, calendar);
    return { id: id as DoorBlockId, questions, items: questions.map((question, index) => ({ index: offset + index, question })) };
  }).filter((block) => block.questions.length > 0);
}

type Item = { index: number; question: QuizQuestion };
/** Poeng for én quizblokk der man er alene (forhåndsvisning/lokalt). startedAt: når tidsquizen ble startet (ms). */
export function localQuizScore(day: number, items: readonly Item[], answers: QuizProgress, startedAt: number | null, now = Date.now()): BlockScore {
  const scoring = quizScoring(items.map((item) => item.question));
  const limit = items.find(({ question }) => question.timeLimit)?.question.timeLimit;
  const attempts = items.map(({ index, question }) => ({ question, attempt: answers[questionKey(day, index, question)] }));
  const answered = attempts.filter(({ question, attempt }) => attempt && validQuizResponse(question, attempt));
  const correct = answered.filter(({ question, attempt }) => isQuizResponseCorrect(question, attempt!)).length;
  const all = answered.length >= items.length;
  const timedOut = !!limit && startedAt !== null && now > startedAt + (limit + 1) * 1000;
  const done = all || timedOut;
  if (!done) return { points: 0, done: false };
  const times = answered.map(({ attempt }) => attempt!.result?.seconds ?? attempt!.seconds).filter((value): value is number => typeof value === "number");
  const seconds = limit ? (all && times.length ? Math.min(limit, Math.max(...times)) : limit) : null;
  const share = correct / items.length;
  const performance = correct === 0 ? 0 : limit ? share * quizTimedPerformance(seconds ?? limit, limit) : share;
  // Tiden teller bare når alt er riktig (ellers ingen «raskeste oppgave»).
  return { points: competitionPoints(scoring, performance, 1 - share), done: true, failed: performance === 0, seconds: limit && all && correct === items.length ? seconds : null };
}

/** Rammer for poengboksen før start: maks poeng og eventuelle minuspoeng. */
export function scoreLabel(scoring: Scoring, withMinus: boolean): { max: string; minus: string | null } {
  return { max: `Opptil ${scoring.max} poeng`, minus: withMinus && scoring.minus > 0 ? `−${scoring.minus} ved feil` : null };
}

/** Dagens utfordring: poengene en plassering gir (1. plass maks, sist 10 %, større sprang i toppen). Samme som på tjeneren. */
export function challengeRankPoints(max: number, rank: number, ranked: number): number {
  if (ranked <= 1) return max;
  return Math.round(max * (0.1 + 0.9 * Math.pow((ranked - rank) / (ranked - 1), 1.5)));
}

/** Tårn og slå nissen: andel av det beste resultatet (den beste får maks). Trykk og rytme: andel av det som var mulig. Samme som tjeneren. */
export function relativePoints(max: number, count: number, best: number) { return Math.round(max * Math.min(1, count / Math.max(1, best))); }
