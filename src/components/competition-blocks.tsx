"use client";
import { backgroundOk, forgetShared, sharedRpc } from "@/lib/cloud/shared-rpc";
import { EXAMPLE_NAMES, exampleCollectCounts, exampleEitherCounts, exampleNumberCounts, exampleRandom } from "@/lib/examples";
import { AvatarFigure } from "./avatar";
import type { Avatar } from "@/lib/avatar";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { AdventCalendar, AuthorNote, Door, EntryBlock, MemorySymbol } from "@/lib/model";
import { MEMORY_SYMBOLS, collectValues, memoryRows } from "@/lib/model";
import { authMessage, rpcForUser, rpcWithRetry } from "@/lib/cloud/client";
import { uploadMedia } from "@/lib/cloud/media";
import { compressImage } from "@/lib/storage";
import { useAccount } from "./account-provider";
import { useDemo } from "./demo-context";
import { Icon, type IconName } from "./icons";
import { AudioPlayer, MediaImage, useMedia, usePreloadedImages } from "./media";
import { AudioInput } from "./audio-input";
import { VideoBlock } from "./door-content";
import { VideoLinkButton, VideoLinkField, useVideoField } from "./video-link";
import { youtubeId } from "@/lib/model";
import { MemorySymbolArt } from "./memory-symbols";
import { AuthorComment, clock, stopwatch } from "./door-quiz-player";
import { useDragReorder } from "./drag-reorder";
import { eitherPoints, rpsPoints, stealPoints, type RpsChoice, collectPoints, competitionPoints, entryScoring, hasMinus, numberShare, reactionPerformance, timedPerformance, type BlockScore, type DayScores, type Scoring, type StealChoice } from "@/lib/scoring";
import { ScoreBadge, ScoreLine } from "./score-parts";
import { centerCompetition, confirmStart, startDelay } from "@/lib/center-competition";
import { notifyOwner } from "./push-prompt";
import { SpotFigure, spotPartAt, spotPartNames } from "./spot-figure";
import { GAMBLE_ROUNDS, LUCK_CARDS, LUCK_GOLD, SHELL_SPEED, gamblePoints, whackCounts } from "@/lib/model";
import { localGamble, type GambleAction, type GambleGame, type GambleKind, type GambleOutcome } from "@/lib/gamble";
import { HIGHER_ROUNDS, higherPoints } from "@/lib/more-games";
import { firstNameOf } from "@/lib/duels";
import { giftColors, whackSchedule } from "@/lib/whack";
import { whackPoints } from "@/lib/scoring";

export type EntryInfo = { value: { number?: number; text?: string; image?: string | null; audio?: string | null; video?: string | null; box?: number; choice?: "share" | "steal" | "guess" | "a" | "b" | "rock" | "paper" | "scissors" | (string & {}); ms?: number | null; ok?: boolean; reason?: "early" | "wrong" | "late" | null; hits?: number; elves?: number; misses?: number; rounds?: number; outcome?: "stopped" | "won" | "lost"; clientSeconds?: number; count?: number; best?: number; stack?: number[][]; tries?: number; bid?: number; pick?: number }; seconds?: number | null; rank?: number | null; scored?: boolean; points?: number };
export type EntryState = { entries: Partial<Record<EntryBlock, EntryInfo>>; numbers?: Record<string, number> | null; boxes?: Record<string, number> | null; either?: Record<string, number> | null; started?: Record<string, string>; now?: string; scores?: DayScores;
  /** Dagen er over: velg et tall, poengsamling og enten eller kan ikke velges lenger (fra tjeneren). */
  closed?: boolean;
  /** Hvem som valgte hva (nøkkel: tallet, boksen eller «a»/«b»). Eieren hele tiden, mottakerne når dagen er over. */
  pickers?: Partial<Record<PickBlock, Record<string, Picker[]>>>;
  /** Eieren i «Svar dag for dag»: partner og partnerens valg slik det står nå (som om dagen var over). */
  live?: Partial<Record<"steal" | "rps" | "snowball" | "duel" | "store" | "load", { partner: string | null; partnerChoice: string | null; waiting?: boolean }>>;
  /** Eieren: hvem hver deltaker er mot i motspillene (også før de har valgt). */
  opponents?: Partial<Record<"steal" | "rps" | "snowball" | "duel" | "store" | "load", string | null>>;
  /** Eieren i «Svar dag for dag»: deltakeren som vises (for å hente gruppen i «Kjøp potten» og «Midten»). */
  subject?: string };
/** Påbegynt spill på denne enheten: starttid og fremdrift, så det fortsetter når luka åpnes igjen. */
type GameSession = { startedAt: number; skew?: number; /** Tjenerens starttid (ms). Nystartet spill bruker telefonens klokke som startedAt, så denne trengs for å kjenne igjen økten. */ server?: number; found?: number[]; moves?: number; tiles?: number[]; hits?: number[]; misses?: number; /** Koble gavene: veiene. Gavestabling: stablene. */ paths?: number[][] };
const sessionKey = (calendarId: string, day: number, block: string) => `luke:game:${calendarId}:${day}:${block}`;
function readSession(key: string): GameSession | null {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
function writeSession(key: string, session: GameSession | null) {
  try { if (session) localStorage.setItem(key, JSON.stringify(session)); else localStorage.removeItem(key); } catch {}
}
/** Nullstill forhåndsvisningens konkurranser på denne enheten («Start på nytt»). */
export function clearLocalCompetitions(calendarId: string) {
  try {
    for (const key of Object.keys(localStorage))
      if ([`luke:entries:${calendarId}:`, `luke:game:${calendarId}:`, `luke:timed-used:${calendarId}:`, `luke:timed-start:${calendarId}:`, `luke:timed-start:v2:${calendarId}:`].some((prefix) => key.startsWith(prefix))) localStorage.removeItem(key);
  } catch {}
}

export const entryNames: Record<EntryBlock, string> = { number: "Velg et tall", challenge: "Utfordring", memory: "Memory", puzzle: "Puslespill", collect: "Poengsamling", reaction: "Reaksjonstid", steal: "Del eller stjel", either: "Enten eller", whack: "Treff nissen", spot: "Finn forskjellen", luck: "Prøv lykken", shell: "Følg koppen", rps: "Stein, saks, papir", tower: "Tårn", punch: "Slå nissen", ring: "Trykk", rhythm: "Rytme", bid: "Kjøp potten", middle: "Midten", connect: "Koble gavene", stack: "Gavestabling", sleigh: "Nissesleden", higher: "Høyere eller lavere", dice: "Terningkast" , snowball: "Snøballkrig", duel: "Kortduell", store: "Nissens lager", load: "Sledelasten" };
export const entryIcons: Record<EntryBlock, IconName> = { number: "dice", challenge: "trophy", memory: "cards", puzzle: "puzzle", collect: "coins", reaction: "bolt", steal: "pair", either: "fork", whack: "mallet", spot: "spot", luck: "clover", shell: "cup", rps: "fist", tower: "stack", punch: "glove", ring: "orbit", rhythm: "note", bid: "gavel", middle: "middle", connect: "connect", stack: "sort", sleigh: "sleigh", higher: "updown", dice: "die" , snowball: "snowball", duel: "cards", store: "warehouse", load: "kettlebell" };
/** Poengene for en konkurranse: fra tjeneren når de finnes, ellers fra innsendingen på denne enheten. */
export function entryScore(state: EntryState | null | undefined, block: EntryBlock): BlockScore | null {
  const server = state?.scores?.[block];
  if (server) return server;
  const entry = state?.entries[block];
  return entry ? { points: entry.points ?? 0, done: true } : null;
}
/** Poeng for et spill på tid når man er alene (forhåndsvisning). */
export function localGamePoints(scoring: Scoring, seconds: number, limit: number) {
  return competitionPoints(scoring, timedPerformance(seconds, limit), 0);
}
/** Velg et tall alene: hele andelen (maks poeng). */
function entryScoringFor(calendar: AdventCalendar, day: number) {
  const door = calendar.doors.find((item) => item.day === day);
  return door ? entryScoring(door, "number") : { max: 100, minus: 0 };
}
export function localNumberPoints(scoring: Scoring, numbers: Record<string, number>, mine: number) {
  return Math.round(scoring.max * numberShare(numbers, mine) / 100);
}

/** Innsendinger for én luke: fra tjeneren for mottakere, ellers lagret på denne enheten (forhåndsvisning). */
export function useEntries(calendar: AdventCalendar, day: number, readOnly: boolean, given?: EntryState) {
  const { user } = useAccount();
  const demo = useDemo();
  // Bare mottakere lagrer på tjeneren; eier og samarbeidspartnere ser forhåndsvisning (lagres på enheten).
  const remote = !demo && calendar.access === "received" && !readOnly;
  const key = `luke:entries:${calendar.id}:${day}`;
  const [state, setState] = useState<EntryState | null>(() => given ?? null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (given) { setState(given); return; }
    // Velgerens forhåndsvisning: alltid blank, ingenting lagres.
    if (demo) { setState({ entries: {} }); return; }
    if (remote) {
      if (!user) return;
      let alive = true;
      // Hentes på nytt jevnlig, så fordelingen i «Velg et tall» og poengene følger med når andre svarer.
      const load = () => void sharedRpc(user.id, "get_luke_entries", { p_calendar_id: calendar.id, p_day: day }).then(({ data, error }) => {
        if (!alive) return;
        if (error) setError(authMessage(error)); else { setError(""); setState(data as EntryState); }
      });
      load();
      const timer = setInterval(() => { if (backgroundOk()) load(); }, 30000);
      const visible = () => { if (document.visibilityState === "visible") load(); };
      document.addEventListener("visibilitychange", visible);
      return () => { alive = false; clearInterval(timer); document.removeEventListener("visibilitychange", visible); };
    }
    try {
      const stored: EntryState = JSON.parse(localStorage.getItem(key) ?? "null") ?? { entries: {} };
      // Tall valgt før eksempeldeltakerne fikk tall: legg dem til, og regn ut poengene på nytt.
      const mine = stored.entries.number?.value.number;
      if (mine && Object.values(stored.numbers ?? {}).reduce((sum, value) => sum + value, 0) <= 1) {
        stored.numbers = exampleNumberCounts(calendar.id, day, mine);
        stored.entries.number = { ...stored.entries.number!, points: localNumberPoints(entryScoringFor(calendar, day), stored.numbers, mine) };
        localStorage.setItem(key, JSON.stringify(stored));
      }
      setState(stored);
    } catch { setState({ entries: {} }); }
  }, [remote, key, user?.id, given]);
  async function submit(block: EntryBlock, value: EntryInfo["value"], local?: Partial<EntryInfo>) {
    if (readOnly) return;
    if (remote) {
      // Innsendingen må ikke gå tapt: prøv på nytt ved forbigående feil.
      const { data, error } = await rpcWithRetry(user?.id ?? null, "submit_luke_entry", { p_calendar_id: calendar.id, p_day: day, p_block: block, p_value: value });
      if (error) throw error;
      forgetShared("get_luke_entries");
      if (block === "challenge" && user) notifyOwner(user.id, calendar.id, "challenge", day);
      const next = data as EntryState & { partial?: boolean };
      // Travel database: svaret er lagret, men poengene ble ikke regnet ut. Vis de lokale poengene til neste henting.
      if (next.partial) setState((previous) => ({
        ...(previous ?? { entries: {} }), started: next.started, now: next.now,
        entries: Object.fromEntries(Object.entries(next.entries).map(([name, entry]) => [name, { ...entry, points: name === block ? local?.points ?? 0 : previous?.entries[name as EntryBlock]?.points ?? 0 }])),
        scores: Object.fromEntries(Object.entries(previous?.scores ?? {}).filter(([name]) => name !== block)),
      }));
      else setState(next);
      return;
    }
    if (demo) {
      setState((previous) => ({ ...(previous ?? { entries: {} }), entries: { ...(previous?.entries ?? {}), [block]: { value, rank: null, points: 0, ...local } } }));
      demo.restart();
      return;
    }
    setState((previous) => {
      // Flere konkurranser i samme luke deler lagringen: les det som allerede er lagret,
      // så en innsending ikke skriver over en annen (f.eks. utfordringen over tallet).
      let stored: EntryState | null = null;
      try { stored = JSON.parse(localStorage.getItem(key) ?? "null"); } catch {}
      const base: EntryState = { ...(previous ?? { entries: {} }), ...(stored ?? {}), entries: { ...(previous?.entries ?? {}), ...(stored?.entries ?? {}) } };
      if (base.entries[block]) return base;
      const next: EntryState = { ...base, entries: { ...base.entries, [block]: { value, rank: null, points: 0, ...local } } };
      // Forhåndsvisning: eksempeldeltakerne har også valgt et tall (samme tall som i konkurranseoversikten).
      if (block === "number" && value.number) next.numbers = exampleNumberCounts(calendar.id, day, value.number);
      if (block === "either" && (value.choice === "a" || value.choice === "b")) next.either = exampleEitherCounts(calendar.id, day, value.choice as "a" | "b");
      if (block === "collect" && value.box) next.boxes = exampleCollectCounts(calendar.id, day, value.box, collectValues(calendar.doors.find((item) => item.day === day)?.collect?.boxes));
      // Lyd fra denne økten (blob:) lagres ikke på enheten.
      try { localStorage.setItem(key, JSON.stringify(next, (field, item) => field === "audio" && typeof item === "string" && item.startsWith("blob:") ? null : item)); } catch {}
      return next;
    });
  }
  async function start(block: GameBlock | "reaction"): Promise<{ startedAt: number; skew: number }> {
    if (!remote) return { startedAt: Date.now(), skew: 0 };
    const { data, error } = await rpcWithRetry(user?.id ?? null, "start_luke_game", { p_calendar_id: calendar.id, p_day: day, p_block: block });
    if (error) throw error;
    const result = data as { startedAt: string; now: string };
    return { startedAt: Date.parse(result.startedAt), skew: Date.parse(result.now) - Date.now() };
  }
  return { state, error, submit, start, remote, user, replace: setState };
}

export function Section({ block, children, title, readOnly = false, badge }: { block: EntryBlock; title: string; children: React.ReactNode; readOnly?: boolean; badge?: Scoring | null }) {
  const minusUnit = minusUnitFor(block);
  return (
    <section className={`competition-block competition-${block}${readOnly ? " is-summary" : ""}`}>
      {!readOnly && <h3 className="competition-heading">
        <span className="competition-marks"><span className={`competition-mark is-${block}`} title={entryNames[block]}><Icon name={entryIcons[block]} size={20} /><span className="sr-only">{entryNames[block]}</span></span></span>
        <span>{title}</span>
        {badge && <ScoreBadge scoring={block === "whack" ? { ...badge, minus: Math.min(10, badge.minus) } : badge} withMinus={hasMinus(block)} minusUnit={minusUnit} />}
      </h3>}
      {children}
    </section>
  );
}

/** Oversikten: konkurransen er ikke spilt (samme oppsett som de andre: tegn, navn og 0 poeng). */
export function NotPlayed({ block }: { block: EntryBlock }) {
  return <div className="timed-quiz"><SummaryHeader block={block} points={0} /><p className="quiz-not-answered">Ikke spilt</p></div>;
}
/** Overskrift inne i boksen i oversikten: tegn, navn og poeng. */
/** Eieren («Svar dag for dag»): hvem deltakeren er mot i dag, også før noen har valgt. */
export function OwnerOpponent({ given, block, label = "Motstander" }: { given?: EntryState; block: "steal" | "rps" | "snowball" | "duel" | "store" | "load"; label?: string }) {
  const known = given?.opponents && block in given.opponents;
  const name = known ? given?.opponents?.[block] : given?.live?.[block]?.partner;
  if (!known && name === undefined) return null;
  return (
    <div className="steal-partner owner-opponent">
      <span><small>{label}</small><strong>{name ?? "Ingen motstander"}</strong></span>
    </div>
  );
}
export function SummaryHeader({ block, points, detail }: { block: EntryBlock; points?: number; detail?: string }) {
  return (
    <header className="timed-quiz-header">
      <strong><Icon name={entryIcons[block]} size={16} />{entryNames[block]}</strong>
      {detail !== "" && <span className="timed-quiz-used">{detail ?? `${points ?? 0} poeng`}</span>}
    </header>
  );
}

