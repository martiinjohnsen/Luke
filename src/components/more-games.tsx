"use client";
/* Koble gavene, Gavestabling, Nissesleden, Høyere eller lavere og Terningkast (9. des. 2026). */
import { useEffect, useMemo, useRef, useState } from "react";
import type { AdventCalendar, Door } from "@/lib/model";
import { GAMBLE_ROUNDS, gamblePoints } from "@/lib/model";
import {
  CONNECT_COLORS, SLEIGH_SIZE, STACK_EMPTY, cardLabel, cardRed, cardSuit, CARD_SUITS, connectPuzzle, connectSolved, diceGroup, diceOptionLabel, diceOptions,
  seedOf, sleighSpeed, stackCanMove, stackHeight, stackPuzzle, stackSolved, type Stacks,
} from "@/lib/more-games";
import { useDemo } from "./demo-context";
import { Icon } from "./icons";
import { ScoreLine } from "./score-parts";
import { centerCompetition, confirmStart } from "@/lib/center-competition";
import { Result, notStarted, useFrame, useGameTouch } from "./arcade-games";
import {
  EntryNote, GAME_LEAD, GameCountdown, GameFailure, GameHeader, GameStart, GambleHeader, NotPlayed, Section, TimedOut, TimedOutMessage,
  entryScore, gambleRounds, gambleScore, gambleStartText, useCenterOnStart, useGamble, useTimedGame, type EntryState, type GamblePick,
} from "./competition-blocks";

