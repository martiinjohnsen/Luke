import { isImageSource, isAudioSource } from "./media-reference.ts";
import { CONNECT_MIN_PAIRS, CONNECT_SIZES, HIGHER_ROUNDS, SLEIGH_SIZES, STACK_COUNTS, connectMaxPairs } from "./more-games.ts";
import { DUEL_CARD_COUNTS, LOAD_COUNTS, SNOWBALL_SIZES } from "./duels.ts";
export const THEMES = [
  "mulled",
  "berry",
  "rose",
  "peach",
  "gingerbread",
  "cocoa",
  "champagne",
  "sage",
  "forest",
  "aurora",
  "ice",
  "night",
  "lavender",
  "advent",
  "graphite",
] as const;
export type Theme = (typeof THEMES)[number];
export type DoorKind =
  | "message"
  | "image"
  | "quiz"
  | "video"
  | "activity"
  | "giftcard";
export const DOOR_EFFECTS = [
  "none",
  "snow",
  "sparkles",
  "confetti",
  "hearts",
  "fireworks",
  "glow",
] as const;
export type DoorEffect = (typeof DOOR_EFFECTS)[number];
export interface SceneSettings {
  house: "classic" | "cabin" | "townhouse" | "park" | "forest" | "village" | "church" | "gingerbread" | "igloo" | "gingerbreadVillage" | "market" | "mountain";
  sky: "stars" | "moon" | "clear" | "fullmoon" | "cloudy" | "milkyway" | "aurora" | "dusk";
  snowman: boolean;
  reindeer: boolean;
  trees: boolean;
  lights: boolean;
  snowfall: boolean;
  wind?: boolean;
  twinkle?: boolean;
  santa?: boolean;
  sleigh?: boolean;
  skis?: boolean;
  christmasTree?: boolean;
  lanterns?: boolean;
  storm?: boolean;
  shootingStars?: boolean;
  fireworks?: boolean;
  presents?: boolean;
  angels?: boolean;
  fox?: boolean;
  penguin?: boolean;
  gingerbreadMan?: boolean;
  crystals?: boolean;
}
export const DEFAULT_SCENE: SceneSettings = {
  house: "classic",
  sky: "stars",
  snowman: false,
  reindeer: false,
  trees: true,
  lights: true,
  snowfall: false,
  wind: false,
  twinkle: false,
};
export interface GiftCard {
  merchant: string;
  amount: number;
  currency: "NOK";
  code: string;
  url: string;
  expiresOn: string;
}
export interface QuizQuestion {
  remote?: { key: string; multiple: boolean };
  /** "order": alternativene skrives i riktig rekkefølge og stokkes for mottakeren. */
  type?: "choice" | "text" | "order";
  correctAnswers?: number[];
  acceptedAnswers?: string[];
  title: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  points?: number;
  penalty?: number | boolean;
  partialCredit?: boolean;
  /** Flere riktige svar: mottakeren velger ett, og ett av de riktige holder. */
  anyCorrect?: boolean;
  /** Bare for "order": true = alle eller ingen poeng; ellers poeng per riktig plassering. */
  exactOrder?: boolean;
  /** Tidsquiz: tidsfrist i sekunder for hele blokken, og blokkens ID (f.eks. "quiz:2"). */
  timeLimit?: number;
  timedGroup?: string;
  /** Satt av tjeneren: skjult tidsquiz-spørsmål før start. */
  masked?: boolean;
  /** Setningsgåte: alternativene er ordene i setningen, i riktig rekkefølge. */
  sentence?: boolean;
  /** Ordgåte (setningsgåte med ett ord): alternativene er bokstavene i ordet. */
  letters?: boolean;
  /** Rekkefølgen mottakeren ser alternativene i (eierens valg). Mangler = tilfeldig. */
  shuffle?: number[];
  explanationImage?: string;
  explanationAudio?: string;
  /** YouTube-lenke i kommentaren (vises etter svar). */
  explanationVideo?: string;
  /** Maks poeng (0–100) og minuspoeng ved feil (0–100) for hele quizblokken; samme verdi på alle spørsmål i blokken. */
  maxScore?: number;
  minusScore?: number;
}
/** «Kommentar til besvarelsen»: tekst, bilde og/eller lyd fra avsenderen, vist etter gjennomføring. */
export type AuthorNote = { explanation?: string; explanationImage?: string; explanationAudio?: string; explanationVideo?: string };
export interface CalendarQuiz {
  title: string;
  description: string;
  questions: QuizQuestion[];
}
export const DOOR_BLOCKS = [
  "giftcard",
  "image",
  "audio",
  "video",
  "link",
  "map",
  "quiz",
  "activity",
  "scratch",
  "number",
  "challenge",
  "memory",
  "puzzle",
  "collect",
  "reaction",
  "steal",
  "teams",
  "either",
  "whack",
  "spot",
  "luck",
  "shell",
  "rps",
  "tower",
  "punch",
  "ring",
  "rhythm",
  "bid",
  "middle",
  "connect",
  "stack",
  "sleigh",
  "higher",
  "dice",
  "snowball",
  "duel",
  "store",
  "load",
  "effect",
] as const;
export type DoorBlockKind = (typeof DOOR_BLOCKS)[number];
export type RepeatableBlockKind = Exclude<DoorBlockKind,"effect">;
export type ExtraBlockId = `${RepeatableBlockKind}:2` | `${RepeatableBlockKind}:3`;
export type DoorBlockId = DoorBlockKind | ExtraBlockId;
export const blockNames: Record<DoorBlockKind, string> = {
  giftcard: "Gavekort",
  image: "Bilde",
  audio: "Lydhilsen",
  video: "Video",
  link: "Lenke",
  map: "Kart",
  quiz: "Quiz",
  activity: "Opplevelse",
  scratch: "Skrapelodd",
  number: "Velg et tall",
  challenge: "Dagens utfordring",
  memory: "Memory",
  puzzle: "Puslespill",
  collect: "Poengsamling",
  reaction: "Reaksjonstid",
  steal: "Del eller stjel",
  teams: "Lagkamp",
  either: "Enten eller",
  whack: "Treff nissen",
  spot: "Finn forskjellen",
  luck: "Prøv lykken",
  shell: "Følg koppen",
  rps: "Stein, saks, papir",
  tower: "Tårn",
  punch: "Slå nissen",
  ring: "Trykk",
  rhythm: "Rytme",
  bid: "Kjøp potten",
  middle: "Midten",
  connect: "Koble gavene",
  stack: "Gavestabling",
  sleigh: "Nissesleden",
  higher: "Høyere eller lavere",
  dice: "Terningkast",
  snowball: "Snøballkrig",
  duel: "Kortduell",
  store: "Nissens lager",
  load: "Sledelasten",
  effect: "Åpningseffekt",
};
export interface QuizResponse {
  /** Mottakere: brukt tid målt på telefonen (sendes til tjeneren, lagres ikke). */
  clientSeconds?: number;
  result?: {
    correct: boolean;
    correctAnswers?: number[];
    /** Riktig rekkefølge som indekser i alternativene mottakeren fikk. */
    correctOrder?: number[];
    /** Mottakerens rekkefølge oversatt til eierens (riktige) rekkefølge. */
    answerOrder?: number[];
    /** Tidsquiz: brukt tid i sekunder og fristen. */
    seconds?: number;
    timeLimit?: number;
    acceptedAnswer?: string;
    explanation?: string;
    explanationImage?: string;
    explanationAudio?: string;
    explanationVideo?: string;
    points?: number;
    score?: number;
  };
  answer?: number;
  answers?: number[];
  text?: string;
  /** Rekkefølgen mottakeren satte, som indekser i alternativene slik de ble vist. */
  order?: number[];
  /** Brukt tid på tidsquiz når svaret rettes lokalt (forhåndsvisning). */
  seconds?: number;
}
export interface Door {
  day: number;
  kind: DoorKind;
  title: string;
  body: string;
  image?: string;
  audio?: string;
  imageAlt?: string;
  videoUrl?: string;
  quiz?: { options: string[]; answerIndex: number; explanation: string };
  link?: { label: string; url: string };
  /** Kart: søkeord/adresse eller koordinater, og eventuelt lenken eieren limte inn. */
  map?: { query: string; url: string };
  effect?: DoorEffect;
  showCalendarQuiz?: boolean;
  questions?: QuizQuestion[];
  giftCard?: GiftCard;
  contentOrder?: DoorBlockId[];
  extra?: Partial<Record<ExtraBlockId,Door>>;
  activity?: { title: string; body: string };
  scratch?: { text: string; image: string };
  /** Velg et tall: alle velger 1–5, og færrest like valg gir flest poeng. */
  number?: { prompt: string; maxScore?: number } & AuthorNote;
  /** Dagens utfordring: mottakerne sender inn tekst, bilde og/eller lyd, og eieren rangerer. */
  challenge?: { title: string; body: string; maxScore?: number } & AuthorNote;
  /** Memory: 4×4 (8 par) eller 6×6 (18 par). Kort er «sym:<navn>» eller en bildekilde. */
  memory?: { size: MemorySize; /** Rader: 4 × 2, 4 × 3 eller 4 × 4, og 5 × 4 eller 5 × 6. */ rows?: MemoryRows; cards: string[]; timeLimit: number; maxScore?: number; minusScore?: number } & AuthorNote;
  /** Puslespill: bildet deles i size×size biter som byttes til riktig plass. */
  puzzle?: { image: string; size: 3 | 4 | 5; timeLimit: number; maxScore?: number; minusScore?: number } & AuthorNote;
  /** Poengsamling: velg en boks (10–100). Boksens poeng gis bare hvis ingen andre valgte den. */
  collect?: { /** Antall bokser (2–20, standard 10). */ boxes?: number; maxScore?: number } & AuthorNote;
  /** Reaksjonstid: etter 3–5 s dukker figurene opp; trykk på riktig figur så fort som mulig. Figuren er «sym:<navn>» eller et eget bilde. */
  reaction?: { target: string; count: ReactionCount; maxScore?: number; minusScore?: number } & AuthorNote;
  /** Del eller stjel: man pares med en tilfeldig annen. maxScore er beløpet det handler om. */
  steal?: { maxScore?: number } & AuthorNote;
  /** Lagkamp (vises ikke i luka): deltakerne deles i 2, 4 eller 6 lag den dagen; premie per plass når dagen er over. */
  teams?: { count: TeamCount; prizes: number[] };
  /** Enten eller: alle velger A eller B; de som valgte det færrest valgte, får poengene når dagen er over. */
  either?: { question: string; a: string; b: string; maxScore?: number } & AuthorNote;
  /** Treff nissen: 50 nisser og 10 alver dukker opp fra gaver i et rutenett. Poeng = andel nisser truffet, minus alvene. */
  whack?: { grid: WhackGrid; timeLimit: number; maxScore?: number; minusScore?: number } & AuthorNote;
  /** Finn forskjellen: en avatar (original) og en kopi med én endret ting (part/variant). Jo raskere funnet, jo flere poeng. */
  spot?: { character: SpotCharacter; part?: SpotPart; variant?: number; timeLimit: number; maxScore?: number; minusScore?: number } & AuthorNote;
  /** Prøv lykken: start med 0, snu ett kort per runde (5 runder, økende poeng) eller stikk av med gevinsten. */
  luck?: { maxScore?: number } & AuthorNote;
  /** Koppelek: start med 0, følg gullklumpen under tre kopper som stokkes stadig raskere (5 runder). */
  shell?: { maxScore?: number } & AuthorNote;
  /** Stein, saks, papir: man pares med en annen deltaker. Seier gir maxScore, uavgjort halvparten. */
  rps?: { maxScore?: number } & AuthorNote;
  /** Premie til de beste (1. plass alene eller topp 2–10, etter poengene den dagen eller sammenlagt etter dagen). Vises ikke i luka; vinnerne får den når dagen er over. */
  prize?: DoorPrize;
  /** Tårn: en kloss glir fram og tilbake; trykk for å stable. Poeng = høyde / beste høyde i dag. */
  tower?: { speed: TowerSpeed; maxScore?: number } & AuthorNote;
  /** Slå nissen: trykk på nissen så mange ganger du klarer på tiden. Poeng = slag / flest slag i dag. */
  punch?: { timeLimit: number; maxScore?: number } & AuthorNote;
  /** Trykk: trykk når streken er over ballen. Poeng = treff / mulige treff på tiden. */
  ring?: { timeLimit: number; maxScore?: number } & AuthorNote;
  /** Rytme: trykk når brikkene er i ringene nederst (hold de lange). Poeng = treff / mulige på tiden. */
  rhythm?: { timeLimit: number; maxScore?: number } & AuthorNote;
  /** Kjøp potten: by av egne poeng; høyeste bud i gruppen kjøper potten (maxScore minus budet), de andre mister budet. groupSize mangler = alle mot alle. */
  bid?: { groupSize?: number; maxScore?: number } & AuthorNote;
  /** Midten: alle velger et tall fra 1 til 100; lavest og høyest i gruppen får 0, alle imellom får poengene. groupSize (minst 3) mangler = alle mot alle. */
  middle?: { groupSize?: number; maxScore?: number } & AuthorNote;
  /** Koble gavene: dra en vei mellom gavene med samme farge (veiene kan ikke krysse). Brett 5×5–10×10, 3 eller flere par. Jo raskere, jo flere poeng. */
  connect?: { size: number; pairs: number; timeLimit: number; maxScore?: number; minusScore?: number } & AuthorNote;
  /** Gavestabling: flytt den øverste gaven mellom stablene til hver stabel har én farge. stacks = antall farger (3–6, like høye stabler), pluss to tomme. */
  stack?: { stacks: number; timeLimit: number; maxScore?: number; minusScore?: number } & AuthorNote;
  /** Nissesleden: styr sleden (dra i retningen) og samle gaver; de legger seg bak sleden. Ikke kjør i veggen. Poeng som i Tårn. */
  /** size: brettet (9, 13 eller 17 ruter på hver side; standard 13). */
  sleigh?: { maxScore?: number; size?: number } & AuthorNote;
  /** Høyere eller lavere: gjett om neste kort er høyere eller lavere (3–20 runder, like mye per runde). Stikk av når du vil. */
  higher?: { rounds: number; maxScore?: number } & AuthorNote;
  /** Terningkast: gjett hva terningen IKKE lander på (5 runder som Prøv lykken). Stikk av når du vil. */
  dice?: { maxScore?: number } & AuthorNote;
  /** Spill mot en annen deltaker (11. des. 2026, se lib/duels.ts). Snøballkrig: feltet er 3 × 3, 4 × 4 eller 5 × 5 (standard 3). */
  snowball?: { maxScore?: number; size?: number } & AuthorNote;
  /** Kortduell: 3–6 like kort hver (standard 5), lagt i en rekkefølge. */
  duel?: { maxScore?: number; cards?: number } & AuthorNote;
  /** Nissens lager: ta en andel; til sammen over 100 % gir ingenting. */
  store?: { maxScore?: number; /** Minuspoeng til begge når de til sammen tar mer enn 100 %. */ minusScore?: number } & AuthorNote;
  /** Sledelasten: 3–5 vekter (standard 4) fra 1 til 10 kg; like vekter faller av. */
  load?: { maxScore?: number; weights?: number } & AuthorNote;
}
/** Premien: vanlig innhold (tekst, gavekort, bilde, lyd, video, lenke, kart, opplevelse, skrapelodd), ingen konkurranser. */
export interface DoorPrize { places: number; /** «day»: dagens beste (standard). «total»: den som leder sammenlagt etter dagen. */ basis?: PrizeBasis; door: Door }
export type PrizeBasis = "day" | "total";
export const PRIZE_BLOCKS = ["giftcard", "image", "audio", "video", "link", "map", "activity", "scratch"] as const;
export const PRIZE_PLACES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
/** Prøv lykken og koppelek: prosent av maks etter 0–5 klarte runder; økningen blir større for hver runde (samme som tjeneren). */
export const GAMBLE_LADDER = [0, 10, 25, 45, 70, 100] as const;
export const GAMBLE_ROUNDS = 5;
/** Prøv lykken: antall kort og gullkort i hver runde (7 av 8, 7 av 8, 3 av 4, 2 av 4, 1 av 4). */
export const LUCK_CARDS = [8, 8, 4, 4, 4] as const;
export const LUCK_GOLD = [7, 7, 3, 2, 1] as const;
/** Koppelek: antall bytter og sekunder per bytte i hver runde (første er lett, siste nesten umulig). */
export const SHELL_SWAPS = [6, 9, 12, 15, 18] as const;
export const SHELL_SPEED = [0.5, 0.4, 0.3, 0.22, 0.17] as const;
export function gamblePoints(max: number, rounds: number) { return Math.round(max * GAMBLE_LADDER[Math.max(0, Math.min(GAMBLE_ROUNDS, rounds))] / 100); }
export const TOWER_SPEEDS = ["low", "medium", "high"] as const;
export type TowerSpeed = (typeof TOWER_SPEEDS)[number];
/** Spilletid i Slå nissen, Trykk og Rytme. */
export const PUNCH_LIMITS = [10, 15, 20, 30] as const;
export const RING_LIMITS = [10, 15, 20, 25, 30, 45, 60] as const;
export const RHYTHM_LIMITS = [10, 15, 20, 25, 30, 45, 60] as const;
/** Trykk: 7 % raskere per vending. Farten kan bli 4,8 ganger så høy, avstanden til neste kule høyst 3 ganger (70 grader ved start). */
const ringPace = (turns: number) => 1 + 0.07 * turns;
/** Trykk: streken starter på 120 grader i sekundet og når toppfarten (2,7 ganger) etter omtrent 15 sekunder. */
export function ringSpeed(turns: number) { return 120 * Math.min(2.7, ringPace(turns)); }
/** Trykk: snittavstanden til neste kule. */
export function ringDistance(turns: number) { return 70 * Math.min(2.6, ringPace(turns)); }
/** Trykk: mulige treff på tiden med perfekt spill og snittavstand (samme som tjeneren). */
export function ringPossible(seconds: number) {
  let time = 0, count = 0;
  for (let k = 0; k <= 3000; k++) { time += ringDistance(k) / ringSpeed(k); if (time <= Math.max(1, seconds)) count++; else break; }
  return Math.max(1, count);
}
/** Rytme: farten øker fra 1,8 til 5,9 rader i sekundet over de første 75 % av tiden. Det siste sekundet kommer det ingen brikker. */
export const RHYTHM_END = 1;
export function rhythmProgress(t: number, limit: number) {
  const a = 0.75 * limit, r0 = 1.8, r1 = 6.3;
  if (t < 0) return r0 * t;
  return t <= a ? r0 * t + ((r1 - r0) * t * t) / (2 * a) : r0 * a + ((r1 - r0) * a) / 2 + r1 * (t - a);
}
/** Rytme: mulige treff på tiden (én per rad, samme som tjeneren). */
export function rhythmPossible(seconds: number) { return Math.max(1, Math.floor(rhythmProgress(Math.max(1, seconds - RHYTHM_END), seconds))); }
export const WHACK_GRIDS = [4, 9, 16, 25, 36] as const;
export type WhackGrid = (typeof WHACK_GRIDS)[number];
/** Spilletid i «Treff nissen» (45 og 60 godtas fortsatt for eldre luker, men tilbys ikke). */
export const WHACK_LIMITS = [10, 15, 20, 30] as const;
const WHACK_VALID_LIMITS = [10, 15, 20, 30, 45, 60];
/** Antall nisser og alver ut fra spilletiden: 64 nisser og 32 alver på 30 sekunder (samme som tjeneren). */
export function whackCounts(limit: number) { return { santas: Math.round(64 * limit / 30), elves: Math.round(32 * limit / 30) }; }
export const SPOT_CHARACTERS = ["santa", "mrs_claus", "santa_kid", "santa_girl", "elf", "elf_woman", "angel", "angel_girl", "reindeer", "fox", "polar_bear", "penguin", "snowman", "gingerbread"] as const;
export type SpotCharacter = (typeof SPOT_CHARACTERS)[number];
/** Tingene som kan endres i «Finn forskjellen» (hver har 3 varianter). */
export const SPOT_PARTS = ["hat", "neck", "buttons", "pin", "bauble", "flake"] as const;
export type SpotPart = (typeof SPOT_PARTS)[number];
export const SPOT_VARIANTS = 3;
export const REACTION_COUNTS = [1, 2, 4, 9, 16] as const;
/** Lagkamp: standardpremie (1. plass 20, resten 0). */
export type TeamCount = 2 | 4 | 6;
export const TEAM_COUNTS: readonly TeamCount[] = [2, 4, 6];
export function defaultTeamPrizes(count: TeamCount): number[] { return [20, ...new Array<number>(count - 1).fill(0)]; }
/** Boksene i «Poengsamling»: fordelt jevnt fra 100 og ned, rundet til nærmeste 10 (over 10 bokser: nærmeste 5, så alle blir forskjellige). Samme som tjeneren. */
export const COLLECT_MAX_BOXES = 20;
export function collectValues(boxes = 10): number[] {
  const n = Number.isInteger(boxes) && boxes >= 2 && boxes <= COLLECT_MAX_BOXES ? boxes : 10;
  const step = n > 10 ? 5 : 10;
  return Array.from({ length: n }, (_, i) => Math.round(100 * (n - i) / n / step) * step);
}
export type ReactionCount = (typeof REACTION_COUNTS)[number];
export interface AdventCalendar {
  remote?: boolean;
  serverAvailableDay?: number;
  serverQuizCounts?: Record<string, number>;
  quizCounts?: Record<string, number>;
  id: string;
  title: string;
  description: string;
  recipient: string;
  sender: string;
  year: number;
  theme: Theme;
  doors: Door[];
  demo?: boolean;
  quiz?: CalendarQuiz;
  scene?: SceneSettings;
  /** false skrur av «Hilsener tilbake» for mottakerne. Mangler = på. */
  greetings?: boolean;
  access?: "owner" | "collaborator" | "received";
  receivedSourceId?: string;
  createdAt: string;
  updatedAt: string;
}
export interface Preferences {
  name: string;
  snow: boolean;
}
export interface AppData {
  version: 1;
  calendars: AdventCalendar[];
  preferences: Preferences;
}
export const themeInfo: Record<
  Theme,
  { name: string; description: string; color: string }
