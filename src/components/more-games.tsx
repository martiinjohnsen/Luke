"use client";
/* Koble gavene, Gavestabling, Nissesleden, Høyere eller lavere og Terningkast (9. des. 2026). */
import { useEffect, useMemo, useRef, useState } from "react";
import type { AdventCalendar, Door } from "@/lib/model";
import { GAMBLE_ROUNDS, gamblePoints } from "@/lib/model";
import {
  CONNECT_COLORS, SLEIGH_SIZE, SLEIGH_SIZES, STACK_EMPTY, cardLabel, cardRank, cardRed, cardSuit, CARD_SUITS, connectPuzzle, connectSolved, diceGroup, diceOptionLabel, diceOptions,
  seedOf, sleighSpeed, stackCanMove, stackHeight, stackPuzzle, stackSolved, type Stacks,
} from "@/lib/more-games";
import { useDemo } from "./demo-context";
import { AvatarArt } from "./avatar";
import type { Avatar } from "@/lib/avatar";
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
export function GiftShape({ x, y, size = 1, color, ribbon = "#fbf3df", bow = true }: { x: number; y: number; size?: number; color: string; ribbon?: string; bow?: boolean }) {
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
  const tapped = useRef<{ color: number; moved: boolean } | null>(null);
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
  // Siste strek vises koblet helt fram til gaven en liten stund før resultatet (tiden regnes fra da brettet ble løst).
  useEffect(() => { if (solved && game.running && !finished.current) { finished.current = true; drawing.current = null; const at = Date.now(); void wait(550).then(() => game.finish({}, 0, undefined, at)); } }, [solved, game.running]);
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
    if (!game.running || finished.current) return;
    event.preventDefault();
    const cell = cellAt(event);
    if (cell === null) return;
    const list = pathsRef.current.map((path) => [...path]);
    const end = endAt.get(cell), mine = owner.get(cell);
    if (end !== undefined) { list[end] = [cell]; drawing.current = end; }
    else if (mine !== undefined) { const path = list[mine]; list[mine] = path.slice(0, path.indexOf(cell) + 1); drawing.current = mine; tapped.current = { color: mine, moved: false }; }
    else return;
    if (end !== undefined) tapped.current = null;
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
      if (tapped.current) tapped.current.moved = true;
      last = list[color][list[color].length - 1];
      if (last !== next) break;
    }
    if (changed) setPaths(list);
  }
  // Trykk (uten å dra) på en strek: hele streken forsvinner.
  const up = () => {
    const tap = tapped.current;
    tapped.current = null; drawing.current = null;
    if (tap && !tap.moved && game.running && !finished.current) setPaths((list) => list.map((path, index) => (index === tap.color ? [] : path)));
  };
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
            <p className="field-help puzzle-hint">Dra fra en gave til gaven med samme farge. Trykk på en strek for å fjerne den.</p>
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
  /** Ferdig stabel (full og én farge): godkjent og låst, gavene kan ikke flyttes derfra lenger. */
  const isDone = (stack: number[]) => stack.length === height && stack.every((id) => colorOf(id) === colorOf(stack[0]));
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
  useEffect(() => { if (solved && game.running && !finished.current) { finished.current = true; setPicked(null); const at = Date.now(); void wait(450).then(() => game.finish({}, 0, undefined, at)); } }, [solved, game.running]);
  useGameTouch(game.running, board);
  // Flytting: trekket gjelder med en gang (man kan dra neste gave straks); gaven glir opp over den nye stabelen og senkes
  // ned for seg selv (10. des. 2026; før måtte animasjonen bli ferdig før neste trekk).
  const [flying, setFlying] = useState<ReadonlySet<number>>(new Set());
  const [drag, setDrag] = useState<{ id: number; from: number; x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const columnAt = (clientX: number) => {
    const rect = board.current?.getBoundingClientRect();
    if (!rect) return -1;
    return Math.max(0, Math.min(columns - 1, Math.floor(((clientX - rect.left) / rect.width) * columns)));
  };
  function move(from: number, to: number, alreadyOver = false) {
    const id = stacks[from][stacks[from].length - 1];
    setPicked(null);
    setStacks((list) => { const next = list.map((stack) => [...stack]); next[to].push(next[from].pop()!); return next; });
    setMoves((value) => value + 1);
    setFlying((set) => new Set(set).add(id));
    void wait(alreadyOver ? 120 : 260).then(() => setFlying((set) => { const next = new Set(set); next.delete(id); return next; }));
  }
  // Hvorfor et trekk ikke er lov vises en liten stund der hjelpeteksten står (samme plass, så ingenting hopper).
  const [why, setWhy] = useState<string | null>(null);
  const whyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function refuse(column: number, to?: number) {
    // Ikke lov: gaven rister litt og legger seg tilbake.
    setShake(column); setTimeout(() => setShake(null), 380);
    const message = isDone(stacks[column]) ? "Den stabelen er ferdig og låst."
      : to !== undefined && stacks[to].length >= height ? "Den stabelen er full." : null;
    clearTimeout(whyTimer.current);
    setWhy(message);
    whyTimer.current = setTimeout(() => setWhy(null), 2200);
  }
  function tap(column: number) {
    if (!game.running) return;
    if (picked === null) { if (isDone(stacks[column])) refuse(column); else if (stacks[column].length) setPicked(column); return; }
    if (picked === column) { setPicked(null); return; }
    if (stackCanMove(asColors(stacks), picked, column, height)) { move(picked, column); return; }
    refuse(picked, column);
    setPicked(stacks[column].length && !isDone(stacks[column]) ? column : null);
  }
  function pointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!game.running || (event.pointerType === "mouse" && event.button !== 0)) return;
    const column = columnAt(event.clientX);
    if (column < 0) return;
    event.preventDefault();
    try { board.current?.setPointerCapture(event.pointerId); } catch {}
    const id = isDone(stacks[column]) ? undefined : stacks[column][stacks[column].length - 1];
    setDrag(id === undefined ? { id: -1, from: column, x: event.clientX, y: event.clientY, ox: event.clientX, oy: event.clientY, moved: false }
      : { id, from: column, x: event.clientX, y: event.clientY, ox: event.clientX, oy: event.clientY, moved: false });
  }
  function pointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!drag || drag.id < 0) return;
    const moved = drag.moved || Math.hypot(event.clientX - drag.ox, event.clientY - drag.oy) > 8;
    setDrag({ ...drag, x: event.clientX, y: event.clientY, moved });
    if (moved && picked !== null) setPicked(null);
  }
  function pointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const current = drag;
    setDrag(null);
    if (!current) return;
    if (!current.moved) { tap(current.from); return; }
    const to = columnAt(event.clientX);
    if (to !== current.from && to >= 0 && stackCanMove(asColors(stacks), current.from, to, height)) { move(current.from, to, true); return; }
    if (to !== current.from) refuse(current.from, to >= 0 ? to : undefined);
  }
  const used = game.done?.seconds ?? null;
  /** Brettet: stablene (som hyller med en fot) og gavene, plassert etter stabel og høyde. */
  const renderBoard = (layout: number[][], options: { lifted?: boolean; interactive: boolean; className?: string }) => {
    const spots = new Map<number, [number, number]>();
    layout.forEach((stack, column) => stack.forEach((id, level) => spots.set(id, [column, level])));
    const rect = options.interactive ? board.current?.getBoundingClientRect() : undefined;
    return (
      <div ref={options.interactive ? board : undefined} className={`stack-board${options.className ?? ""}${drag?.moved ? " is-dragging" : ""}`} style={{ "--columns": columns, "--height": height } as React.CSSProperties}
        {...(options.interactive ? { onPointerDown: pointerDown, onPointerMove: pointerMove, onPointerUp: pointerUp, onPointerCancel: () => setDrag(null) } : {})}>
        {Array.from({ length: columns }, (_, column) => (
          <button key={column} type="button" className={`stack-column${options.interactive && isDone(layout[column]) ? " is-done" : ""}${options.interactive && (picked === column || (drag?.moved && rect && columnAt(drag.x) === column && column !== drag.from)) ? " is-picked" : ""}`}
            style={{ "--column": column } as React.CSSProperties} tabIndex={options.interactive && game.running ? 0 : -1}
            disabled={!options.interactive || !game.running}
            // Musetrykk og fingre håndteres på brettet (pekerhendelser); her bare tastatur (Enter/mellomrom gir klikk uten detail).
            onClick={(event) => { if (event.detail === 0) tap(column); }} aria-label={`Stabel ${column + 1}${options.interactive && isDone(layout[column]) ? ", ferdig" : ""}`}>
            {options.interactive && isDone(layout[column]) && <span className="stack-done" aria-hidden="true"><Icon name="check" size={13} /></span>}
          </button>
        ))}
        {[...spots.entries()].sort((a, b) => a[0] - b[0]).map(([id, [column, level]]) => {
          const top = layout[column].length - 1 === level;
          const fly = options.interactive && flying.has(id);
          const dragged = options.interactive && drag?.moved && drag.id === id;
          const lift = fly || dragged || (options.interactive && picked === column && top) || options.lifted;
          const shownColumn = column;
          const style: Record<string, string | number> = { "--column": shownColumn, "--level": lift && options.interactive ? height + 0.25 : level, "--delay": `${(id * 53) % 320}ms` };
          if (dragged && rect) style.transform = `translate(${drag!.x - drag!.ox}px, ${drag!.y - drag!.oy}px)`;
          return (
            <span key={id} className={`stack-gift${lift && !options.interactive ? " is-lifted" : ""}${dragged ? " is-dragged" : ""}${shake === column && top ? " is-shaking" : ""}`}
              style={style as React.CSSProperties} aria-hidden="true">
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
          <p className="field-help puzzle-hint">Dra den øverste gaven til en annen stabel – eller trykk på stabelen og så der den skal.</p>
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
            <p className={`field-help puzzle-hint${why ? " stack-why" : ""}`} role={why ? "status" : undefined}>{why ?? "Dra den øverste gaven til en annen stabel – eller trykk på stabelen og så der den skal."}</p>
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
type SleighState = { body: Point[]; previous: Point[]; dir: Direction; queue: Direction[]; food: Point; count: number; since: number; crashed: number | null; colors: number[]; ate: boolean; foodColor: number };
const SLEIGH_GIFTS = ["#c0505a", "#3f7f60", "#5b7fb0", "#8a63a3", "#d98a3d", "#d9b04f"];
function freeCell(body: Point[], size: number): Point {
  const taken = new Set(body.map((point) => point.y * size + point.x));
  const free = Array.from({ length: size * size }, (_, cell) => cell).filter((cell) => !taken.has(cell));
  const cell = free[Math.floor(Math.random() * free.length)] ?? 0;
  return { x: cell % size, y: Math.floor(cell / size) };
}
function freshSleigh(size: number): SleighState {
  const middle = Math.floor(size / 2);
  const body = [{ x: middle - 2, y: middle }];
  return { body, previous: body, dir: "right", queue: [], food: { x: middle + 2, y: middle }, count: 0, since: 0, crashed: null, colors: [], ate: false, foodColor: 0 };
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
  // Brettet avsenderen har valgt (13 × 13 som standard).
  const size = (SLEIGH_SIZES as readonly number[]).includes(Number(door.sleigh?.size)) ? Number(door.sleigh?.size) : SLEIGH_SIZE;
  const state = useRef<SleighState>(freshSleigh(size));
  const [over, setOver] = useState(false);
  const moveStart = useRef(performance.now());
  const sent = useRef(false);
  const board = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number; sx: number; sy: number; turned: boolean; t: number; inside: boolean } | null>(null);
  const playing = game.startedAt !== null && !game.done && !readOnly && !over;
  useEffect(() => {
    state.current = freshSleigh(size); setOver(false);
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
    if (dir === last || dir === OPPOSITE[last] || s.queue.length >= 3) return;
    // Svingen tas med en gang hvis sleden nettopp har begynt på ruta (ellers kom den først på neste rute og føltes sen):
    // steget gjøres om i den nye retningen.
    const interval = 1 / sleighSpeed(s.count);
    const old = s.previous, head = old[0];
    const came = old.length > 1 ? { x: old[0].x - old[1].x, y: old[0].y - old[1].y } : null;
    const back = came && STEP[dir].x === -came.x && STEP[dir].y === -came.y;
    if (!s.queue.length && !s.ate && s.crashed === null && s.since < interval * 0.5 && !back && performance.now() >= moveStart.current) {
      const next = { x: head.x + STEP[dir].x, y: head.y + STEP[dir].y }, rest = old.slice(0, -1);
      const blocked = next.x < 0 || next.y < 0 || next.x >= size || next.y >= size || rest.some((p) => p.x === next.x && p.y === next.y);
      if (!blocked && !(next.x === s.food.x && next.y === s.food.y)) { s.body = [next, ...rest]; s.dir = dir; return; }
    }
    s.queue.push(dir);
  }
  /**
   * Sveip: bare bevegelsen på tvers av kjøreretningen betyr noe (samme vei gjør ingenting, rett tilbake går ikke).
   * Kjører sleden bortover, er et sveip med litt opp eller ned en sving opp eller ned – også når det er raskt og skrått.
   * Retningen måles mot siste sving som venter, så flere raske sveip etter hverandre blir med.
   */
  function steer(x: number, y: number) {
    const origin = swipe.current;
    if (!origin) return;
    const s = state.current;
    const heading = s.queue[s.queue.length - 1] ?? s.dir;
    const across = heading === "left" || heading === "right" ? y - origin.y : x - origin.x;
    const along = heading === "left" || heading === "right" ? x - origin.x : y - origin.y;
    // Første sving i et sveip er romslig (skrå sveip teller). Etter en sving fortsetter tommelen gjerne i en liten bue:
    // en ny sving i samme sveip krever derfor en tydelig bevegelse på tvers, som er mye større enn bevegelsen langs.
    const first = !origin.turned;
    if (Math.abs(across) >= (first ? 14 : 30) && Math.abs(across) >= Math.abs(along) * (first ? 0.5 : 1.5)) {
      turn(heading === "left" || heading === "right" ? (across > 0 ? "down" : "up") : (across > 0 ? "right" : "left"));
      swipe.current = { ...origin, x, y, turned: true };
    } else if (Math.abs(along) > 40) swipe.current = { ...origin, x, y }; // bare langs kjøreretningen: start målingen på nytt
  }
  /** Trykk uten å dra: sving mot den siden av sleden man trykket på (sikring om et sveip ikke blir registrert). */
  function tapSteer(x: number, y: number) {
    const origin = swipe.current, element = board.current;
    // Bare et ekte, raskt trykk på selve brettet. Et kort sveip (eller et trykk under brettet) skal aldri svinge sleden
    // mot fingerens side – det ga svinger i feil retning.
    if (!origin || origin.turned || !origin.inside || !element || performance.now() - origin.t > 300 || Math.hypot(x - origin.sx, y - origin.sy) > 8) return;
    const s = state.current, box = element.getBoundingClientRect(), cell = box.width / size;
    const head = s.body[0], hx = box.left + (head.x + .5) * cell, hy = box.top + (head.y + .5) * cell;
    const heading = s.queue[s.queue.length - 1] ?? s.dir;
    if (heading === "left" || heading === "right") { if (Math.abs(y - hy) > cell * .4) turn(y > hy ? "down" : "up"); }
    else if (Math.abs(x - hx) > cell * .4) turn(x > hx ? "right" : "left");
  }
  /** Forhåndsvisningen styrer selv: mot gaven, men aldri i veggen eller gavene. */
  function autopilot(s: SleighState) {
    const head = s.body[0];
    const safe = (dir: Direction) => {
      const next = { x: head.x + STEP[dir].x, y: head.y + STEP[dir].y };
      return next.x >= 0 && next.y >= 0 && next.x < size && next.y < size && !s.body.slice(0, -1).some((p) => p.x === next.x && p.y === next.y);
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
    if (demo) { setTimeout(() => { state.current = freshSleigh(size); moveStart.current = performance.now() + 600; setOver(false); }, 1600); return; }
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
      if (next.x < 0 || next.y < 0 || next.x >= size || next.y >= size || rest.some((p) => p.x === next.x && p.y === next.y)) { crash(); break; }
      s.previous = eats ? [...s.body, s.body[s.body.length - 1]] : s.body;
      s.body = [next, ...rest];
      s.ate = eats;
      if (eats) {
        // Gaven som henger seg på har samme farge som gaven som ble plukket opp.
        s.count += 1; s.colors.push(s.foodColor); s.foodColor = Math.floor(Math.random() * SLEIGH_GIFTS.length);
        s.food = freeCell(s.body, size);
        if (!demo) game.saveProgress({ moves: s.count });
      }
    }
  });
  useGameTouch(playing, board);
  // Hele skjermen styrer mens sleden kjører (ikke bare brettet): på mobil sveiper tommelen ofte nedenfor brettet,
  // og det ble ikke registrert. Siden ruller ikke imens. Pekeren følges på vinduet, så ingenting går tapt.
  useEffect(() => {
    if (!playing || demo) return;
    let id: number | null = null;
    const down = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if ((event.target as Element | null)?.closest?.("button, a, input, textarea, select")) return;
      id = event.pointerId;
      const inside = !!board.current?.contains(event.target as Node);
      swipe.current = { x: event.clientX, y: event.clientY, sx: event.clientX, sy: event.clientY, turned: false, t: performance.now(), inside };
    };
    const move = (event: PointerEvent) => { if (event.pointerId === id) steer(event.clientX, event.clientY); };
    const up = (event: PointerEvent) => { if (event.pointerId !== id) return; steer(event.clientX, event.clientY); tapSteer(event.clientX, event.clientY); swipe.current = null; id = null; };
    const cancel = (event: PointerEvent) => { if (event.pointerId === id) { swipe.current = null; id = null; } };
    const still = (event: TouchEvent) => { if (event.cancelable) event.preventDefault(); };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
    document.addEventListener("touchmove", still, { passive: false });
    // Ingen panorering i nettleseren mens man spiller: ellers kan den avbryte sveipet (pointercancel) utenfor brettet.
    const root = document.documentElement, before = root.style.touchAction;
    root.style.touchAction = "none";
    return () => {
      window.removeEventListener("pointerdown", down, true); window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true); window.removeEventListener("pointercancel", cancel, true);
      document.removeEventListener("touchmove", still);
      root.style.touchAction = before;
    };
  }, [playing, demo]);
  useEffect(() => {
    if (!playing || demo) return;
    const keys: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
    const handle = (event: KeyboardEvent) => { const dir = keys[event.key]; if (dir) { event.preventDefault(); turn(dir); } };
    // Fanges før andre (luka ruller ellers med piltastene, og en knapp med fokus kunne ta dem).
    window.addEventListener("keydown", handle, true);
    return () => window.removeEventListener("keydown", handle, true);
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
            >
            <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
              {Array.from({ length: size * size }, (_, cell) => (cell % size + Math.floor(cell / size)) % 2 === 0 &&
                <rect key={cell} className="sleigh-tile" x={cell % size} y={Math.floor(cell / size)} width={1} height={1} />)}
              <text className="sleigh-count" x={size / 2} y={2.2 * size / 13} style={{ fontSize: 2.2 * size / 13 }} textAnchor="middle">{s.count}</text>
              <g transform={`translate(${s.food.x + 0.5} ${s.food.y + 0.5}) scale(${pulse}) translate(-0.5 -0.5)`}><GiftShape x={0} y={0} color={SLEIGH_GIFTS[s.foodColor]} ribbon="#f3d27a" /></g>
              {s.body.slice(1).map((_, i) => {
                // Gavene ser ut som gaven man plukket opp, og står samme vei som sleden der de kjører (mot høyre = rett opp).
                const p = at(i + 1), to = s.body[i], from = s.body[i + 1];
                const dir: Direction = to.x > from.x ? "right" : to.x < from.x ? "left" : to.y > from.y ? "down" : "up";
                const turnTo = dir === "left" || dir === "right" ? 0 : ANGLE[dir];
                return <g key={i} transform={`translate(${p.x + 0.5} ${p.y + 0.5}) rotate(${turnTo}) translate(-0.5 -0.5)`}><GiftShape x={0.04} y={0.02} size={0.92} color={SLEIGH_GIFTS[s.colors[i] ?? 0]} ribbon="#f3d27a" /></g>;
              })}
              {(() => {
                const p = at(0);
                return <g transform={`translate(${p.x + 0.5 + shakeX} ${p.y + 0.5}) rotate(${ANGLE[s.dir]}) ${s.dir === "left" ? "scale(1 -1)" : ""} translate(-0.5 -0.5)`}><Sleigh /></g>;
              })()}
            </svg>
            {s.count === 0 && playing && !waiting && <p className="tower-hint">Dra eller trykk for å styre sleden</p>}
            {s.crashed !== null && <p className="sleigh-crash">Krasj!</p>}
            {waiting && <GameCountdown value={Math.ceil((moveStart.current - now) / 1000)} />}
            {/* Under nedtellingen: fingeren viser at man drar i en retning for å styre sleden. */}
            {waiting && <span className="sleigh-swipe-hint" aria-hidden="true"><span className="sleigh-swipe-finger"><Icon name="tap" size={30} /></span><small>Dra for å styre</small></span>}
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
/* Kalles som funksjoner (ikke <Komponent />): da er boksen (Section) den samme før, under og etter spillet,
 * så rammen kan vokse ved start og krympe til poengene («pop») ved slutt. */
function gambleSummary({ block, door, calendar, readOnly, gamble }: { block: "higher" | "dice"; door: Door; calendar: AdventCalendar; readOnly: boolean; gamble: ReturnType<typeof useGamble> }) {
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
function gambleStart({ block, gamble, text }: { block: "higher" | "dice"; gamble: ReturnType<typeof useGamble>; text: string }) {
  return (
    <Section block={block} title={block === "higher" ? "Høyere eller lavere" : "Terningkast"} badge={{ ...gamble.scoring, minus: 0 }}>
      <div className="timed-quiz timed-quiz-start">
        <button type="button" className="timed-quiz-tap" disabled={gamble.busy} onClick={async () => {
          if (!(await confirmStart())) return;
          try { const { apply } = await gamble.act("start"); apply(); } catch {}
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
/** Bildekortene med plagg som passer figuren: knekt = alv (grønn alvelue og bjelle), dame = nissemor (rødt skjerf), konge = julenissen (nisselue). */
const FACE_RED = "#c43a3a";
const FACE_AVATARS: Record<number, { avatar: Avatar; tint?: string }> = {
  11: { avatar: { character: "elf", sweater: "knit", color: "forest", scarf: "bell", glasses: "none", hat: "santa" } },
  12: { avatar: { character: "mrs_claus", sweater: "cardigan", color: "berry", scarf: "classic", glasses: "round", hat: "none" }, tint: FACE_RED },
  13: { avatar: { character: "santa", sweater: "knit", color: "berry", scarf: "none", glasses: "none", hat: "santa" }, tint: FACE_RED },
};
/**
 * Tallkortene har like mange symboler på midten som tallet, i samme mønster som en ekte kortstokk (x: 0 venstre, ½ midt,
 * 1 høyre; y: 0 øverst, 1 nederst). Symbolene i nedre halvdel står på hodet, som på ekte kort.
 */
const CARD_PIPS: Record<number, [number, number][]> = {
  2: [[.5, 0], [.5, 1]],
  3: [[.5, 0], [.5, .5], [.5, 1]],
  4: [[0, 0], [1, 0], [0, 1], [1, 1]],
  5: [[0, 0], [1, 0], [.5, .5], [0, 1], [1, 1]],
  6: [[0, 0], [1, 0], [0, .5], [1, .5], [0, 1], [1, 1]],
  7: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [0, 1], [1, 1]],
  8: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [.5, .75], [0, 1], [1, 1]],
  9: [[0, 0], [1, 0], [0, 1 / 3], [1, 1 / 3], [.5, .5], [0, 2 / 3], [1, 2 / 3], [0, 1], [1, 1]],
  10: [[0, 0], [1, 0], [.5, 1 / 6], [0, 1 / 3], [1, 1 / 3], [0, 2 / 3], [1, 2 / 3], [.5, 5 / 6], [0, 1], [1, 1]],
};
export function PlayingCard({ card }: { card: number }) {
  const suit = CARD_SUITS[cardSuit(card)], label = cardLabel(card), rank = cardRank(card), face = FACE_AVATARS[rank];
  return (
    <span className={`playing-card${cardRed(card) ? " is-red" : ""}${face ? " is-face" : ""}`} aria-label={`${label} ${["spar", "hjerter", "ruter", "kløver"][cardSuit(card)]}`}>
      <span className="playing-card-corner"><b>{label}</b><i>{suit}</i></span>
      {face ? <span className="playing-card-face" aria-hidden="true"><svg className="avatar-figure" viewBox="0 0 180 180"><AvatarArt value={face.avatar} tint={face.tint} /></svg></span>
        : CARD_PIPS[rank] ? <span className="playing-card-pips" aria-hidden="true">{CARD_PIPS[rank].map(([x, y], index) =>
          <i key={index} className={y > .5 ? "is-down" : undefined} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>{suit}</i>)}</span>
        : <span className="playing-card-suit" aria-hidden="true">{suit}</span>}
      <span className="playing-card-corner is-bottom" aria-hidden="true"><b>{label}</b><i>{suit}</i></span>
    </span>
  );
}
export function CardBack() {
  return <span className="luck-card-back playing-card-back" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.8Z" /></svg></span>;
}
export function HigherBlock({ door, calendar, readOnly = false, given }: Props) {
  const gamble = useGamble(calendar, door, "higher", readOnly, given);
  const { game, scoring, entry } = gamble;
  const total = gambleRounds(door, "higher");
  // Trekket kort: flyr fra bunken og snus, så vises svaret, og først da tas resultatet i bruk.
  const [draw, setDraw] = useState<{ card: number; win: boolean; stage: "lift" | "fly" | "flip" | "shown" } | null>(null);
  // Startboksen byttes ut med spillet; derfor midtstilles spillet herfra når det starter (ikke fra startknappen).
  const centerRef = useCenterOnStart(game?.status === "playing");
  if (entry || readOnly) return gambleSummary({ block: "higher", door, calendar, readOnly, gamble });
  // Ferdig, men resultatet er ikke kommet ennå: spillet står (uten knapper) til poengene vises, så rammen kan krympe dit.
  if (!gamble.loaded) return <Section block="higher" title="Høyere eller lavere" badge={{ ...scoring, minus: 0 }}><p className="field-help" role="status">Laster …</p></Section>;
  if (!game) return gambleStart({ block: "higher", gamble, text: "Blir neste kort høyere eller lavere? Ess er 1, og likt teller som feil. Gjetter du feil, taper du alt. Stikk av når du vil." });
  const round = game.round, current = gambleScore(door, "higher", scoring.max, round), gain = gambleScore(door, "higher", scoring.max, round + 1) - current;
  const shown = game.ball ?? 0;
  async function guess(pick: 0 | 1) {
    if (draw || gamble.busy) return;
    let result: GamblePick;
    try { result = await gamble.act("pick", pick); } catch { return; }
    const card = result.outcome?.at ?? 0, win = !!result.outcome?.win;
    // Kortet løftes fra bunken, dras over til det åpne kortet (med baksiden opp), og snus så dramatisk.
    setDraw({ card, win, stage: "lift" });
    await wait(30);
    setDraw({ card, win, stage: "fly" });
    await wait(620);
    setDraw({ card, win, stage: "flip" });
    await wait(700);
    setDraw({ card, win, stage: "shown" });
    await wait(win ? 900 : 1500);
    result.apply();
    setDraw(null);
  }
  const busy = !!draw || gamble.busy || game.status !== "playing";
  return (
    <Section block="higher" title="Høyere eller lavere" badge={{ ...scoring, minus: 0 }}>
      <div ref={centerRef} className="timed-quiz gamble is-running">
        <GambleHeader block="higher" round={Math.min(total, round + 1)} total={total} />
        {/* Poengstigen (som i Terningkast): poengene etter hver runde, ut fra avsenderens maks og antall runder. */}
        <ol className={`gamble-ladder${total > 6 ? " is-many" : ""}`} aria-label="Poeng etter hver runde">
          {Array.from({ length: total }, (_, index) => (
            <li key={index} className={index < round ? "is-passed" : index === round ? "is-next" : ""}>{gambleScore(door, "higher", scoring.max, index + 1)}</li>
          ))}
        </ol>
        <div className="higher-table">
          <div className="higher-deck" aria-label="Kortstokken">
            {/* Bunken: flere kort under hverandre (kantene synes), så det ser ut som en ekte kortstokk. */}
            {[5, 4, 3, 2, 1].map((depth) => <span key={depth} className="higher-deck-card is-depth" style={{ "--depth": depth } as React.CSSProperties}><CardBack /></span>)}
            <span className="higher-deck-card"><CardBack /></span>
            {draw && <span className={`higher-flyer is-${draw.stage}`}><span className="higher-flyer-inner"><CardBack /><PlayingCard card={draw.card} /></span></span>}
          </div>
          <div className="higher-pile" aria-live="polite">
            <PlayingCard card={shown} />
          </div>
        </div>
        <p className={`field-help gamble-hint higher-verdict${draw?.stage === "shown" ? (draw.win ? " is-right" : " is-wrong") : ""}`} role="status">
          {draw?.stage === "shown" ? (draw.win ? `Riktig! +${gain} poeng` : "Feil – du tapte alt") : draw?.stage === "flip" ? "Snur kortet …" : draw ? "Trekker et kort …" : "Blir neste kort høyere eller lavere?"}
        </p>
        <div className="gamble-panel">
          <p className="gamble-points"><small>Du har</small> {current} <small>poeng</small></p>
          <div className="gamble-actions">
            <button type="button" className="button secondary gamble-choice is-go higher-choice" disabled={busy} onClick={() => void guess(0)}><Icon name="arrow" size={16} style={{ transform: "rotate(90deg)" }} />Lavere</button>
            <button type="button" className="button secondary gamble-choice is-go higher-choice" disabled={busy} onClick={() => void guess(1)}><Icon name="arrow" size={16} style={{ transform: "rotate(-90deg)" }} />Høyere</button>
          </div>
          <StopButton gamble={gamble} round={round} current={current} busy={busy} />
        </div>
        {gamble.failure && <p className="form-error" role="alert">{gamble.failure}</p>}
      </div>
    </Section>
  );
}
/** «Stikk av» står der hele tiden, så boksen ikke vokser etter første runde; før første runde: «Du har 0 p». */
function StopButton({ gamble, round, current, busy }: { gamble: ReturnType<typeof useGamble>; round: number; current: number; busy: boolean }) {
  return (
    <button type="button" className="button secondary gamble-choice is-stop higher-stop" disabled={busy || round === 0}
      onClick={async () => { try { const { apply } = await gamble.act("stop"); apply(); } catch {} }}>
      {round === 0 ? <>Du har 0&nbsp;p</> : <>Stikk av med {current}&nbsp;p</>}
    </button>
  );
}

/* ---------------- Terningkast ---------------- */
/** Øynene på hver side (3 × 3-rutenett, 0–8). */
const PIPS: Record<number, number[]> = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** Rotasjonen som legger hver side opp (som en ekte terning: det er toppen som teller). Før ble resultatet vist forfra,
 *  men toppen synes også, og den viste 5 ved 1, 3, 4 og 6 – folk leste toppen og trodde terningen viste 5. */
const FACE_TURN: Record<number, [number, number]> = { 5: [0, 0], 2: [180, 0], 1: [90, 0], 6: [90, 180], 3: [90, -90], 4: [90, 90] };
function DieFace({ value, className }: { value: number; className?: string }) {
  return <span className={`die-face ${className ?? ""}`}>{Array.from({ length: 9 }, (_, i) => <span key={i} className={PIPS[value].includes(i) ? "is-pip" : ""} />)}</span>;
}
export function Die({ value, spins }: { value: number; spins: number }) {
  const [x, y] = FACE_TURN[value] ?? [0, 0];
  return (
    <span className="die-scene" aria-hidden="true">
      {/* Sett ovenfra (toppen, der resultatet ligger, er størst; to sider synes litt). Vippingen må ligge i selve terningen: et lag utenpå gjorde den flat. */}
      <span className="die-cube" style={{ transform: `rotateX(-55deg) rotateY(17deg) rotateX(${x + 360 * spins}deg) rotateY(${y + 360 * spins}deg)` }}>
        {/* Innvendige, firkantede sider litt innenfor de runde: fyller hjørnene, så de ikke er svarte (synes gjennom de runde hjørnene). */}
        {["is-front", "is-back", "is-right", "is-left", "is-top", "is-bottom"].map((side) => <span key={side} className={`die-inner ${side}`} />)}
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
  const centerRef = useCenterOnStart(game?.status === "playing");
  if (entry || readOnly) return gambleSummary({ block: "dice", door, calendar, readOnly, gamble });
  if (!gamble.loaded) return <Section block="dice" title="Terningkast" badge={{ ...scoring, minus: 0 }}><p className="field-help" role="status">Laster …</p></Section>;
  if (!game) return gambleStart({ block: "dice", gamble, text: "Velg det terningen IKKE skal lande på. Lander den der, taper du alt. Stikk av når du vil." });
  const round = game.round;
  const current = gamblePoints(scoring.max, round), next = gamblePoints(scoring.max, round + 1);
  async function throwDie(pick: number) {
    if (roll || gamble.busy) return;
    let result: GamblePick;
    try { result = await gamble.act("pick", pick); } catch { return; }
    const value = result.outcome?.at ?? 1, win = !!result.outcome?.win;
    setRoll({ pick, value, win, stage: "rolling" });
    setFace(value); setSpins((count) => count + 2);
    await wait(2100);
    setRoll({ pick, value, win, stage: "shown" });
    await wait(win ? 1000 : 1600);
    result.apply();
    setRoll(null);
  }
  const busy = !!roll || gamble.busy || game.status !== "playing";
  const options = diceOptions(round);
  return (
    <Section block="dice" title="Terningkast" badge={{ ...scoring, minus: 0 }}>
      <div ref={centerRef} className="timed-quiz gamble is-running">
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
          <StopButton gamble={gamble} round={round} current={current} busy={busy} />
        </div>
        {gamble.failure && <p className="form-error" role="alert">{gamble.failure}</p>}
      </div>
    </Section>
  );
}
