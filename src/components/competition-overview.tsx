"use client";
import { backgroundOk } from "@/lib/cloud/shared-rpc";
import { BidBlock, MiddleBlock, PunchBlock, RhythmBlock, RingBlock, TowerBlock } from "./arcade-games";
import { ConnectBlock, DiceBlock, HigherBlock, SleighBlock, StackBlock } from "./more-games";
import { DuelBlock, LoadBlock, SnowballBlock, StoreBlock } from "./duel-games";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ENTRY_BLOCKS, availableDay, collectValues, blockDoor, doorBlockOrder, isQuestionComplete, isQuizResponseCorrect, questionsForDoor, type AdventCalendar, type Door, type DoorBlockId, type EntryBlock, type QuizQuestion, type QuizResponse, type TeamCount } from "@/lib/model";
import { challengeRankPoints, collectPoints, eitherPoints, entryScoring, localQuizScore, numberShare, quizBlocks, quizScoring, type DayScores } from "@/lib/scoring";
import { authMessage, rpcForUser } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
import { AudioPlayer, MediaImage } from "./media";
import { ChallengeBlock, CollectBlock, MemoryBlock, NumberBlock, PuzzleBlock, ReactionBlock, StealBlock, EitherBlock, WhackBlock, SpotBlock, LuckBlock, ShellBlock, RpsBlock, entryIcons, entryNames, entryScore, pickersFrom, type EntryInfo, type EntryState } from "./competition-blocks";
import { questionKey, type QuizProgress, type quizSummary } from "@/lib/quiz-progress";
import { awards, awardsFor, dailyTrends, dayPoints, openClockText, leaderboard, participantPoints, type Participant, type ParticipantEntry, type ParticipantScore } from "@/lib/participants";
import { Dialog } from "./dialog";
import { EXAMPLE_NAMES, exampleCollectCounts, exampleCollectPicks, exampleEitherCounts, exampleEitherPicks, exampleNumberCounts, exampleNumberPicks, exampleRandom } from "@/lib/examples";
import { Icon } from "./icons";
import { AvatarFigure } from "./avatar";
import { ListTools, matchesSearch, useRememberedSort, type ListSort } from "./list-tools";
import { useDragReorder } from "./drag-reorder";
import { askConfirm } from "@/lib/confirm";
import { competitionRunning } from "@/lib/center-competition";
import { VideoBlock } from "./door-content";
import { youtubeId } from "@/lib/model";
import { DoorQuizPlayer, competitionKinds, competitionNames, localTimedTimes, stopwatch, timedSeconds } from "./door-quiz-player";

type Summary = ReturnType<typeof quizSummary>;
type Mode = "single" | "group";
type AnswerHandler = (index: number, question: QuizQuestion, response: QuizResponse) => void | Promise<void>;
const noAnswer: AnswerHandler = () => {};

/** Fornavnet (første ord). Deler flere fornavn, legges forbokstaven i neste navn til («Maja E.» og «Maja F.»). */
function firstName(name: string, others: readonly { name: string }[] = []) {
  const words = name.trim().split(/\s+/), first = words[0] || name;
  const clash = others.some((other) => other.name.trim() !== name.trim() && other.name.trim().split(/\s+/)[0]?.toLowerCase() === first.toLowerCase());
  return clash && words[1] ? `${first} ${words[1][0].toUpperCase()}.` : first;
}
/** Hele navnet på PC, bare fornavnet på mobil. */
function PersonName({ name, people }: { name: string; people: readonly { name: string }[] }) {
  return <><span className="name-full">{name}</span><span className="name-first">{firstName(name, people)}</span></>;
}
/** Morgenfugl: strektegnet fugl som de andre utmerkelsene. */
export function BirdMark({ size = 18 }: { size?: number }) {
  return <Icon name="bird" size={size} className="bird-mark" />;
}
function AwardIcon({ award, size = 15 }: { award: string; size?: number }) {
  if (award === "Morgenfugl") return <BirdMark size={size + 2} />;
  const icons: Record<string, Parameters<typeof Icon>[0]["name"]> = { Lynrask: "hourglass", Skarpest: "star", Skilpadden: "turtle", Dummest: "poop", Taper: "thumbdown" };
  return <Icon name={icons[award] ?? "flame"} size={size} />;
}

/* ---------------- Dagens endring ---------------- */
type Trend = { today: number; climb: number };
/** Grønn trekant opp med dagens poeng, eller rød trekant ned når man gikk ned i dag. */
function TodayChange({ points }: { points: number }) {
  if (!points) return null;
  const up = points > 0;
  return (
    <span className={`today-change ${up ? "is-up" : "is-down"}`} title={up ? `${points} poeng i dag` : `${points} poeng i dag`}>
      <svg width="9" height="8" viewBox="0 0 10 9" aria-hidden="true"><path d={up ? "M5 0.5 9.6 8.5H0.4Z" : "M5 8.5 9.6 0.5H0.4Z"} /></svg>
      {up ? `+${points}` : points}
    </span>
  );
}
/** Plasser klatret (pil opp) eller falt (pil ned) i dag; samme plass gir en prikk og 0. */
function RankChange({ climb }: { climb: number }) {
  const label = climb > 0 ? `Klatret ${climb} ${climb === 1 ? "plass" : "plasser"} i dag` : climb < 0 ? `Falt ${-climb} ${climb === -1 ? "plass" : "plasser"} i dag` : "Samme plass som i går";
  return (
    <span className={`rank-change${climb > 0 ? " is-up" : climb < 0 ? " is-down" : ""}`} title={label} aria-label={label}>
      {climb === 0 ? <span className="rank-dot" aria-hidden="true" /> : <Icon name="arrow" size={13} />}
      {Math.abs(climb)}
    </span>
  );
}