/** Avsenderens «Kommentar til besvarelsen», vist i luka etter gjennomføring (ikke i oversikten). */
export function EntryNote({ note, sender, show }: { note?: AuthorNote; sender: string; show: boolean }) {
  if (!show || !note) return null;
  return <AuthorComment sender={sender} text={note.explanation?.trim() || undefined} image={note.explanationImage || undefined} audio={note.explanationAudio || undefined} video={note.explanationVideo || undefined} />;
}

/* ---------------- Velg et tall ---------------- */
/** Fordelingen i «Velg et tall» fra tjeneren, oppdatert jevnlig (brukes i konkurranseoversikten). */
function useLiveNumbers(calendar: AdventCalendar, day: number, enabled: boolean, field: "numbers" | "boxes" | "either" = "numbers") {
  const { user } = useAccount();
  const [numbers, setNumbers] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    if (!enabled || !user) return;
    let alive = true;
    const load = () => void sharedRpc(user.id, "get_luke_entries", { p_calendar_id: calendar.id, p_day: day }).then(({ data, error }) => {
      if (alive && !error) setNumbers((data as EntryState | null)?.[field] ?? null);
    });
    load();
    const timer = setInterval(() => { if (backgroundOk()) load(); }, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, [enabled, user?.id, calendar.id, day, field]);
  return numbers;
}
export type PickBlock = "number" | "collect" | "either";
export type Picker = { name: string; at?: string | null; self?: boolean };
type ChoiceRow = { block: string; person: { name: string; self: boolean }; value: { number?: number; box?: number; choice?: string }; at?: string | null };
const choiceCache = new Map<string, Promise<ChoiceRow[]>>();
/** Hvem som valgte hva i en luke: fra tilstanden (eieren, gårsdagens resultater), ellers hentet når dagen er over (mottakere). */
function usePickers(calendar: AdventCalendar, day: number, block: PickBlock, state: EntryState | null | undefined) {
  const { user } = useAccount();
  const given = state?.pickers?.[block];
  const fetchIt = !given && calendar.access === "received" && !!state?.closed && !!user;
  const [fetched, setFetched] = useState<Record<string, Picker[]> | null>(null);
  useEffect(() => {
    if (!fetchIt || !user) return;
    let alive = true;
    const key = `${calendar.id}:${day}`;
    if (!choiceCache.has(key)) choiceCache.set(key, Promise.resolve(rpcForUser(user.id, "get_luke_day_choices", { p_calendar_id: calendar.id, p_day: day })).then(({ data, error }) => (error ? [] : ((data as ChoiceRow[] | null) ?? []))).catch(() => []));
    void choiceCache.get(key)!.then((rows) => { if (alive) setFetched(pickersFrom(rows)[block] ?? null); });
    return () => { alive = false; };
  }, [fetchIt, user?.id, calendar.id, day, block]);
  return given ?? fetched;
}
/** Radene fra tjeneren gruppert per valg. */
export function pickersFrom(rows: readonly ChoiceRow[]): Partial<Record<PickBlock, Record<string, Picker[]>>> {
  const out: Partial<Record<PickBlock, Record<string, Picker[]>>> = {};
  for (const row of rows) {
    if (row.block !== "number" && row.block !== "collect" && row.block !== "either") continue;
    const key = String(row.block === "number" ? row.value.number : row.block === "collect" ? row.value.box : row.value.choice);
    ((out[row.block] ??= {})[key] ??= []).push({ name: row.person.name, at: row.at, self: row.person.self });
  }
  return out;
}
function pickTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return `${date.toLocaleDateString("nb-NO", { day: "numeric", month: "short" })} kl. ${date.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit" }).replace(":", ".")}`;
}
/** Enkel liste over hvem som valgte et alternativ, med tidspunktet (tidligst først). */
function PickerList({ label, people }: { label: string; people: readonly Picker[] }) {
  const sorted = [...people].sort((a, b) => (Date.parse(a.at ?? "") || 0) - (Date.parse(b.at ?? "") || 0));
  return (
    <div className="picker-list" role="region" aria-label={`Valgte ${label}`}>
      <p className="picker-list-title"><strong>{label}</strong><small>{sorted.length} valgte</small></p>
      {sorted.length ? <ul>{sorted.map((person, index) => <li key={index} className={person.self ? "is-self" : ""}><span>{person.name}</span><small>{pickTime(person.at)}</small></li>)}</ul> : <p className="field-help">Ingen valgte dette.</p>}
    </div>
  );
}