> = {
  advent: {
    name: "Advent",
    description: "Dempet lilla og lune vinterlys",
    color: "#655078",
  },
  forest: {
    name: "Granskog",
    description: "Rolig grønt og varme lys",
    color: "#284c3e",
  },
  berry: {
    name: "Vinterbær",
    description: "Dyp rødfarge og lune toner",
    color: "#813e48",
  },
  night: {
    name: "Stjernenatt",
    description: "Midnattsblått og små stjerner",
    color: "#303e64",
  },
  gingerbread: {
    name: "Pepperkake",
    description: "Varmt, gyllent og litt nostalgisk",
    color: "#9b603e",
  },
  ice: { name: "Isblå", description: "Klar vinterhimmel", color: "#718a9e" },
  rose: { name: "Vinterrosa", description: "Myke rosatoner", color: "#a67b8b" },
  champagne: {
    name: "Champagne",
    description: "Lyst og gyllent",
    color: "#9f8a60",
  },
  aurora: {
    name: "Nordlys",
    description: "Grønt, blått og natt",
    color: "#436c70",
  },  mulled: { name: "Gløgg", description: "Dyp vinrød og varme krydder", color: "#6a3443" },
  peach: { name: "Fersken", description: "Myk og varm aprikos", color: "#b9846f" },
  cocoa: { name: "Kakao", description: "Mørk sjokolade og lune kvelder", color: "#6c4f3f" },
  sage: { name: "Salvie", description: "Lys, dempet grønn", color: "#7c937c" },
  lavender: { name: "Lavendel", description: "Lys lilla og stille snø", color: "#8c80aa" },
  graphite: { name: "Grafitt", description: "Rolig grått og mørk vinternatt", color: "#4b5059" },
};
export const kindInfo: Record<DoorKind, { name: string; description: string }> =
  {
    giftcard: { name: "Gavekort", description: "En gave å bruke senere" },
    message: { name: "Hilsen", description: "Noen ord som varmer" },
    image: { name: "Bilde", description: "Et minne å ta vare på" },
    quiz: { name: "Quiz", description: "Et lite spørsmål" },
    video: { name: "Video", description: "En video fra YouTube" },
    activity: { name: "Opplevelse", description: "Noe hyggelig å gjøre" },
  };