/* ---------------- Reaksjon på pallen ---------------- */
type ReactionStyle = "speech" | "thought" | "shout";
type Reaction = { text: string; style: ReactionStyle };
const reactionStyles: { id: ReactionStyle; label: string }[] = [
  { id: "speech", label: "Snakkeboble" },
  { id: "thought", label: "Tenkeboble" },
  { id: "shout", label: "Skrikeboble" },
];
const PREVIEW_SELF = "preview-self";
const localReactionKey = (calendarId: string) => `luke:reaction:${calendarId}`;
/** Reaksjonene til alle i kalenderen (fra tjeneren), pluss egen reaksjon i forhåndsvisningen (på denne enheten). */
function useReactions(calendar: AdventCalendar, remote: boolean) {
  const { user } = useAccount();
  const [server, setServer] = useState<Record<string, Reaction>>({});
  const [local, setLocal] = useState<Reaction | null>(() => {
    try { return JSON.parse(localStorage.getItem(localReactionKey(calendar.id)) ?? "null"); } catch { return null; }
  });
  const load = useCallback(async () => {
    if (!user || !remote) return;
    const { data, error } = await rpcForUser(user.id, "get_luke_reactions", { p_calendar_id: calendar.id });
    if (!error && data && typeof data === "object") setServer(data as Record<string, Reaction>);
  }, [user, remote, calendar.id]);
  useEffect(() => {
    void load();
    const timer = setInterval(() => { if (backgroundOk()) void load(); }, 60000);
    return () => clearInterval(timer);
  }, [load]);
  const reactions: Record<string, Reaction> = { ...server, ...(local ? { [PREVIEW_SELF]: local } : {}) };
  async function save(personId: string, reaction: Reaction | null): Promise<string> {
    if (personId === PREVIEW_SELF) {
      setLocal(reaction);
      try { if (reaction) localStorage.setItem(localReactionKey(calendar.id), JSON.stringify(reaction)); else localStorage.removeItem(localReactionKey(calendar.id)); } catch {}
      return "";
    }
    if (!user) return "Du må være logget inn.";
    setServer((previous) => { const next = { ...previous }; if (reaction) next[personId] = reaction; else delete next[personId]; return next; });
    const { error } = await rpcForUser(user.id, "set_luke_reaction", { p_calendar_id: calendar.id, p_text: reaction?.text ?? "", p_style: reaction?.style ?? "speech" });
    if (error) return authMessage(error);
    void load();
    return "";
  }
  return { reactions, save };
}
const DEFAULT_REACTIONS = ["Yay", "Kult", "Best", "Woho", "Jippi", "Hurra", "Wow", "Yes", "Nice", "Heia", "Jess", "Topp", "Juhu", "Digg", "Tjohei", "Woop", "Rått", "Konge", "Gøy", "Jaaa", "Hahaha!", "Hehe", "Yess!", "Kos", "Wiii", "Jippii", "\u{1F389}", "\u{1F973}", "\u{1F60E}", "\u{1F525}", "\u{1F64C}", "✨", "\u{1F604}", "\u{1F929}", "\u{1F4AA}", "\u{1F3C6}", "\u{1F606}", "\u{1F31F}"];
/** Standardreaksjon: et fast, tilfeldig valgt ord eller en emoji i snakkeboble (samme for alle som ser pallen). */
function defaultReaction(salt: string, personId: string): Reaction {
  let hash = 2166136261;
  for (const char of `${salt}:${personId}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  return { text: DEFAULT_REACTIONS[hash % DEFAULT_REACTIONS.length], style: "speech" };
}
const EMOJI = /\p{Extended_Pictographic}/u;
const isEmoji = (text: string) => EMOJI.test(text) && !/[\p{L}\p{N}]/u.test(text);
/** Ett ord (høyst 6 tegn) eller én emoji. Alt etter første mellomrom forsvinner. */
function reactionText(value: string) {
  const trimmed = value.replace(/^\s+/, "");
  if (!trimmed) return "";
  const first = new Intl.Segmenter("nb", { granularity: "grapheme" }).segment(trimmed)[Symbol.iterator]().next().value?.segment ?? "";
  if (EMOJI.test(first)) return first;
  return [...trimmed.split(/\s/)[0]].filter((char) => /[\p{L}\p{N}!?.,'-]/u.test(char)).join("").slice(0, 6);
}
type Point = [number, number];
const pt = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;
/** Boblen tegnes i full størrelse rundt teksten (ikke strukket), så formen er lik uansett lengde. */
function bubbleGeometry(style: ReactionStyle, w: number, bh: number, tail: number) {
  const cx = w / 2, cy = bh / 2, h = bh + tail;
  const onEllipse = (rx: number, ry: number, degrees: number): Point => [cx + rx * Math.cos(degrees * Math.PI / 180), cy + ry * Math.sin(degrees * Math.PI / 180)];
  if (style === "speech") {
    const rx = cx - 1, ry = cy - 1;
    return { d: `M${pt(onEllipse(rx, ry, 100))} A${rx.toFixed(1)},${ry.toFixed(1)} 0 1 0 ${pt(onEllipse(rx, ry, 126))} L${pt([w * 0.2, h - 1])} Z`, circles: [] as [number, number, number][] };
  }
  if (style === "thought") {
    const r = Math.min(9, bh * 0.26), rx = cx - r * 0.8 - 1, ry = cy - r * 0.8 - 1;
    const n = Math.max(6, Math.round((2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2)) / (r * 1.75)));
    const points = Array.from({ length: n }, (_, i) => onEllipse(rx, ry, (360 * i) / n + 8));
    let d = `M${pt(points[0])}`;
    points.forEach((p, i) => { const q = points[(i + 1) % n]; const radius = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.6; d += ` A${radius.toFixed(1)},${radius.toFixed(1)} 0 0 1 ${pt(q)}`; });
    // Tre små bobler i stedet for hale: like store mellomrom, ingen overlapp, skrått ned mot figuren.
    const k = tail / TAIL, gap = 2.3 * k, radii = [4 * k, 3 * k, 2.1 * k];
    const dx = -0.28, dy = 1, length = Math.hypot(dx, dy), ux = dx / length, uy = dy / length;
    let x = w * 0.32, y = bh - r * 0.55, previous = 0;
    const circles = radii.map((radius) => { const step = previous + (previous ? gap : gap * 0.4) + radius; x += ux * step; y += uy * step; previous = radius; return [x, y, radius] as [number, number, number]; });
    return { d: d + " Z", circles };
  }
  const rx = cx - 1, ry = cy - 1, depth = Math.min(7, bh * 0.2);
  const n = Math.max(9, Math.round((2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2)) / 17));
  const points: Point[] = [];
  for (let i = 0; i < n * 2; i++) {
    const degrees = (180 * i) / n + 6, outer = i % 2 === 0;
    points.push(onEllipse(outer ? rx : rx - depth, outer ? ry : ry - depth, degrees));
  }
  // Halen: den ytre spissen nærmest nede til venstre peker ned mot figuren.
  let tailIndex = 0, best = Infinity;
  points.forEach((p, i) => { if (i % 2 === 0) { const distance = Math.hypot(p[0] - w * 0.25, p[1] - bh); if (distance < best) { best = distance; tailIndex = i; } } });
  points[tailIndex] = [w * 0.2, h - 1];
  return { d: `M${points.map(pt).join(" L")} Z`, circles: [] as [number, number, number][] };
}
const TAIL = 21;
function BubbleShape({ style, width, height, tail = TAIL }: { style: ReactionStyle; width: number; height: number; tail?: number }) {
  const { d, circles } = bubbleGeometry(style, width, height, tail);
  return (
    <svg className="bubble-shape" width={width} height={height + tail} viewBox={`0 0 ${width} ${height + tail}`} aria-hidden="true">
      <path d={d} />
      {circles.map(([x, y, r], index) => <ellipse key={index} cx={x} cy={y} rx={r * 1.3} ry={r} />)}
    </svg>
  );
}
/** Lite ikon av boblen til typevelgeren. */
function BubbleIcon({ style }: { style: ReactionStyle }) {
  return <span className="bubble-icon"><BubbleShape style={style} width={30} height={17} tail={11} /></span>;
}
function ReactionBubble({ reaction }: { reaction: Reaction }) {
  const text = useRef<HTMLSpanElement>(null);
  const outer = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const element = text.current;
    if (!element) return;
    const measure = () => {
      setSize({ width: element.offsetWidth, height: element.offsetHeight });
      // Lange ord helt til høyre: flytt boblen inn så den ikke går utenfor pallen.
      const box = outer.current?.getBoundingClientRect(), area = outer.current?.closest(".quiz-podium")?.getBoundingClientRect();
      if (box && area) setShift((previous) => Math.min(0, area.right + 6 - (box.right - previous)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [reaction.text, reaction.style]);
  return (
    <span ref={outer} className={`podium-bubble is-${reaction.style}${isEmoji(reaction.text) ? " is-emoji" : ""}`} style={shift ? { marginLeft: shift } : undefined} aria-label={`Reaksjon: ${reaction.text}`}>
      <span className="podium-bubble-float">
        {size && <BubbleShape style={reaction.style} width={size.width} height={size.height} />}
        <span ref={text} className="podium-bubble-text">{reaction.text}</span>
      </span>
    </span>
  );
}
/** Egen reaksjon på pallen: ett ord eller én emoji og type boble. Lagres automatisk; tomt felt gir standarden tilbake. */
function ReactionEditor({ current, fallback, onSave }: { current: Reaction | null; fallback: Reaction; onSave: (reaction: Reaction | null) => Promise<string> }) {
  const [text, setText] = useState(current?.text ?? fallback.text);
  const [style, setStyle] = useState<ReactionStyle>(current?.style ?? "speech");
  const [status, setStatus] = useState("");
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!text) return;
    const timer = setTimeout(async () => {
      setStatus("Lagrer …");
      const message = await onSave(text === fallback.text && style === "speech" ? null : { text, style });
      setStatus(message || "Lagret");
    }, 600);
    return () => clearTimeout(timer);
  }, [text, style]);
  return (
    <div className="podium-reaction">
      <div className="podium-reaction-head"><label htmlFor="podium-reaction-text">Din reaksjon</label>{status && <small role="status">{status}</small>}</div>
      <div className="podium-reaction-row">
        <input id="podium-reaction-text" value={text} autoComplete="off" spellCheck={false} aria-describedby="podium-reaction-help" onChange={(event) => setText(reactionText(event.target.value))} onBlur={() => { if (!text) setText(fallback.text); }} />
        <div className="podium-reaction-styles" role="radiogroup" aria-label="Type boble">
          {reactionStyles.map((option) => (
            <button key={option.id} type="button" role="radio" aria-checked={style === option.id} aria-label={option.label} title={option.label} className={style === option.id ? "is-active" : ""} onClick={() => setStyle(option.id)}>
              <BubbleIcon style={option.id} />
            </button>
          ))}
        </div>
      </div>
      <small id="podium-reaction-help" className="podium-reaction-help">Ett ord (høyst 6 bokstaver) eller én emoji. Vises over figuren din for alle.</small>
    </div>
  );
}

/** Dager med konkurranser (foreløpig quiz), med antall spørsmål. */
function competitionDays(calendar: AdventCalendar) {
  return calendar.doors
    .slice()
    .sort((a, b) => a.day - b.day)
    .map((door) => {
      const questions = questionsForDoor(door, calendar).filter(isQuestionComplete);
      const blocks = entryBlocksOf(door);
      const names = [...new Set(competitionKinds(questions).map((kind) => kind === "timed" ? "Quiz" : competitionNames[kind])), ...blocks.map((block) => entryNames[block])];
      // Flere konkurranser samme dag: «Flere» (poengene er dagens sum).
      const quizzes = quizBlocks(door, calendar);
      // Samme rekkefølge som i selve luka (det eieren har lagt opp); det som ikke står i rekkefølgen, kommer til slutt.
      const all = [...quizzes.map((quiz) => quiz.id as string), ...blocks];
      const placed = doorBlockOrder(door).filter((id) => all.includes(id));
      const ids = [...placed, ...all.filter((id) => !placed.includes(id as DoorBlockId))];
      return { day: door.day, door, count: questions.length + blocks.length, questions: questions.length, blocks, quizzes, ids, label: names.length > 1 ? "Flere" : names[0] ?? "" };
    })
    .filter((item) => item.count > 0);
}

/** Konkurranser med innsending i en luke (tall, utfordring, memory, puslespill). */
function entryBlocksOf(door: Door): EntryBlock[] {
  return ENTRY_BLOCKS.filter((block) => block === "puzzle" ? !!door.puzzle?.image : block === "spot" ? !!door.spot?.part : !!door[block]);
}
/** Egne innsendinger for en dag: fra deltakerdata, ellers fra forhåndsvisningen på denne enheten. */
function entryStateFor(calendar: AdventCalendar, day: number, entries?: readonly ParticipantEntry[]): EntryState {
  if (entries) return { entries: Object.fromEntries(entries.filter((entry) => entry.day === day).map((entry) => [entry.block, { value: entry.value ?? {}, seconds: entry.seconds, rank: entry.rank, scored: entry.score != null, points: entry.points }])) };
  try { return JSON.parse(localStorage.getItem(`luke:entries:${calendar.id}:${day}`) ?? "null") ?? { entries: {} }; } catch { return { entries: {} }; }
}
type DayItem = ReturnType<typeof competitionDays>[number];
/** Poengene for alle konkurranser en dag: fra tjeneren, ellers regnet ut på denne enheten (forhåndsvisning, alene). */
function dayScoresFor(calendar: AdventCalendar, item: DayItem, answers: QuizProgress, state: EntryState, scores?: readonly ParticipantScore[]): DayScores {
  if (scores) return Object.fromEntries(scores.filter((score) => score.day === item.day).map((score) => [score.block, score]));
  const result: DayScores = {};
  const now = Date.now();
  for (const quiz of item.quizzes) {
    const group = quiz.questions.find((question) => question.timeLimit)?.timedGroup ?? "quiz";
    let started: number | null = null;
    try { const saved = localStorage.getItem(`luke:timed-start:v2:${calendar.id}:${item.day}:${group}`); if (saved) started = Number(saved) || Date.parse(saved) || null; } catch {}
    result[quiz.id] = localQuizScore(item.day, quiz.items, answers, started, now);
  }
  for (const block of item.blocks) {
    const score = entryScore(state, block);
    if (score) { result[block] = score; continue; }
    if (block === "memory" || block === "puzzle" || block === "spot") {
      let session: { startedAt?: number } | null = null;
      try { session = JSON.parse(localStorage.getItem(`luke:game:${calendar.id}:${item.day}:${block}`) ?? "null"); } catch {}
      const limit = item.door[block]?.timeLimit ?? 120;
      if (session?.startedAt && now > session.startedAt + limit * 1000) { result[block] = { points: -entryScoring(item.door, block).minus, done: true, failed: true }; continue; }
    }
    result[block] = { points: 0, done: false };
  }
  return result;
}
/** Status for én dag: alle konkurranser gjennomført (eller tiden ute), og summen av poengene. */
function dayStatus(item: DayItem, scores: DayScores, answered = 0) {
  const list = item.ids.map((id) => scores[id]);
  const done = list.every((score) => score?.done);
  const points = list.reduce((sum, score) => sum + (score?.done ? score.points : 0), 0);
  return { done, started: answered > 0 || list.some((score) => score?.done), points, provisional: list.some((score) => score?.provisional) };
}
/** Alle konkurransene en dag, slik de ble besvart (bare visning). */
function DayDetail({ item, calendar, answers, state, scores }: { item: DayItem; calendar: AdventCalendar; answers: QuizProgress; state: EntryState; scores: DayScores }) {
  return <>
    {/* I samme rekkefølge som i luka. */}
    {item.ids.map((id) => {
      const quiz = item.quizzes.find((entry) => entry.id === id);
      return quiz ? <DoorQuizPlayer key={quiz.id} door={{ ...blockDoor(item.door, quiz.id as DoorBlockId), extra: undefined }} offset={quiz.items[0]?.index ?? 0} blockId={quiz.id} scores={scores} calendar={calendar} answers={answers} onAnswer={noAnswer} readOnly />
        : <EntryBlocksView key={id} door={item.door} calendar={calendar} blocks={[id as EntryBlock]} state={{ ...state, scores }} />;
    })}
  </>;
}
function EntryBlocksView({ door, calendar, blocks, state }: { door: Door; calendar: AdventCalendar; blocks: EntryBlock[]; state: EntryState }) {
  return <>{blocks.map((block) => {
    const props = { key: block, door, calendar, readOnly: true, given: state };
    return block === "number" ? <NumberBlock {...props} /> : block === "challenge" ? <ChallengeBlock {...props} /> : block === "memory" ? <MemoryBlock {...props} /> : block === "collect" ? <CollectBlock {...props} /> : block === "reaction" ? <ReactionBlock {...props} /> : block === "steal" ? <StealBlock {...props} /> : block === "either" ? <EitherBlock {...props} /> : block === "whack" ? <WhackBlock {...props} /> : block === "spot" ? <SpotBlock {...props} /> : block === "luck" ? <LuckBlock {...props} /> : block === "shell" ? <ShellBlock {...props} /> : block === "rps" ? <RpsBlock {...props} /> : block === "tower" ? <TowerBlock {...props} /> : block === "punch" ? <PunchBlock {...props} /> : block === "ring" ? <RingBlock {...props} /> : block === "rhythm" ? <RhythmBlock {...props} /> : block === "bid" ? <BidBlock {...props} /> : block === "middle" ? <MiddleBlock {...props} /> : block === "connect" ? <ConnectBlock {...props} /> : block === "stack" ? <StackBlock {...props} /> : block === "sleigh" ? <SleighBlock {...props} /> : block === "higher" ? <HigherBlock {...props} /> : block === "dice" ? <DiceBlock {...props} /> : block === "snowball" ? <SnowballBlock {...props} /> : block === "duel" ? <DuelBlock {...props} /> : block === "store" ? <StoreBlock {...props} /> : block === "load" ? <LoadBlock {...props} /> : <PuzzleBlock {...props} />;
  })}</>;
}

/** Raskeste fullførte tidsquiz (sekunder), eller null. */
/** Brukt tid på hver ferdige tidsquiz og setningsgåte. */
function timedTimes(calendar: AdventCalendar, answers: QuizProgress, until: number): number[] {
  const times: number[] = [];
  for (const door of calendar.doors.filter((door) => door.day <= until)) {
    const groups = new Map<string, { index: number; question: QuizQuestion }[]>();
    questionsForDoor(door, calendar).filter(isQuestionComplete).forEach((question, index) => {
      if (!question.timeLimit) return;
      const group = question.timedGroup ?? "quiz";
      groups.set(group, [...(groups.get(group) ?? []), { index, question }]);
    });
    for (const items of groups.values()) {
      const local = localTimedTimes(calendar.id, door.day, items[0].question.timedGroup ?? "quiz");
      const localValues = items.map(({ index }) => local[index]);
      const used = timedSeconds(items, answers, door.day) ?? (localValues.every((value) => typeof value === "number") && items.every(({ index, question }) => { const attempt = answers[questionKey(door.day, index, question)]; return !!attempt && !attempt.result; }) ? Math.max(...(localValues as number[])) : null);
      // Bare helt riktige besvarelser teller som tid (feil svar gir ingen «beste tid»).
      const allCorrect = items.every(({ index, question }) => { const attempt = answers[questionKey(door.day, index, question)]; return !!attempt && isQuizResponseCorrect(question, attempt); });
      if (used !== null && allCorrect) times.push(used);
    }
  }
  return times;
}

/** Svar fra tjeneren er lagret med tjenerens nøkler; finn dem på dag og nummer, og vis rekkefølgesvar i eierens rekkefølge. */
function ownerAnswers(calendar: AdventCalendar, person: Participant): QuizProgress {
  const stored = Object.entries(person.answers ?? {});
  const result: QuizProgress = {};
  for (const { day, door } of competitionDays(calendar)) {
    questionsForDoor(door, calendar).filter(isQuestionComplete).forEach((question, index) => {
      const found = stored.find(([key]) => key.startsWith(`${day}-${index}-`))?.[1];
      if (!found) return;
      result[questionKey(day, index, question)] = question.type === "order" && found.result?.answerOrder ? { ...found, order: found.result.answerOrder } : found;
    });
  }
  return result;
}

/** «Se alle» under en topp 10-liste, og «Skjul alle» for å gå tilbake. */
function ShowAll({ all, total, onChange, limit = 10 }: { all: boolean; total: number; onChange: (all: boolean) => void; limit?: number }) {
  if (total <= limit) return null;
  return <button type="button" className="button secondary small-button show-all-button" onClick={() => onChange(!all)}>{all ? "Skjul alle" : "Se alle"}</button>;
}
function Leaderboard({ people, salt, reactions, onReact, trends, between }: { people: readonly Participant[]; salt: string; reactions: Record<string, Reaction>; onReact: (personId: string, reaction: Reaction | null) => Promise<string>; trends: Map<string, Trend> | null; /** Vises mellom pallen og tabellen (dagens lag). */ between?: React.ReactNode }) {
  const ranked = leaderboard(people);
  const podium = ranked.slice(0, 3);
  const selfOnPodium = podium.find((entry) => entry.person.self)?.person;
  const [all, setAll] = useState(false);
  const reactionFor = (person: Participant) => reactions[person.id] ?? defaultReaction(salt, person.id);
  return (
    <section className="quiz-leaderboard" aria-label="Ledertavle">
      <div className="quiz-podium has-bubbles" aria-label="Lederpall">{[1, 2, 3].map((place) => {
        const entry = ranked[place - 1];
        const reaction = entry ? reactionFor(entry.person) : undefined;
        return (
          <div key={place} className={`quiz-podium-place podium-${place}`}>
            <div className="podium-character">{entry && <AvatarFigure value={entry.person.avatar} seed={entry.person.name} title={`Avatar for ${entry.person.name}`} />}{reaction && <ReactionBubble reaction={reaction} />}</div>
            <div className="podium-step"><span className="podium-medal">{entry?.rank ?? place}.</span><strong>{entry?.person.name ?? "Ledig plass"}</strong><span>{entry ? `${participantPoints(entry.person)} poeng` : "–"}</span></div>
          </div>
        );
      })}</div>
      {selfOnPodium && <ReactionEditor key={selfOnPodium.id} current={reactions[selfOnPodium.id] ?? null} fallback={defaultReaction(salt, selfOnPodium.id)} onSave={(reaction) => onReact(selfOnPodium.id, reaction)} />}
      {between}
      <h3 className="leaderboard-table-title">{all ? "Ledertavle" : "Ledertavle – topp 10"}</h3>
      {/* Bare de ti beste (eller alle); er du lenger ned, står du rett under tabellen med din egen plass. */}
      <ol className="ranked-list" data-stagger-list>{(all ? ranked : [...ranked.slice(0, 10), ...ranked.slice(10).filter((entry) => entry.person.self)]).map(({ person, rank }, position) => {
        const badges = awardsFor(person, people, salt);
        return (
          <li key={person.id} className={`${person.self ? "is-self" : ""}${!all && position >= 10 ? " is-outside" : ""}${rank <= 3 ? ` place-${rank}` : ""}`}>
            <span className="leaderboard-rank">{rank}</span>
            <AvatarFigure className="leaderboard-avatar" value={person.avatar} seed={person.name} />
            <span className="leaderboard-name">
              <span className="leaderboard-name-line">
                <span>{person.name}</span>
                {person.self && person.name !== "Du" && <small className="leaderboard-you">Du</small>}
                {badges.length > 0 && <span className="award-badges">{badges.map((badge) => <span key={badge} className="award-badge" title={badge} aria-label={badge}><AwardIcon award={badge} size={16} /></span>)}</span>}
              </span>
            </span>
            <span className="leaderboard-score">
              {trends && <TodayChange points={trends.get(person.id)?.today ?? 0} />}
              <strong>{participantPoints(person)}<span> poeng</span></strong>
              {trends && <RankChange climb={trends.get(person.id)?.climb ?? 0} />}
            </span>
          </li>
        );
      })}</ol>
      <ShowAll all={all} total={ranked.length} onChange={setAll} />
    </section>
  );
}

/* ---------------- Lagkamp ---------------- */
const TEAM_NAMES = ["Nissene", "Alvene", "Reinsdyrene", "Snømennene", "Pepperkakene", "Englene"];
type TeamView = { count: TeamCount; prizes: number[]; ended: boolean; members: { id: string; team: number; points: number; done?: boolean; played?: boolean }[] };
/** Dagens lag fra tjeneren (ekte deltakere), hentet på nytt jevnlig. */
function useServerTeams(calendar: AdventCalendar, day: number, enabled: boolean) {
  const { user } = useAccount();
  const [teams, setTeams] = useState<TeamView | null>(null);
  useEffect(() => {
    if (!enabled || !user || day < 1) return;
    let alive = true;
    const load = () => void rpcForUser(user.id, "get_luke_teams", { p_calendar_id: calendar.id, p_day: day }).then(({ data, error }) => { if (alive && !error) setTeams((data as TeamView | null) ?? null); });
    load();
    const timer = setInterval(() => { if (backgroundOk()) load(); }, 60000);
    return () => { alive = false; clearInterval(timer); };
  }, [enabled, user?.id, calendar.id, day]);
  return teams;
}
/** Forhåndsvisning: tilfeldige lag av eksempeldeltakerne og deg, med poengene for dagen. */
function localTeams(people: readonly Participant[], salt: string, day: number, count: TeamCount, prizes: number[]): TeamView {
  const order = people.slice().sort((a, b) => exampleRandom(salt, day, "team", a.id) - exampleRandom(salt, day, "team", b.id));
  return { count, prizes, ended: false, members: order.map((person, index) => {
    const today = (person.scores ?? []).filter((score) => score.day === day && score.block !== "teams");
    return { id: person.id, team: index % count, points: dayPoints(person, day), done: today.some((score) => score.done), played: today.some((score) => score.done) };
  }) };
}
function TeamsBoard({ view, people, example, title = "Dagens lag", result = false }: { view: TeamView; people: readonly Participant[]; example?: number; title?: string; /** Avgjort lagkamp: vinneren alene på øverste rad, de andre mindre under. */ result?: boolean }) {
  const teams = Array.from({ length: view.count }, (_, team) => {
    const members = view.members.filter((member) => member.team === team).map((member) => ({ ...member, person: people.find((person) => person.id === member.id) })).filter((member) => member.person);
    return { team, name: TEAM_NAMES[team], members, sum: members.reduce((sum, member) => sum + member.points, 0) };
  }).map((team, _, all) => {
    // Den som ikke har gjort noe av dagens konkurranser, teller som snittet av resten av laget (bare for laget, ikke egne poeng).
    // Den som har gjort noe (men ikke alt), teller med egne poeng.
    // Lag med færre deltakere får en medhjelper med samme snitt. Samme som tjeneren.
    const size = Math.max(...all.map((other) => other.members.length));
    const missing = team.members.length ? size - team.members.length : 0;
    // Når dagen er over: snittet av dem som gjorde noe i tide. Før det: snittet av dem som har spilt noe i dag (ikke de som står på 0 uten å ha spilt).
    const counted = view.ended ? team.members.filter((member) => member.done !== false) : team.members.filter((member) => member.played !== false && (member.played || member.points !== 0));
    const average = counted.length ? counted.reduce((sum, member) => sum + member.points, 0) / counted.length : 0;
    // Gjennom dagen teller alle med poengene de har, pluss medhjelpere med snittet; når dagen er over, teller de som ikke gjorde noe også som snittet.
    const total = view.ended ? average * size : team.sum + missing * average;
    return { ...team, helpers: missing, average, total: Math.round(total) };
  // Lagene i plassrekkefølge: lederen til venstre (fire lag: oppe til venstre, oppe til høyre, nede til venstre, nede til høyre).
  }).sort((a, b) => (b.members.length > 0 ? 1 : 0) - (a.members.length > 0 ? 1 : 0) || b.total - a.total || a.team - b.team);
  const best = Math.max(...teams.map((team) => team.total));
  const [all, setAll] = useState(false);
  const rowsOf = (team: typeof teams[number]) => [
    ...team.members.map((member) => ({ member, helper: false, value: view.ended && member.done === false ? team.average : member.points })),
    ...Array.from({ length: team.helpers }, () => ({ member: null, helper: true, value: team.average })),
  ].sort((a, b) => b.value - a.value);
  const longest = Math.max(0, ...teams.map((team) => rowsOf(team).length));
  // Resultatet: alle lag like store i plassrekkefølge – 2 side om side, 4 som 2 × 2, 6 som 3 × 2 (også på mobil).
  const resultColumns = view.count === 6 ? 3 : 2;
  return (
    <section className={`team-board teams-${view.count}${result ? " is-result" : ""}`} aria-label={title}>
      <h3>{title}</h3>
      {example !== undefined && <p className="team-board-example">Eksempel på lagfordeling for lagkampen i luke {example}. Mottakerne ser lagene den dagen.</p>}
      <div className="team-grid" style={result ? { gridTemplateColumns: `repeat(${resultColumns}, minmax(0, 1fr))` } : undefined}>
        {teams.map((team, index) => {
          const mine = team.members.some((member) => member.person!.self);
          const winner = false;
          // Små lagbokser i resultatet: poengene laget fikk, under navnet.
          const compact = result && view.count !== 2 && !winner;
          const finalPlace = 1 + teams.filter((other) => other.members.length > 0 && other.total > team.total).length;
          const card = (
              <div className={`team-card team-${team.team}${mine ? " is-mine" : ""}${team.total === best && team.members.length ? " is-leading" : ""}${winner ? " is-winner" : ""}`}>
                <header>
                  <span className="team-head"><strong>{team.name}</strong>{compact ? <span className="team-head-tags">{team.members.length > 0 && <b className="team-prize">{(view.prizes[finalPlace - 1] ?? 0) > 0 ? `+${view.prizes[finalPlace - 1]} p` : "0 p"}</b>}{mine && <small>Ditt lag</small>}</span> : mine && <small>Ditt lag</small>}</span>
                  {team.members.length > 0 && !compact && (() => {
                    // Plassering øverst til høyre (likt antall poeng gir samme plass), premien for plassen under.
                    const prize = view.prizes[finalPlace - 1] ?? 0;
                    return <span className="team-badges"><em className={`team-place place-${finalPlace}`}>{finalPlace}. plass</em>{prize > 0 && <b className="team-prize">+{prize} p</b>}</span>;
                  })()}
                </header>
                <div className="team-avatars" aria-hidden="true">
                  {team.members.slice(0, 5).map((member, position) => <span key={member.id} className="team-avatar" style={{ zIndex: 10 - position }}><AvatarFigure value={member.person!.avatar} seed={member.person!.name} /></span>)}
                  {team.members.length > 5 && <span className="team-avatar team-more">+{team.members.length - 5}</span>}
                  {team.helpers > 0 && team.members.length <= 5 && <span className="team-avatar team-helper" title="Medhjelper"><Icon name="user" size={18} /></span>}
                </div>
                <p className="team-total">{team.total}<span> poeng</span></p>
                <ul className="team-names" data-stagger-list>
                  {rowsOf(team).slice(0, all ? undefined : 10).map((row, position) => {
                    if (row.helper || !row.member) return <li key={`helper-${position}`} className="is-helper"><span><small className="team-rank">{position + 1}.</small><span className="name-full">Medhjelper (snitt)</span><em className="name-first team-helper-name">Medhjelper</em></span><span>{Math.round(row.value)}</span></li>;
                    const member = row.member;
                    const pending = view.ended && member.done === false;
                    return <li key={member.id} className={`${member.person!.self ? "is-self" : ""}${pending ? " is-pending" : ""}`}><span><small className="team-rank">{position + 1}.</small><PersonName name={member.person!.name} people={people} />{pending && <em className="team-pending" title="Teller som lagets snitt"> (snitt)</em>}</span><span>{pending ? Math.round(team.average) : member.points}</span></li>;
                  })}
                </ul>
              </div>
          );
          return (
            <Fragment key={team.team}>
              {view.count === 2 && index === 1 && !result && <span className="team-versus" aria-hidden="true">mot</span>}
              {/* Avgjort lagkamp: stort plassnummer foran laget (størst for vinneren). */}
              {result ? <div className={`team-result-slot place-${finalPlace}${winner ? " is-winner" : ""}`}><span className="team-result-place" aria-hidden="true">{finalPlace}.</span>{card}</div> : card}
            </Fragment>
          );
        })}
      </div>
      <ShowAll all={all} total={longest} onChange={setAll} />
    </section>
  );
}

function AwardBoxes({ people, salt }: { people: readonly Participant[]; salt: string }) {
  const { morningBird, streak, bestStreak, fastest, bestTime, sharpest, bestCorrect, slowest, worstTime, dumbest, leastCorrect, loser, leastPoints } = awards(people, salt);
  const join = (all: string[]) => all.length > 1 ? `${all.slice(0, -1).join(", ")} og ${all[all.length - 1]}` : all.join("");
  // På mobil står bare fornavnet, så boksene ikke blir for fulle.
  const names = (list: Participant[]) => <><span className="name-full">{join(list.map((person) => person.name))}</span><span className="name-first">{join(list.map((person) => firstName(person.name, people)))}</span></>;
  const delay = morningBird.find((person) => typeof person.openDelay === "number")?.openDelay;
  return (
    <section className="competition-awards-section" aria-label="Alle utmerkelser">
    <h3>Alle utmerkelser</h3>
    <div className="quiz-key-numbers competition-awards">
      <div><small>Lengst quizstreak</small><strong><Icon name="flame" size={19} />{streak.length ? names(streak) : "Ingen ennå"}</strong><span className="award-detail">{streak.length ? `${bestStreak} riktige på rad` : ""}</span></div>
      <div><small>Morgenfugl</small><strong><BirdMark size={21} />{morningBird.length ? names(morningBird) : "Ingen ennå"}</strong><span className="award-detail">{typeof delay === "number" ? `Åpner i snitt ${openClockText(delay)}` : ""}</span></div>
      <div><small>Lynrask</small><strong><Icon name="hourglass" size={19} />{fastest.length ? names(fastest) : "Ingen ennå"}</strong><span className="award-detail">{fastest.length && bestTime !== null ? `Raskeste oppgave: ${stopwatch(bestTime)}` : ""}</span></div>
      <div><small>Skarpest</small><strong><Icon name="star" size={19} />{sharpest.length ? names(sharpest) : "Ingen ennå"}</strong><span className="award-detail">{sharpest.length ? `${bestCorrect} riktige quizsvar` : ""}</span></div>
      <div><small>Skilpadden</small><strong><Icon name="turtle" size={19} />{slowest.length ? names(slowest) : "Ingen ennå"}</strong><span className="award-detail">{slowest.length && worstTime !== null ? `Tregeste oppgave: ${stopwatch(worstTime)}` : ""}</span></div>
      <div><small>Dummest</small><strong><Icon name="poop" size={19} />{dumbest.length ? names(dumbest) : "Ingen ennå"}</strong><span className="award-detail">{dumbest.length ? `${leastCorrect} riktige quizsvar` : ""}</span></div>
      <div><small>Taper</small><strong><Icon name="thumbdown" size={19} />{loser.length ? names(loser) : "Ingen ennå"}</strong><span className="award-detail">{loser.length ? `${leastPoints} poeng` : ""}</span></div>
    </div>
    </section>
  );
}

function Progress({ mode, people, available, todayCompetition }: { mode: Mode; people: readonly Participant[]; available: number; todayCompetition?: boolean }) {
  // «available» er dagens dato i desember (0 før 1. desember), ikke hvor mye som er fylt ut.
  const percent = Math.round((available / 24) * 100);
  const done = people.filter((person) => person.todayDone).length;
  const detail = available === 0
    ? "Kalenderen har ikke startet ennå"
    : mode === "group" && todayCompetition && people.length
      ? `Dag ${available} av 24 · ${done} av ${people.length} deltakere har fullført dagens konkurranse`
      : `Dag ${available} av 24`;
  return (
    <div className="group-quiz-progress">
      <div><strong>{mode === "group" ? "Felles fremdrift" : "Fremdrift"}</strong><span>{detail}</span></div>
      <strong>{percent} %</strong>
      <progress max={24} value={available} aria-label={`Dag ${available} av 24`} />
    </div>
  );
}

/** Resultater for én person: nøkkeltall og dag for dag. */
function Results({ title, calendar, summary, answers, readOnly, available, activityHorizon = false, streak, badges, entries, scores, today, climb, serverCorrect }: {
  title: string;
  calendar: AdventCalendar;
  summary: Summary;
  answers: QuizProgress;
  onAnswer?: AnswerHandler;
  readOnly: boolean;
  available: number;
  /** Forhåndsvisning: «hittil» er til og med siste dag man har gjort noe på (alle luker kan åpnes). */
  activityHorizon?: boolean;
  /** Dagens dato i desember (i forhåndsvisningen: dagen man tester). */
  today?: number;
  /** Plasser klatret i dag (bare når flere deltar). */
  climb?: number | null;
  streak: number;
  /** Riktige quizsvar fra tjeneren (mottakernes egne kopier av tidsquizer er skjult, så svarene kan ikke kobles lokalt). */
  serverCorrect?: number;
  badges?: string[];
  entries?: readonly ParticipantEntry[];
  /** Poeng fra tjeneren (mottakere); mangler = forhåndsvisning på denne enheten. */
  scores?: readonly ParticipantScore[];
}) {
  const [open, setOpen] = useState<number | null>(null);
  const days = competitionDays(calendar);
  const states = new Map(days.map((item) => [item.day, entryStateFor(calendar, item.day, entries)]));
  const dayScores = new Map(days.map((item) => [item.day, dayScoresFor(calendar, item, answers, states.get(item.day)!, scores)]));
  const answeredOn = (day: number) => summary.days.find((entry) => entry.day === day)?.answered ?? 0;
  const statusOf = (item: DayItem) => dayStatus(item, dayScores.get(item.day)!, answeredOn(item.day));
  const reached = activityHorizon ? Math.max(0, ...days.filter((item) => item.day <= available && statusOf(item).started).map((item) => item.day)) : available;
  const held = days.filter((item) => item.day <= reached);
  // Raskeste oppgave på tid: tidsquiz, setningsgåte, memory eller puslespill.
  const gameTimes = held.flatMap((item) => (["memory", "puzzle", "spot"] as const).map((block) => states.get(item.day)?.entries[block]?.seconds).filter((value): value is number => typeof value === "number"));
  const allTimes = [...gameTimes, ...timedTimes(calendar, answers, reached)];
  const fastest = allTimes.length ? Math.min(...allTimes) : null;
  const slowest = allTimes.length > 1 ? Math.max(...allTimes) : null;
  const averageTime = allTimes.length ? allTimes.reduce((sum, value) => sum + value, 0) / allTimes.length : null;
  // Quizspørsmål hittil (setningsgåter er egne konkurranser og teller ikke her).
  const quizItems = held.flatMap((item) => item.quizzes.flatMap((quiz) => quiz.items.filter(({ question }) => !question.sentence).map((entry) => ({ day: item.day, ...entry }))));
  const possible = quizItems.length;
  const localCorrect = quizItems.filter(({ day, index, question }) => { const attempt = answers[questionKey(day, index, question)]; return !!attempt && isQuizResponseCorrect(question, attempt); }).length;
  const quizCorrect = Math.min(possible, Math.max(localCorrect, serverCorrect ?? 0));
  // Konkurranser hittil: hver quiz, setningsgåte, memory osv. teller for seg.
  const competitions = held.reduce((sum, item) => sum + item.ids.length, 0);
  const completed = held.reduce((sum, item) => sum + item.ids.filter((id) => dayScores.get(item.day)![id]?.done).length, 0);
  // Lagkamp-premier (gis når dagen er over) kommer i tillegg til konkurransene.
  const teamBonus = (scores ?? []).filter((score) => score.block === "teams" && score.done && score.day <= reached).reduce((sum, score) => sum + score.points, 0);
  const total = held.reduce((sum, item) => sum + statusOf(item).points, 0) + teamBonus;
  const provisional = held.some((item) => statusOf(item).provisional);
  const todayItem = today ? days.find((item) => item.day === today && item.day <= available) : undefined;
  const todayPoints = todayItem ? statusOf(todayItem).points : 0;
  const bestDay = held.map((item) => ({ day: item.day, ...statusOf(item) })).filter((item) => item.done).sort((a, b) => b.points - a.points || a.day - b.day)[0];
  return (
    <section className="own-results" aria-label={title}>
      <h3>{title}</h3>
      <dl className={`own-results-stats${badges ? " has-awards" : ""}`}>
        <div><dt>Riktige svar på quiz</dt><dd>{quizCorrect}<span> / {possible}</span></dd></div>
        <div><dt>Gjennomførte konkurranser</dt><dd>{completed}<span> / {competitions}</span></dd></div>
        <div className="own-results-points"><dt>Poeng</dt><dd><TodayChange points={todayPoints} /><span className="own-results-total">{total}</span>{typeof climb === "number" && <RankChange climb={climb} />}</dd></div>
        <div><dt>Streak</dt><dd><Icon name="flame" size={15} />{streak}</dd></div>
        <div><dt>Raskeste oppgave</dt><dd className="is-fast">{fastest === null ? <span className="own-results-none">Ingen ennå</span> : <><Icon name="hourglass" size={15} />{stopwatch(fastest)}</>}</dd></div>
        <div><dt>Tregeste oppgave</dt><dd className="is-slow">{slowest === null ? <span className="own-results-none">Ingen ennå</span> : <><Icon name="hourglass" size={15} />{stopwatch(slowest)}</>}</dd></div>
        <div><dt>Gjennomsnittlig tid</dt><dd>{averageTime === null ? <span className="own-results-none">Ingen ennå</span> : <><Icon name="hourglass" size={15} />{stopwatch(averageTime)}</>}</dd></div>
        <div><dt>Beste dag</dt><dd>{bestDay ? <>{bestDay.points}<span> p · {bestDay.day}. des</span></> : <span className="own-results-none">Ingen ennå</span>}</dd></div>
        {badges && <div className="own-results-awards"><dt>Utmerkelser</dt><dd>{badges.length ? <span className="award-badges">{badges.map((badge) => <span key={badge} className="award-badge" title={badge} aria-label={badge}><AwardIcon award={badge} size={16} /></span>)}</span> : <span className="own-results-none">Ingen ennå</span>}</dd></div>}
      </dl>
      {provisional && <p className="score-note own-results-note">Poengene kan endre seg når flere har gjennomført.</p>}
      {days.length ? (
        <div className="own-results-days">
          {Array.from({ length: 24 }, (_, index) => index + 1).map((day) => {
            const item = days.find((entry) => entry.day === day);
            const locked = day > available;
            // Alle datoene vises, så man ikke kan se hvilke dager som har konkurranser før de åpner.
            if (!item) return (
              <section key={day} className="own-results-day is-locked">
                <button type="button" disabled>
                  <span className="quiz-day-number">{day}</span>
                  <span><strong>{day}. desember</strong><small>{locked ? `Åpner ${day}. desember` : "Ingen konkurranse"}</small></span>
                  {locked ? <Icon name="lock" size={16} /> : null}
                </button>
              </section>
            );
            const { door, label } = item;
            const state = states.get(day)!;
            const { done, started, points } = statusOf(item);
            // Resultatene for en dag vises først når alt den dagen er gjennomført.
            const expanded = open === day && !locked && done;
            const status = locked ? `Åpner ${day}. desember` : done ? `${points} poeng` : started && item.count > 1 ? "Ikke gjennomført alt" : "Ikke gjennomført";
            return (
              <section key={day} className={`own-results-day${expanded ? " is-open" : ""}${locked || !done ? " is-locked" : ""}`}>
                <button type="button" aria-expanded={expanded} disabled={locked || !done} onClick={() => setOpen(expanded ? null : day)}>
                  <span className="quiz-day-number">{day}</span>
                  <span><strong>{day}. desember</strong><small>{status}</small></span>
                  {locked ? <Icon name="lock" size={16} /> : done ? <Icon name="chevron" size={16} /> : null}
                </button>
                {expanded && <div className="own-results-detail" data-expand><DayDetail item={item} calendar={calendar} answers={answers} state={state} scores={dayScores.get(day)!} /></div>}
              </section>
            );
          })}
        </div>
      ) : (
        <p className="field-help">Det er ingen konkurranser i kalenderen ennå.</p>
      )}
    </section>
  );
}

/** Eierens dag-for-dag: én boks per person per dato, med svarene når man åpner den. */
function OwnerDays({ calendar, people, available, onChanged, focus }: { calendar: AdventCalendar; people: readonly Participant[]; available: number; onChanged?: () => void; focus?: EntryFocus }) {
  // Dagene starter lukket; trykk på en dag for å se lagkampen og alle deltakerne. Fra et varsel: dagen med innsendingen er åpen.
  const [openDays, setOpenDays] = useState<Set<number>>(() => new Set(focus ? [focus.day] : []));
  // Innsendinger som er åpnet her (før deltakerlista er hentet på nytt).
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const onSeen = (ids: string[]) => setSeen((previous) => new Set([...previous, ...ids]));
  const toggleDay = (day: number) => setOpenDays((previous) => { const next = new Set(previous); if (next.has(day)) next.delete(day); else next.add(day); return next; });
  return (
    <section className="owner-days" aria-label="Svar dag for dag">
      <h3>Svar dag for dag</h3>
      <div className="group-quiz-days">{competitionDays(calendar).map((item) => (
        <OwnerDay key={item.day} item={item} calendar={calendar} people={people} locked={item.day > available} open={openDays.has(item.day)} onToggle={() => toggleDay(item.day)} seen={seen} onSeen={onSeen} onChanged={onChanged} focus={focus?.day === item.day ? focus.user : undefined} />
      ))}</div>
    </section>
  );
}

type OwnerLive = { live: { user: string; block: "steal" | "rps" | "either" | "snowball" | "duel" | "store" | "load"; points: number | null; waiting?: boolean; partner?: string | null; partnerChoice?: string | null }[]; last: Record<string, string>; pairs?: Partial<Record<"steal" | "rps" | "snowball" | "duel" | "store" | "load", Record<string, string | null>>> };
/** Eieren: resultatene som venter på alle (del eller stjel, stein, saks, papir, enten eller) regnet som om dagen var over nå, og siste innsending per person. */
function useOwnerLive(calendar: AdventCalendar, day: number, enabled: boolean) {
  const { user } = useAccount();
  const [data, setData] = useState<OwnerLive | null>(null);
  useEffect(() => {
    if (!enabled || !user) return;
    let alive = true;
    const load = () => void Promise.all([
      rpcForUser(user.id, "get_luke_owner_live", { p_calendar_id: calendar.id, p_day: day }),
      // Motstanderne til alle (også de som ikke har valgt); mangler funksjonen, vises bare det vi har.
      Promise.resolve(rpcForUser(user.id, "get_luke_owner_pairs", { p_calendar_id: calendar.id, p_day: day })).catch(() => ({ data: null, error: true })),
    ]).then(([{ data, error }, pairs]) => { if (alive && !error && data) setData({ ...(data as OwnerLive), pairs: !pairs.error && pairs.data ? pairs.data as OwnerLive["pairs"] : undefined }); });
    load();
    const timer = setInterval(() => { if (backgroundOk()) load(); }, 60000);
    return () => { alive = false; clearInterval(timer); };
  }, [enabled, user?.id, calendar.id, day]);
  return data;
}

function OwnerDay({ item, calendar, people, locked, open, onToggle, seen, onSeen, onChanged, focus }: { item: DayItem; calendar: AdventCalendar; people: readonly Participant[]; locked: boolean; open: boolean; onToggle: () => void; seen: ReadonlySet<string>; onSeen: (ids: string[]) => void; onChanged?: () => void; focus?: string }) {
  const { day, door } = item;
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState(""), [sort, setSort] = useRememberedSort<ListSort>("scores", "name", ["name", "recent"]);
  const live = useOwnerLive(calendar, day, open && !locked);
  // Eieren ser alt som om dagen var avgjort: løpende poeng, uten «kan endre seg».
  const personScores = (p: Participant): DayScores => {
    const scores = dayScoresFor(calendar, item, ownerAnswers(calendar, p), entryStateFor(calendar, day, p.entries ?? []), p.scores ?? []);
    const result: DayScores = Object.fromEntries(Object.entries(scores).map(([block, score]) => [block, score && { ...score, provisional: false }]));
    // Venter på partneren (har ikke valgt ennå): ingen poeng ennå.
    for (const row of live?.live ?? []) if (row.user === p.id) result[row.block] = { ...result[row.block], points: row.points ?? 0, done: true, provisional: row.points === null };
    return result;
  };
  const personState = (p: Participant): EntryState => {
    const state = entryStateFor(calendar, day, p.entries ?? []);
    const duel = (block: "steal" | "rps" | "snowball" | "duel" | "store" | "load") => { const row = live?.live.find((entry) => entry.user === p.id && entry.block === block); return row ? { partner: row.partner ?? null, partnerChoice: row.partnerChoice ?? null, waiting: !!row.waiting } : undefined; };
    const picks = people.map((entry) => entry.entries?.find((value) => value.day === day && value.block === "either")?.value as { choice?: string } | undefined);
    const either = door.either ? { a: picks.filter((pick) => pick?.choice === "a").length, b: picks.filter((pick) => pick?.choice === "b").length } : undefined;
    // Fordelingen i «Velg et tall» og «Poengsamling» slik den står nå (eieren ser alles valg).
    const count = (block: EntryBlock, field: "number" | "box") => {
      const counts: Record<string, number> = {};
      for (const entry of people) { const value = (entry.entries?.find((item) => item.day === day && item.block === block)?.value as Record<string, unknown> | undefined)?.[field]; if (typeof value === "number") counts[String(value)] = (counts[String(value)] ?? 0) + 1; }
      return counts;
    };
    // Hvem som valgte hva (eieren ser det hele tiden).
    const pick = (block: "number" | "collect" | "either", field: "number" | "box" | "choice") => {
      const out: Record<string, { name: string; at?: string | null }[]> = {};
      for (const entry of people) { const value = entry.entries?.find((item) => item.day === day && item.block === block); const key = (value?.value as Record<string, unknown> | undefined)?.[field]; if (key !== undefined && key !== null) (out[String(key)] ??= []).push({ name: entry.name, at: value?.at }); }
      return out;
    };
    const pickers = { ...(door.number ? { number: pick("number", "number") } : {}), ...(door.collect ? { collect: pick("collect", "box") } : {}), ...(door.either ? { either: pick("either", "choice") } : {}) };
    return { ...state, subject: p.id, pickers, scores: personScores(p), live: { steal: duel("steal"), rps: duel("rps"), snowball: duel("snowball"), duel: duel("duel"), store: duel("store"), load: duel("load") }, opponents: Object.fromEntries(Object.entries(live?.pairs ?? {}).map(([block, rows]) => [block, rows?.[p.id] ?? null])), ...(either ? { either } : {}),
      ...(door.number ? { numbers: count("number", "number") } : {}), ...(door.collect ? { boxes: count("collect", "box") } : {}) };
  };
  const personStatus = (p: Participant) => dayStatus(item, personScores(p), p.summary.days.find((entry) => entry.day === day)?.answered ?? 0);
  const lastAt = (p: Participant) => Date.parse(live?.last[p.id] ?? "") || 0;
  const shown = people.filter((p) => matchesSearch(search, p.name, p.email))
    .sort((a, b) => (sort === "recent" ? lastAt(b) - lastAt(a) : 0) || a.name.localeCompare(b.name, "nb"));
  const person = people.find((entry) => entry.id === selected);
  return (
    <section className={`group-quiz-day${open ? " is-open" : ""}`}>
      <button type="button" className="group-quiz-day-toggle" aria-expanded={open} disabled={locked} onClick={onToggle}>
        <span className="quiz-day-number">{day}</span>
        <div><strong>{day}. desember{!locked && unseenChallenges(people, day, seen) > 0 && <span className="participants-new">{unseenChallenges(people, day, seen)} {unseenChallenges(people, day, seen) === 1 ? "ny" : "nye"}</span>}</strong><small>{locked ? `Åpner ${day}. desember` : `${people.filter((p) => personStatus(p).done).length} av ${people.length} ferdige`}</small></div>
        {!locked && <Icon name="chevron" size={16} />}
      </button>
      {open && people.length > 0 && <div className="owner-day-body" data-expand>
        <ListTools search={search} onSearch={setSearch} sort={sort} onSort={setSort} label="Søk etter personer" />
        {!shown.length && <p className="field-help">Ingen treff.</p>}
        <div className="owner-day-people" data-stagger>
          {shown.map((entry) => {
            const status = personStatus(entry);
            const pressed = selected === entry.id;
            return (
              <button key={entry.id} type="button" aria-pressed={pressed} disabled={locked} onClick={() => setSelected(pressed ? null : entry.id)}>
                <AvatarFigure className="owner-day-avatar" value={entry.avatar} seed={entry.name} />
                <span><strong>{entry.name}</strong><small>{locked ? "Ikke åpnet" : status.started ? `${status.points} poeng` : "Ikke besvart"}</small></span>
              </button>
            );
          })}
        </div>
      </div>}
      {open && person && (
        <div className="owner-day-detail" data-expand aria-label={`Svar fra ${person.name} ${day}. desember`}>
          <h4>{person.name} · {day}. desember</h4>
          <DayDetail item={item} calendar={calendar} answers={ownerAnswers(calendar, person)} state={personState(person)} scores={personScores(person)} />
        </div>
      )}
      {open && !locked && door.teams && people.length > 1 && <OwnerDayTeams calendar={calendar} day={day} people={people} />}
      {open && door.challenge && !locked && <ChallengeRanking calendar={calendar} day={day} people={people} seen={seen} onSeen={onSeen} onChanged={onChanged} focus={focus} />}
    </section>
  );
}

/** Eieren: lagene og lagpoengene for én dag i «Svar dag for dag». */
function OwnerDayTeams({ calendar, day, people }: { calendar: AdventCalendar; day: number; people: readonly Participant[] }) {
  const view = useServerTeams(calendar, day, true);
  return view ? <TeamsBoard view={view} people={people} title={`Lagkamp ${day}. desember`} /> : null;
}

/** Sum av egne poeng på denne enheten (forhåndsvisning). */
/** Egne poeng per konkurranse i forhåndsvisningen (til utmerkelsene). */
function localScores(calendar: AdventCalendar, answers: QuizProgress, available: number): ParticipantScore[] {
  return competitionDays(calendar).filter((item) => item.day <= available).flatMap((item) =>
    Object.entries(dayScoresFor(calendar, item, answers, entryStateFor(calendar, item.day))).map(([block, score]) => ({ day: item.day, block, ...score })));
}
function localTotal(calendar: AdventCalendar, answers: QuizProgress, available: number) {
  return competitionDays(calendar).filter((item) => item.day <= available)
    .reduce((sum, item) => sum + dayStatus(item, dayScoresFor(calendar, item, answers, entryStateFor(calendar, item.day))).points, 0);
}
/** Eksempeldeltakere når eieren vil se hvordan oversikten blir for flere, før den er delt. */
/**
 * Eksempeldeltakere i forhåndsvisningen (opptil 6 med deg). De får poeng og tider ut fra dine egne resultater
 * hver dag: de fleste litt dårligere, Eksempel A alltid litt bedre. Da kan ledertavle, klatring og utmerkelser testes.
 */
function examplePeople(calendar: AdventCalendar, base: readonly Participant[], salt: string, today: number, self?: Participant): Participant[] {
  const own = self?.scores?.filter((score) => score.done && score.day <= today) ?? [];
  // Hver dag mislykkes én av de andre (ikke Eksempel A) i én konkurranse: minuspoeng hvis konkurransen har det, ellers 0.
  const days = competitionDays(calendar);
  const scoringFor = (day: number, block: string) => {
    const item = days.find((entry) => entry.day === day);
    const quiz = item?.quizzes.find((entry) => entry.id === block);
    if (quiz) return quizScoring(quiz.questions);
    return item && item.blocks.includes(block as EntryBlock) ? entryScoring(item.door, block as EntryBlock) : { max: 100, minus: 0 };
  };
  // Hvem som er litt bedre enn deg byttes fra dag til dag.
  const rivalOf = (day: number) => Math.floor(exampleRandom(salt, "rival", day) * EXAMPLE_NAMES.length);
  const failures = new Map([...new Set(own.map((score) => score.day))].map((day) => {
    // «Velg et tall» og «Dagens utfordring» kan ikke mislykkes.
    const blocks = own.filter((score) => score.day === day && !["number", "challenge", "collect", "steal", "either", "rps", "bid", "middle", "snowball", "duel", "store", "load"].includes(score.block)).map((score) => score.block);
    const others = EXAMPLE_NAMES.map((_, index) => index).filter((index) => index !== rivalOf(day));
    return [day, { person: others[Math.floor(exampleRandom(salt, "fail", day) * others.length)], block: blocks[Math.floor(exampleRandom(salt, "fail-block", day) * blocks.length)] }];
  }));
  // «Velg et tall»: eksemplene velger et tilfeldig tall (1–5) hver dag; poengene regnes som for alle andre.
  const picks = (day: number) => [Number(entryStateFor(calendar, day).entries.number?.value?.number) || 0, ...exampleNumberPicks(calendar.id, day)];
  const numberCounts = (day: number) => exampleNumberCounts(calendar.id, day, picks(day)[0] || null);
  // «Poengsamling»: eksemplene velger hver sin boks; samme boks som noen andre gir 0.
  const ownEither = (day: number) => (entryStateFor(calendar, day).entries.either?.value?.choice ?? null) as "a" | "b" | null;
  const ownBox = (day: number) => Number(entryStateFor(calendar, day).entries.collect?.value?.box) || null;
  const boxValues = (day: number) => collectValues(calendar.doors.find((item) => item.day === day)?.collect?.boxes);
  const boxCounts = (day: number) => exampleCollectCounts(calendar.id, day, ownBox(day), boxValues(day));
  const fill = EXAMPLE_NAMES.map((name, index): Participant => {
    const scores = own.map((score) => {
      const failure = failures.get(score.day), scoring = scoringFor(score.day, score.block);
      if (score.block === "number") return { ...score, points: Math.round(scoring.max * numberShare(numberCounts(score.day), picks(score.day)[index + 1]) / 100), seconds: null, provisional: false };
      if (score.block === "either") return { ...score, points: eitherPoints(scoring.max, exampleEitherCounts(calendar.id, score.day, ownEither(score.day)), exampleEitherPicks(calendar.id, score.day)[index]), seconds: null, provisional: false };
      if (score.block === "collect") return { ...score, points: collectPoints(scoring, boxCounts(score.day), exampleCollectPicks(calendar.id, score.day, boxValues(score.day))[index]), seconds: null, provisional: false };
      if (failure && failure.person === index && failure.block === score.block) return { ...score, points: -scoring.minus, failed: true, seconds: null, provisional: false };
      const r = exampleRandom(salt, name, score.day, score.block);
      const rival = index === rivalOf(score.day);
      // Mislyktes du selv, får de andre en vanlig score (40–90 % av maks) og en vanlig tid.
      if (score.failed || score.points <= 0) return { ...score, points: Math.round(scoring.max * (0.4 + r * 0.5)), failed: false, seconds: typeof score.seconds === "number" ? Math.round(score.seconds * (0.8 + r * 0.6) * 100) / 100 : null, provisional: false };
      const points = rival
        ? Math.min(100, score.points >= 0 ? Math.round(score.points * (1.02 + r * 0.1)) + 1 : score.points + Math.round(r * 6))
        : score.points > 0 ? Math.round(score.points * (0.5 + r * 0.42)) : score.points - Math.round(r * 12);
      const seconds = typeof score.seconds === "number" ? Math.round(score.seconds * (rival ? 0.84 + r * 0.1 : 1.12 + r * 0.7) * 100) / 100 : score.seconds;
      return { ...score, points, seconds, provisional: false };
    });
    const r = exampleRandom(salt, name), rival = r > 0.7;
    const ownCorrect = self?.summary.correct ?? 0, ownBest = self?.bestStreak ?? 0;
    const correct = rival ? ownCorrect + (r < 0.5 ? 1 : 0) : Math.max(0, ownCorrect - Math.floor(r * 3));
    const bestStreak = rival ? ownBest + 1 : Math.floor(r * (ownBest + 1));
    return {
      id: `example-${index}`, name, self: false, joinedAt: "", openedCount: 0, opened: [], avatar: null,
      streak: Math.min(bestStreak, Math.floor(r * 3)), bestStreak, openDelay: own.length ? Math.round(15 + r * 600) : null,
      todayDone: scores.some((score) => score.day === today), scores,
      summary: { total: 0, answered: 0, correct, points: scores.reduce((sum, score) => sum + score.points, 0), unlocked: 0, days: [] },
    };
  });
  // Ditt eget tall deler også poeng med eksemplene som valgte det samme.
  const adjusted = self && self.scores ? (() => {
    const scores = self.scores!.map((score) => score.block === "number" && score.done && picks(score.day)[0]
      ? { ...score, points: Math.round(scoringFor(score.day, "number").max * numberShare(numberCounts(score.day), picks(score.day)[0]) / 100) }
      : score.block === "collect" && score.done && ownBox(score.day)
      ? { ...score, points: collectPoints(scoringFor(score.day, "collect"), boxCounts(score.day), ownBox(score.day)!) }
      : score);
    const delta = scores.reduce((sum, score, i) => sum + score.points - self.scores![i].points, 0);
    return { ...self, scores, summary: { ...self.summary, points: (self.summary.points ?? 0) + delta } };
  })() : self;
  const people = [...(adjusted ? [adjusted] : []), ...base];
  return people.length >= 2 ? people : [...people, ...fill.slice(0, 6 - people.length)];
}

/** Overskriften øverst i oversikten: dagens dato, f.eks. «Mandag 1. desember». */
function dateHeading(year: number | undefined, day: number) {
  const weekday = ["Søndag", "Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag"][new Date(year ?? new Date().getFullYear(), 11, day).getDay()];
  return `${weekday} ${day}. desember`;
}
export function CompetitionOverview({ calendar, people, available, todayCompetition, owner = false, preview = false, summary, answers, onAnswer, streak = 0, onClose, onChanged, focus }: {
  /** Fra et varsel: gå til denne innsendingen til utfordringen (uten å åpne den). */
  focus?: EntryFocus;
  /** Eieren har rangert, gitt poeng eller sett innsendinger: hent deltakerne på nytt. */
  onChanged?: () => void;
  calendar: AdventCalendar;
  people: readonly Participant[];
  available: number;
  todayCompetition?: boolean;
  /** Eier i kalenderredigeringen: ser alle deltakeres svar. */
  owner?: boolean;
  /** Eieren ser mottakervisningen (forhåndsvisning): kan bytte mellom én person og flere. */
  preview?: boolean;
  summary?: Summary;
  answers?: QuizProgress;
  onAnswer?: AnswerHandler;
  streak?: number;
  onClose: () => void;
}) {
  const canSwitch = owner || preview;
  const [mode, setModeValue] = useState<Mode>(people.length > 1 || focus ? "group" : "single");
  // Innholdet glir inn når man bytter visning (ikke når oversikten åpnes).
  const [switched, setSwitched] = useState(false);
  const setMode = (next: Mode) => { if (next !== mode) setSwitched(true); setModeValue(next); };
  const salt = calendar.id;
  const self = people.find((person) => person.self);
  const ownScores = preview && summary ? localScores(calendar, answers ?? {}, available) : [];
  // Forhåndsvisning: «i dag» er den siste dagen du har testet (f.eks. 6. desember), ellers dagens dato.
  const tested = Math.max(0, ...ownScores.filter((score) => score.done).map((score) => score.day), ...(summary?.days ?? []).filter((entry) => entry.answered > 0 && entry.day <= available).map((entry) => entry.day));
  const today = preview ? (tested || availableDay(calendar.year)) : available;
  const todayScores = ownScores.filter((score) => score.day === today);
  const ownSelf: Participant | undefined = preview && summary && !self
    ? { id: PREVIEW_SELF, name: "Du", self: true, joinedAt: "", openedCount: 0, opened: [], avatar: null, streak, bestStreak: streak, openDelay: null, todayDone: todayScores.length > 0 && todayScores.every((score) => score.done), summary: { ...summary, points: localTotal(calendar, answers ?? {}, available) }, scores: ownScores }
    : undefined;
  const shown = mode === "group" && canSwitch && people.length < 2 ? examplePeople(calendar, people, salt, today, ownSelf) : ownSelf ? [ownSelf, ...people] : people;
  const trends = mode === "group" && shown.length > 1 && today > 0 ? dailyTrends(shown, today) : null;
  // Lagkamp i dagens luke: lag fra tjeneren for ekte deltakere, ellers trukket her (forhåndsvisning).
  const todayTeams = calendar.doors.find((door) => door.day === today)?.teams;
  const serverTeams = useServerTeams(calendar, today, !preview && !!todayTeams && people.length > 1);
  // Forhåndsvisning: vis alltid en tenkt lagfordeling – dagens lagkamp, ellers den første luka med lagkamp.
  const exampleTeamDoor = preview && !todayTeams ? calendar.doors.filter((door) => door.teams).sort((a, b) => a.day - b.day)[0] : undefined;
  const teamDay = todayTeams ? today : exampleTeamDoor?.day ?? 0;
  const teamSettings = todayTeams ?? exampleTeamDoor?.teams;
  const teamView = mode === "group" && shown.length > 1 && teamSettings
    ? (people.length < 2 ? localTeams(shown, salt, teamDay, teamSettings.count, teamSettings.prizes) : serverTeams)
    : null;
  const me = shown.find((person) => person.self);
  const single = owner && mode === "single" ? people[0] : undefined;
  const { reactions, save: react } = useReactions(calendar, people.length > 0);
  return (
    <Dialog
      title="Oversikt"
      onClose={onClose}
      wide
      actions={canSwitch ? (
        <div className="competition-mode" role="group" aria-label="Vis som">
          <button type="button" aria-pressed={mode === "single"} onClick={() => setMode("single")}>Én person</button>
          <button type="button" aria-pressed={mode === "group"} onClick={() => setMode("group")}>Flere</button>
        </div>
      ) : undefined}
    >
      <div key={mode} className={`calendar-overview competition-overview${switched ? " motion-swap" : ""}`}>
        {today > 0 && <h3 className="overview-date">{dateHeading(calendar.year, today)}</h3>}
        {canSwitch && mode === "group" && people.length < 2 && <p className="competition-example-note">Slik ser oversikten ut når kalenderen deles med flere. Eksempeldeltakerne vises bare for deg.</p>}
        {mode === "group" && shown.length > 1
          ? <Leaderboard people={shown} salt={salt} reactions={reactions} onReact={react} trends={trends} between={teamView && <TeamsBoard view={teamView} people={shown} example={exampleTeamDoor ? exampleTeamDoor.day : undefined} />} />
          : teamView && <TeamsBoard view={teamView} people={shown} example={exampleTeamDoor ? exampleTeamDoor.day : undefined} />}
        {mode !== "group" && <Progress mode={mode} people={shown} available={today} todayCompetition={preview ? competitionDays(calendar).some((item) => item.day === today) : todayCompetition} />}
        {mode === "group" && shown.length > 1 && <AwardBoxes people={shown} salt={salt} />}
        {owner ? (
          mode === "group"
            ? <OwnerDays calendar={calendar} people={people.length ? people : shown} available={available} onChanged={onChanged} focus={focus} />
            : single
              ? <Results title={`Resultater for ${single.name}`} calendar={calendar} summary={single.summary} answers={ownerAnswers(calendar, single)} readOnly available={available} today={available} streak={single.streak ?? 0} serverCorrect={single.summary.correct} entries={single.entries ?? []} scores={single.scores ?? []} />
              : <div className="overview-empty"><Icon name="quiz" size={28} /><h3>Ingen mottaker ennå</h3><p>Når kalenderen er delt og mottakeren har svart, ser du resultatene her.</p></div>
        ) : summary && answers ? (
          <Results title="Dine resultater" calendar={calendar} summary={summary} answers={answers} readOnly={false} available={available} activityHorizon={preview} today={today} climb={me && trends ? trends.get(me.id)?.climb ?? 0 : null} streak={me?.streak ?? streak} serverCorrect={me?.summary.correct} badges={mode === "group" && shown.length > 1 ? awardsFor(me, shown, salt) : undefined} entries={self?.entries} scores={self?.scores} />
        ) : null}
      </div>
    </Dialog>
  );
}

type ChallengeMode = "rank" | "points";
type ChallengeSort = ListSort | "rank";
/** Når innsendingen kom (sist endret): «4. des. kl. 09.42». */
function sentText(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return `${date.toLocaleDateString("nb-NO", { day: "numeric", month: "short" })} kl. ${date.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit" }).replace(":", ".")}`;
}
export type EntryFocus = { day: number; user: string };
/** Den nyeste usette innsendingen til utfordringen (for «N nye»-merket). */
export function latestUnseenChallenge(people: readonly Participant[]): EntryFocus | null {
  let best: (EntryFocus & { at: number }) | null = null;
  for (const person of people) for (const entry of person.entries ?? []) {
    if (entry.block !== "challenge" || entry.seen !== false || entry.rank || entry.score != null) continue;
    const at = Date.parse(entry.at ?? "") || 0;
    if (!best || at > best.at) best = { day: entry.day, user: person.id, at };
  }
  return best && { day: best.day, user: best.user };
}
/** Uleste innsendinger til utfordringen (eieren), per dag eller totalt. */
export function unseenChallenges(people: readonly Participant[], day?: number, seen?: ReadonlySet<string>) {
  return people.reduce((sum, person) => sum + (person.entries ?? []).filter((entry) => entry.block === "challenge" && entry.seen === false && !entry.rank && entry.score == null && (day === undefined || entry.day === day) && !seen?.has(`${person.id}:${entry.day}`)).length, 0);
}
/**
 * Eieren vurderer innsendingene til dagens utfordring. Øverst (over en strek): det som ikke er vurdert ennå, nye med ramme.
 * «Rangering»: lista under streken er plasseringen (dra, eller pil opp og ned). En ny innsending som åpnes, legges nederst.
 * «Gi poeng»: de som har fått poeng, står under streken sortert etter poeng. Egne poeng går alltid foran plasseringen.
 */
function ChallengeRanking({ calendar, day, people, seen, onSeen, onChanged, focus }: { calendar: AdventCalendar; day: number; people: readonly Participant[]; seen: ReadonlySet<string>; onSeen: (ids: string[]) => void; onChanged?: () => void; focus?: string }) {
  const { user } = useAccount();
  // Fra et varsel: innsendingen markeres en stund og rulles fram (den åpnes ikke).
  const [focused, setFocused] = useState(focus);
  useEffect(() => {
    if (!focus) return;
    setFocused(focus);
    // Innhold over (lagkampen, deltakerne) lastes inn etter hvert og skyver innsendingen ned: sjekk flere ganger og rull på nytt hvis den ikke står midt på.
    const center = () => {
      const element = document.querySelector(`[data-entry="${CSS.escape(focus)}"]`);
      if (!element || competitionRunning()) return;
      const box = element.getBoundingClientRect();
      if (Math.abs(box.top + box.height / 2 - window.innerHeight / 2) > 60) element.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    const timers = [250, 900, 1600, 2400].map((wait) => setTimeout(center, wait));
    const clear = setTimeout(() => setFocused(undefined), 3600);
    return () => { timers.forEach(clearTimeout); clearTimeout(clear); };
  }, [focus]);
  const max = entryScoring(calendar.doors.find((door) => door.day === day) ?? ({ day } as Door), "challenge").max;
  const submitted = people.map((person) => ({ person, entry: person.entries?.find((entry) => entry.day === day && entry.block === "challenge") })).filter((item): item is { person: Participant; entry: ParticipantEntry } => !!item.entry);
  const byId = new Map(submitted.map((item) => [item.person.id, item]));
  const time = (id: string) => Date.parse(byId.get(id)?.entry.at ?? "") || 0;
  const modeKey = `luke:challenge-mode:${calendar.id}:${day}`;
  const [mode, setModeState] = useState<ChallengeMode>(() => {
    try { const saved = localStorage.getItem(modeKey); if (saved === "rank" || saved === "points") return saved; } catch {}
    return submitted.some((item) => item.entry.score != null) && !submitted.some((item) => item.entry.rank) ? "points" : "rank";
  });
  const [localSeen, setLocalSeen] = useState<Set<string>>(new Set());
  // Ny: ikke åpnet, rangert eller gitt poeng ennå.
  const isNew = (id: string) => byId.get(id)?.entry.seen === false && !byId.get(id)?.entry.rank && byId.get(id)?.entry.score == null && !seen.has(`${id}:${day}`) && !localSeen.has(id);
  // Å rangere eller gi poeng teller også som sett.
  function markSeen(ids: string[]) {
    const fresh = ids.filter(isNew);
    if (!fresh.length) return;
    setLocalSeen((previous) => new Set([...previous, ...fresh]));
    onSeen(fresh.map((id) => `${id}:${day}`));
    if (user && !fresh.some((id) => id.startsWith("example-"))) void rpcForUser(user.id, "see_luke_entries", { p_calendar_id: calendar.id, p_day: day, p_users: fresh }).then(({ error }) => { if (!error) onChanged?.(); });
  }
  // Plasseringen (under streken): rangerte etter plass, deretter de som er sett men ikke rangert (eldste først).
  const [order, setOrder] = useState<string[]>(() => [
    ...submitted.filter((item) => item.entry.rank).sort((a, b) => a.entry.rank! - b.entry.rank!).map((item) => item.person.id),
    ...submitted.filter((item) => !item.entry.rank && !(item.entry.seen === false && !seen.has(`${item.person.id}:${day}`))).sort((a, b) => (Date.parse(a.entry.at ?? "") || 0) - (Date.parse(b.entry.at ?? "") || 0)).map((item) => item.person.id),
  ]);
  const [scores, setScores] = useState<Record<string, number | null>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState(""), [sort, setSort] = useRememberedSort<ChallengeSort>("challenge", "rank", ["rank", "recent", "name"]);
  const [error, setError] = useState("");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const example = (id: string) => id.startsWith("example-") || !user;
  function saveOrder(next: string[], wait = 700) {
    clearTimeout(saveTimer.current);
    markSeen(next);
    if (!user || next.some(example)) return;
    saveTimer.current = setTimeout(() => {
      void rpcForUser(user.id, "order_luke_entries", { p_calendar_id: calendar.id, p_day: day, p_users: next }).then(({ error }) => { if (error) setError(authMessage(error)); else { setError(""); onChanged?.(); } });
    }, wait);
  }
  // Rangering: innsendinger som er sett, men ikke har plass på tjeneren ennå, får plassen de står på.
  useEffect(() => {
    if (mode === "rank" && order.some((id) => !byId.get(id)?.entry.rank)) saveOrder(order, 300);
    return () => clearTimeout(saveTimer.current);
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!submitted.length) return <p className="field-help challenge-none">Ingen har sendt inn til utfordringen ennå.</p>;
  const scoreOf = (id: string) => (id in scores ? scores[id] : byId.get(id)?.entry.score ?? null);
  const place = (id: string) => order.indexOf(id) + 1;
  const rankPoints = (id: string) => (mode === "rank" && order.includes(id) ? challengeRankPoints(max, place(id), order.length) : 0);
  const pointsOf = (id: string) => scoreOf(id) ?? rankPoints(id);
  // Delene: over streken det som ikke er vurdert, under streken lista.
  const all = submitted.map((item) => item.person.id);
  const scored = all.filter((id) => scoreOf(id) !== null).sort((a, b) => (scoreOf(b) ?? 0) - (scoreOf(a) ?? 0) || time(a) - time(b));
  const bottom = mode === "rank" ? order.filter((id) => byId.has(id)) : scored;
  const top = all.filter((id) => !bottom.includes(id)).sort((a, b) => time(a) - time(b));
  function move(from: number, to: number) {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [id] = next.splice(from, 1);
    next.splice(to, 0, id);
    setOrder(next);
    saveOrder(next);
  }
  const close = (id: string) => setOpen((previous) => { const next = new Set(previous); next.delete(id); return next; });
  async function saveScore(id: string, value: number | null) {
    setScores((previous) => ({ ...previous, [id]: value }));
    markSeen([id]);
    // Fra «ikke vurdert» og ned i lista: lukkes (og legges nederst i plasseringen ved rangering).
    if (value !== null && !bottom.includes(id)) {
      close(id);
      if (mode === "rank" && !order.includes(id)) { const next = [...order, id]; setOrder(next); saveOrder(next); }
    }
    if (example(id)) return;
    const { error } = await rpcForUser(user!.id, "score_luke_entry", { p_calendar_id: calendar.id, p_day: day, p_user: id, p_score: value });
    if (error) setError(authMessage(error)); else { setError(""); onChanged?.(); }
  }
  function toggle(id: string) {
    const closing = open.has(id);
    setOpen((previous) => { const next = new Set(previous); if (next.has(id)) next.delete(id); else next.add(id); return next; });
    markSeen([id]);
    // Rangering: en ny innsending legges nederst i plasseringen når den lukkes etter å ha blitt sett.
    if (closing && mode === "rank" && !order.includes(id)) { const next = [...order, id]; setOrder(next); saveOrder(next); }
  }
  async function setMode(next: ChallengeMode) {
    if (next === mode) return;
    const hasRanks = order.length > 0;
    if (next === "points" && hasRanks && !(await askConfirm({ title: "Gi poeng i stedet for å rangere?", message: "Plasseringene fjernes. De som ikke får egne poeng, får 0 poeng.", confirm: "Gi poeng" }))) return;
    if (next === "points" && hasRanks) {
      clearTimeout(saveTimer.current);
      if (user && !order.some(example)) void rpcForUser(user.id, "order_luke_entries", { p_calendar_id: calendar.id, p_day: day, p_users: [] }).then(({ error }) => { if (error) setError(authMessage(error)); else onChanged?.(); });
    }
    if (next === "rank") {
      // Tilbake til rangering: de som er sett, rangeres etter poengene de har (høyest først), så etter tid.
      const seenIds = all.filter((id) => !isNew(id)).sort((a, b) => (scoreOf(b) ?? -1) - (scoreOf(a) ?? -1) || time(a) - time(b));
      setOrder(seenIds);
      if (seenIds.length) saveOrder(seenIds, 300);
    } else setOrder([]);
    setModeState(next);
    setSort("rank");
    try { localStorage.setItem(modeKey, next); } catch {}
  }
  const matches = (id: string) => { const item = byId.get(id); return !!item && matchesSearch(search, item.person.name, item.person.email); };
  const sorted = (ids: string[]) => sort === "name" ? [...ids].sort((a, b) => byId.get(a)!.person.name.localeCompare(byId.get(b)!.person.name, "nb"))
    : sort === "recent" ? [...ids].sort((a, b) => time(b) - time(a)) : ids;
  const canMove = mode === "rank" && sort === "rank" && !search.trim();
  return <ChallengeList focus={focused} {...{ max, mode, setMode, search, setSearch, sort, setSort, byId, order, canMove, place, rankPoints, pointsOf, scoreOf, isNew, open, toggle, move, drafts, setDrafts, saveScore, error }}
    top={sorted(top.filter(matches))} bottom={sorted(bottom.filter(matches))} scoredPlace={(id) => scored.findIndex((other) => scoreOf(other) === scoreOf(id)) + 1} />;
}

function ChallengeList({ focus, max, mode, setMode, search, setSearch, sort, setSort, top, bottom, byId, order, canMove, place, scoredPlace, rankPoints, pointsOf, scoreOf, isNew, open, toggle, move, drafts, setDrafts, saveScore, error }: {
  focus?: string;
  max: number; mode: ChallengeMode; setMode: (mode: ChallengeMode) => void;
  search: string; setSearch: (value: string) => void; sort: ChallengeSort; setSort: (value: ChallengeSort) => void;
  top: string[]; bottom: string[]; byId: Map<string, { person: Participant; entry: ParticipantEntry }>; order: string[]; canMove: boolean;
  place: (id: string) => number; scoredPlace: (id: string) => number; rankPoints: (id: string) => number; pointsOf: (id: string) => number; scoreOf: (id: string) => number | null; isNew: (id: string) => boolean;
  open: Set<string>; toggle: (id: string) => void; move: (from: number, to: number) => void;
  drafts: Record<string, string>; setDrafts: (update: (previous: Record<string, string>) => Record<string, string>) => void;
  saveScore: (id: string, value: number | null) => Promise<void>; error: string;
}) {
  const drag = useDragReorder({ onMove: (from, to) => move(from, to), disabled: !canMove });
  const fresh = [...top, ...bottom].filter(isNew).length;
  const clearDraft = (id: string) => setDrafts((previous) => { const next = { ...previous }; delete next[id]; return next; });
  const row = (id: string, position: number, below: boolean) => {
    const { person, entry } = byId.get(id)!;
    const index = order.indexOf(id);
    const expanded = open.has(id);
    const own = scoreOf(id);
    const pill = below ? `${pointsOf(id)} p` : null;
    const number = below ? (mode === "rank" ? place(id) : scoredPlace(id)) : null;
    const rankRow = mode === "rank" && below;
    return (
      <li key={id} data-entry={id} {...(rankRow ? { "data-drag-item": true } : {})} className={`challenge-row${expanded ? " is-open" : ""}${isNew(id) ? " is-new" : ""}${focus === id ? " is-focus" : ""}${rankRow && drag.lifted === position ? " is-placeholder" : ""}`}>
        {below && <span className="quiz-order-place">{number}</span>}
        <div className="challenge-card">
          <div className="challenge-card-head">
            <button type="button" className="challenge-card-toggle" aria-expanded={expanded} onClick={() => toggle(id)}>
              <AvatarFigure className="owner-day-avatar" value={person.avatar} seed={person.name} />
              <span className="challenge-card-name"><strong>{person.name}</strong><small>{sentText(entry.at)}</small></span>
              {pill && <span className="challenge-points">{pill}</span>}
            </button>
            {rankRow && <span className="quiz-order-controls">
              <button type="button" className="icon-button" aria-label={`Flytt ${person.name} opp`} disabled={!canMove || index === 0} onClick={() => move(index, index - 1)}><Icon name="back" size={13} style={{ transform: "rotate(90deg)" }} /></button>
              <button type="button" className="icon-button" aria-label={`Flytt ${person.name} ned`} disabled={!canMove || index === order.length - 1} onClick={() => move(index, index + 1)}><Icon name="back" size={13} style={{ transform: "rotate(-90deg)" }} /></button>
            </span>}
            <button type="button" className="icon-button challenge-expand" aria-label={expanded ? "Lukk" : "Åpne"} onClick={() => toggle(id)}><Icon name="chevron" size={15} /></button>
            {rankRow && <span className="quiz-order-handle" aria-hidden="true" {...(canMove ? drag.handlers(index) : {})}><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>}
          </div>
          {expanded && (
            <div className="challenge-card-body" data-expand>
              {entry.value?.text && <p>{entry.value.text}</p>}
              {entry.value?.image && <MediaImage className="challenge-image" src={entry.value.image} alt={`Bilde fra ${person.name}`} />}
              {entry.value?.audio && <AudioPlayer src={entry.value.audio} label={`Lyd fra ${person.name}`} compact />}
              {entry.value?.video && youtubeId(entry.value.video) && <VideoBlock url={entry.value.video} title={`Video fra ${person.name}`} />}
              <form className="challenge-score" onSubmit={(event) => { event.preventDefault(); const raw = (drafts[id] ?? "").trim(); void saveScore(id, raw === "" ? null : Math.max(0, Math.min(max, Math.round(Number(raw))))); clearDraft(id); }}>
                {mode === "rank" && order.includes(id) && <span className="field-help">{place(id)}. plass gir {rankPoints(id)} poeng.</span>}
                <label>{mode === "rank" ? "Egne poeng" : "Poeng"}<span className="optional">0–{max}</span>
                  <input type="number" inputMode="numeric" min={0} max={max} step={1} placeholder={mode === "rank" && order.includes(id) ? String(rankPoints(id)) : "–"} value={drafts[id] ?? (own === null ? "" : String(own))} onChange={(event) => setDrafts((previous) => ({ ...previous, [id]: event.target.value }))} />
                </label>
                <div className="challenge-score-actions">
                  <button type="submit" className="button primary small-button">Lagre poeng</button>
                  {own !== null && <button type="button" className="button secondary small-button" onClick={() => { void saveScore(id, null); clearDraft(id); }}>{mode === "rank" ? "Bruk plasseringen" : "Fjern poeng"}</button>}
                </div>
              </form>
            </div>
          )}
        </div>
      </li>
    );
  };
  return (
    <div className="challenge-ranking">
      <header className="challenge-ranking-head">
        <h4><Icon name="trophy" size={15} />Innsendingene{fresh > 0 && <span className="participants-new">{fresh} {fresh === 1 ? "ny" : "nye"}</span>}</h4>
        <div className="competition-mode" role="group" aria-label="Vurdering">
          <button type="button" aria-pressed={mode === "rank"} onClick={() => setMode("rank")}>Rangering</button>
          <button type="button" aria-pressed={mode === "points"} onClick={() => setMode("points")}>Gi poeng</button>
        </div>
      </header>
      <ListTools search={search} onSearch={setSearch} sort={sort as ListSort} onSort={(value) => setSort(value as ChallengeSort)} label="Søk etter personer" first="recent" extra={{ value: "rank", label: mode === "rank" ? "Plassering" : "Poeng" }} />
      {top.length > 0 && <>
        <p className="challenge-section-title">{mode === "rank" ? "Ikke rangert" : "Ikke gitt poeng"}</p>
        <ol className="challenge-list">{top.map((id, position) => row(id, position, false))}</ol>
      </>}
      {top.length > 0 && bottom.length > 0 && <hr className="challenge-divider" />}
      {bottom.length > 0 && <>
        <p className="challenge-section-title">{mode === "rank" ? "Plassering" : "Poeng"}</p>
        <ol ref={(element) => { drag.container.current = element; }} className={`challenge-list${drag.dragging ? " is-dragging" : ""}`}>{bottom.map((id, position) => row(id, position, true))}</ol>
      </>}
      {mode === "rank" && bottom.length > 1 && !canMove && <p className="field-help challenge-hint">Velg «Plassering» og tøm søket for å flytte.</p>}
      {!top.length && !bottom.length && <p className="field-help">Ingen treff.</p>}
      {drag.lifted !== null && drag.ghost(<div className="challenge-row is-ghost"><div className="challenge-card"><div className="challenge-card-head"><span className="challenge-card-name"><strong>{byId.get(bottom[drag.lifted])?.person.name}</strong></span></div></div></div>)}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

/* ---------------- Gårsdagens resultater ---------------- */
/** Poeng til og med en dag (totalen minus alt som kom senere). */
function pointsThrough(person: Participant, day: number) {
  return participantPoints(person) - (person.scores ?? []).filter((score) => score.day > day && score.done).reduce((sum, score) => sum + score.points, 0);
}
/** Plassering på ledertavla slik den var etter en dag. */
function ranksThrough(people: readonly Participant[], day: number) {
  return new Map(leaderboard(people.map((person) => ({ ...person, summary: { ...person.summary, points: pointsThrough(person, day) } }))).map(({ person, rank }) => [person.id, rank]));
}
/** Tider på oppgaver som ble fullført en dag (tidsquiz, setningsgåte, memory, puslespill, finn forskjellen). */
function timesOn(person: Participant, day: number) {
  return (person.scores ?? []).filter((score) => score.day === day && score.done && !score.failed && typeof score.seconds === "number" && score.seconds > 0).map((score) => Number(score.seconds));
}
/** Hvem som hadde mest/minst av noe en dag (likt: alle som deler). */
function extremes(people: readonly Participant[], value: (person: Participant) => number | null, highest: boolean) {
  const values = people.map((person) => ({ person, value: value(person) })).filter((item): item is { person: Participant; value: number } => item.value !== null);
  if (!values.length) return null;
  const target = highest ? Math.max(...values.map((item) => item.value)) : Math.min(...values.map((item) => item.value));
  return { people: values.filter((item) => item.value === target).map((item) => item.person), value: target };
}
/**
 * Forhåndsvisning: eksempeldeltakere med tilfeldige (men faste) resultater i alle konkurranser til og med dagen,
 * så gårsdagens resultater, klatring og tider kan vises før noen har spilt.
 */
function exampleYesterdayPeople(calendar: AdventCalendar, salt: string, day: number): Participant[] {
  const days = competitionDays(calendar).filter((item) => item.day <= day);
  return ["Du", ...EXAMPLE_NAMES].map((name, index) => {
    const scores: ParticipantScore[] = days.flatMap((item) => item.ids.map((id) => {
      const quiz = item.quizzes.find((entry) => entry.id === id);
      const scoring = quiz ? quizScoring(quiz.questions) : entryScoring(item.door, id as EntryBlock);
      const r = exampleRandom(salt, "yesterday", name, item.day, id);
      const failed = r < 0.12 && scoring.minus > 0;
      const timed = quiz ? quiz.questions.some((question) => question.timeLimit) : ["memory", "puzzle", "spot"].includes(id);
      const limit = quiz ? Math.max(10, ...quiz.questions.map((question) => question.timeLimit ?? 0)) : (item.door[id as "memory" | "puzzle" | "spot"]?.timeLimit ?? 60);
      return { day: item.day, block: id, done: true, failed, provisional: false,
        points: failed ? -scoring.minus : Math.round(scoring.max * (0.25 + 0.75 * exampleRandom(salt, "yesterday-points", name, item.day, id))),
        seconds: timed && !failed ? Math.round(limit * (0.2 + 0.7 * r) * 100) / 100 : null };
    }));
    return {
      id: index === 0 ? PREVIEW_SELF : `example-${index - 1}`, name, self: index === 0, joinedAt: "", openedCount: 0, opened: [], avatar: null,
      scores, summary: { total: 0, answered: 0, correct: 0, points: scores.reduce((sum, score) => sum + score.points, 0), unlocked: 0, days: [] },
    };
  });
}
/** Første dag med konkurranse i kalenderen (eksempel i forhåndsvisningen når det ikke finnes noen «i går»). */
export function yesterdayExampleDay(calendar: AdventCalendar, available: number) {
  const days = competitionDays(calendar).map((item) => item.day);
  return days.includes(available - 1) ? available - 1 : days.find((day) => day > 0) ?? 0;
}
/** Hadde dagen en konkurranse? */
export function hasCompetition(calendar: AdventCalendar, day: number) {
  return competitionDays(calendar).some((item) => item.day === day);
}

type ChoicePerson = { id: string; name: string; self: boolean; avatar?: unknown };
type DayChoice = { block: string; person: ChoicePerson; value: { number?: number; box?: number; choice?: string }; points: number; at?: string | null };
const CHOICE_BLOCKS = ["number", "collect", "either"] as const;
/** Eksempelsvar i forhåndsvisningen: Eksempel A–E og ditt eget valg på denne enheten, med poengene regnet som for alle andre. */
function exampleChoices(calendar: AdventCalendar, door: Door): DayChoice[] {
  const day = door.day, own = entryStateFor(calendar, day).entries;
  const person = (name: string, self = false): ChoicePerson => ({ id: self ? PREVIEW_SELF : `example-${name}`, name, self });
  const rows: DayChoice[] = [];
  if (door.number) {
    const mine = Number(own.number?.value?.number) || null;
    const picks = exampleNumberPicks(calendar.id, day), counts = exampleNumberCounts(calendar.id, day, mine), max = entryScoring(door, "number").max;
    const points = (pick: number) => Math.round(max * numberShare(counts, pick) / 100);
    if (mine) rows.push({ block: "number", person: person("Du", true), value: { number: mine }, points: points(mine) });
    picks.forEach((pick, index) => rows.push({ block: "number", person: person(EXAMPLE_NAMES[index]), value: { number: pick }, points: points(pick) }));
  }
  if (door.collect) {
    const values = collectValues(door.collect.boxes), mine = Number(own.collect?.value?.box) || null, scoring = entryScoring(door, "collect");
    const counts = exampleCollectCounts(calendar.id, day, mine, values);
    if (mine) rows.push({ block: "collect", person: person("Du", true), value: { box: mine }, points: collectPoints(scoring, counts, mine) });
    exampleCollectPicks(calendar.id, day, values).forEach((box, index) => rows.push({ block: "collect", person: person(EXAMPLE_NAMES[index]), value: { box }, points: collectPoints(scoring, counts, box) }));
  }
  if (door.either) {
    const mine = (own.either?.value?.choice ?? null) as "a" | "b" | null, counts = exampleEitherCounts(calendar.id, day, mine === "a" || mine === "b" ? mine : null), max = entryScoring(door, "either").max;
    if (mine === "a" || mine === "b") rows.push({ block: "either", person: person("Du", true), value: { choice: mine }, points: eitherPoints(max, counts, mine) });
    exampleEitherPicks(calendar.id, day).forEach((choice, index) => rows.push({ block: "either", person: person(EXAMPLE_NAMES[index]), value: { choice }, points: eitherPoints(max, counts, choice) }));
  }
  return rows;
}
/** Gårsdagens velg et tall, poengsamling og enten eller: hvem som valgte hva, og poengene. */
function DayChoices({ calendar, door, preview = false }: { calendar: AdventCalendar; door: Door; preview?: boolean }) {
  const { user } = useAccount();
  const [rows, setRows] = useState<DayChoice[] | null>(null);
  useEffect(() => {
    if (!user) { setRows([]); return; }
    let alive = true;
    void rpcForUser(user.id, "get_luke_day_choices", { p_calendar_id: calendar.id, p_day: door.day }).then(({ data, error }) => { if (alive) setRows(error ? [] : (data as DayChoice[] | null) ?? []); });
    return () => { alive = false; };
  }, [user?.id, calendar.id, door.day]);
  // Forhåndsvisning uten ekte svar: eksempeldeltakerne og ditt eget testsvar.
  const shownRows = rows && !rows.length && preview ? exampleChoices(calendar, door) : rows;
  if (!shownRows?.length) return null;
  const blocks = CHOICE_BLOCKS.filter((block) => door[block] && shownRows.some((row) => row.block === block));
  if (!blocks.length) return null;
  // Samme boks som i luka: alles valg som fordeling, ditt eget valg markert, grønt eller rødt etter hvordan det gikk.
  const given = choiceState(shownRows);
  return (
    <section className="day-choices" aria-label="Hva alle valgte">
      {blocks.map((block) => {
        const Block = block === "number" ? NumberBlock : block === "collect" ? CollectBlock : EitherBlock;
        return <Block key={block} door={door} calendar={calendar} readOnly result given={given} />;
      })}
    </section>
  );
}
/** Radene som en svartilstand for boksene: eget valg og poeng, og hvor mange som valgte hva. */
function choiceState(rows: DayChoice[]): EntryState {
  const state: EntryState = { entries: {}, numbers: {}, boxes: {}, either: {}, scores: {}, pickers: pickersFrom(rows) };
  for (const row of rows) {
    const block = row.block as (typeof CHOICE_BLOCKS)[number];
    const key = String(block === "number" ? row.value.number : block === "collect" ? row.value.box : row.value.choice);
    const counts = block === "number" ? state.numbers! : block === "collect" ? state.boxes! : state.either!;
    counts[key] = (counts[key] ?? 0) + 1;
    if (row.person.self) {
      state.entries[block] = { value: row.value as EntryInfo["value"], points: row.points };
      state.scores![block] = { points: row.points, done: true };
    }
  }
  return state;
}

/** Gårsdagens utfordring: topp 5 etter poengene avsenderen ga (plassering eller egne poeng), og deg selv under hvis du er lenger ned. Innholdet vises ikke. */
function ChallengeBoard({ door, people, day }: { door: Door; people: readonly Participant[]; day: number }) {
  const rows = people.map((person) => ({ person, score: (person.scores ?? []).find((score) => score.day === day && score.block === "challenge"), sent: (person.entries ?? []).some((entry) => entry.day === day && entry.block === "challenge") }))
    .filter((row) => row.sent || row.score?.done)
    .map((row) => ({ person: row.person, points: row.score?.points ?? 0 }));
  if (!rows.some((row) => row.points > 0)) return null;
  rows.sort((a, b) => b.points - a.points || a.person.name.localeCompare(b.person.name, "nb"));
  const rankOf = new Map<string, number>(); let last: number | null = null, rank = 0;
  rows.forEach((row, index) => { if (row.points !== last) rank = index + 1; last = row.points; rankOf.set(row.person.id, rank); });
  const shown = [...rows.slice(0, 5), ...rows.slice(5).filter((row) => row.person.self)];
  return (
    <section className="competition-block is-summary challenge-board-block" aria-label="Gårsdagens utfordring">
      {/* En konkurranse, så den står i samme boks som «Velg et tall» og de andre */}
      <div className="number-game quiz-leaderboard challenge-board">
      <header className="timed-quiz-header"><strong><Icon name="trophy" size={16} />Gårsdagens utfordring</strong></header>
      {door.challenge?.title && <p className="challenge-board-title">{door.challenge.title}</p>}
      <ol className="ranked-list" data-stagger-list>{shown.map((row, position) => {
        const place = rankOf.get(row.person.id) ?? 0;
        return (
          <li key={row.person.id} className={`${row.person.self ? "is-self" : ""}${position >= 5 ? " is-outside" : ""}${place <= 3 ? ` place-${place}` : ""}`}>
            <span className="leaderboard-rank">{place}</span>
            <AvatarFigure className="leaderboard-avatar" value={row.person.avatar} seed={row.person.name} />
            <span className="leaderboard-name"><span className="leaderboard-name-line"><span>{row.person.name}</span>{row.person.self && row.person.name !== "Du" && <small className="leaderboard-you">Du</small>}</span></span>
            <span className="leaderboard-score"><strong>+{row.points}<span> poeng</span></strong></span>
          </li>
        );
      })}</ol>
      </div>
    </section>
  );
}

/**
 * «Gårsdagens resultater»: vises første gang kalenderen åpnes på en ny dag (og hver gang eieren åpner forhåndsvisningen,
 * med eksempeldeltakere). Lagkampen, ledertavla og konkurransene som venter på alle (del eller stjel, velg et tall …)
 * avgjøres ofte først når dagen er over, så dette er de endelige resultatene fra i går.
 */
export function YesterdayResults({ calendar, people, day, preview = false, onClose }: { calendar: AdventCalendar; people: readonly Participant[]; day: number; preview?: boolean; onClose: () => void }) {
  const salt = calendar.id;
  const shown = preview ? exampleYesterdayPeople(calendar, salt, day) : people;
  const door = calendar.doors.find((item) => item.day === day);
  const serverTeams = useServerTeams(calendar, day, !preview && !!door?.teams);
  const teams = door?.teams ? (preview ? { ...localTeams(shown, salt, day, door.teams.count, door.teams.prizes), ended: true } : serverTeams) : null;
  // Bare de som gjorde noe i går er med på gårsdagens liste og utmerkelser.
  const played = shown.filter((person) => (person.scores ?? []).some((score) => score.day === day && score.done && score.block !== "teams"));
  const points = (person: Participant) => dayPoints(person, day);
  const ranked = played.slice().sort((a, b) => points(b) - points(a) || a.name.localeCompare(b.name, "nb"));
  const rankOf = new Map<string, number>(); let last: number | null = null, rank = 0;
  ranked.forEach((person, index) => { if (points(person) !== last) rank = index + 1; last = points(person); rankOf.set(person.id, rank); });
  const before = ranksThrough(shown, day - 1), after = ranksThrough(shown, day);
  const climbOf = (person: Participant) => (before.get(person.id) ?? 0) - (after.get(person.id) ?? 0);
  const most = extremes(played, points, true), least = extremes(played, points, false);
  const fastest = extremes(played, (person) => timesOn(person, day).length ? Math.min(...timesOn(person, day)) : null, false);
  const slowest = extremes(played, (person) => timesOn(person, day).length ? Math.max(...timesOn(person, day)) : null, true);
  const climbed = extremes(played, climbOf, true), fell = extremes(played, climbOf, false);
  const join = (all: string[]) => all.length > 1 ? `${all.slice(0, -1).join(", ")} og ${all[all.length - 1]}` : all.join("");
  const names = (list: Participant[]) => <><span className="name-full">{join(list.map((person) => person.name))}</span><span className="name-first">{join(list.map((person) => firstName(person.name, shown)))}</span></>;
  const [all, setAll] = useState(false);
  const top = all ? ranked : [...ranked.slice(0, 10), ...ranked.slice(10).filter((person) => person.self)];
  return (
    <Dialog title="Gårsdagens resultater" onClose={onClose} wide>
      <div className="calendar-overview competition-overview yesterday-overview">
        <h3 className="overview-date">Resultatene fra {dateHeading(calendar.year, day).toLowerCase()}</h3>
        {preview && <p className="competition-example-note">Eksempel med tenkte deltakere. Mottakerne ser dette første gang de åpner kalenderen hver dag, med resultatene fra dagen før.</p>}
        {door?.challenge && <ChallengeBoard door={door} people={shown} day={day} />}
        {door && <DayChoices calendar={calendar} door={door} preview={preview} />}
        {teams && teams.members.length > 0 && <TeamsBoard view={{ ...teams, ended: true }} people={shown} title="Lagkampen" result />}
        <section className="quiz-leaderboard" aria-label="Gårsdagens ledertavle">
          <h3 className="leaderboard-table-title">{all ? "Gårsdagens resultatliste" : "Gårsdagens topp 10"}</h3>
          {top.length ? <ol className="ranked-list" data-stagger-list>{top.map((person, position) => {
            const place = rankOf.get(person.id) ?? 0;
            return (
              <li key={person.id} className={`${person.self ? "is-self" : ""}${!all && position >= 10 ? " is-outside" : ""}${place <= 3 ? ` place-${place}` : ""}`}>
                <span className="leaderboard-rank">{place}</span>
                <AvatarFigure className="leaderboard-avatar" value={person.avatar} seed={person.name} />
                <span className="leaderboard-name"><span className="leaderboard-name-line"><span>{person.name}</span>{person.self && person.name !== "Du" && <small className="leaderboard-you">Du</small>}</span></span>
                <span className="leaderboard-score"><strong>{points(person)}<span> poeng</span></strong></span>
              </li>
            );
          })}</ol> : <p className="field-help">Ingen gjennomførte konkurransene i går.</p>}
          <ShowAll all={all} total={ranked.length} onChange={setAll} />
        </section>
        <section className="competition-awards-section yesterday-award-boxes" aria-label="Gårsdagens utmerkelser">
          <h3>Gårsdagens utmerkelser</h3>
          <div className="quiz-key-numbers competition-awards">
            <div><small>Mest poeng</small><strong><Icon name="trophy" size={19} />{most ? names(most.people) : "Ingen"}</strong><span className="award-detail">{most ? `${most.value} poeng` : ""}</span></div>
            <div><small>Minst poeng</small><strong><Icon name="thumbdown" size={19} />{least && most && least.value !== most.value ? names(least.people) : "Ingen"}</strong><span className="award-detail">{least && most && least.value !== most.value ? `${least.value} poeng` : ""}</span></div>
            <div><small>Raskeste tid</small><strong><Icon name="hourglass" size={19} />{fastest ? names(fastest.people) : "Ingen"}</strong><span className="award-detail">{fastest ? stopwatch(fastest.value) : ""}</span></div>
            <div><small>Tregeste tid</small><strong><Icon name="turtle" size={19} />{slowest && fastest && slowest.value !== fastest.value ? names(slowest.people) : "Ingen"}</strong><span className="award-detail">{slowest && fastest && slowest.value !== fastest.value ? stopwatch(slowest.value) : ""}</span></div>
            <div><small>Klatret flest plasser</small><strong><span className="award-arrow is-up"><Icon name="arrow" size={19} /></span>{climbed && climbed.value > 0 ? names(climbed.people) : "Ingen"}</strong><span className="award-detail">{climbed && climbed.value > 0 ? `${climbed.value} ${climbed.value === 1 ? "plass" : "plasser"} opp` : ""}</span></div>
            <div><small>Falt flest plasser</small><strong><span className="award-arrow is-down"><Icon name="arrow" size={19} /></span>{fell && fell.value < 0 ? names(fell.people) : "Ingen"}</strong><span className="award-detail">{fell && fell.value < 0 ? `${-fell.value} ${fell.value === -1 ? "plass" : "plasser"} ned` : ""}</span></div>
          </div>
        </section>
      </div>
    </Dialog>
  );
}