export function NumberBlock({ door, calendar, readOnly = false, given, result = false }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState; result?: boolean }) {
  const { state, error, submit } = useEntries(calendar, door.day, readOnly, given);
  const [choice, setChoice] = useState<number | null>(null);
  const [sending, setSending] = useState(false), [failure, setFailure] = useState("");
  const mine = state?.entries.number;
  const chosen = mine?.value.number ?? null;
  const live = useLiveNumbers(calendar, door.day, readOnly && !result && calendar.access === "received" && chosen !== null);
  const numbers = live ?? state?.numbers ?? null;
  const pickers = usePickers(calendar, door.day, "number", state);
  const [browse, setBrowse] = useState<string | null>(null);
  const total = numbers ? Object.values(numbers).reduce((sum, value) => sum + value, 0) : 0;
  const scoring = entryScoring(door, "number");
  const score = entryScore(state, "number");
  // Mottakere: resultatet vises når alle har valgt eller dagen er over (forhåndsvisningen viser det med en gang).
  const waiting = calendar.access === "received" && chosen !== null && !!score?.provisional;
  const closed = calendar.access === "received" && !readOnly && !!state?.closed;
  const [opened, open] = useOpened(calendar, door.day, "number");
  if (!readOnly && !closed && chosen === null && !opened) return (
    <Section block="number" title="Velg et tall" badge={scoring}>
      <EntryStart title="Trykk for å starte Velg et tall" onStart={open}>Velg et tall fra 1 til 5. Jo flere som velger det samme tallet som deg, jo færre poeng får du – <strong>det lønner seg å være alene om tallet ditt</strong>.</EntryStart>
    </Section>
  );
  return (
    <Section readOnly={readOnly} block="number" title="Velg et tall" badge={scoring}>
      <div className="number-game">
        {readOnly && <SummaryHeader block="number" points={score?.points} detail={result ? "" : undefined} />}
        {door.number?.prompt && <p className="competition-prompt">{door.number.prompt.trim() === "Skriv et tall!" ? "Velg et tall!" : door.number.prompt}</p>}
        <div className="number-choices" role="radiogroup" aria-label="Velg et tall">
          {[1, 2, 3, 4, 5].map((value) => {
            const picked = (chosen ?? choice) === value;
            const count = numbers?.[String(value)] ?? 0;
            return (
              <button key={value} type="button" role="radio" aria-checked={picked} disabled={(chosen !== null || readOnly || closed || sending) && !(pickers && numbers)}
                className={`number-choice${picked ? " is-picked" : ""}${chosen !== null ? " is-locked" : ""}${browse === String(value) ? " is-browsing" : ""}`} onClick={() => (pickers && numbers && (chosen !== null || readOnly || closed) ? setBrowse(browse === String(value) ? null : String(value)) : setChoice(value))}>
                <span>{value}</span>
                {numbers && <small>{total ? Math.round(count / total * 100) : 0} %</small>}
                {numbers && total > 0 && <i style={{ height: `${Math.round(count / total * 100)}%` }} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        {pickers && numbers && browse !== null && <PickerList label={`Tallet ${browse}`} people={pickers[browse] ?? []} />}
        {chosen === null && !readOnly && !closed && (
          <button type="button" className="button primary quiz-submit" disabled={choice === null || sending} onClick={async () => {
            if (choice === null) return;
            setSending(true); setFailure("");
            try { await submit("number", { number: choice }, { points: localNumberPoints(scoring, exampleNumberCounts(calendar.id, door.day, choice), choice) }); } catch (error) { setFailure(authMessage(error)); } finally { setSending(false); }
          }}>{sending ? "Sender …" : choice === null ? "Velg et tall" : `Velg ${choice}`}<Icon name="arrow" size={15} /></button>
        )}
        {readOnly && chosen === null && <p className="quiz-not-answered">{result ? "Du valgte ikke." : "Ikke valgt"}</p>}
        {closed && chosen === null && (
          <div className="quiz-result-message is-wrong" role="status">
            <p className="quiz-result-status">Dagen er over. Du valgte ikke.</p>
            <ScoreLine score={score ?? { points: 0, done: true }} />
          </div>
        )}
        {chosen !== null && (
          <div className={`quiz-result-message${waiting ? "" : result && !(score && score.points > 0) ? " is-wrong" : " is-right"}`} role="status">
            <p className="quiz-result-status">{readOnly && !result ? `Valgte ${chosen}` : `Du valgte ${chosen}`}</p>
            {waiting ? <p className="score-note">Fordelingen og poengene kommer når alle har valgt eller dagen er over.</p> : !result && <ScoreLine score={score} />}
          </div>
        )}
        <EntryNote note={door.number} sender={calendar.sender} show={!readOnly && chosen !== null} />
        {(error || failure) && <p className="form-error" role="alert">{error || failure}</p>}
      </div>
    </Section>
  );
}

/* ---------------- Dagens utfordring ---------------- */
export function ChallengeBlock({ door, calendar, readOnly = false, given }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) {
  const { state, error, submit, remote, user } = useEntries(calendar, door.day, readOnly, given);
  const mine = state?.entries.challenge;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(""), [image, setImage] = useState(""), [audio, setAudio] = useState(""), [video, setVideo] = useState("");
  const videoField = useVideoField();
  const [busy, setBusy] = useState(false), [audioBusy, setAudioBusy] = useState(false), [failure, setFailure] = useState("");
  useEffect(() => { if (mine) { setText(mine.value.text ?? ""); setImage(mine.value.image ?? ""); setAudio(mine.value.audio ?? ""); setVideo(mine.value.video ?? ""); } }, [mine?.value.text, mine?.value.image, mine?.value.audio, mine?.value.video]);
  const showForm = !readOnly && (!mine || editing);
  async function pickImage(file?: File) {
    if (!file) return;
    setBusy(true); setFailure("");
    try {
      const compressed = await compressImage(file);
      if (remote && user) setImage(await uploadMedia(await (await fetch(compressed)).blob(), { userId: user.id, calendarId: calendar.id, day: door.day, scope: "reply" }));
      else setImage(compressed);
    } catch (error) { setFailure(error instanceof Error ? error.message : "Bildet kunne ikke åpnes."); }
    finally { setBusy(false); }
  }
  const [opened, open] = useOpened(calendar, door.day, "challenge");
  if (!readOnly && !mine && !opened) return (
    <Section block="challenge" title="Utfordring" badge={entryScoring(door, "challenge")}>
      <EntryStart title="Trykk for å se dagens utfordring" onStart={open}>Svar med tekst, bilde og/eller lyd. {calendar.sender || "Avsenderen"} vurderer innsendingene og gir poeng.</EntryStart>
    </Section>
  );
  return (
    <Section readOnly={readOnly} block="challenge" title="Utfordring" badge={entryScoring(door, "challenge")}>
      <div className="challenge-game">
        {readOnly && <SummaryHeader block="challenge" detail={mine?.rank ? `Plass ${mine.rank} · ${entryScore(state, "challenge")?.points ?? 0} poeng` : mine?.scored ? `${entryScore(state, "challenge")?.points ?? 0} poeng` : "Ikke vurdert ennå"} />}
        {door.challenge?.title && <p className="competition-prompt">{door.challenge.title}</p>}
        {door.challenge?.body && <p className="challenge-body">{door.challenge.body}</p>}
        {mine && !editing && (
          <div className="challenge-entry">
            <strong>{readOnly ? "Innsendt" : "Din innsending"}</strong>
            {mine.value.text && <p>{mine.value.text}</p>}
            {mine.value.image && <MediaImage className="challenge-image" src={mine.value.image} alt="Innsendt bilde" />}
            {mine.value.audio && <AudioPlayer src={mine.value.audio} label="Innsendt lyd" compact />}
            {mine.value.video && youtubeId(mine.value.video) && <VideoBlock url={mine.value.video} title="Innsendt video" />}
            {mine.rank || mine.scored ? <>{mine.rank ? <p className="challenge-rank"><Icon name="trophy" size={15} />Plass {mine.rank} hos {calendar.sender || "avsender"}</p> : <p className="challenge-rank"><Icon name="trophy" size={15} />Poeng fra {calendar.sender || "avsender"}</p>}{!readOnly && <ScoreLine score={entryScore(state, "challenge")} />}</> : <p className="field-help">{readOnly ? "Ikke vurdert ennå." : `${calendar.sender || "Avsender"} vurderer innsendingene. Poengene vises når dagen er over.`}</p>}
          </div>
        )}
        <EntryNote note={door.challenge} sender={calendar.sender} show={!readOnly && !!mine} />
        {readOnly && !mine && <p className="quiz-not-answered">Ikke sendt inn</p>}
        {showForm && (
          <form className="challenge-form" onSubmit={async (event) => {
            event.preventDefault();
            if (busy || audioBusy) return;
            setBusy(true); setFailure("");
            try { await submit("challenge", { text: text.trim(), image: image || null, audio: audio || null, ...(video ? { video } : {}) }); setEditing(false); }
            catch (error) { setFailure(authMessage(error)); } finally { setBusy(false); }
          }}>
            <label>Ditt svar<span className="optional">Tekst, bilde, lyd og/eller video</span>
              <textarea rows={3} maxLength={3000} value={text} placeholder="Skriv noe …" onChange={(event) => setText(event.target.value)} />
            </label>
            {image && <div className="quiz-comment-image"><MediaImage src={image} alt="Bildet du sender inn" /><button type="button" className="button secondary small-button" onClick={() => setImage("")}>Fjern bilde</button></div>}
            {/* «Bilde», «Video», «Spill inn» og «Lydfil» på én rad, som i kommentaren og hilsenen. */}
            <div className="challenge-attachments">
              <AudioInput inline value={audio || undefined} local={!(remote && user)} context={{ userId: user?.id ?? "", calendarId: calendar.id, day: door.day, scope: "reply" }} onChange={(source) => setAudio(source)} onBusyChange={setAudioBusy} disabled={busy}
                before={<><label className="button secondary small-button challenge-upload"><Icon name="image" size={15} />{image ? "Bytt bilde" : "Bilde"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => { void pickImage(event.target.files?.[0]); event.target.value = ""; }} /></label><VideoLinkButton value={video || undefined} open={videoField.open} onOpen={videoField.show} disabled={busy} /></>} />
            </div>
            <VideoLinkField value={video || undefined} open={videoField.open} disabled={busy} onChange={(value) => setVideo(value ?? "")} onClose={videoField.hide} />
            <button className="button primary quiz-submit" type="submit" disabled={busy || audioBusy || (!text.trim() && !image && !audio && !video)}>{busy ? "Sender …" : "Send inn"}<Icon name="arrow" size={15} /></button>
          </form>
        )}
        {(error || failure) && <p className="form-error" role="alert">{error || failure}</p>}
      </div>
    </Section>
  );
}

/* ---------------- Felles startboks for konkurranser uten tid ---------------- */
/** Er konkurransen åpnet på denne enheten? (Huskes, så den står åpen når luka åpnes igjen.) */
export function useOpened(calendar: AdventCalendar, day: number, block: EntryBlock) {
  const key = `${sessionKey(calendar.id, day, block)}:open`;
  const demo = !!useDemo();
  const [opened, setOpened] = useState(demo);
  useEffect(() => { if (demo) return; try { setOpened(localStorage.getItem(key) === "1"); } catch {} }, [key]);
  return [opened, () => { setOpened(true); if (!demo) try { localStorage.setItem(key, "1"); } catch {} }] as const;
}
/** Samme startboks som spillene på tid: pekefinger, «Trykk for å starte …» og forklaringen i kursiv. */
export function EntryStart({ title, children, onStart }: { title: string; children: React.ReactNode; onStart: () => void }) {
  return (
    <div className="timed-quiz timed-quiz-start">
      <button type="button" className="timed-quiz-tap" onClick={async (event) => { const block = event.currentTarget.closest(".competition-block"); if (!(await confirmStart())) return; onStart(); centerCompetition(block); }}>
        <Icon name="tap" size={34} />
        <strong>{title}</strong>
        <span className="timed-quiz-warning">{children}</span>
      </button>
    </div>
  );
}

/* ---------------- Felles for spill på tid ---------------- */

/** Når gis minuspoengene? Memory, puslespill og Finn forskjellen: bare når tiden går ut. */
export function minusUnitFor(block: string) { return block === "whack" ? "per alv" : block === "store" ? "over 100 %" : ["memory", "puzzle", "spot", "connect", "stack"].includes(block) ? "ved tiden ute" : "ved feil"; }
export type GameBlock = "memory" | "puzzle" | "whack" | "spot" | "tower" | "punch" | "ring" | "rhythm" | "connect" | "stack" | "sleigh";
/** Spill der resultatet er et antall (ikke tid). */
const COUNTED: string[] = ["whack", "tower", "punch", "ring", "rhythm", "sleigh"];
/** Nedtelling før spill på tid (sekunder). */
export const GAME_LEAD = 3;
/** Når tiden er ute: tidslinjen fylles og tømmes før resultatet (sekunder). */
export const GAME_END = 1.4;
/** Tidslinjen under klokka. Når tiden er ute, fylles den opp og tømmes igjen (tiden er ute). */
export function GameTimeBar({ limit, left }: { limit: number; left: number }) {
  return left > 0 ? <progress className="timed-quiz-progress" max={limit} value={left} aria-hidden="true" />
    : <div className="timed-quiz-progress game-time-up" aria-hidden="true"><span /></div>;
}
/** Stor, tydelig nedtelling midt på spillbrettet. */
/** Lik overalt (spill og tidsquiz): 3, 2, 1, ett tall i sekundet. Før 3 (mens rammen vokser) vises ingenting. */
export function GameCountdown({ value, quiz = false }: { value: number; quiz?: boolean }) {
  return value > 0 && value <= GAME_LEAD ? <span className={`game-countdown${quiz ? " is-quiz" : ""}`} aria-live="polite"><span key={value}>{value}</span></span> : null;
}
const gameStartText: Record<GameBlock, string> = { memory: "Trykk for å starte memory", puzzle: "Trykk for å starte puslespillet", whack: "Trykk for å starte Treff nissen", spot: "Trykk for å starte Finn forskjellen", tower: "Trykk for å starte Tårn", punch: "Trykk for å starte Slå nissen", ring: "Trykk for å starte Trykk", rhythm: "Trykk for å starte Rytme", connect: "Trykk for å starte Koble gavene", stack: "Trykk for å starte Gavestabling", sleigh: "Trykk for å starte Nissesleden" };
function useGameClock(limit: number, running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 50);
    return () => clearInterval(timer);
  }, [running]);
  return now;
}
export function GameStart({ block, limit, onStart, busy, error, scoring, loading = false, centered = false }: { block: GameBlock; limit: number; onStart: () => Promise<unknown> | void; busy: boolean; error: string; scoring: Scoring; loading?: boolean; /** Spillet ruller selv fram (puslespillet ved stokkingen). */ centered?: boolean }) {
  const minus = scoring.minus > 0 ? " Går tiden ut, får du minuspoeng." : "";
  const warning = block === "memory" ? `Tiden starter når du trykker. Snu to kort om gangen og finn alle parene – jo raskere, jo flere poeng.${minus}`
    : block === "puzzle" ? `Bildet stokkes først, og tiden starter når bitene er stokket. Bytt plass på bitene (dra en bit oppå en annen, eller trykk på to biter) til bildet er helt – jo raskere, jo flere poeng.${minus}`
    : block === "tower" ? "En gave glir fram og tilbake. Trykk for å legge den på tårnet. Det som stikker utenfor, faller av. Jo høyere tårn, jo flere poeng."
    : block === "punch" ? "Nissen har vært slem. Slå han (trykk) så mange ganger du klarer før tiden er ute. Jo flere slag, jo flere poeng."
    : block === "ring" ? "Trykk når juletreet er over julekula. Da snur treet, og en ny kule dukker opp. For tidlig eller for sent gir ikke poeng. Treet går litt fortere for hver gang. Treff flest mulig før tiden er ute."
    : block === "rhythm" ? "Gaver faller ned i tre baner. Trykk på gavene før de forsvinner nederst. Lange gaver holder du inne til hele gaven er spist. Det går fortere og fortere."
    : block === "connect" ? `Koble gavene med samme farge. Veiene kan ikke krysse. Jo raskere, jo flere poeng.${minus}`
    : block === "stack" ? `Flytt gavene til hver stabel har én farge. Jo raskere, jo flere poeng.${minus}`
    : block === "sleigh" ? "Dra for å styre sleden og samle gaver. Ikke kjør i veggen eller i gavene dine."
    : block === "whack" ? `Nisser og alver titter opp av gavene. Treff så mange nisser du kan før tiden er ute.${scoring.minus > 0 ? " Ikke treff alvene med grønn lue, de gir minuspoeng." : " Alvene med grønn lue gir ingen poeng."}`
    : `Til venstre er originalen, til høyre bedrageren. Én ting er forskjellig – trykk på feilen ved bedrageren så fort du kan. Hvert feil trykk tar 1 sekund av tiden.${minus}`;
  return (
    <div className="timed-quiz timed-quiz-start">
      <button type="button" className="timed-quiz-tap" disabled={busy || loading} onClick={async (event) => { const block = event.currentTarget.closest(".competition-block"); if (!(await confirmStart())) return; await onStart(); if (!centered) centerCompetition(block); }}>
        <Icon name="tap" size={34} />
        <strong>{busy ? "Starter …" : loading ? "Laster bildene …" : gameStartText[block]}</strong>
        {block !== "tower" && block !== "sleigh" && <span className="timed-quiz-limit"><Icon name="hourglass" size={15} />{COUNTED.includes(block) ? "Spillet varer i" : "Du har"} {limit < 60 ? `${limit} sekunder` : clock(limit)}</span>}
        <span className="timed-quiz-warning">{warning}</span>
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
export function GameHeader({ block, running, remaining, used, over }: { block: GameBlock; running: boolean; remaining: number; used: number | null; over: boolean }) {
  return (
    <header className="timed-quiz-header">
      <strong><Icon name={entryIcons[block]} size={16} />{entryNames[block]}</strong>
      {running ? <span className={`timed-quiz-clock${remaining <= 10 ? " is-urgent" : ""}`} role="timer" aria-live="off">{stopwatch(remaining)}</span>
        : used !== null ? <span className="timed-quiz-used">Brukte {stopwatch(used)}</span>
        : over ? <span className="timed-quiz-used is-over">Tiden er ute</span> : null}
    </header>
  );
}
/** Stabil stokking per økt (aldri ferdig løst). */
function shuffled(count: number, seed: number) {
  const values = Array.from({ length: count }, (_, index) => index);
  let state = seed >>> 0 || 1;
  for (let i = values.length - 1; i > 0; i--) {
    state = Math.imul(state ^ (state >>> 13), 16777619) >>> 0;
    const j = state % (i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  if (values.every((value, index) => value === index) && count > 1) values.push(values.shift()!);
  return values;
}

export function useTimedGame(calendar: AdventCalendar, door: Door, block: GameBlock, limit: number, readOnly: boolean, given?: EntryState) {
  const entries = useEntries(calendar, door.day, readOnly, given);
  const demo = !!useDemo();
  const done = entries.state?.entries[block];
  const key = sessionKey(calendar.id, door.day, block);
  const store = (session: GameSession | null) => { if (!demo) writeSession(key, session); };
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [skew, setSkew] = useState(0);
  const [session, setSession] = useState<GameSession | null>(null);
  // Fortsett et påbegynt spill: klokka stopper ikke og spillet nullstilles ikke om luka lukkes og åpnes igjen.
  useEffect(() => {
    if (readOnly || done || startedAt !== null || !entries.state) return;
    // Forhåndsvisning: allerede i gang (nedtellingen er over).
    if (demo) { const begun = Date.now() - GAME_LEAD * 1000 - 50; setStartedAt(begun); setSession({ startedAt: begun }); return; }
    const saved = readSession(key);
    const serverStart = entries.remote ? entries.state.started?.[block] : undefined;
    if (entries.remote && serverStart) {
      const begun = Date.parse(serverStart);
      const offset = entries.state.now ? Date.parse(entries.state.now) - Date.now() : 0;
      // Samme økt som er lagret på telefonen (også når nett eller app ble lastet på nytt): fortsett med den, med samme
      // klokke og samme stokking, så brettet og det som er funnet ikke nullstilles. Nystartet spill lagres med
      // telefonens starttid; da kjennes økten igjen på tjenerens starttid (eller, fra eldre versjoner, at tidene er like).
      const same = saved && (saved.startedAt === begun || saved.server === begun
        || (saved.server === undefined && Math.abs(saved.startedAt - (begun - offset)) < 60000));
      if (same) { setSkew(saved.skew ?? 0); setStartedAt(saved.startedAt); setSession(saved.server === undefined ? { ...saved, server: begun } : saved); }
      else { setSkew(offset); setStartedAt(begun); setSession({ startedAt: begun, server: begun }); }
    } else if (!entries.remote && saved) {
      setSkew(saved.skew ?? 0); setStartedAt(saved.startedAt); setSession(saved);
    }
  }, [entries.state, done, readOnly]);
  function saveProgress(patch: Partial<GameSession>) {
    setSession((previous) => {
      if (!previous) return previous;
      const next = { ...previous, ...patch };
      store(next);
      return next;
    });
  }
  const [busy, setBusy] = useState(false), [failure, setFailure] = useState("");
  const running = startedAt !== null && !done && !readOnly;
  const now = useGameClock(limit, running);
  // Mens resultatet sendes, står klokka stille (et tregt nett skal aldri få tiden til å gå ut).
  const [frozen, setFrozen] = useState<number | null>(null);
  const elapsed = frozen ?? (startedAt === null ? 0 : Math.max(0, (now + skew - startedAt) / 1000));
  const remaining = Math.max(0, limit - elapsed);
  async function start() {
    if (busy) return;
    setBusy(true); setFailure("");
    try {
      const tapped = Date.now();
      const raw = await entries.start(block);
      // Nystartet: klokka starter når spillet vises (ventetid på nettet teller ikke). Fortsatt: tjenerens starttid.
      // Nystartet = tjeneren registrerte starten etter dette trykket (også når tregt nett ga nye forsøk).
      const fresh = raw.startedAt - raw.skew >= tapped - 1500;
      // Klokka (og nedtellingen) starter først når rammen har vokst ferdig og spillet vises.
      const result = fresh ? { startedAt: Date.now() + startDelay(), skew: 0 } : raw;
      const saved = readSession(key);
      const server = entries.remote ? raw.startedAt : undefined;
      const next = saved && (saved.startedAt === result.startedAt || (server !== undefined && saved.server === server)) ? saved : { startedAt: result.startedAt, skew: result.skew, server };
      store(next); setSession(next); setSkew(result.skew); setStartedAt(result.startedAt);
    }
    catch (error) { setFailure(authMessage(error)); } finally { setBusy(false); }
  }
  /** Send inn: value til tjeneren, penalty = ekstra sekunder (feil trykk), points = lokale poeng når de ikke følger tiden. */
  /** at: når spillet ble klart (Date.now()), om resultatet sendes litt etterpå (f.eks. etter at siste trekk er vist). */
  async function finish(value: EntryInfo["value"] = {}, penalty = 0, points?: number, at = Date.now()) {
    if (startedAt === null) return;
    const raw = Math.max(0, (at + skew - startedAt) / 1000);
    const seconds = Math.round(Math.min(limit, raw + penalty) * 1000) / 1000;
    // Telefonens tid (uten straffesekunder) sendes med, så ventetid på nettet ikke teller.
    if (entries.remote && !COUNTED.includes(block)) value = { ...value, clientSeconds: Math.round(raw * 1000) / 1000 };
    if (!COUNTED.includes(block)) setFrozen(Math.min(limit, raw));
    // Kom ikke resultatet fram (travelt nett eller database), kan det sendes på nytt med nøyaktig samme tid.
    const send = async () => {
      setFailure("");
      try { await entries.submit(block, value, { seconds: COUNTED.includes(block) ? null : seconds, points: points ?? localGamePoints(entryScoring(door, block), seconds, limit) }); store(null); resend.current = null; }
      catch (error) { setFailure(authMessage(error)); }
    };
    resend.current = send;
    await send();
  }
  const resend = useRef<(() => Promise<void>) | null>(null);
  const over = startedAt !== null && remaining <= 0 && !done;
  const scoring = entryScoring(door, block);
  // Fullført: poeng fra tjeneren (kan endre seg) eller lokalt. Tiden ute: minuspoengene.
  const score: BlockScore | null = entryScore(entries.state, block) ?? (over ? { points: -scoring.minus, done: true, failed: true } : null);
  /** Nøyaktig tid siden start (til jevn animasjon; klokka over oppdateres bare hvert 50. ms). */
  const elapsedNow = () => startedAt === null ? 0 : Math.max(0, (Date.now() + skew - startedAt) / 1000);
  /** Tallet i nedtellingen (3, 2, 1), regnet fra når spillet faktisk vises (4 eller mer = ikke begynt ennå). */
  const countdown = () => startedAt === null ? 0 : Math.ceil(GAME_LEAD - (Date.now() + skew - startedAt) / 1000);
  /** Frø til stokking: tjenerens starttid når den finnes (samme etter ny innlasting og på alle enheter). */
  const seed = session?.server ?? startedAt;
  return { ...entries, done, startedAt, seed, session, saveProgress, running: running && remaining > 0, remaining, over, start, finish, busy, failure, scoring, score, elapsedNow, countdown, retry: () => resend.current?.() };
}
/** Feilmelding når resultatet ikke kom fram, med «Send på nytt» (samme tid). */
export function GameFailure({ game }: { game: { failure: string; retry: () => unknown; done?: unknown } }) {
  if (!game.failure) return null;
  return (
    <div className="game-failure" role="alert">
      <p className="form-error">{game.failure}</p>
      {!game.done && <button type="button" className="button primary small-button" onClick={() => void game.retry()}>Send på nytt</button>}
    </div>
  );
}

export function TimedOutMessage({ score }: { score: BlockScore | null }) {
  return (
    <div className="quiz-result-message is-wrong" role="status">
      <p className="quiz-result-status">Tiden er ute</p>
      <ScoreLine score={score} />
    </div>
  );
}
export function TimedOut({ block, score, readOnly }: { block: GameBlock; score: BlockScore; readOnly?: boolean }) {
  return (
    <div className="timed-quiz">
      <header className="timed-quiz-header">
        <strong><Icon name={entryIcons[block]} size={16} />{entryNames[block]}</strong>
        <span className="timed-quiz-used is-over">{readOnly ? "Tiden gikk ut" : "Tiden er ute"}</span>
      </header>
      <TimedOutMessage score={score} />
    </div>
  );
}

/* ---------------- Memory ---------------- */
function MemoryFace({ card }: { card: string }) {
  const media = useMedia(card.startsWith("sym:") ? "" : card);
  if (card.startsWith("sym:")) return <MemorySymbolArt symbol={card.slice(4) as MemorySymbol} size={44} />;
  return media.url ? <img className="memory-photo" src={media.url} alt="" draggable={false} /> : null;
}
/** Når et spill starter, ruller visningen så spillet (tid, brett og verktøy) står midt på skjermen, i stedet for at brettet gjøres mindre. */
export function useCenterOnStart(running: boolean) {
  const ref = useRef<HTMLDivElement | null>(null);
  const was = useRef(running);
  useEffect(() => {
    // Bare når spillet startes nå (ikke når luka åpnes med et spill som allerede er i gang).
    const started = running && !was.current;
    was.current = running;
    if (!started) return;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => centerCompetition(ref.current)));
    return () => cancelAnimationFrame(frame);
  }, [running]);
  return ref;
}
export function MemoryBlock({ door, calendar, readOnly = false, given }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) {
  const memory = door.memory!;
  const limit = memory.timeLimit;
  const game = useTimedGame(calendar, door, "memory", limit, readOnly, given);
  // Forhåndsvisningen: samme stokking hver gang den vises, til velgeren åpnes på nytt.
  const demoSeed = useDemo()?.seed;
  const centerRef = useCenterOnStart(game.running);
  // Bildene hentes og lastes før spillet starter, så kortene vises med en gang de snus.
  const imagesReady = usePreloadedImages(memory.cards.filter((card) => !card.startsWith("sym:")));
  const deck = useMemo(() => {
    const cards = memory.cards.flatMap((card, pair) => [{ pair, card }, { pair, card }]);
    return shuffled(cards.length, demoSeed ?? game.seed ?? 7).map((index) => cards[index]);
  }, [memory.cards.join("|"), game.seed, demoSeed]);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const finished = useRef(false);
  useEffect(() => { setOpen([]); setFound(new Set(game.session?.found ?? [])); setMoves(game.session?.moves ?? 0); finished.current = false; }, [game.startedAt]);
  useEffect(() => { if (game.running) game.saveProgress({ found: [...found], moves }); }, [found.size, moves]);
  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open;
    if (deck[a].pair === deck[b].pair || deck[a].card === deck[b].card) {
      setFound((previous) => new Set([...previous, deck[a].pair]));
      setOpen([]);
      return;
    }
    const timer = setTimeout(() => setOpen([]), 750);
    return () => clearTimeout(timer);
  }, [open, deck]);
  useEffect(() => {
    if (found.size === memory.cards.length && game.running && !finished.current) { finished.current = true; void game.finish(); }
  }, [found.size, game.running]);
  const used = game.done?.seconds ?? null;
  if (!game.done && game.startedAt === null) {
    if (readOnly) return <Section readOnly={readOnly} block="memory" title="Memory">{game.score?.failed ? <TimedOut block="memory" score={game.score} readOnly /> : <NotPlayed block="memory" />}</Section>;
    return <Section readOnly={readOnly} block="memory" title="Memory" badge={game.scoring}><GameStart block="memory" limit={limit} scoring={game.scoring} onStart={() => game.start()} busy={game.busy} loading={!imagesReady} error={game.failure || game.error} /></Section>;
  }
  return (
    <Section readOnly={readOnly} block="memory" title="Memory" badge={game.scoring}>
      <div ref={centerRef} className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <GameHeader block="memory" running={game.running} remaining={game.remaining} used={used ?? null} over={game.over} />
        {game.running && <progress className="timed-quiz-progress" max={limit} value={game.remaining} aria-hidden="true" />}
        {game.over ? <TimedOutMessage score={game.score} /> : game.done ? (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Fullført" : "Alle par funnet!"}</p>
            <ScoreLine score={game.score} />
          </div>
        ) : (
          <>
            <div className={`memory-board size-${memory.size} rows-${memoryRows(memory.size, memory.rows)}`} style={{ gridTemplateColumns: `repeat(${memory.size}, minmax(0, 1fr))` }}>
              {deck.map((item, index) => {
                const shown = open.includes(index) || found.has(item.pair);
                return (
                  <button key={index} type="button" className={`memory-card${shown ? " is-open" : ""}${found.has(item.pair) ? " is-found" : ""}`}
                    disabled={!game.running || shown || open.length >= 2} aria-label={shown ? "Åpent kort" : `Kort ${index + 1}`}
                    onClick={() => { setOpen((previous) => previous.length >= 2 ? previous : [...previous, index]); if (open.length === 1) setMoves((value) => value + 1); }}>
                    <span className="memory-card-inner">
                      <span className="memory-back" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.8Z" /></svg></span>
                      <span className="memory-front"><MemoryFace card={item.card} /></span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="field-help memory-status">{found.size} av {memory.cards.length} par · {moves} forsøk</p>
          </>
        )}
        <EntryNote note={door.memory} sender={calendar.sender} show={!readOnly && (!!game.done || game.over)} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Puslespill ---------------- */
export function PuzzleBlock({ door, calendar, readOnly = false, given }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) {
  const puzzle = door.puzzle!;
  const size = puzzle.size, count = size * size, limit = puzzle.timeLimit;
  const game = useTimedGame(calendar, door, "puzzle", limit, readOnly, given);
  // I forhåndsvisningen («Legg til»-velgeren) vises bildet oppå brettet, ikke midt på hele skjermen.
  const demo = !!useDemo();
  // Startet med stokkingen: den har allerede rullet fram til spillet, så ikke rull igjen når tiden starter.
  const introStarted = useRef(false);
  const centerRef = useCenterOnStart(game.running && !introStarted.current);
  const imagesReady = usePreloadedImages([puzzle.image]);
  const media = useMedia(puzzle.image);
  const [tiles, setTiles] = useState<number[]>(() => shuffled(count, 11));
  const [peek, setPeek] = useState(false);
  const finished = useRef(false);
  // Start: bildet vises helt, så stokkes bitene (animert), og først da startes tiden.
  const [intro, setIntro] = useState<{ order: number[]; moving: boolean } | null>(null);
  const introOrder = useRef<number[] | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  async function startShuffled() {
    const order = shuffled(count, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
    introOrder.current = order;
    introStarted.current = true;
    setIntro({ order, moving: false });
    requestAnimationFrame(() => requestAnimationFrame(() => centerCompetition(introRef.current)));
    const block = introRef.current?.closest(".competition-block") ?? null;
    await new Promise((resolve) => setTimeout(resolve, 700));
    setIntro({ order, moving: true });
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await game.start();
    // Brettet byttes ut når spillet starter: tilpass og midtstill på nytt (med «Hold for å se bildet» under).
    requestAnimationFrame(() => requestAnimationFrame(() => centerCompetition(block)));
  }
  useEffect(() => {
    const saved = game.session?.tiles;
    setTiles(saved && saved.length === count ? saved : introOrder.current?.length === count ? introOrder.current : shuffled(count, game.seed ?? 11)); finished.current = false;
    if (game.startedAt !== null) setIntro(null);
  }, [game.startedAt, count]);
  // Starten feilet: tilbake til startknappen.
  useEffect(() => { if (game.failure || game.error) { setIntro(null); introOrder.current = null; introStarted.current = false; } }, [game.failure, game.error]);
  useEffect(() => { if (game.running) game.saveProgress({ tiles }); }, [tiles.join(",")]);
  const solved = tiles.every((tile, index) => tile === index);
  useEffect(() => { if (solved && game.running && !finished.current) { finished.current = true; void game.finish(); } }, [solved, game.running]);
  function swap(a: number, b: number) {
    if (a === b) return;
    setTiles((previous) => { const next = [...previous]; [next[a], next[b]] = [next[b], next[a]]; return next; });
  }
  // Trykk på to biter for å bytte dem (den første markeres; trykk på den igjen for å angre).
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => { setPicked(null); }, [game.startedAt]);
  // Dra: biten løftes og følger fingeren, plassen under fingeren står åpen, og biten som lå der vises der den løftede kom fra.
  const drag = useDragReorder({
    disabled: !game.running,
    onDrop: (from, to) => { setPicked(null); swap(from, to); },
    onTap: (index) => {
      if (picked === null) { setPicked(index); return; }
      if (picked !== index) swap(picked, index);
      setPicked(null);
    },
  });
  const used = game.done?.seconds ?? null;
  const tileStyle = (tile: number): React.CSSProperties => ({
    backgroundImage: media.url ? `url("${media.url}")` : undefined,
    backgroundSize: `${size * 100}% ${size * 100}%`,
    backgroundPosition: `${(tile % size) / (size - 1) * 100}% ${Math.floor(tile / size) / (size - 1) * 100}%`,
  });
  if (!game.done && game.startedAt === null) {
    if (readOnly) return <Section readOnly={readOnly} block="puzzle" title="Puslespill">{game.score?.failed ? <TimedOut block="puzzle" score={game.score} readOnly /> : <NotPlayed block="puzzle" />}</Section>;
    // Samme oppsett som når spillet er i gang (klokke, strek, instruks og knapp), så ingenting flytter seg når tiden starter.
    if (intro) return (
      <Section block="puzzle" title="Puslespill" badge={game.scoring}>
        <div ref={introRef} className="timed-quiz is-running">
          <GameHeader block="puzzle" running remaining={limit} used={null} over={false} />
          <progress className="timed-quiz-progress" max={limit} value={limit} aria-hidden="true" />
          <p className="field-help puzzle-hint">Dra en bit oppå en annen, eller trykk på to biter, for å bytte plass.</p>
          <div className={`puzzle-board puzzle-intro${intro.moving ? " is-moving" : ""}`} style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
            {Array.from({ length: count }, (_, tile) => {
              // Biten flyttes fra sin riktige plass til plassen den får i det stokkede bildet.
              const to = intro.order.indexOf(tile);
              const dx = (to % size) - (tile % size), dy = Math.floor(to / size) - Math.floor(tile / size);
              return <span key={tile} className="puzzle-tile" style={{ ...tileStyle(tile), transform: intro.moving ? `translate(calc(${dx} * (100% + 2px)), calc(${dy} * (100% + 2px)))` : undefined, transitionDelay: `${(tile * 37) % 260}ms` }} />;
            })}
          </div>
          <button type="button" className="button secondary puzzle-peek-button" disabled><Icon name="eye" size={20} />Hold for å se bildet</button>
        </div>
      </Section>
    );
    return <Section readOnly={readOnly} block="puzzle" title="Puslespill" badge={game.scoring}><GameStart block="puzzle" limit={limit} scoring={game.scoring} onStart={startShuffled} centered busy={game.busy} loading={!imagesReady} error={game.failure || game.error} /></Section>;
  }
  return (
    <Section readOnly={readOnly} block="puzzle" title="Puslespill" badge={game.scoring}>
      <div ref={centerRef} className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <GameHeader block="puzzle" running={game.running} remaining={game.remaining} used={used ?? null} over={game.over} />
        {game.running && <progress className="timed-quiz-progress" max={limit} value={game.remaining} aria-hidden="true" />}
        {game.over ? <TimedOutMessage score={game.score} /> : game.done ? (
          <>
            {media.url && <div className="puzzle-done" style={{ backgroundImage: `url("${media.url}")` }} role="img" aria-label="Det ferdige bildet" />}
            <div className="quiz-result-message is-right" role="status">
              <p className="quiz-result-status">{readOnly ? "Fullført" : "Bildet er helt!"}</p>
              <ScoreLine score={game.score} />
            </div>
          </>
        ) : (
          <>
            <p className="field-help puzzle-hint">Dra en bit oppå en annen, eller trykk på to biter, for å bytte plass.</p>
            <div ref={(element) => { drag.container.current = element; }} className={`puzzle-board${drag.dragging ? " is-dragging" : ""}`} style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
              {tiles.map((_, index) => {
                const lifting = drag.lifted !== null && drag.over !== null;
                const shown = lifting && index === drag.lifted && drag.over !== drag.lifted ? tiles[drag.over!] : tiles[index];
                const open = lifting && index === drag.over;
                return (
                  <button key={index} type="button" data-drag-item
                    className={`puzzle-tile${shown === index ? " is-placed" : ""}${open ? " is-placeholder" : ""}${picked === index && !lifting ? " is-picked" : ""}`}
                    style={open ? undefined : tileStyle(shown)} disabled={!game.running} aria-label={`Bit ${index + 1}`}
                    {...drag.handlers(index)}
                  />
                );
              })}
              {demo && peek && media.url && <div className="puzzle-peek is-inline" style={{ backgroundImage: `url("${media.url}")` }} aria-hidden="true" />}
            </div>
            {drag.lifted !== null && drag.ghost(<span className="puzzle-tile is-ghost" style={tileStyle(tiles[drag.lifted])} />)}
            <button type="button" className="button secondary puzzle-peek-button" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onPointerCancel={() => setPeek(false)} onContextMenu={(event) => event.preventDefault()}><Icon name="eye" size={20} />Hold for å se bildet</button>
            {!demo && peek && media.url && <div className="puzzle-peek" style={{ backgroundImage: `url("${media.url}")` }} aria-hidden="true" />}
          </>
        )}
        <EntryNote note={door.puzzle} sender={calendar.sender} show={!readOnly && (!!game.done || game.over)} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

export { MEMORY_SYMBOLS };

/* ---------------- Poengsamling ---------------- */
export function CollectBlock({ door, calendar, readOnly = false, given, result = false }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState; result?: boolean }) {
  const { state, error, submit } = useEntries(calendar, door.day, readOnly, given);
  const [choice, setChoice] = useState<number | null>(null);
  const [sending, setSending] = useState(false), [failure, setFailure] = useState("");
  const chosen = state?.entries.collect?.value.box ?? null;
  const live = useLiveNumbers(calendar, door.day, readOnly && !result && calendar.access === "received" && chosen !== null, "boxes");
  const boxes = live ?? state?.boxes ?? null;
  const pickers = usePickers(calendar, door.day, "collect", state);
  const [browse, setBrowse] = useState<string | null>(null);
  const scoring = entryScoring(door, "collect");
  const score = entryScore(state, "collect");
  const worth = (box: number) => Math.round(scoring.max * box / 100);
  const waiting = calendar.access === "received" && chosen !== null && !!score?.provisional;
  const shared = !waiting && chosen !== null && (boxes?.[String(chosen)] ?? 1) > 1;
  const values = collectValues(door.collect?.boxes);
  const columns = values.length <= 5 ? values.length : values.length <= 10 ? Math.ceil(values.length / 2) : 5;
  const closed = calendar.access === "received" && !readOnly && !!state?.closed;
  const [opened, open] = useOpened(calendar, door.day, "collect");
  if (!readOnly && !closed && chosen === null && !opened) return (
    <Section block="collect" title="Poengsamling" badge={{ ...scoring, minus: 0 }}>
      <EntryStart title="Trykk for å starte Poengsamling" onStart={open}>Velg én boks. Tallet er poengene du kan få – men <strong>velger noen andre samme boks, får ingen av dere noe</strong>. Velg høyt nok, men helst en boks du tror ingen andre tar.</EntryStart>
    </Section>
  );
  return (
    <Section readOnly={readOnly} block="collect" title="Poengsamling" badge={{ ...scoring, minus: 0 }}>
      <div className="number-game collect-game">
        {readOnly && <SummaryHeader block="collect" points={score?.points} detail={result ? "" : undefined} />}
        <div className="collect-boxes" role="radiogroup" aria-label="Velg en boks" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {values.map((box) => {
            const picked = (chosen ?? choice) === box;
            const count = boxes?.[String(box)] ?? 0;
            return (
              <button key={box} type="button" role="radio" aria-checked={picked} disabled={(chosen !== null || readOnly || closed || sending) && !(pickers && boxes)}
                className={`collect-box${picked ? " is-picked" : ""}${chosen !== null ? " is-locked" : ""}${boxes && count > 1 ? " is-shared" : ""}${browse === String(box) ? " is-browsing" : ""}`} onClick={() => (pickers && boxes && (chosen !== null || readOnly || closed) ? setBrowse(browse === String(box) ? null : String(box)) : setChoice(box))}>
                <strong>{worth(box)}<span className="collect-p">p</span></strong>
                {boxes && <small>{count === 0 ? "–" : <><b>{count}</b> <span>valgte</span></>}</small>}
              </button>
            );
          })}
        </div>
        {pickers && boxes && browse !== null && <PickerList label={`Boksen med ${worth(Number(browse))} p`} people={pickers[browse] ?? []} />}
        {chosen === null && !readOnly && !closed && (
          <button type="button" className="button primary quiz-submit" disabled={choice === null || sending} onClick={async () => {
            if (choice === null) return;
            setSending(true); setFailure("");
            try { await submit("collect", { box: choice }, { points: collectPoints(scoring, exampleCollectCounts(calendar.id, door.day, choice, values), choice) }); } catch (error) { setFailure(authMessage(error)); } finally { setSending(false); }
          }}>{sending ? "Sender …" : choice === null ? "Velg en boks" : `Velg ${worth(choice)} p`}<Icon name="arrow" size={15} /></button>
        )}
        {readOnly && chosen === null && <p className="quiz-not-answered">{result ? "Du valgte ikke." : "Ikke valgt"}</p>}
        {closed && chosen === null && (
          <div className="quiz-result-message is-wrong" role="status">
            <p className="quiz-result-status">Dagen er over. Du valgte ikke.</p>
            <ScoreLine score={score ?? { points: 0, done: true }} />
          </div>
        )}
        {chosen !== null && (
          <div className={`quiz-result-message${waiting ? "" : shared ? " is-wrong" : " is-right"}`} role="status">
            <p className="quiz-result-status">{shared ? `Noen andre valgte også ${worth(chosen)} p` : readOnly && !result ? `Valgte ${worth(chosen)} p` : `Du valgte ${worth(chosen)} p`}</p>
            {waiting ? <p className="score-note">Fordelingen og poengene kommer når alle har valgt eller dagen er over.</p> : !result && <ScoreLine score={score} />}
          </div>
        )}
        <EntryNote note={door.collect} sender={calendar.sender} show={!readOnly && chosen !== null} />
        {(error || failure) && <p className="form-error" role="alert">{error || failure}</p>}
      </div>
    </Section>
  );
}

/* ---------------- Reaksjonstid ---------------- */
/** Figurene stilles opp i et rutenett: 1, 2 ved siden av hverandre, 2 × 2, 3 × 3 eller 4 × 4. */
const reactionColumns = (count: number) => count === 1 ? 1 : count === 2 ? 2 : Math.round(Math.sqrt(count));
function ReactionFigure({ card, size }: { card: string; size: number }) {
  if (card.startsWith("sym:")) return <MemorySymbolArt symbol={card.slice(4) as MemorySymbol} size={size} />;
  return <MediaImage className="reaction-photo" src={card} alt="" />;
}
export function ReactionBlock({ door, calendar, readOnly = false, given }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) {
  const reaction = door.reaction!;
  const entries = useEntries(calendar, door.day, readOnly, given);
  const { state, submit } = entries;
  const mine = state?.entries.reaction;
  const scoring = entryScoring(door, "reaction");
  const score = entryScore(state, "reaction");
  const [phase, setPhase] = useState<"idle" | "starting" | "waiting" | "showing" | "sending" | "unsent">("idle");
  // Målt resultat som ikke kom fram (nettfeil): beholdes og kan sendes på nytt med nøyaktig samme tid.
  const pending = useRef<{ correct: boolean; ms?: number; early?: boolean } | null>(null);
  const pendingKey = `luke:reaction-pending:${calendar.id}:${door.day}`;
  const [figures, setFigures] = useState<string[]>([]);
  const [failure, setFailure] = useState("");
  const shownAt = useRef(0), timers = useRef<number[]>([]), answered = useRef(false);
  const count = reaction.count, columns = reactionColumns(count);
  // Eget bilde lastes på forhånd, så det vises i samme øyeblikk som de andre figurene.
  usePreloadedImages(reaction.target.startsWith("sym:") ? [] : [reaction.target]);
  const clear = () => { timers.current.forEach((timer) => clearTimeout(timer)); timers.current = []; };
  useEffect(() => clear, []);
  // Forhåndsvisning: startes med en gang (og på nytt etter hvert forsøk).
  const demo = !!useDemo();
  useEffect(() => { if (demo && phase === "idle" && state && !mine) void start(); }, [demo, phase, state, mine]);
  // Startet på tjeneren men aldri trykket (luka ble lukket underveis): det teller som feil.
  useEffect(() => {
    if (readOnly || mine || phase !== "idle" || !entries.remote || !state?.started?.reaction) return;
    // En målt tid som ikke kom fram (appen ble lukket), sendes med nøyaktig samme tid.
    let saved: { correct: boolean; ms?: number; early?: boolean } | null = null;
    try { saved = JSON.parse(localStorage.getItem(pendingKey) ?? "null"); } catch {}
    if (saved && typeof saved.correct === "boolean") { void send(saved, true); return; }
    void send({ correct: false });
  }, [state, mine, readOnly]);
  async function send(value: { correct: boolean; ms?: number; early?: boolean }, again = false) {
    if (answered.current && !again) return;
    answered.current = true; clear(); setPhase("sending"); pending.current = value;
    if (!demo) try { localStorage.setItem(pendingKey, JSON.stringify(value)); } catch {}
    const ok = value.correct && typeof value.ms === "number";
    const reason = ok ? null : value.early ? "early" : "wrong";
    try {
      await submit("reaction", value as never, {
        value: { ok, ms: ok ? Math.round(value.ms!) : null, reason },
        seconds: ok ? Math.round(value.ms!) / 1000 : null,
        points: ok ? competitionPoints(scoring, reactionPerformance(value.ms!, count), 0) : -scoring.minus,
      });
      pending.current = null;
      try { localStorage.removeItem(pendingKey); } catch {}
    } catch (error) { setFailure(authMessage(error)); setPhase("unsent"); }
  }
  async function start() {
    setFailure(""); setPhase("starting"); answered.current = false;
    try { await entries.start("reaction"); } catch (error) { setFailure(authMessage(error)); setPhase("idle"); return; }
    const others = MEMORY_SYMBOLS.map((symbol) => `sym:${symbol}`).filter((card) => card !== reaction.target).sort(() => Math.random() - 0.5).slice(0, count - 1);
    const board = [...others];
    board.splice(Math.floor(Math.random() * count), 0, reaction.target);
    setFigures(board);
    setPhase("waiting");
    // Figurene dukker opp et tilfeldig sted mellom 3 og 5 sekunder etter start.
    timers.current.push(window.setTimeout(() => setPhase("showing"), 3000 + Math.random() * 2000));
  }
  // Klokka starter i det figurene tegnes på skjermen (neste bilde), og stopper ved trykket.
  useLayoutEffect(() => {
    if (phase !== "showing") return;
    const frame = requestAnimationFrame(() => { shownAt.current = performance.now(); });
    timers.current.push(window.setTimeout(() => void send({ correct: false }), 10000));
    return () => cancelAnimationFrame(frame);
  }, [phase]);
  function tap(event: React.PointerEvent, card: string | null) {
    event.preventDefault();
    if (phase === "waiting") { void send({ correct: false, early: true }); return; }
    if (phase !== "showing" || !shownAt.current) return;
    const ms = Math.max(0, event.timeStamp - shownAt.current);
    // Med bare én figur holder det å trykke hvor som helst i feltet.
    void send(card === reaction.target || count === 1 ? { correct: true, ms } : { correct: false });
  }
  const result = mine?.value;
  const resultText = result?.ok ? `Reaksjonstid: ${stopwatch((result.ms ?? 0) / 1000)}` : result?.reason === "early" ? "Tjuvstart! Du trykket før figurene kom." : result?.reason === "late" ? "Du trykket for sent." : "Feil figur, eller ingen trykk.";
  const rows = Math.ceil(count / columns);
  if (readOnly || mine) return (
    <Section readOnly={readOnly} block="reaction" title="Reaksjonstid" badge={scoring}>
      <div className="timed-quiz reaction-game">
        {readOnly ? <SummaryHeader block="reaction" points={score?.points} /> : <header className="timed-quiz-header"><strong><Icon name="bolt" size={16} />Reaksjonstid</strong></header>}
        {mine ? (
          <div className={`quiz-result-message ${result?.ok ? "is-right" : "is-wrong"}`} role="status">
            <p className="quiz-result-status">{resultText}</p>
            <ScoreLine score={score} />
          </div>
        ) : <p className="quiz-not-answered">Ikke gjennomført</p>}
        <EntryNote note={door.reaction} sender={calendar.sender} show={!readOnly && !!mine} />
      </div>
    </Section>
  );
  if (phase === "idle" || phase === "starting") return (
    <Section block="reaction" title="Reaksjonstid" badge={scoring}>
      <div className="timed-quiz timed-quiz-start reaction-start">
        <button type="button" className="timed-quiz-tap" disabled={phase === "starting"} onClick={async (event) => { const block = event.currentTarget.closest(".competition-block"); if (!(await confirmStart())) return; void start().then(() => centerCompetition(block)); }}>
          <Icon name="tap" size={34} />
          <strong>{phase === "starting" ? "Starter …" : "Trykk for å starte Reaksjonstid"}</strong>
          <span className="reaction-target" aria-label="Figuren du skal trykke på"><ReactionFigure card={reaction.target} size={52} /><span>Trykk på denne figuren</span></span>
          <span className="timed-quiz-warning">Feltet blir helt blankt. Etter noen sekunder dukker det opp figurer – trykk på figuren over så fort du kan. Tiden måles fra figurene vises til du trykker.</span>
        </button>
        {failure && <p className="form-error" role="alert">{failure}</p>}
      </div>
    </Section>
  );
  return (
    <Section block="reaction" title="Reaksjonstid" badge={scoring}>
      {demo && <p className="reaction-target reaction-demo-target"><ReactionFigure card={reaction.target} size={30} /><span>Trykk på denne når figurene kommer</span></p>}
      <div className={`reaction-board is-${phase}`} onPointerDown={(event) => { if (event.target === event.currentTarget) tap(event, null); }}
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`, aspectRatio: `${columns} / ${rows}` }} aria-live="off">
        {phase === "showing" && figures.map((card, index) => (
          <button key={index} type="button" className="reaction-figure" onPointerDown={(event) => tap(event, card)} aria-label={`Figur ${index + 1}`}>
            <ReactionFigure card={card} size={24} />
          </button>
        ))}
        {phase === "sending" && <p className="reaction-sending">Sender …</p>}
        {phase === "unsent" && (
          <div className="reaction-sending">
            <p>{pending.current?.correct && typeof pending.current.ms === "number" ? `Din tid: ${stopwatch(pending.current.ms / 1000)}. ` : ""}Resultatet kom ikke fram.</p>
            <button type="button" className="button primary small-button" onClick={() => { setFailure(""); if (pending.current) void send(pending.current, true); }}>Send på nytt</button>
            {failure && <p className="form-error" role="alert">{failure}</p>}
          </div>
        )}
      </div>
    </Section>
  );
}

/* ---------------- Del eller stjel ---------------- */
export type StealCard = { name: string; avatar?: Avatar | null };
type StealState = { partner: StealCard | null; choice: StealChoice | null; ended: boolean; result?: { partner: StealCard | null; partnerChoice: StealChoice; points: number } };
/** Partner og resultat fra tjeneren (mottakere), hentet på nytt jevnlig. */
function useStealState(calendar: AdventCalendar, day: number, enabled: boolean, trigger: unknown) {
  return useDuelState<StealState>("get_luke_steal", calendar, day, enabled, trigger);
}
export function useDuelState<T>(rpc: "get_luke_steal" | "get_luke_rps" | "get_luke_duel", calendar: AdventCalendar, day: number, enabled: boolean, trigger: unknown, block?: string) {
  const { user } = useAccount();
  const [state, setState] = useState<T | null>(null);
  useEffect(() => {
    if (!enabled || !user) return;
    let alive = true;
    const load = () => void rpcForUser(user.id, rpc, { p_calendar_id: calendar.id, p_day: day, ...(block ? { p_block: block } : {}) }).then(({ data, error }) => { if (alive && !error) setState(data as T); });
    load();
    const timer = setInterval(() => { if (backgroundOk()) load(); }, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, [enabled, user?.id, calendar.id, day, trigger, block]);
  return state;
}
export function StealBlock({ door, calendar, readOnly = false, given }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) {
  const entries = useEntries(calendar, door.day, readOnly, given);
  const { state, error, submit } = entries;
  const mine = state?.entries.steal;
  const remote = calendar.access === "received";
  const server = useStealState(calendar, door.day, remote, mine?.value.choice ?? null);
  const scoring = entryScoring(door, "steal");
  const score = entryScore(state, "steal");
  const [choice, setChoice] = useState<StealChoice | null>(null);
  const [sending, setSending] = useState(false), [failure, setFailure] = useState("");
  // Forhåndsvisning: partneren er en av eksempeldeltakerne, og resultatet vises med en gang.
  const exampleName = EXAMPLE_NAMES[Math.floor(exampleRandom(calendar.id, "steal-partner", door.day) * EXAMPLE_NAMES.length)];
  const exampleChoice: "share" | "steal" = exampleRandom(calendar.id, "steal-choice", door.day) < 0.35 ? "steal" : "share";
  const partner: StealCard | null = remote ? server?.partner ?? null : { name: exampleName };
  const chosen = (mine?.value.choice ?? server?.choice ?? null) as StealChoice | null;
  // I oversikten (bare visning) vises valget og poengene; partnerens valg vises bare i luka.
  const live = readOnly ? given?.live?.steal : undefined;
  // Partneren har ikke valgt ennå: ingen resultat (reservepartneren brukes først når dagen er over).
  const result = live && chosen && !live.waiting ? { partner: live.partner ? { name: live.partner } : null, partnerChoice: live.partnerChoice as StealChoice | null, points: score?.points ?? 0 }
    : readOnly ? undefined : remote ? server?.result : chosen ? { partner: { name: exampleName }, partnerChoice: exampleChoice, points: stealPoints(scoring.max, chosen, exampleChoice) } : undefined;
  const verb = (value: StealChoice) => value === "share" ? "dele" : value === "steal" ? "stjele" : "gjette stjel";
  const stake = (value: StealChoice) => value === "steal" ? scoring.max : value === "guess" ? Math.round(scoring.max / 3) : Math.round(scoring.max / 2);
  const [opened, open] = useOpened(calendar, door.day, "steal");
  if (!readOnly && chosen === null && !opened) return (
    <Section block="steal" title="Del eller stjel" badge={{ ...scoring, minus: 0 }}>
      <EntryStart title="Trykk for å starte Del eller stjel" onStart={open}>Du er paret med en annen deltaker, og dere velger hver for dere uten å vite hva den andre velger. <strong>Begge deler:</strong> dere deler summen. <strong>Du stjeler og den andre deler:</strong> du får hele summen. <strong>Begge stjeler:</strong> ingen får noe. <strong>Gjett at den andre stjeler:</strong> stjeler den andre, får du en tredjedel – ellers får du ingenting.</EntryStart>
    </Section>
  );
  return (
    <Section readOnly={readOnly} block="steal" title="Del eller stjel" badge={{ ...scoring, minus: 0 }}>
      <div className="number-game steal-game">
        {readOnly && <SummaryHeader block="steal" points={score?.points} />}
        {readOnly && <OwnerOpponent given={given} block="steal" label="Partner" />}
        {!readOnly && (
          <div className="steal-partner">
            {partner ? <AvatarFigure className="steal-avatar" value={partner.avatar ?? null} seed={partner.name} /> : <span className="steal-avatar is-empty" aria-hidden="true" />}
            <span><small>Din partner i dag</small><strong>{partner?.name ?? (remote ? "Henter …" : "Ingen ennå")}</strong></span>
          </div>
        )}
        {!readOnly && <p className="gamble-points steal-pot"><small>Potten er</small> {scoring.max} <small>poeng</small></p>}
        {chosen === null && !readOnly && (
          <>
            <div className="steal-choices" role="radiogroup" aria-label="Del eller stjel">
              <button type="button" role="radio" aria-checked={choice === "share"} className={`steal-choice is-share${choice === "share" ? " is-picked" : ""}`} disabled={sending} onClick={() => setChoice("share")}>Del</button>
              <button type="button" role="radio" aria-checked={choice === "steal"} className={`steal-choice is-steal${choice === "steal" ? " is-picked" : ""}`} disabled={sending} onClick={() => setChoice("steal")}>Stjel</button>
              <button type="button" role="radio" aria-checked={choice === "guess"} className={`steal-choice is-share is-guess${choice === "guess" ? " is-picked" : ""}`} disabled={sending} onClick={() => setChoice("guess")}>Gjett at motstander stjeler</button>
            </div>
            <button type="button" className="button primary quiz-submit" disabled={choice === null || sending} onClick={async () => {
              if (choice === null) return;
              setSending(true); setFailure("");
              try { await submit("steal", { choice }, { points: remote ? 0 : stealPoints(scoring.max, choice, exampleChoice) }); } catch (error) { setFailure(authMessage(error)); } finally { setSending(false); }
            }}>{sending ? "Sender …" : choice === null ? "Velg del eller stjel" : `Velg å ${verb(choice)} – ${stake(choice)}\u00a0poeng`}<Icon name="arrow" size={15} /></button>
          </>
        )}
        {readOnly && chosen === null && <p className="quiz-not-answered">Ikke valgt</p>}
        {chosen !== null && (
          result ? (
            <div className={`quiz-result-message ${result.points > 0 ? "is-right" : "is-wrong"}`} role="status">
              <p className="quiz-result-status">{readOnly ? "Valgte" : "Du valgte"} å {verb(chosen)}. {result.partnerChoice ? `${firstNameOf(result.partner?.name) ?? "Partneren"} valgte å ${verb(result.partnerChoice)}.` : "Ingen partner har valgt ennå."}</p>
              <ScoreLine score={score ?? { points: result.points, done: true }} />
              {!remote && !readOnly && <p className="score-note">I forhåndsvisningen ser du resultatet med en gang. Mottakerne får det når begge har valgt.</p>}
            </div>
          ) : (
            <div className="quiz-result-message" role="status">
              <p className="quiz-result-status">{readOnly ? "Valgte" : "Du valgte"} å {verb(chosen)}.</p>
              {live?.waiting ? <p className="score-note">{firstNameOf(live.partner) ?? "Motparten"} har ikke valgt ennå.</p> : readOnly && score && !score.provisional ? <ScoreLine score={score} /> : <p className="score-note">Resultatet kommer så snart {firstNameOf(partner?.name) ?? "partneren din"} har valgt eller dagen er over.</p>}
            </div>
          )
        )}
        <EntryNote note={door.steal} sender={calendar.sender} show={!readOnly && chosen !== null} />
        {(error || failure) && <p className="form-error" role="alert">{error || failure}</p>}
      </div>
    </Section>
  );
}

/* ---------------- Enten eller ---------------- */
export function EitherBlock({ door, calendar, readOnly = false, given, result = false }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState; result?: boolean }) {
  const either = door.either!;
  const { state, error, submit } = useEntries(calendar, door.day, readOnly, given);
  const remote = calendar.access === "received";
  const chosen = (state?.entries.either?.value.choice ?? null) as "a" | "b" | null;
  const live = useLiveNumbers(calendar, door.day, readOnly && !result && remote && chosen !== null, "either");
  const counts = live ?? state?.either ?? null;
  const pickers = usePickers(calendar, door.day, "either", state);
  const [browse, setBrowse] = useState<"a" | "b" | null>(null);
  const scoring = entryScoring(door, "either");
  const score = entryScore(state, "either");
  const [choice, setChoice] = useState<"a" | "b" | null>(null);
  const [sending, setSending] = useState(false), [failure, setFailure] = useState("");
  const label = (value: "a" | "b") => value === "a" ? either.a : either.b;
  const total = counts ? (counts.a ?? 0) + (counts.b ?? 0) : 0;
  const closed = calendar.access === "received" && !readOnly && !!state?.closed;
  const [opened, open] = useOpened(calendar, door.day, "either");
  if (!readOnly && !closed && chosen === null && !opened) return (
    <Section block="either" title="Enten eller" badge={{ ...scoring, minus: 0 }}>
      <EntryStart title="Trykk for å starte Enten eller" onStart={open}>Velg ett av alternativene. De som valgte <strong>det færrest valgte</strong>, får alle poengene – de andre får ingenting.</EntryStart>
    </Section>
  );
  return (
    <Section readOnly={readOnly} block="either" title="Enten eller" badge={{ ...scoring, minus: 0 }}>
      <div className="number-game either-game">
        {readOnly && <SummaryHeader block="either" points={score?.points} detail={result ? "" : undefined} />}
        {either.question.trim() && <p className="competition-prompt">{either.question}</p>}
        <div className="either-choices" role="radiogroup" aria-label="Enten eller">
          {(["a", "b"] as const).map((value) => {
            const picked = (chosen ?? choice) === value;
            const count = counts?.[value] ?? 0;
            return (
              <button key={value} type="button" role="radio" aria-checked={picked} disabled={(chosen !== null || readOnly || closed || sending) && !(pickers && counts)}
                className={`either-choice is-${value}${picked ? " is-picked" : ""}${chosen !== null ? " is-locked" : ""}${browse === value ? " is-browsing" : ""}`} onClick={() => (pickers && counts && (chosen !== null || readOnly || closed) ? setBrowse(browse === value ? null : value) : setChoice(value))}>
                <span>{label(value)}</span>
                {counts && <small>{count} valgte · {total ? Math.round(count / total * 100) : 0} %</small>}
                {counts && total > 0 && <i style={{ width: `${Math.round(count / total * 100)}%` }} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        {pickers && counts && browse !== null && <PickerList label={label(browse)} people={pickers[browse] ?? []} />}
        {chosen === null && !readOnly && !closed && (
          <button type="button" className="button primary quiz-submit" disabled={choice === null || sending} onClick={async () => {
            if (choice === null) return;
            setSending(true); setFailure("");
            try { await submit("either", { choice }, { points: remote ? 0 : eitherPoints(scoring.max, exampleEitherCounts(calendar.id, door.day, choice), choice) }); } catch (error) { setFailure(authMessage(error)); } finally { setSending(false); }
          }}>{sending ? "Sender …" : choice === null ? "Velg et alternativ" : `Velg «${label(choice)}»`}<Icon name="arrow" size={15} /></button>
        )}
        {readOnly && chosen === null && <p className="quiz-not-answered">{result ? "Du valgte ikke." : "Ikke valgt"}</p>}
        {closed && chosen === null && (
          <div className="quiz-result-message is-wrong" role="status">
            <p className="quiz-result-status">Dagen er over. Du valgte ikke.</p>
            <ScoreLine score={score ?? { points: 0, done: true }} />
          </div>
        )}
        {chosen !== null && (
          <div className={`quiz-result-message${counts ? (score && score.points > 0 ? " is-right" : " is-wrong") : ""}`} role="status">
            <p className="quiz-result-status">{readOnly && !result ? "Valgte" : "Du valgte"} «{label(chosen)}».</p>
            {counts ? !result && <ScoreLine score={score} /> : <p className="score-note">Resultatet kommer når alle har valgt eller dagen er over.</p>}
            {counts && !remote && !readOnly && <p className="score-note">I forhåndsvisningen ser du resultatet med en gang. Mottakerne får det når alle har valgt.</p>}
          </div>
        )}
        <EntryNote note={door.either} sender={calendar.sender} show={!readOnly && chosen !== null} />
        {(error || failure) && <p className="form-error" role="alert">{error || failure}</p>}
      </div>
    </Section>
  );
}

/* ---------------- Treff nissen ---------------- */
export const giftPalette = [["#c0505a", "#f3d27a"], ["#3f7f60", "#f4ece0"], ["#5b7fb0", "#f3d27a"], ["#8a63a3", "#f4ece0"], ["#d98a3d", "#fbf7f0"]];
export function WhackGift({ index }: { index: number }) {
  const [box, ribbon] = giftPalette[index % giftPalette.length];
  return (
    <svg className="whack-gift" viewBox="0 0 100 56" aria-hidden="true">
      <rect x="9" y="16" width="82" height="40" rx="4" fill={box} />
      <rect x="3" y="6" width="94" height="14" rx="4" fill={box} />
      <rect x="3" y="6" width="94" height="14" rx="4" fill="#000" opacity=".1" />
      <rect x="44" y="6" width="12" height="50" fill={ribbon} />
      <path d="M50 6c-10-9-20-6-18 0Zm0 0c10-9 20-6 18 0Z" fill={ribbon} />
    </svg>
  );
}
/** Nisse (rød lue og skjegg) eller alv (grønn lue og spisse ører). */
export function WhackFigure({ elf }: { elf: boolean }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {elf ? <>
        <path d="M27 62 9 50l7 20Zm46 0 18-12-7 20Z" fill="#f2c3a5" />
        <circle cx="50" cy="63" r="25" fill="#f6cfb3" />
        <path d="M24 52C26 26 42 8 80 3 64 14 74 32 76 52Z" fill="#3f7f60" />
        <circle cx="81" cy="4" r="6" fill="#e3b84f" />
        <rect x="21" y="45" width="58" height="11" rx="5.5" fill="#2f5f47" />
        <circle cx="41" cy="65" r="3.2" fill="#3a3340" /><circle cx="59" cy="65" r="3.2" fill="#3a3340" />
        <circle cx="34" cy="73" r="4" fill="#ef9f98" opacity=".6" /><circle cx="66" cy="73" r="4" fill="#ef9f98" opacity=".6" />
        <path d="M43 76q7 6 14 0" stroke="#9a5f5a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      </> : <>
        <circle cx="50" cy="61" r="25" fill="#f6cfb3" />
        <path d="M25 62c-1 22 11 36 25 38 14-2 26-16 25-38-4 9-12 13-25 13s-21-4-25-13Z" fill="#fff" />
        <path d="M26 46C28 20 44 6 64 8c10 2 16 12 18 26L74 46Z" fill="#c0505a" />
        <circle cx="82" cy="36" r="7" fill="#fff" />
        <rect x="21" y="40" width="58" height="12" rx="6" fill="#fff" />
        <circle cx="41" cy="60" r="3.2" fill="#3a3340" /><circle cx="59" cy="60" r="3.2" fill="#3a3340" />
        <circle cx="34" cy="67" r="4" fill="#ef9f98" opacity=".6" /><circle cx="66" cy="67" r="4" fill="#ef9f98" opacity=".6" />
        <path d="M50 74c-5-5-13-4-15 1 4 4 11 3 15-1Zm0 0c5-5 13-4 15 1-4 4-11 3-15-1Z" fill="#ece6dc" />
        <circle cx="50" cy="68" r="4" fill="#e79c88" />
      </>}
    </svg>
  );
}
export function WhackBlock({ door, calendar, readOnly = false, given }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) {
  const whack = door.whack!;
  const limit = whack.timeLimit, slots = whack.grid, columns = Math.round(Math.sqrt(slots));
  // Nedtelling før nissene kommer.
  const game = useTimedGame(calendar, door, "whack", limit + GAME_LEAD + GAME_END, readOnly, given);
  const pops = useMemo(() => whackSchedule(game.seed ?? 1, slots, limit), [game.seed, slots, limit]);
  const colors = useMemo(() => giftColors(game.seed ?? 1, slots, columns, giftPalette.length), [game.seed, slots, columns]);
  const [hit, setHit] = useState<Map<number, number>>(new Map());
  const shown = useRef<boolean[]>([]);
  const sent = useRef(false);
  useEffect(() => { setHit(new Map((game.session?.hits ?? []).map((index) => [index, -1]))); sent.current = false; }, [game.startedAt]);
  const elapsed = game.startedAt === null ? 0 : limit + GAME_END - game.remaining;
  const shown_remaining = Math.max(0, Math.min(limit, game.remaining - GAME_END));
  const santas = [...hit.keys()].filter((index) => !pops[index]?.elf).length, elves = hit.size - santas;
  const score = entryScore(game.state, "whack");
  // Tiden er ute: send inn automatisk (også når luka åpnes igjen etter at spillet ble avbrutt).
  useEffect(() => {
    if (readOnly || game.done || game.startedAt === null || game.remaining > 0 || sent.current) return;
    sent.current = true;
    void game.finish({ hits: santas, elves }, 0, whackPoints(game.scoring, santas, elves, limit));
  }, [game.remaining <= 0, game.startedAt, game.done, readOnly]);
  function active(slot: number): { index: number; hit: boolean } | null {
    for (let index = 0; index < pops.length; index++) {
      const pop = pops[index];
      if (pop.slot !== slot || elapsed < pop.at || elapsed >= pop.at + pop.dur) continue;
      const at = hit.get(index);
      if (at === undefined) return { index, hit: false };
      return at >= 0 && elapsed < at + 0.35 ? { index, hit: true } : null;
    }
    return null;
  }
  function tap(slot: number) {
    if (!game.running || elapsed < 0 || elapsed >= limit) return;
    const current = active(slot);
    if (!current || current.hit) return;
    const next = new Map(hit); next.set(current.index, elapsed);
    setHit(next); game.saveProgress({ hits: [...next.keys()] });
  }
  const result = game.done?.value;
  if (!game.done && game.startedAt === null) {
    if (readOnly) return <Section readOnly block="whack" title="Treff nissen"><NotPlayed block="whack" /></Section>;
    return <Section block="whack" title="Treff nissen" badge={game.scoring}><GameStart block="whack" limit={limit} scoring={game.scoring} onStart={() => game.start()} busy={game.busy} error={game.failure || game.error} /></Section>;
  }
  return (
    <Section readOnly={readOnly} block="whack" title="Treff nissen" badge={game.scoring}>
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <GameHeader block="whack" running={game.running} remaining={shown_remaining} used={null} over={false} />
        {game.running && <GameTimeBar limit={limit} left={shown_remaining} />}
        {game.done ? (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Traff" : "Du traff"} {result?.hits ?? 0} av {whackCounts(limit).santas} nisser{result?.elves ? ` og ${result.elves} ${result.elves === 1 ? "alv" : "alver"}` : ""}</p>
            <ScoreLine score={score} />
          </div>
        ) : game.running ? (
          <>
            <div className={`whack-board grid-${columns}`} onTouchEnd={(event) => event.preventDefault()} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${columns}, auto)` }}>
              {Array.from({ length: slots }, (_, slot) => {
                const current = active(slot);
                if (current) shown.current[slot] = pops[current.index].elf;
                const elf = shown.current[slot] ?? false;
                return (
                  <button key={slot} type="button" className={`whack-cell${current ? " is-up" : ""}${current?.hit ? " is-hit" : ""}${elf ? " is-elf" : ""}`}
                    onPointerDown={(event) => { event.preventDefault(); tap(slot); }} aria-label={`Gave ${slot + 1}`}>
                    <span className="whack-window"><span className="whack-pop"><WhackFigure elf={elf} /></span></span>
                    <WhackGift index={colors[slot]} />
                    {current?.hit && <span className="whack-burst" aria-hidden="true">{elf ? "−" : "+"}</span>}
                  </button>
                );
              })}
              <GameCountdown value={game.countdown()} />
            </div>
            <p className="field-help whack-status"><span>Nisser: <strong>{santas}</strong></span><span>Alver: <strong>{elves}</strong></span></p>
          </>
        ) : <p className="field-help" role="status">Sender …</p>}
        <EntryNote note={door.whack} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Finn forskjellen ---------------- */
export function SpotBlock({ door, calendar, readOnly = false, given }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) {
  const spot = door.spot!;
  const limit = spot.timeLimit;
  const game = useTimedGame(calendar, door, "spot", limit, readOnly, given);
  const [misses, setMisses] = useState(0);
  const [marks, setMarks] = useState<{ x: number; y: number; id: number }[]>([]);
  const [found, setFound] = useState(false);
  useEffect(() => { setMisses(game.session?.misses ?? 0); setFound(false); }, [game.startedAt]);
  const missCount = game.done?.value.misses ?? misses;
  // Feil trykk trekker ett sekund fra tiden som er igjen med en gang.
  const left = Math.max(0, game.remaining - misses);
  const running = game.running && left > 0;
  const over = game.over || (game.startedAt !== null && !game.done && !found && !readOnly && left <= 0);
  const score: BlockScore | null = game.over ? game.score : over ? { points: -game.scoring.minus, done: true, failed: true } : game.score;
  function pick(x: number, y: number) {
    if (!running || found) return;
    if (spotPartAt(x, y) === spot.part) { setFound(true); void game.finish({ misses }, misses); return; }
    const next = misses + 1;
    setMisses(next); game.saveProgress({ misses: next });
    const id = Date.now() + Math.random();
    setMarks((list) => [...list, { x, y, id }]);
    setTimeout(() => setMarks((list) => list.filter((mark) => mark.id !== id)), 700);
  }
  const pair = (highlight: boolean) => (
    <div className={`spot-pair${highlight && over ? " is-missed" : ""}`}>
      <figure className="spot-card"><figcaption>Original</figcaption><SpotFigure character={spot.character} label="Originalen" highlight={highlight ? spot.part : null} /></figure>
      <figure className="spot-card is-impostor"><figcaption>Bedrager</figcaption>
        <SpotFigure character={spot.character} part={spot.part} variant={spot.variant} label="Bedrageren – trykk på det som er forskjellig" highlight={highlight ? spot.part : null} marks={marks} onPick={running && !found ? pick : undefined} />
      </figure>
    </div>
  );
  const used = game.done?.seconds ?? null;
  if (!game.done && game.startedAt === null) {
    if (readOnly) return <Section readOnly block="spot" title="Finn forskjellen">{game.score?.failed ? <TimedOut block="spot" score={game.score} readOnly /> : <NotPlayed block="spot" />}</Section>;
    return <Section block="spot" title="Finn forskjellen" badge={game.scoring}><GameStart block="spot" limit={limit} scoring={game.scoring} onStart={() => game.start()} busy={game.busy} error={game.failure || game.error} /></Section>;
  }
  return (
    <Section readOnly={readOnly} block="spot" title="Finn forskjellen" badge={game.scoring}>
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <GameHeader block="spot" running={running && !found} remaining={left} used={used} over={over} />
        {running && !found && <progress className="timed-quiz-progress" max={limit} value={left} aria-hidden="true" />}
        {over ? <>{!readOnly && pair(true)}<TimedOutMessage score={score} /></> : game.done || found ? (
          <>
            {!readOnly && pair(true)}
            {game.done ? (
              <div className="quiz-result-message is-right" role="status">
                <p className="quiz-result-status">{readOnly ? "Fant forskjellen" : "Du fant forskjellen!"}</p>
                {spot.part && <p className="score-note">{spotPartNames[spot.part]} var forskjellig{missCount ? ` · ${missCount} feil trykk (−${missCount} s)` : ""}</p>}
                <ScoreLine score={game.score} />
              </div>
            ) : <p className="field-help" role="status">Sender …</p>}
          </>
        ) : (
          <>
            {pair(false)}
            <p className="field-help spot-status">Trykk på feilen ved bedrageren.{misses ? ` Feil trykk: ${misses} (−${misses} s)` : ""}</p>
          </>
        )}
        <EntryNote note={door.spot} sender={calendar.sender} show={!readOnly && (!!game.done || over)} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Prøv lykken og koppelek ---------------- */
/** Antall runder: Høyere eller lavere har avsenderens antall, de andre fem. */
export function gambleRounds(door: Door, block: GambleKind) { return block === "higher" ? Math.max(HIGHER_ROUNDS.min, Math.min(HIGHER_ROUNDS.max, door.higher?.rounds ?? HIGHER_ROUNDS.standard)) : GAMBLE_ROUNDS; }
/** Poengene etter et antall klarte runder (samme som tjeneren). */
export function gambleScore(door: Door, block: GambleKind, max: number, rounds: number) { return block === "higher" ? higherPoints(max, rounds, gambleRounds(door, block)) : gamblePoints(max, rounds); }
export function useGamble(calendar: AdventCalendar, door: Door, block: GambleKind, readOnly: boolean, given?: EntryState) {
  const entries = useEntries(calendar, door.day, readOnly, given);
  const demo = !!useDemo();
  const key = sessionKey(calendar.id, door.day, block);
  const [game, setGame] = useState<GambleGame | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false), [failure, setFailure] = useState("");
  const scoring = entryScoring(door, block);
  useEffect(() => {
    if (readOnly) { setLoaded(true); return; }
    // Forhåndsvisning: spillet er startet (første runde venter), ingenting lagres.
    if (demo) { setGame(localGamble(block, null, "start", undefined, Math.random, gambleRounds(door, block)).game); setLoaded(true); return; }
    if (!entries.remote) {
      try { setGame(JSON.parse(localStorage.getItem(key) ?? "null")); } catch {}
      setLoaded(true); return;
    }
    if (!entries.user) return;
    let alive = true;
    void rpcWithRetry(entries.user.id, "play_luke_gamble", { p_calendar_id: calendar.id, p_day: door.day, p_block: block, p_action: "state" }).then(({ data, error }) => {
      if (!alive) return;
      if (error) setFailure(authMessage(error)); else setGame((data as { game: GambleGame | null }).game);
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [entries.remote, entries.user?.id, readOnly, key]);
  /** Utfør et valg. Resultatet tas i bruk med apply() (etter animasjonen), så poengene ikke vises for tidlig. */
  async function act(action: GambleAction, pick?: number): Promise<{ outcome: GambleOutcome | null; apply: () => void }> {
    setBusy(true); setFailure("");
    try {
      if (entries.remote) {
        // Valget sendes med runden (100 + runde·10 + kopp), så et nytt forsøk etter en nettfeil gir samme utfall og ikke spiller neste runde.
        const encoded = action === "pick" && game ? 100 + game.round * 10 + (pick ?? 0) : pick ?? null;
        const { data, error } = await rpcWithRetry(entries.user?.id ?? null, "play_luke_gamble", { p_calendar_id: calendar.id, p_day: door.day, p_block: block, p_action: action, p_pick: encoded });
        if (error) throw error;
        const result = data as { game: GambleGame | null; outcome: GambleOutcome | null; state: EntryState };
        return { outcome: result.outcome, apply: () => { setGame(result.game); entries.replace(result.state); } };
      }
      const result = localGamble(block, game, action, pick, Math.random, gambleRounds(door, block));
      const next = result.game;
      return { outcome: result.outcome, apply: () => {
        setGame(next);
        if (next && next.status !== "playing") {
          if (!demo) try { localStorage.removeItem(key); } catch {}
          const points = next.status === "lost" ? 0 : gambleScore(door, block, scoring.max, next.round);
          void entries.submit(block, { rounds: next.round, outcome: next.status, points } as EntryInfo["value"], { points });
        } else if (!demo) try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
      } };
    } catch (error) { setFailure(authMessage(error)); throw error; }
    finally { setBusy(false); }
  }
  const entry = entries.state?.entries[block];
  return { ...entries, game, loaded, busy, failure, scoring, act, entry, score: entryScore(entries.state, block) };
}

export const gambleStartText: Record<GambleKind, string> = { luck: "Trykk for å starte Prøv lykken", shell: "Trykk for å starte Følg koppen", higher: "Trykk for å starte Høyere eller lavere", dice: "Trykk for å starte Terningkast" };
export function GambleHeader({ block, round, total = GAMBLE_ROUNDS }: { block: GambleKind; round: number | null; total?: number }) {
  return (
    <header className="timed-quiz-header">
      <strong><Icon name={entryIcons[block]} size={16} />{entryNames[block]}</strong>
      {round !== null && <span className="timed-quiz-used">Runde {round} av {total}</span>}
    </header>
  );
}
export type GamblePick = { outcome: GambleOutcome | null; apply: () => void };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Kortene i «Prøv lykken»: vises med forsiden opp før runden; når man spiller, snus de, samles, stokkes og deles ut. */
function LuckRound({ round, gain, active, onPick, onDone }: { round: number; gain: number; active: boolean; onPick: () => Promise<GamblePick>; onDone: (apply: () => void) => void }) {
  const count = LUCK_CARDS[round], gold = LUCK_GOLD[round];
  const columns = 4, rows = Math.ceil(count / columns);
  const deck = (first?: "gold" | "red", at = 0) => {
    const rest = Array.from({ length: count }, (_, index) => index < gold ? "gold" : "red") as ("gold" | "red")[];
    if (first) rest.splice(rest.indexOf(first), 1);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    if (first) rest.splice(at, 0, first);
    return rest;
  };
  // Før runden: gullkortene først, så det er lett å se fordelingen.
  const [faces, setFaces] = useState(() => Array.from({ length: count }, (_, index) => index < gold ? "gold" : "red") as ("gold" | "red")[]);
  const [stage, setStage] = useState<"show" | "hide" | "gather" | "shuffle" | "deal" | "pick" | "reveal" | "all">("show");
  const [chosen, setChosen] = useState<number | null>(null);
  const tilt = useMemo(() => Array.from({ length: count }, () => Math.round((Math.random() - 0.5) * 14)), [count]);
  useEffect(() => {
    if (!active) return;
    const steps: [typeof stage, number][] = [["hide", 0], ["gather", 550], ["shuffle", 1150], ["deal", 2450], ["pick", 3100]];
    const timers = steps.map(([next, at]) => setTimeout(() => setStage(next), at));
    return () => timers.forEach(clearTimeout);
  }, [active]);
  async function pick(index: number) {
    if (stage !== "pick" || chosen !== null) return;
    setChosen(index);
    try {
      const { outcome, apply } = await onPick();
      setFaces(deck(outcome?.win ? "gold" : "red", index));
      setStage("reveal");
      setTimeout(() => setStage("all"), 700);
      setTimeout(() => onDone(apply), 2300);
    } catch { setChosen(null); }
  }
  const open = (index: number) => stage === "show" || stage === "all" || (stage === "reveal" && index === chosen);
  return (
    <div className="gamble-stage">
      <div className={`luck-cards is-${stage}`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {faces.map((face, index) => {
          const column = index % columns, row = Math.floor(index / columns);
          return (
            <button key={index} type="button" className={`luck-card is-${face}${open(index) ? " is-open" : ""}${chosen === index ? " is-chosen" : ""}`}
              style={{ "--i": index, "--cx": (columns - 1) / 2 - column, "--cy": (rows - 1) / 2 - row, "--side": index % 2 ? 1 : -1, "--tilt": `${tilt[index]}deg` } as React.CSSProperties}
              disabled={stage !== "pick" || chosen !== null} onClick={() => void pick(index)} aria-label={`Kort ${index + 1}`}>
              <span className="luck-card-inner">
                <span className="luck-card-back" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.8Z" /></svg></span>
                <span className="luck-card-face">{face === "gold" ? <><strong>+{gain}</strong><small>poeng</small></> : <><strong>Tap</strong><small>alt</small></>}</span>
              </span>
            </button>
          );
        })}
      </div>
      {active && <p className="field-help gamble-hint">{stage === "pick" ? "Velg et kort" : stage === "reveal" || stage === "all" ? " " : "Kortene stokkes …"}</p>}
    </div>
  );
}

function ShellCup() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="50" cy="95" rx="38" ry="4" fill="#3a244d" opacity=".14" />
      <path className="shell-cup-main" d="M22 26C22 14 34 8 50 8s28 6 28 18l6 62H16Z" />
      <path d="M22 26C22 16 30 10 40 9 34 20 32 50 32 88H16Z" fill="#fff" opacity=".13" />
      <path d="M19.4 52h61.2l1.3 13H18.1Z" fill="#fbf7f0" />
      <rect className="shell-cup-rim" x="12" y="84" width="76" height="11" rx="5.5" />
      <path d="M50 20c-6-5-14-3-15 2 6 3 11 2 15-2Zm0 0c6-5 14-3 15 2-6 3-11 2-15-2Z" fill="#3f7f60" />
      <circle cx="50" cy="21" r="3.6" fill="#e3b84f" />
    </svg>
  );
}
function Nugget() {
  return (
    <svg viewBox="0 0 60 40" aria-hidden="true">
      <path d="M8 30 14 14l14-7 15 3 11 12-4 12-17 3Z" fill="#e3b84f" stroke="#a77f2e" strokeWidth="2" strokeLinejoin="round" />
      <path d="M17 16l9-5 8 2" stroke="#fff3c4" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
const cupAt = (slot: number, y = 0, z = 0) => `translate3d(${slot * 100}%, ${y}%, ${z}px)`;
/** Koppeleken: gullklumpen vises under en kopp før runden; når man spiller, bytter koppene plass (stadig raskere) og man velger en kopp.
 *  Alle byttene i runden er én sammenhengende animasjon per kopp (bare transform), så de går jevnt også på mobil. */
function ShellRound({ round, ball, swaps, active, resumed, onPick, onDone }: { round: number; ball: number | null; swaps: [number, number][] | null; active: boolean; resumed: boolean; onPick: (slot: number) => Promise<GamblePick>; onDone: (apply: () => void) => void }) {
  const cups = useRef<(HTMLButtonElement | null)[]>([]);
  const slotOf = useRef([0, 1, 2]);
  const [stage, setStage] = useState<"show" | "swap" | "pick" | "reveal">("show");
  const [lifted, setLifted] = useState<number[]>(ball === null ? [] : [ball]);
  const [nugget, setNugget] = useState(ball ?? 0);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => { if (!active && ball !== null) { setLifted([ball]); setNugget(ball); } }, [ball, active]);
  useEffect(() => {
    if (!active || !swaps || ball === null) return;
    let alive = true;
    const animations: Animation[] = [];
    void (async () => {
      setNugget(ball); setLifted([ball]);
      await wait(resumed ? 1300 : 250); if (!alive) return;
      setLifted([]);
      await wait(600); if (!alive) return;
      // Gullklumpen skjules før koppene begynner å flytte seg (ellers kan den skimtes et øyeblikk).
      setStage("swap");
      await wait(80); if (!alive) return;
      const step = SHELL_SPEED[round] * 1000, total = step * swaps.length;
      const frames: Keyframe[][] = [0, 1, 2].map((cup) => [{ transform: cupAt(cup), offset: 0, easing: "ease-in-out" }]);
      const at = [0, 1, 2];
      swaps.forEach(([a, b], index) => {
        const cupA = at.indexOf(a), cupB = at.indexOf(b);
        for (const cup of [0, 1, 2]) {
          const from = at[cup];
          const moving = cup === cupA || cup === cupB, to = cup === cupA ? b : cup === cupB ? a : from;
          const back = cup === cupA;
          if (moving) frames[cup].push({ transform: cupAt((from + to) / 2, back ? -9 : 6, back ? -60 : 60), offset: (index + 0.5) / swaps.length, easing: "ease-in-out" });
          frames[cup].push({ transform: cupAt(to), offset: (index + 1) / swaps.length, easing: "ease-in-out" });
        }
        at[cupA] = b; at[cupB] = a;
      });
      await Promise.all([0, 1, 2].map((cup) => {
        const element = cups.current[cup];
        if (!element) return Promise.resolve();
        const animation = element.animate(frames[cup], { duration: total, easing: "linear", fill: "forwards" });
        animations.push(animation);
        // Animasjonen blir stående på sluttplassen (ikke avbrutt), så koppene står helt i ro etterpå.
        return animation.finished.then(() => { element.style.transform = cupAt(at[cup]); }, () => {});
      }));
      if (!alive) return;
      slotOf.current = at;
      setStage("pick");
    })();
    return () => { alive = false; animations.forEach((animation) => animation.cancel()); };
  }, [active]);
  async function pick(cup: number) {
    if (stage !== "pick" || picked !== null) return;
    const slot = slotOf.current[cup];
    setPicked(cup);
    try {
      const { outcome, apply } = await onPick(slot);
      const at = outcome?.at ?? slot;
      setNugget(at); setStage("reveal"); setLifted([cup]);
      if (!outcome?.win) setTimeout(() => setLifted([cup, slotOf.current.indexOf(at)]), 700);
      setTimeout(() => onDone(apply), 2300);
    } catch { setPicked(null); }
  }
  const nuggetShown = ball !== null && (stage === "show" || stage === "reveal");
  return (
    <div className="gamble-stage">
      <div className={`shell-table is-${stage}`}>
        <span className={`shell-nugget${nuggetShown ? " is-shown" : ""}`} style={{ transform: cupAt(nugget) }}><Nugget /></span>
        {[0, 1, 2].map((cup) => (
          <button key={cup} ref={(element) => { cups.current[cup] = element; }} type="button" className={`shell-cup${lifted.includes(cup) ? " is-lifted" : ""}${picked === cup ? " is-picked" : ""}`}
            style={{ transform: cupAt(cup) }} disabled={stage !== "pick" || picked !== null} onClick={() => void pick(cup)} aria-label={`Kopp ${cup + 1}`}>
            <span className="shell-cup-body"><ShellCup /></span>
          </button>
        ))}
      </div>
      {active && <p className="field-help gamble-hint">{stage === "show" ? "Følg med på gullklumpen" : stage === "swap" ? "Koppene stokkes …" : stage === "pick" ? "Hvor er gullklumpen?" : " "}</p>}
    </div>
  );
}

export function GambleBlock({ block, door, calendar, readOnly = false, given }: { block: GambleKind; door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) {
  const gamble = useGamble(calendar, door, block, readOnly, given);
  const { game, scoring, entry } = gamble;
  const [inRound, setInRound] = useState(false);
  const [resumed, setResumed] = useState(false);
  // Boksen beholder høyden når runden starter; spillet blir større og fyller den i stedet.
  const box = useRef<HTMLDivElement>(null);
  const [lock, setLock] = useState<number | null>(null);
  // Koppeleken avbrutt midt i en runde: fortsett runden (samme bytter).
  useEffect(() => { if (block === "shell" && game?.status === "playing" && game.swaps && !entry) { setResumed(true); setInRound(true); } }, [gamble.loaded]);
  const title = entryNames[block];
  const note = door[block];
  if (entry || readOnly) {
    const value = entry?.value;
    const rounds = value?.rounds ?? 0;
    const status = !entry ? null : value?.outcome === "lost" ? (readOnly ? "Tapte alt" : "Du tapte alt!")
      : value?.outcome === "won" ? (readOnly ? "Klarte alle fem rundene" : "Du klarte alle fem rundene!")
      : rounds === 0 ? (readOnly ? "Stakk av med en gang" : "Du stakk av med en gang") : `${readOnly ? "Stakk" : "Du stakk"} av etter ${rounds} ${rounds === 1 ? "runde" : "runder"}`;
    return (
      <Section readOnly={readOnly} block={block} title={title} badge={{ ...scoring, minus: 0 }}>
        <div className="timed-quiz">
          <GambleHeader block={block} round={null} />
          {entry ? (
            <div className={`quiz-result-message ${value?.outcome === "lost" ? "is-wrong" : "is-right"}`} role="status">
              <p className="quiz-result-status">{status}</p>
              <ScoreLine score={gamble.score} />
            </div>
          ) : <p className="quiz-not-answered">Ikke spilt.</p>}
          <EntryNote note={note} sender={calendar.sender} show={!readOnly && !!entry} />
        </div>
      </Section>
    );
  }
  if (!gamble.loaded || (game && game.status !== "playing")) return <Section block={block} title={title} badge={{ ...scoring, minus: 0 }}><p className="field-help" role="status">Laster …</p></Section>;
  if (!game) {
    const text = block === "luck"
      ? "Du starter med 0 poeng. Snu ett kort om gangen: gull gir flere poeng, rødt betyr at du taper alt. Sjansen blir mindre for hver runde. Stikk av med gevinsten når du vil."
      : "Du starter med 0 poeng. En gullklump gjemmes under en av tre kopper, og koppene bytter plass – fortere for hver runde. Finner du den, øker poengene; bommer du, taper du alt. Stikk av med gevinsten når du vil.";
    return (
      <Section block={block} title={title} badge={{ ...scoring, minus: 0 }}>
        <div className="timed-quiz timed-quiz-start">
          <button type="button" className="timed-quiz-tap" disabled={gamble.busy} onClick={async (event) => {
            const element = event.currentTarget.closest(".competition-block");
            if (!(await confirmStart())) return;
            try { const { apply } = await gamble.act("start"); apply(); centerCompetition(element); } catch {}
          }}>
            <Icon name="tap" size={34} />
            <strong>{gamble.busy ? "Starter …" : gambleStartText[block]}</strong>
            <span className="timed-quiz-warning">{text}</span>
          </button>
          {(gamble.failure || gamble.error) && <p className="form-error" role="alert">{gamble.failure || gamble.error}</p>}
        </div>
      </Section>
    );
  }
  const round = game.round;
  const current = gamblePoints(scoring.max, round), next = gamblePoints(scoring.max, round + 1);
  async function play() {
    if (block === "shell") { try { const { apply } = await gamble.act("shuffle"); apply(); } catch { return; } }
    setLock(box.current?.offsetHeight ?? null); setResumed(false); setInRound(true);
  }
  const done = (apply: () => void) => { apply(); setInRound(false); setResumed(false); setLock(null); };
  return (
    <Section block={block} title={title} badge={{ ...scoring, minus: 0 }}>
      <div ref={box} className={`timed-quiz gamble${inRound ? " is-running" : ""}`} style={inRound && lock ? { minHeight: lock } : undefined}>
        <GambleHeader block={block} round={round + 1} />
        {!inRound && (
          <ol className="gamble-ladder" aria-label="Poeng etter hver runde">
            {Array.from({ length: GAMBLE_ROUNDS }, (_, index) => (
              <li key={index} className={index < round ? "is-passed" : index === round ? "is-next" : ""}>{gamblePoints(scoring.max, index + 1)}</li>
            ))}
          </ol>
        )}
        {block === "luck"
          ? <LuckRound key={round} round={round} gain={next - current} active={inRound} onPick={() => gamble.act("pick")} onDone={done} />
          : <ShellRound key={round} round={round} ball={game.ball} swaps={game.swaps} active={inRound && !!game.swaps} resumed={resumed} onPick={(slot) => gamble.act("pick", slot)} onDone={done} />}
        {!inRound && (
          <div className="gamble-panel">
            <p className="gamble-points"><small>Du har</small> {current} <small>poeng</small></p>
            <div className={`gamble-actions${round === 0 ? " is-single" : ""}`}>
              {round > 0 && <button type="button" className="button secondary gamble-choice is-stop" disabled={gamble.busy} onClick={async () => { try { const { apply } = await gamble.act("stop"); apply(); } catch {} }}>Stikk av med {current}&nbsp;p</button>}
              <button type="button" className="button primary gamble-choice is-go" disabled={gamble.busy} onClick={() => void play()}>{round === 0 ? "Start første runde" : "Spill videre"}<Icon name="arrow" size={15} /></button>
            </div>
          </div>
        )}
        {gamble.failure && <p className="form-error" role="alert">{gamble.failure}</p>}
      </div>
    </Section>
  );
}
export function LuckBlock(props: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) { return <GambleBlock block="luck" {...props} />; }
export function ShellBlock(props: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) { return <GambleBlock block="shell" {...props} />; }

/* ---------------- Stein, saks, papir ---------------- */
const RPS_CHOICES: RpsChoice[] = ["rock", "scissors", "paper"];
export const rpsNames: Record<RpsChoice, string> = { rock: "stein", scissors: "saks", paper: "papir" };
type RpsState = { partner: StealCard | null; choice: RpsChoice | null; ended: boolean; result?: { partner: StealCard | null; partnerChoice: RpsChoice | null; points: number } };
/** Nissens arm stikker opp nedenfra (rødt erme, hvit pelskant), og hånda er tegnet som et enkelt piktogram:
 *  håndflate, tommel på siden og fire fingre som pinner. Stein: korte, saks: to lange, papir: fire lange. */
const handFingers: Record<RpsChoice, { lengths: number[]; tilt: number[] }> = {
  rock: { lengths: [17, 21, 18, 14], tilt: [0, 0, 0, 0] },
  scissors: { lengths: [40, 44, 18, 14], tilt: [-6, 5, 0, 0] },
  paper: { lengths: [38, 41, 39, 33], tilt: [0, 0, 0, 0] },
};
export function SantaHand({ choice, flipped = false }: { choice: RpsChoice; flipped?: boolean }) {
  const { lengths, tilt } = handFingers[choice];
  return (
    <svg className={`santa-hand${flipped ? " is-flipped" : ""}`} viewBox="0 0 100 150" aria-hidden="true">
      <g fill="#f2c6a2">
        <rect x="29.5" y="72.5" width="41" height="24" rx="3.5" />
        <path d="M27.5 92 L27.5 76 Q27.5 73.5 25.5 73 L23.5 72.6 Q21 72.2 21 75 L21.6 92 Z" />
        {[30, 40.5, 51, 61.5].map((x, index) => <rect key={x} x={x} y={70.5 - lengths[index]} width="8.5" height={lengths[index]} rx="4.25" transform={tilt[index] ? `rotate(${tilt[index]} ${x + 4.25} 70)` : undefined} />)}
      </g>
      <rect x="22" y="95" width="56" height="18" rx="9" fill="#fff" stroke="#e3dcd6" strokeWidth="1.5" />
      <path d="M29 112h42l2 38H27Z" fill="#c8323c" />
      <path d="M46 112h8l1 38h-10Z" fill="#a82632" opacity=".5" />
    </svg>
  );
}
export function RpsBlock({ door, calendar, readOnly = false, given }: { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState }) {
  const entries = useEntries(calendar, door.day, readOnly, given);
  const { state, error, submit } = entries;
  const mine = state?.entries.rps;
  const remote = calendar.access === "received";
  const server = useDuelState<RpsState>("get_luke_rps", calendar, door.day, remote && !readOnly, mine?.value.choice ?? null);
  const scoring = entryScoring(door, "rps");
  const score = entryScore(state, "rps");
  const [choice, setChoice] = useState<RpsChoice | null>(null);
  const [sending, setSending] = useState(false), [failure, setFailure] = useState("");
  // Forhåndsvisning: motstanderen er en av eksempeldeltakerne, og resultatet vises med en gang.
  const exampleName = EXAMPLE_NAMES[Math.floor(exampleRandom(calendar.id, "rps-partner", door.day) * EXAMPLE_NAMES.length)];
  const exampleChoice = RPS_CHOICES[Math.floor(exampleRandom(calendar.id, "rps-choice", door.day) * 3)];
  const partner: StealCard | null = remote ? server?.partner ?? null : { name: exampleName };
  const chosen = (mine?.value.choice ?? server?.choice ?? null) as RpsChoice | null;
  const live = readOnly ? given?.live?.rps : undefined;
  // Partneren har ikke valgt ennå: ingen resultat (reservepartneren brukes først når dagen er over).
  const result = live && chosen && !live.waiting ? { partner: live.partner ? { name: live.partner } : null, partnerChoice: live.partnerChoice as RpsChoice | null, points: score?.points ?? 0 }
    : readOnly ? undefined : remote ? server?.result : chosen ? { partner: { name: exampleName }, partnerChoice: exampleChoice, points: rpsPoints(scoring.max, chosen, exampleChoice) } : undefined;
  const [opened, open] = useOpened(calendar, door.day, "rps");
  const half = Math.round(scoring.max / 2);
  if (!readOnly && chosen === null && !opened) return (
    <Section block="rps" title="Stein, saks, papir" badge={{ ...scoring, minus: 0 }}>
      <EntryStart title="Trykk for å starte Stein, saks, papir" onStart={open}>Du møter en annen deltaker, og dere velger stein, saks eller papir uten å vite hva den andre velger. Vinneren får hele potten, og velger dere det samme, får dere halvparten hver.</EntryStart>
    </Section>
  );
  const outcome = result ? (result.partnerChoice === null || result.partnerChoice === chosen ? "draw" : result.points >= scoring.max ? "win" : "loss") : null;
  return (
    <Section readOnly={readOnly} block="rps" title="Stein, saks, papir" badge={{ ...scoring, minus: 0 }}>
      <div className="number-game steal-game rps-game">
        {readOnly && <SummaryHeader block="rps" points={score?.points} />}
        {readOnly && <OwnerOpponent given={given} block="rps" label="Motstander" />}
        {!readOnly && (
          <div className="steal-partner">
            {partner ? <AvatarFigure className="steal-avatar" value={partner.avatar ?? null} seed={partner.name} /> : <span className="steal-avatar is-empty" aria-hidden="true" />}
            <span><small>Din motstander i dag</small><strong>{partner?.name ?? (remote ? "Henter …" : "Ingen ennå")}</strong></span>
          </div>
        )}
        {!readOnly && <p className="gamble-points steal-pot"><small>Potten er</small> {scoring.max} <small>poeng</small></p>}
        {chosen === null && !readOnly && (
          <>
            <div className="rps-choices" role="radiogroup" aria-label="Stein, saks eller papir">
              {RPS_CHOICES.map((item) => (
                <button key={item} type="button" role="radio" aria-checked={choice === item} className={`rps-choice${choice === item ? " is-picked" : ""}`} disabled={sending} onClick={() => setChoice(item)}>
                  <SantaHand choice={item} />
                  <span>{rpsNames[item][0].toUpperCase() + rpsNames[item].slice(1)}</span>
                </button>
              ))}
            </div>
            <button type="button" className="button primary quiz-submit" disabled={choice === null || sending} onClick={async () => {
              if (choice === null) return;
              setSending(true); setFailure("");
              try { await submit("rps", { choice }, { points: remote ? 0 : rpsPoints(scoring.max, choice, exampleChoice) }); } catch (error) { setFailure(authMessage(error)); } finally { setSending(false); }
            }}>{sending ? "Sender …" : choice === null ? "Velg stein, saks eller papir" : `Velg ${rpsNames[choice]}`}<Icon name="arrow" size={15} /></button>
          </>
        )}
        {readOnly && chosen === null && <p className="quiz-not-answered">Ikke valgt</p>}
        {chosen !== null && (
          result ? (
            <>
            {/* Hendene står over poengboksen (som brettet i de andre spillene), ikke inni den. */}
            <div className="rps-duel" aria-hidden="true">
              <span><SantaHand choice={chosen} /><small>{readOnly ? "Valgte" : "Du"}</small></span>
              <b>mot</b>
              <span>{result.partnerChoice ? <SantaHand choice={result.partnerChoice} flipped /> : <span className="rps-empty">?</span>}<small>{firstNameOf(result.partner?.name) ?? "Ingen"}</small></span>
            </div>
            <div className={`quiz-result-message ${outcome === "loss" ? "is-wrong" : "is-right"}`} role="status">
              <p className="quiz-result-status">{readOnly ? (outcome === "win" ? "Vant." : outcome === "draw" ? result.partnerChoice === null ? "Ingen motstander har valgt ennå." : "Uavgjort." : "Tapte.") : outcome === "win" ? "Du vant!" : outcome === "draw" ? result.partnerChoice === null ? "Ingen motstander – dere deler potten." : "Uavgjort – dere deler potten." : "Du tapte."} {readOnly ? "Valgte" : "Du valgte"} {rpsNames[chosen]}{result.partnerChoice ? `, ${firstNameOf(result.partner?.name) ?? "motstanderen"} valgte ${rpsNames[result.partnerChoice]}` : ""}.</p>
              <ScoreLine score={score ?? { points: result.points, done: true }} />
              {!remote && !readOnly && <p className="score-note">I forhåndsvisningen ser du resultatet med en gang. Mottakerne får det når begge har valgt.</p>}
            </div>
            </>
          ) : (
            <>
            <div className="rps-duel is-single" aria-hidden="true"><span><SantaHand choice={chosen} /></span></div>
            <div className="quiz-result-message" role="status">
              <p className="quiz-result-status">{readOnly ? "Valgte" : "Du valgte"} {rpsNames[chosen]}.</p>
              {live?.waiting ? <p className="score-note">{firstNameOf(live.partner) ?? "Motparten"} har ikke valgt ennå.</p> : readOnly && score && !score.provisional ? <ScoreLine score={score} /> : <p className="score-note">Resultatet kommer så snart {firstNameOf(partner?.name) ?? "motstanderen din"} har valgt eller dagen er over. Seier gir {scoring.max} poeng, uavgjort {half}.</p>}
            </div>
            </>
          )
        )}
        <EntryNote note={door.rps} sender={calendar.sender} show={!readOnly && chosen !== null} />
        {(error || failure) && <p className="form-error" role="alert">{error || failure}</p>}
      </div>
    </Section>
  );
}