export function emptyDoor(day: number): Door {
  return { day, kind: "message", title: "", body: "" };
}
export function hasDoorContent(door: Door): boolean {
  return Boolean(
    door.title.trim() ||
      door.body.trim() ||
      door.image ||
      door.audio ||
      door.videoUrl?.trim() ||
      door.link?.url ||
      door.showCalendarQuiz ||
      door.giftCard?.merchant ||
      door.contentOrder?.length ||
      Object.keys(door.extra ?? {}).length ||
      door.activity?.title ||
      door.activity?.body ||
      door.questions?.some(
        (question) =>
          question.title.trim() ||
          question.options.some((option) => option.trim()) ||
          question.acceptedAnswers?.some((answer) => answer.trim()),
      ) ||
      (door.effect && door.effect !== "none") ||
      door.quiz?.options.some((option) => option.trim()),
  );
}
export function safeLink(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export function isDoorComplete(door: Door): boolean {
  if (door.contentOrder !== undefined || door.extra) {
    const blocks = doorBlockOrder(door);
    if (!blocks.every((block) => isBlockComplete(door, block))) return false;
    return Boolean(
      door.body.trim() || blocks.some((block) => block !== "effect"),
    );
  }
  if (door.questions?.some((question) => !isQuestionComplete(question)))
    return false;
  if (
    door.giftCard &&
    !(
      door.giftCard.merchant.trim() &&
      door.giftCard.amount > 0 &&
      (door.giftCard.code.trim() || safeLink(door.giftCard.url))
    )
  )
    return false;
  if (door.showCalendarQuiz) return true;
  if (door.kind === "giftcard")
    return Boolean(
      door.giftCard?.merchant.trim() &&
        door.giftCard.amount > 0 &&
        (door.giftCard.code.trim() || safeLink(door.giftCard.url)),
    );
  if (door.kind === "image") return Boolean(door.image);
  if (door.kind === "video") return Boolean(youtubeId(door.videoUrl ?? ""));
  if (door.kind === "quiz")
    return Boolean(
      door.questions?.length
        ? door.questions.every(isQuestionComplete)
        : door.quiz &&
            door.quiz.options.length >= 2 &&
            door.quiz.options.every((o) => o.trim()) &&
            door.quiz.answerIndex >= 0 &&
            door.quiz.answerIndex < door.quiz.options.length,
    );
  return Boolean(
    door.body.trim() ||
      door.image ||
      door.audio ||
      youtubeId(door.videoUrl ?? "") ||
      door.link?.url ||
      (door.questions?.length && door.questions.every(isQuestionComplete)),
  );
}
export function completedCount(calendar: AdventCalendar): number {
  return calendar.doors.filter(isDoorComplete).length;
}
export function calendarContentSummary(calendar: AdventCalendar) {
  const counts = new Map<DoorBlockKind | "message", number>();
  let questionCount = 0;
  for (const door of calendar.doors) {
    if (door.body.trim())
      counts.set("message", (counts.get("message") ?? 0) + 1);
    const blocks = doorBlockOrder(door).filter((block) => block !== "effect");
    if (door.kind === "activity" && !blocks.includes("activity"))
      blocks.push("activity");
    for (const id of blocks) {const block=blockKind(id);counts.set(block, (counts.get(block) ?? 0) + 1);}
    questionCount += questionsForDoor(door, calendar).length;
  }
  return {
    counts: Object.fromEntries(counts) as Partial<
      Record<DoorBlockKind | "message", number>
    >,
    questionCount,
  };
}
export function createCalendar(
  input: {
    title: string;
    description?: string;
    recipient: string;
    sender: string;
    year: number;
    theme: Theme;
    scene?: SceneSettings;
  },
  doors?: Door[],
): AdventCalendar {
  const now = new Date().toISOString();
  return {
    ...input,
    scene: input.scene ?? { ...DEFAULT_SCENE },
    access: "owner",
    id: crypto.randomUUID(),
    description: input.description ?? "24 små grunner til å glede seg til jul.",
    doors: doors ?? Array.from({ length: 24 }, (_, i) => emptyDoor(i + 1)),
    createdAt: now,
    updatedAt: now,
  };
}
export function youtubeId(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    let id: string | null = null;
    if (
      ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)
    ) {
      id =
        url.pathname === "/watch"
          ? url.searchParams.get("v")
          : /^\/(?:shorts|embed)\//.test(url.pathname)
            ? url.pathname.split("/")[2]
            : null;
    } else if (url.hostname === "youtu.be") id = url.pathname.slice(1);
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
// Dates are evaluated in the calendar's Norwegian time zone, including around midnight.
export function availableDay(year: number, now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Oslo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const n = (name: string) => Number(parts.find((p) => p.type === name)?.value);
  const currentYear = n("year"),
    month = n("month");
  if (currentYear > year) return 24;
  if (currentYear < year || month < 12) return 0;
  return Math.min(24, n("day"));
}
export function daysUntilAdvent(year: number, now = new Date()): number {
  return Math.max(
    0,
    Math.ceil(
      (new Date(`${year}-12-01T00:00:00+01:00`).getTime() - now.getTime()) /
        86400000,
    ),
  );
}
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function string(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max;
}
export function correctChoices(question: QuizQuestion): number[] {
  return [...new Set(question.correctAnswers ?? [question.answerIndex])].sort(
    (a, b) => a - b,
  );
}
export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("nb-NO");
}
export function isQuestionComplete(question: QuizQuestion): boolean {
  if (!question.title.trim()) return false;
  if (question.remote) return true;
  if (question.type === "text")
    return Boolean(
      question.acceptedAnswers?.length &&
        question.acceptedAnswers.every((answer) => normalizeAnswer(answer)),
    );
  const correct = correctChoices(question);
  return Boolean(
    question.options.length >= 2 &&
      question.options.every((option) => option.trim()) &&
      correct.length &&
      correct.every(
        (index) =>
          Number.isInteger(index) &&
          index >= 0 &&
          index < question.options.length,
      ),
  );
}
export function validQuizResponse(
  question: QuizQuestion,
  response: QuizResponse,
): boolean {
  if (question.type === "text")
    return (
      typeof response.text === "string" &&
      response.text.length <= 300 &&
      Boolean(normalizeAnswer(response.text))
    );
  if (question.type === "order") return validOrder(response.order, question.options.length);
  const answers =
    response.answers ??
    (response.answer !== undefined ? [response.answer] : []);
  return (
    answers.length > 0 &&
    answers.length <= question.options.length &&
    new Set(answers).size === answers.length &&
    answers.every(
      (index) =>
        Number.isInteger(index) &&
        index >= 0 &&
        index < question.options.length,
    )
  );
}
export function validOrder(order: unknown, count: number): order is number[] {
  return (
    Array.isArray(order) &&
    count >= 2 &&
    order.length === count &&
    new Set(order).size === count &&
    order.every((index) => Number.isInteger(index) && index >= 0 && index < count)
  );
}
/** Riktig rekkefølge i indeksene mottakeren ser. Lokalt står alternativene allerede riktig. */
export function correctOrder(question: QuizQuestion, response?: QuizResponse): number[] {
  if (question.remote) return response?.result?.correctOrder ?? [];
  return question.options.map((_, index) => index);
}
export function orderHits(question: QuizQuestion, response: QuizResponse): number {
  const right = correctOrder(question, response);
  // Like ord/alternativer (f.eks. «det» to ganger i en setning) teller som riktig plassering uansett hvilken som står hvor.
  const same = (a?: string, b?: string) => a !== undefined && b !== undefined && a.trim().toLowerCase() === b.trim().toLowerCase();
  return (response.order ?? []).filter((value, position) => right[position] === value || same(question.options[value], question.options[right[position]])).length;
}
export function isQuizResponseCorrect(
  question: QuizQuestion,
  response: QuizResponse,
): boolean {
  if (!validQuizResponse(question, response)) return false;
  if (question.remote) return response.result?.correct === true;
  if (question.type === "order")
    return response.result ? response.result.correct === true : orderHits(question, response) === question.options.length;
  if (question.type === "text")
    return Boolean(
      question.acceptedAnswers?.some(
        (answer) => normalizeAnswer(answer) === normalizeAnswer(response.text!),
      ),
    );
  const selected = [...(response.answers ?? [response.answer!])].sort(
    (a, b) => a - b,
  );
  const correct = correctChoices(question);
  if (anyCorrectApplies(question)) return selected.length === 1 && correct.includes(selected[0]);
  return JSON.stringify(selected) === JSON.stringify(correct);
}
/** «Ett riktig holder» gjelder bare når flere svar er merket riktige. */
export function anyCorrectApplies(question: QuizQuestion): boolean {
  return !!question.anyCorrect && question.type !== "text" && question.type !== "order" && correctChoices(question).length > 1;
}
export function quizQuestionScore(question: QuizQuestion, response: QuizResponse): number {
  if (!validQuizResponse(question, response)) return 0;
  // Svar rettet av tjeneren har alltid riktig poengsum (fartsbonus, rekkefølge, delpoeng).
  if (typeof response.result?.score === "number") return response.result.score;
  const points = question.points ?? 1;
  const penalty = question.penalty === true ? 1 : typeof question.penalty === "number" ? question.penalty : 0;
  if (question.remote && response.result) return response.result.correct ? points : 0;
  if (question.type === "order" && !question.exactOrder && isQuizResponseCorrect(question, response)) return points * question.options.length;
  if (isQuizResponseCorrect(question, response)) return points;
  if (question.type === "text") return -penalty;
  if (question.type === "order") {
    if (question.exactOrder) return -penalty;
    const count = question.options.length, hits = orderHits(question, response);
    return hits * points - (hits === count ? 0 : penalty);
  }
  const correct = correctChoices(question);
  const selected = response.answers ?? (response.answer === undefined ? [] : [response.answer]);
  if (!question.partialCredit || correct.length < 2) return -penalty;
  const hits = selected.filter(index => correct.includes(index)).length;
  const misses = selected.length - hits;
  return Math.round((hits * points / correct.length - penalty * misses) * 100) / 100;
}
/** Kommentar til besvarelsen på konkurranser med innsending. */
function isAuthorNote(value: Record<string, unknown>): boolean {
  return (value.explanation === undefined || string(value.explanation, 1000)) &&
    (value.explanationImage === undefined || (string(value.explanationImage, 3000) && (!value.explanationImage || isImageSource(value.explanationImage)))) &&
    (value.explanationAudio === undefined || (string(value.explanationAudio, 3000) && (!value.explanationAudio || isAudioSource(value.explanationAudio)))) &&
    (value.explanationVideo === undefined || (string(value.explanationVideo, 300) && (!value.explanationVideo || !!youtubeId(value.explanationVideo))));
}
/** Maks poeng/minuspoeng: helt tall 0–100 (eller ikke satt). */
function scoreSetting(value: unknown): boolean {
  return value === undefined || (Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 100);
}
function isQuestion(value: unknown): value is QuizQuestion {
  if (
    !record(value) ||
    !string(value.title, 200) ||
    !string(value.explanation, 1000) ||
    !Array.isArray(value.options) ||
    !value.options.every((option) => string(option, 180)) ||
    !Number.isInteger(value.answerIndex)
  )
    return false;
  if (value.points !== undefined && (!Number.isInteger(value.points) || Number(value.points) < 0 || Number(value.points) > 5)) return false;
  if (value.penalty !== undefined && typeof value.penalty !== "boolean" && (!Number.isInteger(value.penalty) || Number(value.penalty) < 0 || Number(value.penalty) > 5)) return false;
  if (value.partialCredit !== undefined && typeof value.partialCredit !== "boolean") return false;
  if (value.anyCorrect !== undefined && typeof value.anyCorrect !== "boolean") return false;
  if (!scoreSetting(value.maxScore) || !scoreSetting(value.minusScore)) return false;
  if (value.exactOrder !== undefined && typeof value.exactOrder !== "boolean") return false;
  if (value.timeLimit !== undefined && (!Number.isInteger(value.timeLimit) || Number(value.timeLimit) < 5 || Number(value.timeLimit) > 3600)) return false;
  if (value.timedGroup !== undefined && (!string(value.timedGroup, 20) || !/^quiz(:[23])?$/.test(value.timedGroup))) return false;
  if (value.masked !== undefined && typeof value.masked !== "boolean") return false;
  // Skjulte spørsmål (tidsquiz hos mottakere) kommer fra tjeneren som «text» til de startes, også setningsgåter.
  if (value.sentence !== undefined && (typeof value.sentence !== "boolean" || (value.sentence && value.type !== "order" && value.masked !== true))) return false;
  if (value.letters !== undefined && (typeof value.letters !== "boolean" || (value.letters && value.sentence !== true))) return false;
  if (value.explanationAudio !== undefined && (!string(value.explanationAudio, 3000) || (value.explanationAudio && !isAudioSource(value.explanationAudio)))) return false;
  if (value.explanationVideo !== undefined && (!string(value.explanationVideo, 300) || (value.explanationVideo && !youtubeId(value.explanationVideo)))) return false;
  if (value.shuffle !== undefined && (value.type !== "order" || !validOrder(value.shuffle, value.options.length))) return false;
  if (value.explanationImage !== undefined && (!string(value.explanationImage, 3000) || (value.explanationImage && !isImageSource(value.explanationImage)))) return false;
  if (
    value.remote !== undefined &&
    (!record(value.remote) ||
      !string(value.remote.key, 100) ||
      !/^\d{1,2}-\d{1,2}-[a-z0-9]+$/.test(value.remote.key) ||
      typeof value.remote.multiple !== "boolean")
  )
    return false;
  if (
    value.type !== undefined &&
    !["choice", "text", "order"].includes(String(value.type))
  )
    return false;
  if (value.type === "text")
    return (
      value.options.length === 0 &&
      value.answerIndex === 0 &&
      Array.isArray(value.acceptedAnswers) &&
      value.acceptedAnswers.length <= 20 &&
      value.acceptedAnswers.every((answer) => string(answer, 300)) &&
      value.correctAnswers === undefined
    );
  if (
    value.options.length < 2 ||
    value.options.length > 12 ||
    Number(value.answerIndex) < 0 ||
    Number(value.answerIndex) >= value.options.length
  )
    return false;
  const optionCount = value.options.length;
  return (
    value.acceptedAnswers === undefined &&
    (value.correctAnswers === undefined ||
      (Array.isArray(value.correctAnswers) &&
        value.correctAnswers.length <= value.options.length &&
        new Set(value.correctAnswers).size === value.correctAnswers.length &&
        value.correctAnswers.every(
          (index) =>
            Number.isInteger(index) &&
            Number(index) >= 0 &&
            Number(index) < optionCount,
        )))
  );
}
export function blockKind(id:DoorBlockId):DoorBlockKind {return id.split(":")[0] as DoorBlockKind;}
export function blockDoor(door:Door,id:DoorBlockId):Door {return id.includes(":") ? door.extra?.[id as ExtraBlockId] ?? emptyDoor(door.day) : door;}
export function doorPayloads(door:Door):Door[] {return [door,...Object.values(door.extra ?? {}).filter((value):value is Door=>!!value),...(door.prize?.door ? doorPayloads(door.prize.door) : [])];}
export function mapDoorPayloads(door:Door,visit:(value:Door)=>Door):Door {
  const next=visit(door);
  if(door.extra) next.extra=Object.fromEntries(Object.entries(door.extra).map(([id,value])=>[id,visit(value!)]));
  if(door.prize?.door) next.prize={...door.prize,door:mapDoorPayloads(door.prize.door,visit)};
  return next;
}
export function blockQuestionOffset(door:Door,id:DoorBlockId,calendar?:AdventCalendar):number {
  if(id==="quiz") return 0;
  let count=questionsForDoor({...door,extra:undefined},calendar).filter(isQuestionComplete).length;
  if(id==="quiz:3" && door.extra?.["quiz:2"]) count+=questionsForDoor(door.extra["quiz:2"],calendar).filter(isQuestionComplete).length;
  return count;
}
export function patchDoorBlock(door:Door,id:DoorBlockId,patch:Partial<Door>):Door {
  return id.includes(":") ? {...door,extra:{...door.extra,[id]:{...blockDoor(door,id),...patch}}} : {...door,...patch};
}
export function blockLimit(kind:RepeatableBlockKind):number {
  // Quiz: én vanlig quiz, én tidsquiz og én setningsgåte per luke.
  return ["giftcard","image","audio","scratch"].includes(kind) ? 3 : kind === "quiz" ? 3 : 1;
}
export const TIMED_LIMITS = [30, 60, 90, 120, 180, 300, 600] as const;
/** Tidsfristen til en quizblokk, eller undefined for en vanlig quiz. */
export function blockTimeLimit(door:Door,id:DoorBlockId):number|undefined {
  if(blockKind(id)!=="quiz") return undefined;
  return blockDoor(door,id).questions?.find(question=>question.timeLimit)?.timeLimit;
}
export function withTimeLimit(questions:QuizQuestion[],limit:number|undefined,group:string):QuizQuestion[] {
  return questions.map(question=>{const rest={...question};delete rest.timeLimit;delete rest.timedGroup;delete rest.masked;return limit ? {...rest,timeLimit:limit,timedGroup:group} : rest;});
}
/** Sørger for at alle spørsmål i en tidsquizblokk har samme frist og gruppe (blokkens ID). */
export function syncTimedQuestions(door:Door):Door {
  let next=door;
  for(const id of doorBlockOrder(door).filter(id=>blockKind(id)==="quiz")) {
    const questions=blockDoor(next,id).questions;
    if(!questions?.length) continue;
    next=patchDoorBlock(next,id,{questions:withTimeLimit(questions,blockTimeLimit(next,id),id)});
  }
  return next;
}
export function remainingBlocks(door:Door,kind:RepeatableBlockKind):number {
  return Math.max(0,blockLimit(kind)-doorBlockOrder(door).filter(id=>blockKind(id)===kind).length);
}
export function addDoorBlock(door:Door,kind:RepeatableBlockKind,patch:Partial<Door>):{door:Door;id:DoorBlockId}|null {
  if(!remainingBlocks(door,kind)) return null;
  const order=doorBlockOrder(door);
  const id=([kind,`${kind}:2`,`${kind}:3`] as DoorBlockId[]).find(id=>!order.includes(id));
  if(!id) return null;
  let next=id.includes(":") ? patchDoorBlock(door,id,{...emptyDoor(door.day),...patch,contentOrder:[kind]}) : {...door,...patch};
  next={...next,contentOrder:[...order,id]};
  return {door:next,id};
}
export function doorBlockOrder(door: Door): DoorBlockId[] {
  const inferred: DoorBlockKind[] = [];
  if (
    door.giftCard ||
    (door.contentOrder === undefined && door.kind === "giftcard")
  )
    inferred.push("giftcard");
  if (
    door.image !== undefined ||
    (door.contentOrder === undefined && door.kind === "image")
  )
    inferred.push("image");
  if (
    door.videoUrl !== undefined ||
    (door.contentOrder === undefined && door.kind === "video")
  )
    inferred.push("video");
  if (door.link) inferred.push("link");
  if (door.map) inferred.push("map");
  if (door.audio !== undefined) inferred.push("audio");
  if (
    door.questions?.length ||
    door.quiz ||
    door.showCalendarQuiz ||
    (door.contentOrder === undefined && door.kind === "quiz")
  )
    inferred.push("quiz");
  if (door.activity) inferred.push("activity");
  if (door.scratch) inferred.push("scratch");
  if (door.number) inferred.push("number");
  if (door.challenge) inferred.push("challenge");
  if (door.memory) inferred.push("memory");
  if (door.puzzle) inferred.push("puzzle");
  if (door.collect) inferred.push("collect");
  if (door.reaction) inferred.push("reaction");
  if (door.steal) inferred.push("steal");
  if (door.teams) inferred.push("teams");
  if (door.either) inferred.push("either");
  if (door.whack) inferred.push("whack");
  if (door.spot) inferred.push("spot");
  if (door.luck) inferred.push("luck");
  if (door.shell) inferred.push("shell");
  if (door.rps) inferred.push("rps");
  if (door.tower) inferred.push("tower");
  if (door.punch) inferred.push("punch");
  if (door.ring) inferred.push("ring");
  if (door.rhythm) inferred.push("rhythm");
  if (door.bid) inferred.push("bid");
  if (door.middle) inferred.push("middle");
  if (door.connect) inferred.push("connect");
  if (door.stack) inferred.push("stack");
  if (door.sleigh) inferred.push("sleigh");
  if (door.higher) inferred.push("higher");
  if (door.dice) inferred.push("dice");
  if (door.snowball) inferred.push("snowball");
  if (door.duel) inferred.push("duel");
  if (door.store) inferred.push("store");
  if (door.load) inferred.push("load");
  if (door.effect && door.effect !== "none") inferred.push("effect");
  return [...new Set([...(door.contentOrder ?? []), ...inferred,...Object.keys(door.extra ?? {}) as ExtraBlockId[]])];
}
export function moveDoorBlock(
  order: DoorBlockId[],
  from: number,
  to: number,
): DoorBlockId[] {
  if (from < 0 || from >= order.length || to < 0 || to >= order.length)
    return order;
  const next = [...order];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
export function removeDoorBlock(door: Door, block: DoorBlockId): Door {
  const next = {
    ...door,
    kind: "message" as const,
    contentOrder: doorBlockOrder(door).filter((value) => value !== block),
  };
  if(block.includes(":")) {next.extra={...door.extra};delete next.extra[block as ExtraBlockId];return next;}
  if (block === "image") {
    delete next.image;
    delete next.imageAlt;
  }
  if (block === "video") delete next.videoUrl;
  if (block === "audio") delete next.audio;
  if (block === "link") delete next.link;
  if (block === "map") delete next.map;
  if (block === "quiz") {
    delete next.questions;
    delete next.quiz;
    delete next.showCalendarQuiz;
  }
  if (block === "giftcard") delete next.giftCard;
  if (block === "activity") delete next.activity;
  if (block === "scratch") delete next.scratch;
  if (block === "number") delete next.number;
  if (block === "challenge") delete next.challenge;
  if (block === "memory") delete next.memory;
  if (block === "puzzle") delete next.puzzle;
  if (block === "collect") delete next.collect;
  if (block === "reaction") delete next.reaction;
  if (block === "steal") delete next.steal;
  if (block === "teams") delete next.teams;
  if (block === "either") delete next.either;
  if (block === "whack") delete next.whack;
  if (block === "spot") delete next.spot;
  if (block === "luck") delete next.luck;
  if (block === "shell") delete next.shell;
  if (block === "rps") delete next.rps;
  if (block === "tower") delete next.tower;
  if (block === "punch") delete next.punch;
  if (block === "ring") delete next.ring;
  if (block === "rhythm") delete next.rhythm;
  if (block === "bid") delete next.bid;
  if (block === "middle") delete next.middle;
  if (block === "connect") delete next.connect;
  if (block === "stack") delete next.stack;
  if (block === "sleigh") delete next.sleigh;
  if (block === "higher") delete next.higher;
  if (block === "dice") delete next.dice;
  if (block === "snowball") delete next.snowball;
  if (block === "duel") delete next.duel;
  if (block === "store") delete next.store;
  if (block === "load") delete next.load;
  if (block === "effect") delete next.effect;
  return next;
}
function isBlockComplete(root: Door, id: DoorBlockId): boolean {
  const block=blockKind(id),door={...blockDoor(root,id),extra:undefined};
  switch (block) {
    case "image":
      return Boolean(door.image);
    case "audio":
      return Boolean(door.audio && isAudioSource(door.audio));
    case "video":
      return Boolean(youtubeId(door.videoUrl ?? ""));
    case "link":
      return Boolean(door.link && safeLink(door.link.url));
    case "map":
      return Boolean(door.map?.query.trim());
    case "number":
      return Boolean(door.number);
    case "challenge":
      return Boolean(door.challenge?.title.trim());
    case "memory":
      return Boolean(door.memory && door.memory.cards.length === memoryPairs(door.memory.size, door.memory.rows) && door.memory.cards.every(Boolean));
    case "puzzle":
      return Boolean(door.puzzle?.image);
    case "collect":
      return Boolean(door.collect);
    case "reaction":
      return Boolean(door.reaction?.target);
    case "steal":
      return Boolean(door.steal);
    case "teams":
      return Boolean(door.teams);
    case "either":
      return Boolean(door.either?.a.trim() && door.either?.b.trim());
    case "whack":
      return Boolean(door.whack);
    case "spot":
      return Boolean(door.spot?.part);
    case "luck":
      return Boolean(door.luck);
    case "shell":
      return Boolean(door.shell);
    case "rps":
      return Boolean(door.rps);
    case "tower":
      return Boolean(door.tower);
    case "punch":
      return Boolean(door.punch);
    case "ring":
      return Boolean(door.ring);
    case "rhythm":
      return Boolean(door.rhythm);
    case "bid":
      return Boolean(door.bid);
    case "middle":
      return Boolean(door.middle);
    case "connect":
      return Boolean(door.connect);
    case "stack":
      return Boolean(door.stack);
    case "sleigh":
      return Boolean(door.sleigh);
    case "higher":
      return Boolean(door.higher);
    case "dice":
      return Boolean(door.dice);
    case "snowball":
      return Boolean(door.snowball);
    case "duel":
      return Boolean(door.duel);
    case "store":
      return Boolean(door.store);
    case "load":
      return Boolean(door.load);
    case "quiz": {
      const questions = questionsForDoor(door);
      return questions.length > 0 && questions.every(isQuestionComplete);
    }
    case "giftcard":
      return Boolean(
        door.giftCard?.merchant.trim() &&
          door.giftCard.amount > 0 &&
          (door.giftCard.code.trim() || safeLink(door.giftCard.url)),
      );
    case "activity":
      return Boolean(door.activity?.title.trim() && door.activity.body.trim());
    case "scratch":
      return Boolean(door.scratch?.text.trim() || door.scratch?.image);
    case "effect":
      return true;
  }
}
export function isScene(value: unknown): value is SceneSettings {
  return (
    record(value) &&
    ["classic", "cabin", "townhouse", "park", "forest", "village", "church", "gingerbread", "igloo", "gingerbreadVillage", "market", "mountain"].includes(
      String(value.house),
    ) &&
    ["stars", "moon", "clear", "fullmoon", "cloudy", "milkyway", "aurora", "dusk"].includes(String(value.sky)) &&
    ["snowman", "reindeer", "trees", "lights", "snowfall"].every(
      (key) => typeof value[key] === "boolean",
    ) &&
    ["wind", "twinkle", "santa", "sleigh", "skis", "christmasTree", "lanterns", "storm", "shootingStars", "fireworks", "presents", "angels", "fox", "penguin", "gingerbreadMan", "crystals"].every(
      (key) => value[key] === undefined || typeof value[key] === "boolean",
    )
  );
}
export function sceneFor(
  calendar: Pick<AdventCalendar, "scene">,
): SceneSettings {
  return { ...DEFAULT_SCENE, ...calendar.scene };
}
export function questionsForDoor(
  door: Door,
  calendar?: AdventCalendar,
): QuizQuestion[] {
  const questions: QuizQuestion[] = door.questions !== undefined ? [...door.questions] : door.quiz
    ? [{ title: door.title, ...door.quiz, options: [...door.quiz.options] }]
    : [];
  if (door.questions === undefined && door.showCalendarQuiz && calendar?.quiz)
    questions.push(...structuredClone(calendar.quiz.questions));
  for(const id of ["quiz:2","quiz:3"] as const) if(door.extra?.[id]) questions.push(...questionsForDoor(door.extra[id]!,calendar));
  return questions;
}
export function isCalendarQuiz(value: unknown): value is CalendarQuiz {
  return (
    record(value) &&
    string(value.title, 100) &&
    Boolean(value.title.trim()) &&
    string(value.description, 1000) &&
    Array.isArray(value.questions) &&
    value.questions.length >= 1 &&
    value.questions.length <= 30 &&
    value.questions.every((q) => isQuestion(q) && isQuestionComplete(q))
  );
}
export function isCalendar(value: unknown): value is AdventCalendar {
  if (
    !record(value) ||
    !string(value.id, 80) ||
    !/^[a-zA-Z0-9-]+$/.test(value.id) ||
    !string(value.title, 100) ||
    !value.title.trim() ||
    !string(value.description, 1000) ||
    !string(value.recipient, 100) ||
    !string(value.sender, 100) ||
    !Number.isInteger(value.year) ||
    Number(value.year) < 2020 ||
    Number(value.year) > 2100 ||
    !THEMES.includes(value.theme as Theme) ||
    !string(value.createdAt, 50) ||
    !string(value.updatedAt, 50) ||
    !Number.isFinite(Date.parse(value.createdAt)) ||
    !Number.isFinite(Date.parse(value.updatedAt))
  )
    return false;
  if (value.remote !== undefined && typeof value.remote !== "boolean")
    return false;
  if (
    value.serverAvailableDay !== undefined &&
    (!Number.isInteger(value.serverAvailableDay) ||
      Number(value.serverAvailableDay) < 0 ||
      Number(value.serverAvailableDay) > 24)
  )
    return false;
  for (const key of ["quizCounts", "serverQuizCounts"]) {
    const counts = value[key];
    if (
      counts !== undefined &&
      (!record(counts) ||
        Object.entries(counts).some(
          ([day, count]) =>
            !/^([1-9]|1[0-9]|2[0-4])$/.test(day) ||
            !Number.isInteger(count) ||
            Number(count) < 0 ||
            Number(count) > 96,
        ))
    )
      return false;
  }
  if (value.demo !== undefined && typeof value.demo !== "boolean") return false;
  if (value.scene !== undefined && !isScene(value.scene)) return false;
  if (value.greetings !== undefined && typeof value.greetings !== "boolean") return false;
  if (
    value.access !== undefined &&
    !["owner", "collaborator", "received"].includes(String(value.access))
  )
    return false;
  if (
    value.receivedSourceId !== undefined &&
    (!string(value.receivedSourceId, 80) ||
      !/^[a-zA-Z0-9-]+$/.test(value.receivedSourceId))
  )
    return false;
  if (!Array.isArray(value.doors) || value.doors.length !== 24) return false;
  if (value.quiz !== undefined && !isCalendarQuiz(value.quiz)) return false;
  const seen = new Set<number>();
  for (const door of value.doors) {
    if (
      !record(door) ||
      !Number.isInteger(door.day) ||
      Number(door.day) < 1 ||
      Number(door.day) > 24 ||
      seen.has(Number(door.day)) ||
      !Object.hasOwn(kindInfo, String(door.kind)) ||
      !string(door.title, 120) ||
      !string(door.body, 6000)
    )
      return false;
    seen.add(Number(door.day));
    if (
      door.contentOrder !== undefined &&
      (!Array.isArray(door.contentOrder) ||
        door.contentOrder.length > 22 ||
        new Set(door.contentOrder).size !== door.contentOrder.length ||
        !door.contentOrder.every((block) =>
          typeof block==="string" && ((/^(giftcard|image|audio|video|link|map|quiz|activity|scratch)(:[23])?$/.test(block) || /^(number|challenge|memory|puzzle|collect|reaction|steal|teams|either|whack|spot|luck|shell|rps|tower|punch|ring|rhythm|bid|middle|connect|stack|sleigh|higher|dice|snowball|duel|store|load)$/.test(block)) || block==="effect"),
        ))
    )
      return false;
    if(door.extra!==undefined) {
      if(!record(door.extra) || Object.keys(door.extra).length>14) return false;
      for(const [id,payload] of Object.entries(door.extra)) {
        if(!/^(giftcard|image|audio|video|link|quiz|activity|scratch):[23]$/.test(id) || !record(payload) || payload.day!==door.day || payload.extra!==undefined ||
          payload.kind!=="message" || payload.title!=="" || payload.body!=="" ||
          !Array.isArray(payload.contentOrder) || payload.contentOrder.length!==1 || payload.contentOrder[0]!==id.split(":")[0]) return false;
        const fields:Record<string,string[]>={giftcard:["giftCard"],image:["image","imageAlt"],audio:["audio"],video:["videoUrl"],link:["link"],quiz:["questions"],activity:["activity"],scratch:["scratch"]};
        const allowed=new Set(["day","kind","title","body","contentOrder",...fields[id.split(":")[0]]]);
        if(Object.keys(payload).some(key=>!allowed.has(key))) return false;
        const child={...payload,contentOrder:[id.split(":")[0]]};
        if(!isCalendar({...value,doors:(value.doors as Door[]).map(d=>d.day===door.day ? child : emptyDoor(d.day))})) return false;
        if(doorBlockOrder(child as unknown as Door).some(block=>block!==id.split(":")[0])) return false;
      }
    }
    if(door.contentOrder?.some((id:unknown)=>typeof id==="string" && id.includes(":") && !(record(door.extra) && door.extra[id]))) return false;
    if(door.prize!==undefined) {
      const prize=door.prize as unknown;
      if(!record(prize) || !Number.isInteger(prize.places) || Number(prize.places)<1 || Number(prize.places)>10 || (prize.basis!==undefined && prize.basis!=="day" && prize.basis!=="total") || !record(prize.door) || prize.door.day!==door.day || prize.door.prize!==undefined) return false;
      const child=prize.door as unknown as Door;
      const fields=new Set(["day","kind","title","body","contentOrder","extra","giftCard","image","imageAlt","audio","videoUrl","link","map","activity","scratch"]);
      if(Object.keys(child).some(key=>!fields.has(key)) || doorBlockOrder(child).some(id=>!(PRIZE_BLOCKS as readonly string[]).includes(blockKind(id)))) return false;
      if(!isCalendar({...value,doors:(value.doors as Door[]).map(d=>d.day===door.day ? child : emptyDoor(d.day))})) return false;
    }
    if (
      door.activity !== undefined &&
      (!record(door.activity) ||
        !string(door.activity.title, 120) ||
        !string(door.activity.body, 3000))
    )
      return false;
    if (door.number !== undefined && (!record(door.number) || !string(door.number.prompt, 300) || !scoreSetting(door.number.maxScore))) return false;
    if (door.challenge !== undefined && (!record(door.challenge) || !string(door.challenge.title, 120) || !string(door.challenge.body, 3000) || !scoreSetting(door.challenge.maxScore))) return false;
    if (door.collect !== undefined && (!record(door.collect) || !scoreSetting(door.collect.maxScore) || (door.collect.boxes !== undefined && (!Number.isInteger(door.collect.boxes) || Number(door.collect.boxes) < 2 || Number(door.collect.boxes) > COLLECT_MAX_BOXES)))) return false;
    if (door.reaction !== undefined && (!record(door.reaction) || !string(door.reaction.target, 3000) || !(door.reaction.target.startsWith("sym:") ? MEMORY_SYMBOLS.includes(door.reaction.target.slice(4) as MemorySymbol) : isImageSource(door.reaction.target)) ||
      !(REACTION_COUNTS as readonly number[]).includes(Number(door.reaction.count)))) return false;
    if (door.steal !== undefined && (!record(door.steal) || !scoreSetting(door.steal.maxScore))) return false;
    if (door.tower !== undefined && (!record(door.tower) || !(TOWER_SPEEDS as readonly string[]).includes(String(door.tower.speed)))) return false;
    for (const [game, limits] of [[door.punch, PUNCH_LIMITS], [door.ring, RING_LIMITS], [door.rhythm, RHYTHM_LIMITS]] as const)
      if (game !== undefined && (!record(game) || !(limits as readonly number[]).includes(Number(game.timeLimit)))) return false;
    if (door.bid !== undefined && (!record(door.bid) || (door.bid.groupSize !== undefined && (!Number.isInteger(door.bid.groupSize) || Number(door.bid.groupSize) < 2 || Number(door.bid.groupSize) > 99)))) return false;
    if (door.middle !== undefined && (!record(door.middle) || (door.middle.groupSize !== undefined && (!Number.isInteger(door.middle.groupSize) || Number(door.middle.groupSize) < 3 || Number(door.middle.groupSize) > 99)))) return false;
    if (door.connect !== undefined && (!record(door.connect) || !(CONNECT_SIZES as readonly number[]).includes(Number(door.connect.size)) || !Number.isInteger(door.connect.pairs) ||
      Number(door.connect.pairs) < CONNECT_MIN_PAIRS || Number(door.connect.pairs) > connectMaxPairs(Number(door.connect.size)) ||
      !Number.isInteger(door.connect.timeLimit) || Number(door.connect.timeLimit) < 10 || Number(door.connect.timeLimit) > 3600)) return false;
    if (door.stack !== undefined && (!record(door.stack) || !(STACK_COUNTS as readonly number[]).includes(Number(door.stack.stacks)) ||
      !Number.isInteger(door.stack.timeLimit) || Number(door.stack.timeLimit) < 10 || Number(door.stack.timeLimit) > 3600)) return false;
    if (door.sleigh !== undefined && record(door.sleigh) && door.sleigh.size !== undefined && !(SLEIGH_SIZES as readonly number[]).includes(Number(door.sleigh.size))) return false;
    if (door.snowball !== undefined && record(door.snowball) && door.snowball.size !== undefined && !(SNOWBALL_SIZES as readonly number[]).includes(Number(door.snowball.size))) return false;
    if (door.duel !== undefined && record(door.duel) && door.duel.cards !== undefined && !(DUEL_CARD_COUNTS as readonly number[]).includes(Number(door.duel.cards))) return false;
    if (door.load !== undefined && record(door.load) && door.load.weights !== undefined && !(LOAD_COUNTS as readonly number[]).includes(Number(door.load.weights))) return false;
    if (door.higher !== undefined && (!record(door.higher) || !Number.isInteger(door.higher.rounds) || Number(door.higher.rounds) < HIGHER_ROUNDS.min || Number(door.higher.rounds) > HIGHER_ROUNDS.max)) return false;
    for (const game of [door.connect, door.stack]) if (game !== undefined && record(game) && (!scoreSetting(game.maxScore) || !scoreSetting(game.minusScore))) return false;
    for (const gamble of [door.luck, door.shell, door.rps, door.tower, door.punch, door.ring, door.rhythm, door.bid, door.middle, door.sleigh, door.higher, door.dice, door.snowball, door.duel, door.store, door.load]) if (gamble !== undefined && (!record(gamble) || !scoreSetting(gamble.maxScore))) return false;
    if (door.store !== undefined && record(door.store) && !scoreSetting(door.store.minusScore)) return false;
    if (door.either !== undefined && (!record(door.either) || !string(door.either.question, 300) || !string(door.either.a, 80) || !string(door.either.b, 80) || !scoreSetting(door.either.maxScore))) return false;
    if (door.teams !== undefined && (!record(door.teams) || !TEAM_COUNTS.includes(door.teams.count as TeamCount) || !Array.isArray(door.teams.prizes) ||
      door.teams.prizes.length !== door.teams.count || !door.teams.prizes.every((value) => Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 100))) return false;
    if (door.whack !== undefined && (!record(door.whack) || !(WHACK_GRIDS as readonly number[]).includes(Number(door.whack.grid)) || !WHACK_VALID_LIMITS.includes(Number(door.whack.timeLimit)))) return false;
    if (door.spot !== undefined && (!record(door.spot) || !(SPOT_CHARACTERS as readonly string[]).includes(String(door.spot.character)) ||
      (door.spot.part !== undefined && !(SPOT_PARTS as readonly string[]).includes(String(door.spot.part))) ||
      (door.spot.variant !== undefined && (!Number.isInteger(door.spot.variant) || Number(door.spot.variant) < 1 || Number(door.spot.variant) > SPOT_VARIANTS)) ||
      !Number.isInteger(door.spot.timeLimit) || Number(door.spot.timeLimit) < 3 || Number(door.spot.timeLimit) > 600)) return false;
    for (const game of [door.memory, door.puzzle, door.reaction, door.whack, door.spot]) if (game !== undefined && record(game) && (!scoreSetting(game.maxScore) || !scoreSetting(game.minusScore))) return false;
    for (const block of [door.number, door.challenge, door.memory, door.puzzle, door.collect, door.reaction, door.steal, door.either, door.whack, door.spot, door.luck, door.shell, door.rps, door.tower, door.punch, door.ring, door.rhythm, door.bid, door.middle, door.connect, door.stack, door.sleigh, door.higher, door.dice, door.snowball, door.duel, door.store, door.load]) if (block !== undefined && record(block) && !isAuthorNote(block)) return false;
    if (door.memory !== undefined && (!record(door.memory) || ![4, 5, 6].includes(door.memory.size as number) || (door.memory.rows !== undefined && (door.memory.size === 6 || !MEMORY_ROWS[door.memory.size as 4 | 5].includes(door.memory.rows as MemoryRows))) || !Array.isArray(door.memory.cards) ||
      door.memory.cards.length !== memoryPairs(door.memory.size as MemorySize, door.memory.rows as MemoryRows | undefined) || !door.memory.cards.every(card => string(card, 3000) && (MEMORY_SYMBOLS.includes(card.slice(4) as MemorySymbol) && card.startsWith("sym:") || isImageSource(card))) ||
      !Number.isInteger(door.memory.timeLimit) || Number(door.memory.timeLimit) < 10 || Number(door.memory.timeLimit) > 3600)) return false;
    if (door.puzzle !== undefined && (!record(door.puzzle) || ![3, 4, 5].includes(Number(door.puzzle.size)) || !string(door.puzzle.image, 3000) || (door.puzzle.image !== "" && !isImageSource(door.puzzle.image)) ||
      !Number.isInteger(door.puzzle.timeLimit) || Number(door.puzzle.timeLimit) < 10 || Number(door.puzzle.timeLimit) > 3600)) return false;
    if (door.map !== undefined && (!record(door.map) || !string(door.map.query, 300) || !string(door.map.url, 2000) || (door.map.url !== "" && !safeLink(door.map.url)))) return false;
    if (door.scratch !== undefined && (!record(door.scratch) || !string(door.scratch.text, 3000) || !string(door.scratch.image, 3000) || (door.scratch.image && !isImageSource(door.scratch.image)))) return false;
    if (
      door.questions !== undefined &&
      (!Array.isArray(door.questions) ||
        door.questions.length > 32 ||
        !door.questions.every(isQuestion))
    )
      return false;
    if (door.giftCard !== undefined) {
      const gift = door.giftCard;
      if (
        !record(gift) ||
        !string(gift.merchant, 100) ||
        typeof gift.amount !== "number" ||
        !Number.isFinite(gift.amount) ||
        gift.amount < 0 ||
        gift.amount > 1000000 ||
        gift.currency !== "NOK" ||
        !string(gift.code, 500) ||
        !string(gift.url, 2000) ||
        (gift.url !== "" && !safeLink(gift.url)) ||
        !string(gift.expiresOn, 10) ||
        (gift.expiresOn !== "" &&
          (!/^\d{4}-\d{2}-\d{2}$/.test(gift.expiresOn) ||
            !Number.isFinite(Date.parse(gift.expiresOn)) ||
            new Date(gift.expiresOn).toISOString().slice(0, 10) !==
              gift.expiresOn))
      )
        return false;
    }
    if (door.showCalendarQuiz && !value.quiz) return false;
    if (
      door.showCalendarQuiz !== undefined &&
      typeof door.showCalendarQuiz !== "boolean"
    )
      return false;
    if (
      door.image !== undefined &&
      !isImageSource(door.image)
    )
      return false;
    if (door.audio !== undefined && !isAudioSource(door.audio)) return false;
    if (door.imageAlt !== undefined && !string(door.imageAlt, 300))
      return false;
    if (
      door.videoUrl !== undefined &&
      (!string(door.videoUrl, 500) ||
        (door.videoUrl !== "" && !youtubeId(door.videoUrl)))
    )
      return false;
    if (
      door.link !== undefined &&
      (!record(door.link) ||
        !string(door.link.label, 100) ||
        !string(door.link.url, 2000) ||
        (door.link.url !== "" && !safeLink(door.link.url)))
    )
      return false;
    if (
      door.effect !== undefined &&
      !DOOR_EFFECTS.includes(door.effect as DoorEffect)
    )
      return false;
    if (
      door.quiz !== undefined &&
      (!record(door.quiz) ||
        !Array.isArray(door.quiz.options) ||
        door.quiz.options.length < 2 ||
        door.quiz.options.length > 4 ||
        !door.quiz.options.every((o) => string(o, 180)) ||
        !Number.isInteger(door.quiz.answerIndex) ||
        Number(door.quiz.answerIndex) < 0 ||
        Number(door.quiz.answerIndex) >= door.quiz.options.length ||
        !string(door.quiz.explanation, 1000))
    )
      return false;
  }
  return true;
}
export function parseBackup(text: string): AppData {
  if (text.length > 100000000)
    throw new Error("Filen er for stor. Maksimal størrelse er 100 MB.");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Filen er ikke en gyldig Luke-sikkerhetskopi.");
  }
  if (
    !record(value) ||
    value.version !== 1 ||
    !Array.isArray(value.calendars) ||
    value.calendars.length > 100 ||
    !value.calendars.every(isCalendar) ||
    new Set(value.calendars.map((c) => c.id)).size !== value.calendars.length ||
    !record(value.preferences) ||
    !string(value.preferences.name, 60) ||
    typeof value.preferences.snow !== "boolean"
  )
    throw new Error("Sikkerhetskopien har ugyldig eller ufullstendig innhold.");
  return value as unknown as AppData;
}