type Props = { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** En gave sett forfra (boks, bånd og sløyfe) i en rute på 1 × 1. */
function GiftShape({ x, y, size = 1, color, ribbon = "#fbf3df", bow = true }: { x: number; y: number; size?: number; color: string; ribbon?: string; bow?: boolean }) {
  const s = size, pad = 0.14 * s, w = s - 2 * pad, top = y + pad + (bow ? 0.12 * s : 0), h = s - pad - (top - y);
  const cx = x + s / 2, band = 0.13 * s;
  return (
    <g>
      <rect x={x + pad} y={top} width={w} height={h} rx={0.08 * s} fill={color} />
      <rect x={x + pad} y={top} width={w} height={h * 0.3} rx={0.08 * s} fill="#000" opacity=".12" />
      <rect x={cx - band / 2} y={top} width={band} height={h} fill={ribbon} />
      {bow && <path d={`M${cx} ${top}c${-0.2 * s} ${-0.2 * s} ${-0.3 * s} ${-0.02 * s} ${-0.17 * s} ${0.02 * s}ZM${cx} ${top}c${0.2 * s} ${-0.2 * s} ${0.3 * s} ${-0.02 * s} ${0.17 * s} ${0.02 * s}Z`} fill={ribbon} stroke={ribbon} strokeWidth={0.04 * s} strokeLinejoin="round" />}
    </g>
  );
}

/* ---------------- Koble gavene ---------------- */
export function ConnectBlock({ door, calendar, readOnly = false, given }: Props) {
  const connect = door.connect!;
  const limit = connect.timeLimit, size = connect.size;
  const game = useTimedGame(calendar, door, "connect", limit, readOnly, given);
  const demoSeed = useDemo()?.seed;
  const centerRef = useCenterOnStart(game.running);
  // Samme brett for alle den dagen (forhåndsvisningen: nytt brett hver gang velgeren åpnes).
  const puzzle = useMemo(() => connectPuzzle(size, connect.pairs, demoSeed ?? seedOf(calendar.id, door.day, "connect", size, connect.pairs)), [size, connect.pairs, calendar.id, door.day, demoSeed]);
  const empty = () => puzzle.ends.map(() => [] as number[]);
  const [paths, setPaths] = useState<number[][]>(empty);
  const pathsRef = useRef(paths);
  pathsRef.current = paths;
  const drawing = useRef<number | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const finished = useRef(false);
  useEffect(() => {
    const saved = game.session?.paths;
    setPaths(saved && saved.length === puzzle.ends.length ? saved : empty());
    finished.current = false;
  }, [game.startedAt, puzzle]);
  useEffect(() => { if (game.running) game.saveProgress({ paths }); }, [JSON.stringify(paths)]);
  const endAt = useMemo(() => { const map = new Map<number, number>(); puzzle.ends.forEach(([a, b], color) => { map.set(a, color); map.set(b, color); }); return map; }, [puzzle]);
  const owner = new Map<number, number>();
  paths.forEach((path, color) => path.forEach((cell) => owner.set(cell, color)));
  const complete = (color: number, path: readonly number[]) => {
    const [a, b] = puzzle.ends[color];
    return path.length >= 2 && ((path[0] === a && path[path.length - 1] === b) || (path[0] === b && path[path.length - 1] === a));
  };
  const linked = puzzle.ends.filter((_, color) => complete(color, paths[color] ?? [])).length;
  const solved = connectSolved(puzzle, paths);
  useEffect(() => { if (solved && game.running && !finished.current) { finished.current = true; drawing.current = null; void game.finish(); } }, [solved, game.running]);
  useGameTouch(game.running, board);
  const cellAt = (event: React.PointerEvent) => {
    const rect = board.current?.getBoundingClientRect();
    if (!rect) return null;
    const col = Math.floor((event.clientX - rect.left) / rect.width * size), row = Math.floor((event.clientY - rect.top) / rect.height * size);
    return col < 0 || row < 0 || col >= size || row >= size ? null : row * size + col;
  };
  /** Ett steg videre med veien (eller tilbake langs den). Krysser den en annen vei, kuttes den andre. */
  function step(list: number[][], color: number, next: number): boolean {
    const path = list[color];
    const at = path.indexOf(next);
    if (at >= 0) { list[color] = path.slice(0, at + 1); return true; }
    if (complete(color, path)) return false;
    const end = endAt.get(next);
    if (end !== undefined && end !== color) return false;
    const last = path[path.length - 1];
    if (Math.abs(last - next) !== size && !(Math.abs(last - next) === 1 && Math.floor(last / size) === Math.floor(next / size))) return false;
    list.forEach((other, index) => {
      if (index === color) return;
      const cut = other.indexOf(next);
      if (cut >= 0) list[index] = other.slice(0, cut);
    });
    list[color] = [...path, next];
    return true;
  }
  function down(event: React.PointerEvent) {
    if (!game.running) return;
    event.preventDefault();
    const cell = cellAt(event);
    if (cell === null) return;
    const list = pathsRef.current.map((path) => [...path]);
    const end = endAt.get(cell), mine = owner.get(cell);
    if (end !== undefined) { list[end] = [cell]; drawing.current = end; }
    else if (mine !== undefined) { const path = list[mine]; list[mine] = path.slice(0, path.indexOf(cell) + 1); drawing.current = mine; }
    else return;
    try { board.current?.setPointerCapture?.(event.pointerId); } catch {}
    setPaths(list);
  }
  function move(event: React.PointerEvent) {
    const color = drawing.current;
    if (color === null || !game.running) return;
    const target = cellAt(event);
    if (target === null) return;
    const list = pathsRef.current.map((path) => [...path]);
    let last = list[color][list[color].length - 1], changed = false;
    // Raske bevegelser hopper over ruter: gå ett steg av gangen mot fingeren.
    for (let guard = 0; last !== target && guard < size * 2; guard++) {
      const dr = Math.floor(target / size) - Math.floor(last / size), dc = (target % size) - (last % size);
      const next = Math.abs(dr) >= Math.abs(dc) ? last + Math.sign(dr) * size : last + Math.sign(dc);
      if (!step(list, color, next)) break;
      changed = true;
      last = list[color][list[color].length - 1];
      if (last !== next) break;
    }
    if (changed) setPaths(list);
  }
  const up = () => { drawing.current = null; };
  const used = game.done?.seconds ?? null;
  if (!game.done && game.startedAt === null) {
    if (readOnly) return <Section readOnly block="connect" title="Koble gavene">{game.score?.failed ? <TimedOut block="connect" score={game.score} readOnly /> : <NotPlayed block="connect" />}</Section>;
    return <Section block="connect" title="Koble gavene" badge={game.scoring}><GameStart block="connect" limit={limit} scoring={game.scoring} onStart={() => game.start()} busy={game.busy} error={game.failure || game.error} /></Section>;
  }
  const center = (cell: number) => [(cell % size) + 0.5, Math.floor(cell / size) + 0.5];
  return (
    <Section readOnly={readOnly} block="connect" title="Koble gavene" badge={game.scoring}>
      <div ref={centerRef} className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <GameHeader block="connect" running={game.running} remaining={game.remaining} used={used} over={game.over} />
        {game.running && <progress className="timed-quiz-progress" max={limit} value={game.remaining} aria-hidden="true" />}
        {game.over ? <TimedOutMessage score={game.score} /> : game.done ? (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Fullført" : "Alle gavene er koblet!"}</p>
            <ScoreLine score={game.score} />
          </div>
        ) : (
          <>
            <p className="field-help puzzle-hint">Dra fra en gave til gaven med samme farge.</p>
            <div ref={board} className="connect-board" role="application" aria-label={`Brett med ${puzzle.ends.length} gavepar`}
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
              <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
                {Array.from({ length: size * size }, (_, cell) => {
                  const color = owner.get(cell);
                  return <rect key={cell} className="connect-cell" x={(cell % size) + 0.04} y={Math.floor(cell / size) + 0.04} width={0.92} height={0.92} rx={0.14}
                    style={color !== undefined ? { fill: CONNECT_COLORS[color], fillOpacity: complete(color, paths[color]) ? 0.26 : 0.16 } : undefined} />;
                })}
                {paths.map((path, color) => path.length > 1 && (
                  <polyline key={color} points={path.map((cell) => center(cell).join(",")).join(" ")} fill="none" stroke={CONNECT_COLORS[color]} strokeWidth={0.34} strokeLinecap="round" strokeLinejoin="round" />
                ))}
                {puzzle.ends.flatMap(([a, b], color) => [a, b].map((cell) => (
                  <GiftShape key={`${color}-${cell}`} x={cell % size + 0.06} y={Math.floor(cell / size) + 0.04} size={0.88} color={CONNECT_COLORS[color]} />
                )))}
              </svg>
            </div>
            <p className="field-help memory-status">{linked} av {puzzle.ends.length} koblet</p>
          </>
        )}
        <EntryNote note={door.connect} sender={calendar.sender} show={!readOnly && (!!game.done || game.over)} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Gavestabling ---------------- */
const STACK_COLORS = CONNECT_COLORS.slice(0, 6);
/** Gavene får faste nummer (farge × høyde + nr.), så de kan gli fra plass til plass. */
function withIds(stacks: Stacks, height: number): number[][] {
  const seen = new Map<number, number>();
  return stacks.map((stack) => stack.map((color) => { const k = seen.get(color) ?? 0; seen.set(color, k + 1); return color * height + k; }));
}
export function StackBlock({ door, calendar, readOnly = false, given }: Props) {
  const settings = door.stack!;
  const limit = settings.timeLimit, colors = settings.stacks, height = stackHeight(colors), columns = colors + STACK_EMPTY;
  const game = useTimedGame(calendar, door, "stack", limit, readOnly, given);
  const demo = useDemo();
  const introStarted = useRef(false);
  const centerRef = useCenterOnStart(game.running && !introStarted.current);
  const start = useMemo(() => withIds(stackPuzzle(colors, demo?.seed ?? seedOf(calendar.id, door.day, "stack", colors)), height), [colors, calendar.id, door.day, demo?.seed]);
  const sorted = useMemo(() => [...Array.from({ length: colors }, (_, color) => Array.from({ length: height }, (_, k) => color * height + k)), ...Array.from({ length: STACK_EMPTY }, () => [] as number[])], [colors, height]);
  const [stacks, setStacks] = useState<number[][]>(start);
  const [picked, setPicked] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const finished = useRef(false);
  // Start: gavene står sortert, løftes og bytter plass (animert), og først da startes tiden.
  const [intro, setIntro] = useState<"sorted" | "lift" | "mix" | "land" | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const colorOf = (id: number) => Math.floor(id / height);
  const asColors = (list: number[][]) => list.map((stack) => stack.map(colorOf));
  async function startShuffled() {
    introStarted.current = true;
    setIntro("sorted");
    requestAnimationFrame(() => requestAnimationFrame(() => centerCompetition(introRef.current)));
    const block = introRef.current?.closest(".competition-block") ?? null;
    await wait(650); setIntro("lift");
    await wait(380); setIntro("mix");
    await wait(1250); setIntro("land");
    await wait(420);
    await game.start();
    requestAnimationFrame(() => requestAnimationFrame(() => centerCompetition(block)));
  }
  useEffect(() => {
    const saved = game.session?.paths;
    setStacks(saved && saved.length === columns && saved.flat().length === colors * height ? saved : start);
    setMoves(game.session?.moves ?? 0); setPicked(null); finished.current = false;
    if (game.startedAt !== null) setIntro(null);
  }, [game.startedAt, start]);
  useEffect(() => { if (game.failure || game.error) { setIntro(null); introStarted.current = false; } }, [game.failure, game.error]);
  useEffect(() => { if (game.running) game.saveProgress({ paths: stacks, moves }); }, [JSON.stringify(stacks)]);
  const solved = stackSolved(asColors(stacks), height);
  useEffect(() => { if (solved && game.running && !finished.current) { finished.current = true; setPicked(null); void game.finish(); } }, [solved, game.running]);
  useGameTouch(game.running, board);
  function tap(column: number) {
    if (!game.running) return;
    if (picked === null) { if (stacks[column].length) setPicked(column); return; }
    if (picked === column) { setPicked(null); return; }
    if (stackCanMove(asColors(stacks), picked, column, height)) {
      setStacks((list) => { const next = list.map((stack) => [...stack]); next[column].push(next[picked].pop()!); return next; });
      setMoves((value) => value + 1);
      setPicked(null);
      return;
    }
    // Ikke lov: gaven rister litt, og en annen stabel kan velges i stedet.
    setShake(picked); setTimeout(() => setShake(null), 380);
    setPicked(stacks[column].length ? column : null);
  }
  const used = game.done?.seconds ?? null;
  /** Brettet: stablene (som hyller med en fot) og gavene, plassert etter stabel og høyde. */
  const renderBoard = (layout: number[][], options: { lifted?: boolean; interactive: boolean; className?: string }) => {
    const spots = new Map<number, [number, number]>();
    layout.forEach((stack, column) => stack.forEach((id, level) => spots.set(id, [column, level])));
    return (
      <div ref={options.interactive ? board : undefined} className={`stack-board${options.className ?? ""}`} style={{ "--columns": columns, "--height": height } as React.CSSProperties}>
        {Array.from({ length: columns }, (_, column) => (
          <button key={column} type="button" className={`stack-column${picked === column && options.interactive ? " is-picked" : ""}`} style={{ "--column": column } as React.CSSProperties}
            disabled={!options.interactive || !game.running} onClick={() => tap(column)} aria-label={`Stabel ${column + 1}`} />
        ))}
        {[...spots.entries()].sort((a, b) => a[0] - b[0]).map(([id, [column, level]]) => {
          const top = layout[column].length - 1 === level;
          const lift = (options.interactive && picked === column && top) || options.lifted;
          return (
            <span key={id} className={`stack-gift${lift ? " is-lifted" : ""}${shake === column && top ? " is-shaking" : ""}`}
              style={{ "--column": column, "--level": level, "--delay": `${(id * 53) % 320}ms` } as React.CSSProperties} aria-hidden="true">
              <svg viewBox="0 0 1 1"><GiftShape x={0} y={0} color={STACK_COLORS[colorOf(id)]} /></svg>
            </span>
          );
        })}
      </div>
    );
  };
  if (!game.done && game.startedAt === null) {
    if (readOnly) return <Section readOnly block="stack" title="Gavestabling">{game.score?.failed ? <TimedOut block="stack" score={game.score} readOnly /> : <NotPlayed block="stack" />}</Section>;
    if (intro) return (
      <Section block="stack" title="Gavestabling" badge={game.scoring}>
        <div ref={introRef} className="timed-quiz is-running">
          <GameHeader block="stack" running remaining={limit} used={null} over={false} />
          <progress className="timed-quiz-progress" max={limit} value={limit} aria-hidden="true" />
          <p className="field-help puzzle-hint">Trykk på en stabel, så på stabelen gaven skal til.</p>
          {renderBoard(intro === "sorted" || intro === "lift" ? sorted : start, { lifted: intro === "lift" || intro === "mix", interactive: false, className: ` is-intro is-${intro}` })}
          <p className="field-help memory-status">Gavene stokkes …</p>
        </div>
      </Section>
    );
    return <Section block="stack" title="Gavestabling" badge={game.scoring}><GameStart block="stack" limit={limit} scoring={game.scoring} onStart={startShuffled} centered busy={game.busy} error={game.failure || game.error} /></Section>;
  }
  return (
    <Section readOnly={readOnly} block="stack" title="Gavestabling" badge={game.scoring}>
      <div ref={centerRef} className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <GameHeader block="stack" running={game.running} remaining={game.remaining} used={used} over={game.over} />
        {game.running && <progress className="timed-quiz-progress" max={limit} value={game.remaining} aria-hidden="true" />}
        {game.over ? <TimedOutMessage score={game.score} /> : game.done ? (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Fullført" : "Alle stablene er sortert!"}</p>
            <ScoreLine score={game.score} />
          </div>
        ) : (
          <>
            <p className="field-help puzzle-hint">Trykk på en stabel, så på stabelen gaven skal til.</p>
            {renderBoard(stacks, { interactive: true })}
            <p className="field-help memory-status">{moves} {moves === 1 ? "trekk" : "trekk"}</p>
          </>
        )}
        <EntryNote note={door.stack} sender={calendar.sender} show={!readOnly && (!!game.done || game.over)} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Nissesleden ---------------- */
type Point = { x: number; y: number };
type Direction = "up" | "down" | "left" | "right";
const STEP: Record<Direction, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Direction, Direction> = { up: "down", down: "up", left: "right", right: "left" };
const ANGLE: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 };
type SleighState = { body: Point[]; previous: Point[]; dir: Direction; queue: Direction[]; food: Point; count: number; since: number; crashed: number | null; colors: number[] };
const SLEIGH_GIFTS = ["#c0505a", "#3f7f60", "#5b7fb0", "#8a63a3", "#d98a3d", "#d9b04f"];
function freeCell(body: Point[]): Point {
  const taken = new Set(body.map((point) => point.y * SLEIGH_SIZE + point.x));
  const free = Array.from({ length: SLEIGH_SIZE * SLEIGH_SIZE }, (_, cell) => cell).filter((cell) => !taken.has(cell));
  const cell = free[Math.floor(Math.random() * free.length)] ?? 0;
  return { x: cell % SLEIGH_SIZE, y: Math.floor(cell / SLEIGH_SIZE) };
}
function freshSleigh(): SleighState {
  const middle = Math.floor(SLEIGH_SIZE / 2);
  const body = [{ x: middle - 2, y: middle }];
  return { body, previous: body, dir: "right", queue: [], food: { x: middle + 2, y: middle }, count: 0, since: 0, crashed: null, colors: [] };
}
/** Sleden med nissen, tegnet mot høyre i en rute på 1 × 1 (snus etter retningen). */
function Sleigh() {
  return (
    <g>
      <path d="M.08.78h.66a.2.2 0 0 0 .2-.2" fill="none" stroke="#6b4a2b" strokeWidth=".06" strokeLinecap="round" />
      <path d="M.12.74.18.62M.62.74.58.62" stroke="#6b4a2b" strokeWidth=".05" />
      <path d="M.06.36h.12l.08.16h.44l.1-.22h.1v.18a.16.16 0 0 1-.16.16H.2a.12.12 0 0 1-.12-.12Z" fill="#c0392b" stroke="#8e2a20" strokeWidth=".02" />
      <path d="M.2.56h.56" stroke="#f3d27a" strokeWidth=".035" />
      <circle cx=".42" cy=".34" r=".14" fill="#c0392b" />
      <circle cx=".46" cy=".2" r=".085" fill="#f1c9a5" />
      <path d="M.37.2a.1.1 0 0 0 .18.03c0 .09-.05.14-.1.14S.37.29.37.2Z" fill="#fff" />
      <path d="M.38.16C.4.06.52.04.58.1L.66.14.56.17Z" fill="#c0392b" />
      <circle cx=".67" cy=".15" r=".035" fill="#fff" />
    </g>
  );
}
export function SleighBlock({ door, calendar, readOnly = false, given }: Props) {
  const game = useTimedGame(calendar, door, "sleigh", 86400, readOnly, given);
  const demo = !!useDemo();
  const state = useRef<SleighState>(freshSleigh());
  const [over, setOver] = useState(false);
  const moveStart = useRef(performance.now());
  const sent = useRef(false);
  const board = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const playing = game.startedAt !== null && !game.done && !readOnly && !over;
  useEffect(() => {
    state.current = freshSleigh(); setOver(false);
    moveStart.current = performance.now() + (demo ? 600 : Math.max(0, (game.startedAt ?? 0) - Date.now()) + GAME_LEAD * 1000);
  }, [game.startedAt]);
  // Lukket midt i spillet: gavene som var samlet, sendes inn.
  useEffect(() => {
    if (readOnly || game.done || game.startedAt === null || sent.current) return;
    const saved = game.session?.moves ?? 0;
    if (saved > 0 && state.current.count === 0) { sent.current = true; setOver(true); void game.finish({ count: saved }, 0, game.scoring.max); }
  }, [game.startedAt, game.session?.moves]);
  function turn(dir: Direction) {
    const s = state.current;
    const last = s.queue[s.queue.length - 1] ?? s.dir;
    if (dir === last || dir === OPPOSITE[last] || s.queue.length >= 2) return;
    s.queue.push(dir);
  }
  /** Forhåndsvisningen styrer selv: mot gaven, men aldri i veggen eller gavene. */
  function autopilot(s: SleighState) {
    const head = s.body[0];
    const safe = (dir: Direction) => {
      const next = { x: head.x + STEP[dir].x, y: head.y + STEP[dir].y };
      return next.x >= 0 && next.y >= 0 && next.x < SLEIGH_SIZE && next.y < SLEIGH_SIZE && !s.body.slice(0, -1).some((p) => p.x === next.x && p.y === next.y);
    };
    const options = (Object.keys(STEP) as Direction[]).filter((dir) => dir !== OPPOSITE[s.dir] && safe(dir));
    options.sort((a, b) => {
      const da = Math.abs(head.x + STEP[a].x - s.food.x) + Math.abs(head.y + STEP[a].y - s.food.y);
      const db = Math.abs(head.x + STEP[b].x - s.food.x) + Math.abs(head.y + STEP[b].y - s.food.y);
      return da - db;
    });
    if (options[0]) s.dir = options[0];
  }
  function crash() {
    const s = state.current;
    s.crashed = performance.now();
    setOver(true);
    if (demo) { setTimeout(() => { state.current = freshSleigh(); moveStart.current = performance.now() + 600; setOver(false); }, 1600); return; }
    sent.current = true;
    const count = s.count;
    setTimeout(() => void game.finish({ count }, 0, count > 0 ? game.scoring.max : 0), 1000);
  }
  useFrame(playing || (over && !game.done), (dt) => {
    const s = state.current;
    if (!playing || performance.now() < moveStart.current) return;
    s.since += dt;
    const interval = 1 / sleighSpeed(s.count);
    while (s.since >= interval && s.crashed === null) {
      s.since -= interval;
      if (demo) autopilot(s);
      else if (s.queue.length) s.dir = s.queue.shift()!;
      const head = s.body[0], next = { x: head.x + STEP[s.dir].x, y: head.y + STEP[s.dir].y };
      const eats = next.x === s.food.x && next.y === s.food.y;
      const rest = eats ? s.body : s.body.slice(0, -1);
      if (next.x < 0 || next.y < 0 || next.x >= SLEIGH_SIZE || next.y >= SLEIGH_SIZE || rest.some((p) => p.x === next.x && p.y === next.y)) { crash(); break; }
      s.previous = eats ? [...s.body, s.body[s.body.length - 1]] : s.body;
      s.body = [next, ...rest];
      if (eats) {
        s.count += 1; s.colors.push(Math.floor(Math.random() * SLEIGH_GIFTS.length));
        s.food = freeCell(s.body);
        if (!demo) game.saveProgress({ moves: s.count });
      }
    }
  });
  useGameTouch(playing, board);
  useEffect(() => {
    if (!playing || demo) return;
    const keys: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
    const handle = (event: KeyboardEvent) => { const dir = keys[event.key]; if (dir) { event.preventDefault(); turn(dir); } };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [playing, demo]);
  if (!game.done && game.startedAt === null) return notStarted("sleigh", game, 0, readOnly);
  const s = state.current;
  const result = game.done?.value.count ?? s.count;
  const finished = !!game.done;
  const now = performance.now();
  const waiting = playing && now < moveStart.current;
  const fraction = s.crashed !== null || waiting ? 1 : Math.min(1, s.since * sleighSpeed(s.count));
  const at = (index: number) => {
    const to = s.body[index], from = s.previous[index] ?? to;
    return { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction };
  };
  const shakeX = s.crashed !== null && now - s.crashed < 400 ? Math.sin((now - s.crashed) / 22) * 0.08 : 0;
  const pulse = 1 + Math.sin(now / 180) * 0.06;
  return (
    <Section readOnly={readOnly} block="sleigh" title="Nissesleden" badge={game.scoring}>
      <div className={`timed-quiz${playing ? " is-running" : ""}`}>
        <GameHeader block="sleigh" running={false} remaining={0} used={null} over={false} />
        {!finished && !readOnly && (
          <div ref={board} className={`sleigh-board${s.crashed !== null ? " is-crashed" : ""}`} role="application" aria-label="Styr sleden ved å dra i retningen du vil (eller med piltastene)"
            onPointerDown={(event) => { event.preventDefault(); swipe.current = { x: event.clientX, y: event.clientY }; try { board.current?.setPointerCapture?.(event.pointerId); } catch {} }}
            onPointerMove={(event) => {
              const origin = swipe.current;
              if (!origin) return;
              const dx = event.clientX - origin.x, dy = event.clientY - origin.y;
              if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
              turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
              swipe.current = { x: event.clientX, y: event.clientY };
            }}
            onPointerUp={() => { swipe.current = null; }} onPointerCancel={() => { swipe.current = null; }}>
            <svg viewBox={`0 0 ${SLEIGH_SIZE} ${SLEIGH_SIZE}`} aria-hidden="true">
              {Array.from({ length: SLEIGH_SIZE * SLEIGH_SIZE }, (_, cell) => (cell % SLEIGH_SIZE + Math.floor(cell / SLEIGH_SIZE)) % 2 === 0 &&
                <rect key={cell} className="sleigh-tile" x={cell % SLEIGH_SIZE} y={Math.floor(cell / SLEIGH_SIZE)} width={1} height={1} />)}
              <text className="sleigh-count" x={SLEIGH_SIZE / 2} y={2.2} textAnchor="middle">{s.count}</text>
              <g transform={`translate(${s.food.x + 0.5} ${s.food.y + 0.5}) scale(${pulse}) translate(-0.5 -0.5)`}><GiftShape x={0} y={0} color="#c0505a" ribbon="#f3d27a" /></g>
              {s.body.slice(1).map((_, i) => {
                const p = at(i + 1);
                return <GiftShape key={i} x={p.x + 0.04} y={p.y + 0.04} size={0.92} bow={false} color={SLEIGH_GIFTS[s.colors[i] ?? 0]} ribbon="#fbf3df" />;
              })}
              {(() => {
                const p = at(0);
                return <g transform={`translate(${p.x + 0.5 + shakeX} ${p.y + 0.5}) rotate(${ANGLE[s.dir]}) ${s.dir === "left" ? "scale(1 -1)" : ""} translate(-0.5 -0.5)`}><Sleigh /></g>;
              })()}
            </svg>
            {s.count === 0 && playing && !waiting && <p className="tower-hint">Dra for å styre sleden</p>}
            {s.crashed !== null && <p className="sleigh-crash">Krasj!</p>}
            {waiting && <GameCountdown value={Math.ceil((moveStart.current - now) / 1000)} />}
          </div>
        )}
        {(game.done || readOnly) && <Result text={`${readOnly ? "Samlet" : "Du samlet"} ${result} ${result === 1 ? "gave" : "gaver"}`} score={entryScore(game.state, "sleigh")} />}
        <EntryNote note={door.sleigh} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Felles for Høyere eller lavere og Terningkast ---------------- */
function GambleSummary({ block, door, calendar, readOnly, gamble }: { block: "higher" | "dice"; door: Door; calendar: AdventCalendar; readOnly: boolean; gamble: ReturnType<typeof useGamble> }) {
  const entry = gamble.entry, value = entry?.value, rounds = value?.rounds ?? 0, total = gambleRounds(door, block);
  const status = !entry ? null : value?.outcome === "lost" ? (readOnly ? "Tapte alt" : "Du tapte alt!")
    : value?.outcome === "won" ? `${readOnly ? "Klarte" : "Du klarte"} alle ${total} rundene${readOnly ? "" : "!"}`
    : rounds === 0 ? (readOnly ? "Stakk av med en gang" : "Du stakk av med en gang") : `${readOnly ? "Stakk" : "Du stakk"} av etter ${rounds} ${rounds === 1 ? "runde" : "runder"}`;
  return (
    <Section readOnly={readOnly} block={block} title={block === "higher" ? "Høyere eller lavere" : "Terningkast"} badge={{ ...gamble.scoring, minus: 0 }}>
      <div className="timed-quiz">
        <GambleHeader block={block} round={null} />
        {entry ? (
          <div className={`quiz-result-message ${value?.outcome === "lost" ? "is-wrong" : "is-right"}`} role="status">
            <p className="quiz-result-status">{status}</p>
            <ScoreLine score={gamble.score} />
          </div>
        ) : <p className="quiz-not-answered">Ikke spilt.</p>}
        <EntryNote note={door[block]} sender={calendar.sender} show={!readOnly && !!entry} />
      </div>
    </Section>
  );
}
function GambleStart({ block, gamble, text }: { block: "higher" | "dice"; gamble: ReturnType<typeof useGamble>; text: string }) {
  return (
    <Section block={block} title={block === "higher" ? "Høyere eller lavere" : "Terningkast"} badge={{ ...gamble.scoring, minus: 0 }}>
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

/* ---------------- Høyere eller lavere ---------------- */
export function PlayingCard({ card }: { card: number }) {
  const suit = CARD_SUITS[cardSuit(card)], label = cardLabel(card);
  return (
    <span className={`playing-card${cardRed(card) ? " is-red" : ""}`} aria-label={`${label} ${["spar", "hjerter", "ruter", "kløver"][cardSuit(card)]}`}>
      <span className="playing-card-corner"><b>{label}</b><i>{suit}</i></span>
      <span className="playing-card-suit" aria-hidden="true">{suit}</span>
      <span className="playing-card-corner is-bottom" aria-hidden="true"><b>{label}</b><i>{suit}</i></span>
    </span>
  );
}
function CardBack() {
  return <span className="luck-card-back playing-card-back" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.8Z" /></svg></span>;
}
export function HigherBlock({ door, calendar, readOnly = false, given }: Props) {
  const gamble = useGamble(calendar, door, "higher", readOnly, given);
  const { game, scoring, entry } = gamble;
  const total = gambleRounds(door, "higher");
  // Trekket kort: flyr fra bunken og snus, så vises svaret, og først da tas resultatet i bruk.
  const [draw, setDraw] = useState<{ card: number; win: boolean; stage: "fly" | "shown" } | null>(null);
  if (entry || readOnly) return <GambleSummary block="higher" door={door} calendar={calendar} readOnly={readOnly} gamble={gamble} />;
  if (!gamble.loaded || (game && game.status !== "playing" && !draw)) return <Section block="higher" title="Høyere eller lavere" badge={{ ...scoring, minus: 0 }}><p className="field-help" role="status">Laster …</p></Section>;
  if (!game) return <GambleStart block="higher" gamble={gamble} text={`Du starter med 0 poeng. Et kort snus, og du gjetter om neste kort er høyere eller lavere (ess er 1, likt teller som riktig). Hver riktig gjetning gir like mye, og ${total} riktige gir maks. Gjetter du feil, taper du alt. Stikk av med poengene når du vil.`} />;
  const round = game.round, current = gambleScore(door, "higher", scoring.max, round), gain = gambleScore(door, "higher", scoring.max, round + 1) - current;
  const shown = game.ball ?? 0;
  async function guess(pick: 0 | 1) {
    if (draw || gamble.busy) return;
    let result: GamblePick;
    try { result = await gamble.act("pick", pick); } catch { return; }
    const card = result.outcome?.at ?? 0, win = !!result.outcome?.win;
    setDraw({ card, win, stage: "fly" });
    await wait(650);
    setDraw({ card, win, stage: "shown" });
    await wait(win ? 900 : 1500);
    result.apply();
    setDraw(null);
  }
  const busy = !!draw || gamble.busy;
  return (
    <Section block="higher" title="Høyere eller lavere" badge={{ ...scoring, minus: 0 }}>
      <div className="timed-quiz gamble is-running">
        <GambleHeader block="higher" round={Math.min(total, round + 1)} total={total} />
        <div className="higher-table">
          <div className="higher-deck" aria-label="Kortstokken">
            <span className="higher-deck-card is-under" /><span className="higher-deck-card is-middle" />
            <span className="higher-deck-card"><CardBack /></span>
            {draw && <span className={`higher-flyer is-${draw.stage}`}><span className="higher-flyer-inner"><CardBack /><PlayingCard card={draw.card} /></span></span>}
          </div>
          <div className="higher-pile" aria-live="polite">
            <PlayingCard card={shown} />
          </div>
        </div>
        <p className={`field-help gamble-hint higher-verdict${draw?.stage === "shown" ? (draw.win ? " is-right" : " is-wrong") : ""}`} role="status">
          {draw?.stage === "shown" ? (draw.win ? `Riktig! +${gain} poeng` : "Feil – du tapte alt") : draw ? "Snur kortet …" : "Blir neste kort høyere eller lavere?"}
        </p>
        <div className="gamble-panel">
          <p className="gamble-points"><small>Du har</small> {current} <small>poeng</small></p>
          <div className="gamble-actions">
            <button type="button" className="button secondary gamble-choice is-go higher-choice" disabled={busy} onClick={() => void guess(0)}><Icon name="arrow" size={16} style={{ transform: "rotate(90deg)" }} />Lavere</button>
            <button type="button" className="button secondary gamble-choice is-go higher-choice" disabled={busy} onClick={() => void guess(1)}><Icon name="arrow" size={16} style={{ transform: "rotate(-90deg)" }} />Høyere</button>
          </div>
          {round > 0 && <button type="button" className="button secondary gamble-choice is-stop higher-stop" disabled={busy} onClick={async () => { try { const { apply } = await gamble.act("stop"); apply(); } catch {} }}>Stikk av med {current}&nbsp;p</button>}
        </div>
        {gamble.failure && <p className="form-error" role="alert">{gamble.failure}</p>}
      </div>
    </Section>
  );
}

/* ---------------- Terningkast ---------------- */
/** Øynene på hver side (3 × 3-rutenett, 0–8). */
const PIPS: Record<number, number[]> = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** Rotasjonen som viser hver side forfra. */
const FACE_TURN: Record<number, [number, number]> = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 2: [90, 0] };
function DieFace({ value, className }: { value: number; className?: string }) {
  return <span className={`die-face ${className ?? ""}`}>{Array.from({ length: 9 }, (_, i) => <span key={i} className={PIPS[value].includes(i) ? "is-pip" : ""} />)}</span>;
}
export function Die({ value, spins }: { value: number; spins: number }) {
  const [x, y] = FACE_TURN[value] ?? [0, 0];
  return (
    <span className="die-scene" aria-hidden="true">
      <span className="die-cube" style={{ transform: `rotateX(${x + 360 * spins}deg) rotateY(${y + 360 * spins}deg)` }}>
        <DieFace value={1} className="is-front" /><DieFace value={6} className="is-back" /><DieFace value={3} className="is-right" />
        <DieFace value={4} className="is-left" /><DieFace value={5} className="is-top" /><DieFace value={2} className="is-bottom" />
      </span>
    </span>
  );
}
export function DiceBlock({ door, calendar, readOnly = false, given }: Props) {
  const gamble = useGamble(calendar, door, "dice", readOnly, given);
  const { game, scoring, entry } = gamble;
  const [face, setFace] = useState(() => 1 + Math.floor(Math.random() * 6));
  const [spins, setSpins] = useState(0);
  const [roll, setRoll] = useState<{ pick: number; value: number; win: boolean; stage: "rolling" | "shown" } | null>(null);
  if (entry || readOnly) return <GambleSummary block="dice" door={door} calendar={calendar} readOnly={readOnly} gamble={gamble} />;
  if (!gamble.loaded || (game && game.status !== "playing" && !roll)) return <Section block="dice" title="Terningkast" badge={{ ...scoring, minus: 0 }}><p className="field-help" role="status">Laster …</p></Section>;
  if (!game) return <GambleStart block="dice" gamble={gamble} text="Du starter med 0 poeng. Velg det terningen IKKE skal lande på, og kast. Først velger du ett tall, så to tall, og til slutt halvparten. Klarer du det, øker poengene; lander den på det du valgte, taper du alt. Stikk av med gevinsten når du vil." />;
  const round = game.round;
  const current = gamblePoints(scoring.max, round), next = gamblePoints(scoring.max, round + 1);
  async function throwDie(pick: number) {
    if (roll || gamble.busy) return;
    let result: GamblePick;
    try { result = await gamble.act("pick", pick); } catch { return; }
    const value = result.outcome?.at ?? 1, win = !!result.outcome?.win;
    setRoll({ pick, value, win, stage: "rolling" });
    setFace(value); setSpins((count) => count + 2);
    await wait(1400);
    setRoll({ pick, value, win, stage: "shown" });
    await wait(win ? 1000 : 1600);
    result.apply();
    setRoll(null);
  }
  const busy = !!roll || gamble.busy;
  const options = diceOptions(round);
  return (
    <Section block="dice" title="Terningkast" badge={{ ...scoring, minus: 0 }}>
      <div className="timed-quiz gamble is-running">
        <GambleHeader block="dice" round={round + 1} />
        <ol className="gamble-ladder" aria-label="Poeng etter hver runde">
          {Array.from({ length: GAMBLE_ROUNDS }, (_, index) => (
            <li key={index} className={index < round ? "is-passed" : index === round ? "is-next" : ""}>{gamblePoints(scoring.max, index + 1)}</li>
          ))}
        </ol>
        <div className={`dice-table${roll?.stage === "rolling" ? " is-rolling" : ""}`}>
          {/* Hoppet startes på nytt ved hvert kast (to like animasjoner annenhver gang), uten at terningen tegnes på nytt (da ville den ikke trille). */}
          <span className={`die-bounce${spins ? ` is-${spins % 4 === 0 ? "a" : "b"}` : ""}`}><Die value={face} spins={spins} /></span>
          <span className={`die-shadow${spins ? ` is-${spins % 4 === 0 ? "a" : "b"}` : ""}`} />
        </div>
        <p className={`field-help gamble-hint higher-verdict${roll?.stage === "shown" ? (roll.win ? " is-right" : " is-wrong") : ""}`} role="status">
          {roll?.stage === "shown" ? (roll.win ? `Terningen viste ${roll.value}. +${next - current} poeng` : `Terningen viste ${roll.value} – du tapte alt`) : roll ? "Terningen triller …" : "Hva lander terningen IKKE på?"}
        </p>
        <div className="gamble-panel">
          <p className="gamble-points"><small>Du har</small> {current} <small>poeng</small></p>
          <div className={`dice-options is-${options.length}`}>
            {options.map((pick) => {
              const group = diceGroup(round, pick);
              const state = roll?.stage === "shown" && roll.pick === pick ? (roll.win ? " is-right" : " is-wrong") : roll?.pick === pick ? " is-picked" : "";
              return (
                <button key={pick} type="button" className={`button secondary gamble-choice is-go dice-option${state}`} disabled={busy} onClick={() => void throwDie(pick)} aria-label={`Ikke ${diceOptionLabel(round, pick)}`}>
                  <small>Ikke</small>
                  <span className="dice-option-faces">{group.map((value) => <DieFace key={value} value={value} className="is-mini" />)}</span>
                </button>
              );
            })}
          </div>
          {round > 0 && <button type="button" className="button secondary gamble-choice is-stop higher-stop" disabled={busy} onClick={async () => { try { const { apply } = await gamble.act("stop"); apply(); } catch {} }}>Stikk av med {current}&nbsp;p</button>}
        </div>
        {gamble.failure && <p className="form-error" role="alert">{gamble.failure}</p>}
      </div>
    </Section>
  );
}