/** Deler en setning i ord for setningsgåten (maks 12 ord). */
export function sentenceWords(text:string):string[] {return text.trim().split(/\s+/).filter(Boolean);}
export const SENTENCE_MAX_WORDS = 12;
/** Hvilken konkurransetype en quizblokk er. */
export function quizBlockType(door:Door,id:DoorBlockId):"quiz"|"timed"|"sentence" {
  const questions=blockDoor(door,id).questions;
  if(questions?.some(question=>question.sentence)) return "sentence";
  return questions?.some(question=>question.timeLimit) ? "timed" : "quiz";
}

/** Tegnede symboler til memorykort (se memory-symbols.tsx). */
export const MEMORY_SYMBOLS = ["star","tree","bell","heart","snowflake","gift","candy","mitten","moon","candle","bauble","stocking","cookie","cocoa","house","holly","sled","angel"] as const;
export type MemorySymbol = (typeof MEMORY_SYMBOLS)[number];
export type MemorySize = 4 | 5 | 6;
export type MemoryRows = 2 | 3 | 4 | 6;
/** Gyldige rader for hver bredde (6 × 6 har alltid 6). */
export const MEMORY_ROWS: Record<MemorySize, readonly MemoryRows[]> = { 4: [2, 3, 4], 5: [4, 6], 6: [6] };
export function memoryRows(size: MemorySize, rows?: MemoryRows): number { return size === 6 ? 6 : rows ?? 4; }
export function memoryPairs(size: MemorySize, rows?: MemoryRows): number { return size * memoryRows(size, rows) / 2; }
export function defaultMemoryCards(size: MemorySize, rows?: MemoryRows): string[] { return MEMORY_SYMBOLS.slice(0, memoryPairs(size, rows)).map(symbol => `sym:${symbol}`); }
/** Konkurranser som lagres som innsendinger (ikke quizsvar). */
export const ENTRY_BLOCKS = ["number","challenge","memory","puzzle","collect","reaction","steal","either","whack","spot","luck","shell","rps","tower","punch","ring","rhythm","bid","middle","connect","stack","sleigh","higher","dice","snowball","duel","store","load"] as const;
export type EntryBlock = (typeof ENTRY_BLOCKS)[number];
export function isEntryBlock(value: string): value is EntryBlock { return (ENTRY_BLOCKS as readonly string[]).includes(value); }

/** Har kalenderen konkurranser (quiz eller innsendinger)? */
export function hasCompetitions(calendar: AdventCalendar): boolean {
  return calendar.doors.some(door => questionsForDoor(door, calendar).some(isQuestionComplete) || ENTRY_BLOCKS.some(block => block === "puzzle" ? !!door.puzzle?.image : !!door[block]));
}
