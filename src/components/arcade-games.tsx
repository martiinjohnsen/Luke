"use client";
/* Tårn, Slå nissen, Trykk, Rytme og Hemmelig bud. */
import { useEffect, useMemo, useRef, useState } from "react";
import type { AdventCalendar, Door, EntryBlock } from "@/lib/model";
import { RHYTHM_LIMITS, ringPossible, rhythmPossible } from "@/lib/model";
import { relativePoints } from "@/lib/scoring";
import { EXAMPLE_NAMES, exampleRandom } from "@/lib/examples";
import { authMessage, rpcForUser } from "@/lib/cloud/client";
import { askConfirm } from "@/lib/confirm";
import { Icon } from "./icons";
import { AvatarFigure } from "./avatar";
import type { Avatar } from "@/lib/avatar";
import { ScoreLine } from "./score-parts";
import { EntryNote, GameFailure, GameStart, Section, entryIcons, entryNames, entryScore, useEntries, useTimedGame, type EntryState, type GameBlock } from "./competition-blocks";

type Props = { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState };

/** Bildeoppdatering mens spillet går (requestAnimationFrame). */
function useFrame(running: boolean, step?: (dt: number) => void) {
  const [, setTick] = useState(0);
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!running) return;
    let frame = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      stepRef.current?.(dt);
      setTick((tick) => (tick + 1) % 1000000);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [running]);
}
function Header({ block, right }: { block: EntryBlock; right?: React.ReactNode }) {
  return <header className="timed-quiz-header"><strong><Icon name={entryIcons[block]} size={16} />{entryNames[block]}</strong>{right}</header>;
}
function Clock({ remaining }: { remaining: number }) {
  return <span className={`timed-quiz-clock${remaining <= 5 ? " is-urgent" : ""}`} role="timer" aria-live="off">{Math.ceil(remaining)} s</span>;
}
/** Starter spillet eller viser «Ikke spilt» i oversikten. */
function NotStarted({ block, game, limit, readOnly }: { block: GameBlock; game: ReturnType<typeof useTimedGame>; limit: number; readOnly: boolean }) {
  if (readOnly) return <Section readOnly block={block} title={entryNames[block]}><div className="timed-quiz timed-quiz-idle"><strong>{entryNames[block]}</strong><p>Ikke spilt.</p></div></Section>;
  return <Section block={block} title={entryNames[block]} badge={game.scoring}><GameStart block={block} limit={limit} scoring={game.scoring} onStart={() => game.start()} busy={game.busy} error={game.failure || game.error} /></Section>;
}
/** Tidsspill: send inn automatisk når tiden er ute (også når luka åpnes igjen). */
function useAutoFinish(game: ReturnType<typeof useTimedGame>, readOnly: boolean, send: () => void) {
  const sent = useRef(false);
  useEffect(() => { sent.current = false; }, [game.startedAt]);
  useEffect(() => {
    if (readOnly || game.done || game.startedAt === null || game.remaining > 0 || sent.current) return;
    sent.current = true;
    send();
  }, [game.remaining <= 0, game.startedAt, game.done, readOnly]);
}

/* ---------------- Tårn ---------------- */
type Slab = { x: number; z: number; w: number; d: number };
type Falling = { slab: Slab; y: number; born: number };
const TOWER_SPEED = { low: 1.2, medium: 1.8, high: 2.6 } as const;
const LAYER = 0.24, RANGE = 1.55, UNIT = 92;
const iso = (x: number, y: number, z: number) => `${((x - z) * 0.866 * UNIT).toFixed(1)},${((x + z) * 0.5 * UNIT - y * UNIT).toFixed(1)}`;
function layerColor(index: number) { return `color-mix(in srgb, var(--theme-color) ${100 - ((index * 5) % 50)}%, #fff)`; }
function Box({ slab, bottom, top, color, className }: { slab: Slab; bottom: number; top: number; color: string; className?: string }) {
  const { x, z, w, d } = slab;
  return (
    <g className={className}>
      <polygon points={`${iso(x, top, z + d)} ${iso(x + w, top, z + d)} ${iso(x + w, bottom, z + d)} ${iso(x, bottom, z + d)}`} style={{ fill: `color-mix(in srgb, ${color} 55%, #000)` }} />
      <polygon points={`${iso(x + w, top, z)} ${iso(x + w, top, z + d)} ${iso(x + w, bottom, z + d)} ${iso(x + w, bottom, z)}`} style={{ fill: `color-mix(in srgb, ${color} 72%, #000)` }} />
      <polygon points={`${iso(x, top, z)} ${iso(x + w, top, z)} ${iso(x + w, top, z + d)} ${iso(x, top, z + d)}`} style={{ fill: color }} />
    </g>
  );
}
export function TowerBlock({ door, calendar, readOnly = false, given }: Props) {
  const tower = door.tower!;
  const game = useTimedGame(calendar, door, "tower", 86400, readOnly, given);
  const speed = TOWER_SPEED[tower.speed] ?? TOWER_SPEED.medium;
  const [stack, setStack] = useState<Slab[]>([{ x: -0.5, z: -0.5, w: 1, d: 1 }]);
  const [falling, setFalling] = useState<Falling[]>([]);
  const [over, setOver] = useState(false), [perfect, setPerfect] = useState(0);
  const moveStart = useRef(performance.now());
  const sent = useRef(false);
  const playing = game.startedAt !== null && !game.done && !readOnly && !over;
  useEffect(() => { moveStart.current = performance.now(); }, [game.startedAt]);
  useFrame(playing || falling.some((item) => performance.now() - item.born < 1500));
  const count = stack.length - 1;
  // Fortsatt etter at luka ble lukket midt i spillet: høyden som var nådd, sendes inn.
  useEffect(() => {
    if (readOnly || game.done || game.startedAt === null || sent.current) return;
    const saved = game.session?.moves ?? 0;
    if (saved > 0 && count === 0) { sent.current = true; setOver(true); void game.finish({ count: saved }, 0, game.scoring.max); }
  }, [game.startedAt, game.session?.moves]);
  const top = stack[stack.length - 1];
  const axis: "x" | "z" = stack.length % 2 === 1 ? "x" : "z";
  const elapsed = (performance.now() - moveStart.current) / 1000;
  const travel = (elapsed * speed) % (4 * RANGE);
  const offset = travel < 2 * RANGE ? -RANGE + travel : 3 * RANGE - travel;
  const moving: Slab = axis === "x" ? { ...top, x: top.x + offset } : { ...top, z: top.z + offset };
  function place() {
    if (!playing) return;
    let delta = offset;
    const size = axis === "x" ? top.w : top.d;
    const now = performance.now();
    if (Math.abs(delta) < 0.04 * size + 0.01) { delta = 0; setPerfect(now); }
    const y = count * LAYER;
    if (Math.abs(delta) >= size) {
      setFalling((list) => [...list, { slab: moving, y, born: now }]);
      setOver(true); sent.current = true;
      void game.finish({ count }, 0, count > 0 ? game.scoring.max : 0);
      return;
    }
    const start = (axis === "x" ? top.x : top.z), lo = Math.max(start, start + delta), hi = Math.min(start + size, start + delta + size);
    const kept: Slab = axis === "x" ? { ...top, x: lo, w: hi - lo } : { ...top, z: lo, d: hi - lo };
    if (delta !== 0) {
      const cut: Slab = axis === "x" ? { ...top, x: delta > 0 ? hi : start + delta, w: Math.abs(delta) } : { ...top, z: delta > 0 ? hi : start + delta, d: Math.abs(delta) };
      setFalling((list) => [...list.filter((item) => now - item.born < 1500), { slab: cut, y, born: now }]);
    }
    setStack((list) => [...list, kept]);
    moveStart.current = now;
    game.saveProgress({ moves: count + 1 });
  }
  if (!game.done && game.startedAt === null) return <NotStarted block="tower" game={game} limit={0} readOnly={readOnly} />;
  const result = game.done?.value.count ?? count;
  const height = count * LAYER;
  const now = performance.now();
  return (
    <Section readOnly={readOnly} block="tower" title="Tårn">
      <div className={`timed-quiz${playing ? " is-running" : ""}`}>
        <Header block="tower" />
        {game.done || readOnly ? (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Bygde" : "Du bygde"} et tårn på {result} {result === 1 ? "kloss" : "klosser"}</p>
            <ScoreLine score={entryScore(game.state, "tower")} />
          </div>
        ) : null}
        {!readOnly && !game.done && (
          <div className="tower-board" role="button" tabIndex={0} aria-label="Legg klossen på tårnet"
            onPointerDown={(event) => { event.preventDefault(); place(); }} onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); place(); } }}>
            <svg viewBox="-190 -250 380 420" aria-hidden="true">
              <text className="tower-count" x="0" y="-150" textAnchor="middle">{count}</text>
              <g className="tower-world" style={{ transform: `translateY(${(height * UNIT).toFixed(1)}px)` }}>
                <Box slab={stack[0]} bottom={-4} top={0} color={layerColor(0)} />
                {stack.slice(1).map((slab, index) => <Box key={index} slab={slab} bottom={index * LAYER} top={(index + 1) * LAYER} color={layerColor(index + 1)} className={perfect && index === count - 1 && now - perfect < 400 ? "is-perfect" : undefined} />)}
                {falling.map((item, index) => {
                  const t = (now - item.born) / 1000;
                  if (t > 1.5) return null;
                  const drop = 4 * t * t;
                  return <g key={`f${index}`} opacity={Math.max(0, 1 - t / 1.5)}><Box slab={item.slab} bottom={item.y - drop} top={item.y + LAYER - drop} color={layerColor(count + 1)} /></g>;
                })}
                {playing && <Box slab={moving} bottom={height} top={height + LAYER} color={layerColor(count + 1)} />}
              </g>
            </svg>
            {count === 0 && playing && <p className="tower-hint">Trykk for å legge på klossen</p>}
          </div>
        )}
        {!game.done && over && <p className="field-help" role="status">Sender …</p>}
        <EntryNote note={door.tower} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Slå nissen ---------------- */
/** Hvor forslått nissen er (0–7), ut fra antall slag og spilletiden. */
export function punchDamage(hits: number, limit: number) {
  const steps = [0.4, 0.9, 1.5, 2.2, 3, 3.8, 4.6];
  return steps.filter((step) => hits >= Math.max(1, Math.round(step * limit))).length;
}
export function BeatenSanta({ damage, hit = false, done = false }: { damage: number; hit?: boolean; done?: boolean }) {
  const skin = "#f2c4a2";
  return (
    <svg className="punch-santa" viewBox="0 0 200 230" aria-hidden="true">
      {/* Lue (revnet når han er godt forslått) */}
      <path d={damage >= 6 ? "M44 86C46 52 70 24 104 20c22-2 38 6 50 18l-8 10 10 6-12 8 6 10C140 60 120 66 104 70 84 74 62 80 44 86Z" : "M44 86C46 50 72 22 108 20c28-2 46 12 58 34 4 8 6 20 2 26-10-14-22-20-34-18-30 4-58 14-90 24Z"} fill="#c0392f" />
      {damage < 6 ? <circle cx="170" cy="84" r="13" fill="#fbf7f0" /> : <circle cx="150" cy="208" r="11" fill="#fbf7f0" opacity=".9" />}
      <rect x="34" y="78" width="132" height="22" rx="11" fill="#fbf7f0" />
      {damage >= 6 && <path d="M120 80l6 10 5-9 6 10" stroke="#c9bfb5" strokeWidth="2" fill="none" />}
      {/* Ansikt */}
      <ellipse cx="100" cy="128" rx="50" ry="44" fill={skin} />
      <circle cx="68" cy="138" r="9" fill="#f29b96" opacity=".55" />
      <circle cx="132" cy="138" r="9" fill="#f29b96" opacity=".55" />
      {/* Skjegg */}
      <path d="M48 132c-4 34 12 74 52 86 40-12 56-52 52-86-10 14-26 20-52 20s-42-6-52-20Z" fill="#fbf7f0" />
      {/* Øyne og bryn */}
      <path d={damage >= 4 ? "M70 106l18 4" : "M70 108c6-5 14-5 18-1"} stroke="#fbf7f0" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d={damage >= 4 ? "M130 106l-18 4" : "M130 108c-6-5-14-5-18-1"} stroke="#fbf7f0" strokeWidth="5" strokeLinecap="round" fill="none" />
      {damage >= 3 && <ellipse cx="121" cy="121" rx="12" ry="10" fill="#6d4c8f" opacity=".55" />}
      {hit ? <>
        <path d="M73 118l8 4-8 4M127 118l-8 4 8 4" stroke="#3a2a2a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </> : done ? <>
        <path d="M73 121c4 3 9 3 13 0" stroke="#3a2a2a" strokeWidth="3" strokeLinecap="round" fill="none" />
        {damage >= 7 ? <path d="M114 121h14" stroke="#3a2a2a" strokeWidth="3" strokeLinecap="round" /> : <circle cx="121" cy="121" r="4.5" fill="#3a2a2a" />}
        <path d="M70 126c-3 6-3 11 0 13 3-2 3-7 0-13Z" fill="#7cc3ea" />
      </> : <>
        <circle cx="79" cy="121" r="5" fill="#3a2a2a" />
        {damage >= 7 ? <path d="M114 121h14" stroke="#3a2a2a" strokeWidth="3" strokeLinecap="round" /> : <circle cx="121" cy="121" r="5" fill="#3a2a2a" />}
      </>}
      {/* Nese */}
      <circle cx="100" cy="134" r={damage >= 4 ? 12 : 9} fill={damage >= 4 ? "#d9786a" : "#e89a86"} />
      {/* Bart */}
      <path d="M100 146c-8-6-24-8-34 2 10 4 24 4 34-2Zm0 0c8-6 24-8 34 2-10 4-24 4-34-2Z" fill="#fbf7f0" />
      {/* Munn */}
      {hit ? <ellipse cx="100" cy="164" rx="11" ry="9" fill="#7a2e2e" /> : done ? <path d="M88 168c6-6 18-6 24 0" stroke="#7a2e2e" strokeWidth="4" strokeLinecap="round" fill="none" /> : <path d="M90 162c6 5 14 5 20 0" stroke="#7a2e2e" strokeWidth="4" strokeLinecap="round" fill="none" />}
      {(hit || done) && damage >= 5 && <rect x={hit ? 94 : 96} y={hit ? 156 : 163} width="6" height="6" fill="#fbf7f0" />}
      {/* Skader */}
      {damage >= 1 && <ellipse cx="66" cy="140" rx="10" ry="7" fill="#8a5aa6" opacity=".45" />}
      {damage >= 2 && <path d="M110 92l14 8M114 92l-2 4M120 95l-2 4" stroke="#b3261e" strokeWidth="2.5" strokeLinecap="round" />}
      {damage >= 5 && <path d="M138 142l10 8M136 150l14-6" stroke="#e9d7b8" strokeWidth="6" strokeLinecap="round" />}
      {damage >= 7 && <path d="M60 104l-6 10M58 110l-8 2" stroke="#b3261e" strokeWidth="2.5" strokeLinecap="round" />}
    </svg>
  );
}
type Burst = { id: number; x: number; y: number };
export function PunchBlock({ door, calendar, readOnly = false, given }: Props) {
  const limit = door.punch!.timeLimit;
  const game = useTimedGame(calendar, door, "punch", limit, readOnly, given);
  const [hits, setHits] = useState(0), [bursts, setBursts] = useState<Burst[]>([]), [hitAt, setHitAt] = useState(0);
  const id = useRef(0);
  useEffect(() => { setHits(game.session?.moves ?? 0); }, [game.startedAt]);
  useAutoFinish(game, readOnly, () => void game.finish({ count: hits }, 0, hits > 0 ? game.scoring.max : 0));
  useFrame(game.running);
  function punch(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!game.running) return;
    const box = event.currentTarget.getBoundingClientRect();
    const burst = { id: ++id.current, x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 };
    setBursts((list) => [...list.slice(-5), burst]);
    setHitAt(performance.now());
    setHits((value) => { const next = value + 1; game.saveProgress({ moves: next }); return next; });
  }
  if (!game.done && game.startedAt === null) return <NotStarted block="punch" game={game} limit={limit} readOnly={readOnly} />;
  const count = game.done?.value.count ?? hits;
  const hit = game.running && performance.now() - hitAt < 140;
  return (
    <Section readOnly={readOnly} block="punch" title="Slå nissen">
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <Header block="punch" right={game.running ? <Clock remaining={game.remaining} /> : undefined} />
        {game.running && <progress className="timed-quiz-progress" max={limit} value={game.remaining} aria-hidden="true" />}
        {game.done && (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Slo" : "Du slo"} nissen {count} {count === 1 ? "gang" : "ganger"}</p>
            <ScoreLine score={entryScore(game.state, "punch")} />
          </div>
        )}
        <div className={`punch-board${game.running ? " is-running" : ""}`} onPointerDown={punch} role={game.running ? "button" : undefined} aria-label={game.running ? "Slå nissen" : undefined}>
          <div key={hitAt} className={`punch-shake${hit ? " is-hit" : ""}`} style={{ ["--kick" as string]: `${(hitAt % 2 ? 1 : -1) * 6}deg` }}>
            <BeatenSanta damage={punchDamage(count, limit)} hit={hit} done={!game.running} />
          </div>
          {bursts.map((burst) => <span key={burst.id} className="punch-burst" style={{ left: `${burst.x}%`, top: `${burst.y}%` }} aria-hidden="true" />)}
        </div>
        {game.running && <p className="field-help whack-status"><span>Slag: <strong>{hits}</strong></span></p>}
        {!game.done && !game.running && <p className="field-help" role="status">Sender …</p>}
        <EntryNote note={door.punch} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Trykk ---------------- */
const RING_V0 = 120, RING_HIT = 12, RING_OVER = 26;
const norm = (angle: number) => ((angle % 360) + 540) % 360 - 180;
type RingState = { line: number; dir: 1 | -1; ball: number; turns: number; hits: number; tries: number; flash: { at: number; ok: boolean; angle: number } | null };
function nextBall(line: number, dir: 1 | -1) { return line + dir * (50 + Math.random() * 100); }
export function RingBlock({ door, calendar, readOnly = false, given }: Props) {
  const limit = door.ring!.timeLimit;
  const game = useTimedGame(calendar, door, "ring", limit, readOnly, given);
  const state = useRef<RingState>({ line: -90, dir: 1, ball: nextBall(-90, 1), turns: 0, hits: 0, tries: 0, flash: null });
  useEffect(() => {
    const hits = game.session?.moves ?? 0, misses = game.session?.misses ?? 0;
    state.current = { ...state.current, hits, tries: hits + misses };
  }, [game.startedAt]);
  function judge(ok: boolean) {
    const s = state.current;
    s.tries++; if (ok) s.hits++;
    s.flash = { at: performance.now(), ok, angle: s.ball };
    s.dir = (s.dir === 1 ? -1 : 1); s.turns++;
    s.ball = nextBall(s.line, s.dir);
    game.saveProgress({ moves: s.hits, misses: s.tries - s.hits });
  }
  useFrame(game.running, (dt) => {
    const s = state.current;
    s.line += s.dir * RING_V0 * Math.min(2.5, 1 + 0.03 * s.turns) * dt;
    if (norm(s.ball - s.line) * s.dir < -RING_OVER) judge(false);
  });
  useAutoFinish(game, readOnly, () => void game.finish({ count: state.current.hits, tries: state.current.tries }, 0, relativePoints(game.scoring.max, state.current.hits, ringPossible(limit))));
  function tap(event: React.PointerEvent) {
    event.preventDefault();
    if (!game.running) return;
    const s = state.current;
    judge(Math.abs(norm(s.ball - s.line)) <= RING_HIT);
  }
  if (!game.done && game.startedAt === null) return <NotStarted block="ring" game={game} limit={limit} readOnly={readOnly} />;
  const s = state.current;
  const point = (angle: number, radius: number) => ({ x: 150 + radius * Math.cos((angle * Math.PI) / 180), y: 150 + radius * Math.sin((angle * Math.PI) / 180) });
  const ball = point(s.ball, 104), a = point(s.line, 86), b = point(s.line, 122);
  const flash = s.flash && performance.now() - s.flash.at < 350 ? s.flash : null;
  const done = game.done?.value;
  const share = game.remaining / limit, inner = 2 * Math.PI * 70;
  return (
    <Section readOnly={readOnly} block="ring" title="Trykk">
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <Header block="ring" right={game.running ? <Clock remaining={game.remaining} /> : undefined} />
        {game.done ? (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Traff" : "Du traff"} {done?.count ?? 0} av {done?.tries ?? done?.count ?? 0} (mulig: {ringPossible(limit)})</p>
            <ScoreLine score={entryScore(game.state, "ring")} />
          </div>
        ) : game.running ? (
          <div className="ring-board" onPointerDown={tap} role="button" aria-label="Trykk når streken er over ballen">
            <svg viewBox="0 0 300 300" aria-hidden="true">
              <circle cx="150" cy="150" r="104" className="ring-track" />
              <circle cx="150" cy="150" r="70" className="ring-time" strokeDasharray={`${(inner * share).toFixed(1)} ${inner.toFixed(1)}`} transform="rotate(-90 150 150)" />
              {flash && (() => { const p = point(flash.angle, 104); return <circle cx={p.x} cy={p.y} r="16" className={`ring-pop${flash.ok ? " is-hit" : " is-miss"}`} />; })()}
              <circle cx={ball.x} cy={ball.y} r="14" className="ring-ball" />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="ring-line" />
              <text x="150" y="162" textAnchor="middle" className="ring-score">{s.hits}/{s.tries}</text>
            </svg>
          </div>
        ) : <p className="field-help" role="status">Sender …</p>}
        <EntryNote note={door.ring} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Rytme ---------------- */
type Note = { lane: number; row: number; len: number };
const R0 = 1.5, R1 = 3.5, WINDOW = 0.42;
const LANE_COLORS = ["#c0505a", "#e0ad45", "#5b7fb0"];
/** Brikkene: én per rad (aldri to ved siden av hverandre), noen lange. Samme for alle den dagen. */
function rhythmChart(seed: string, rows: number): Note[] {
  const notes: Note[] = [];
  let row = 0, previous = -1;
  while (row < rows) {
    const random = (part: string) => exampleRandom(seed, row, part);
    let lane = Math.floor(random("lane") * 3);
    if (lane === previous && random("again") < 0.6) lane = (lane + 1 + Math.floor(random("shift") * 2)) % 3;
    const len = row > 3 && row + 3 < rows && random("long") < 0.14 ? 2 + Math.floor(random("len") * 2) : 1;
    notes.push({ lane, row, len });
    previous = lane; row += len;
  }
  return notes;
}
/** Rader som har passert ringen etter t sekunder (farten øker jevnt fra 1,5 til 3,5 rader i sekundet). */
const progressAt = (t: number, limit: number) => R0 * t + ((R1 - R0) * t * t) / (2 * limit);
export function RhythmBlock({ door, calendar, readOnly = false, given }: Props) {
  const limit = RHYTHM_LIMITS.includes(door.rhythm!.timeLimit as never) ? door.rhythm!.timeLimit : 30;
  const game = useTimedGame(calendar, door, "rhythm", limit, readOnly, given);
  const notes = useMemo(() => rhythmChart(`${calendar.id}:${door.day}:rhythm`, Math.ceil(progressAt(limit, limit)) + 8), [calendar.id, door.day, limit]);
  const judged = useRef(new Map<number, "hit" | "miss">());
  const holds = useRef(new Map<number, number>());
  const score = useRef(0);
  const pressed = useRef(new Set<number>());
  useEffect(() => { score.current = game.session?.moves ?? 0; judged.current = new Map(); holds.current = new Map(); }, [game.startedAt]);
  const elapsed = limit - game.remaining;
  const p = progressAt(elapsed, limit);
  useFrame(game.running, () => {
    const now = progressAt(limit - game.remaining, limit);
    notes.forEach((note, index) => {
      if (judged.current.has(index)) return;
      if (holds.current.has(index)) {
        if (now >= note.row + note.len - 0.1) { judged.current.set(index, "hit"); holds.current.delete(index); score.current += note.len; game.saveProgress({ moves: score.current }); }
      } else if (now > note.row + 1 + WINDOW) judged.current.set(index, "miss");
    });
  });
  useAutoFinish(game, readOnly, () => void game.finish({ count: score.current }, 0, relativePoints(game.scoring.max, score.current, rhythmPossible(limit))));
  function press(lane: number, pointer: number) {
    if (!game.running) return;
    pressed.current.add(lane);
    const index = notes.findIndex((note, i) => note.lane === lane && !judged.current.has(i) && !holds.current.has(i) && Math.abs(note.row + 1 - p) <= WINDOW);
    if (index < 0) return;
    if (notes[index].len === 1) { judged.current.set(index, "hit"); score.current += 1; game.saveProgress({ moves: score.current }); }
    else holds.current.set(index, pointer);
  }
  function release(lane: number, pointer: number) {
    pressed.current.delete(lane);
    for (const [index, owner] of holds.current) if (owner === pointer) { holds.current.delete(index); judged.current.set(index, "miss"); }
  }
  if (!game.done && game.startedAt === null) return <NotStarted block="rhythm" game={game} limit={limit} readOnly={readOnly} />;
  const ROW = 92, HIT = 352, HEIGHT = 400;
  return (
    <Section readOnly={readOnly} block="rhythm" title="Rytme">
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <Header block="rhythm" right={game.running ? <Clock remaining={game.remaining} /> : undefined} />
        {game.done ? (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Traff" : "Du traff"} {game.done.value.count ?? 0} av {rhythmPossible(limit)} mulige</p>
            <ScoreLine score={entryScore(game.state, "rhythm")} />
          </div>
        ) : game.running ? (
          <div className="rhythm-board">
            <svg viewBox={`0 0 300 ${HEIGHT}`} aria-hidden="true">
              {[1, 2].map((lane) => <line key={lane} x1={lane * 100} x2={lane * 100} y1="0" y2={HEIGHT} className="rhythm-lane" />)}
              {Array.from({ length: 6 }, (_, i) => { const y = HIT - ((Math.ceil(p) + i) - p) * ROW + ROW / 2; return <line key={i} x1="0" x2="300" y1={y} y2={y} className="rhythm-row" />; })}
              {LANE_COLORS.map((color, lane) => <rect key={lane} x={lane * 100 + 12} y={HIT - 24} width="76" height="48" rx="24" className={`rhythm-target${pressed.current.has(lane) ? " is-pressed" : ""}`} style={{ stroke: color }} />)}
              {notes.map((note, index) => {
                const state = judged.current.get(index);
                if (state === "hit" && !holds.current.has(index)) return null;
                const head = HIT - (note.row + 1 - p) * ROW, tail = HIT - (note.row + note.len - p) * ROW;
                if (head < -ROW || tail > HEIGHT + ROW) return null;
                const top = tail - 22, height = head - tail + 44, color = LANE_COLORS[note.lane];
                return (
                  <g key={index} opacity={state === "miss" ? 0.3 : 1}>
                    <rect x={note.lane * 100 + 14} y={top} width="72" height={height} rx="22" fill={color} />
                    {note.len > 1 && <>
                      <path d={`M${note.lane * 100 + 50} ${top + 18}l-10 10m10-10 10 10m-10-10v${Math.max(10, height - 50)}`} stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
                      <text x={note.lane * 100 + 50} y={top + height - 12} textAnchor="middle" className="rhythm-hold">hold</text>
                    </>}
                  </g>
                );
              })}
              <text x="150" y="30" textAnchor="middle" className="rhythm-score">{score.current}</text>
            </svg>
            <div className="rhythm-lanes">
              {[0, 1, 2].map((lane) => <button key={lane} type="button" aria-label={`Bane ${lane + 1}`}
                onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture?.(event.pointerId); press(lane, event.pointerId); }}
                onPointerUp={(event) => release(lane, event.pointerId)} onPointerCancel={(event) => release(lane, event.pointerId)} />)}
            </div>
          </div>
        ) : <p className="field-help" role="status">Sender …</p>}
        <EntryNote note={door.rhythm} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Hemmelig bud ---------------- */
type BidMember = { id: string; name: string; avatar?: Avatar | null; self: boolean; done: boolean; bid?: number | null };
type BidView = { pot: number; available: number; bid?: number | null; ended: boolean; all?: boolean; members: BidMember[]; points?: number };
/** Forhåndsvisning: eksemplene byr med en gang, og runden avgjøres når du har budt. */
function exampleBid(calendar: AdventCalendar, door: Door, pot: number, mine: number | null): BidView {
  const size = door.bid?.groupSize ? Math.min(door.bid.groupSize, EXAMPLE_NAMES.length + 1) : EXAMPLE_NAMES.length + 1;
  const available = 300;
  const others: BidMember[] = EXAMPLE_NAMES.slice(0, size - 1).map((name) => ({ id: name, name, self: false, done: true, bid: Math.round(exampleRandom(calendar.id, door.day, name, "bid") * pot * 1.2) }));
  const members = [{ id: "self", name: "Du", self: true, done: mine !== null, bid: mine }, ...others];
  if (mine === null) return { pot, available, bid: null, ended: false, members: members.map((member) => ({ ...member, bid: member.self ? null : null })) };
  const top = Math.max(...members.map((member) => member.bid ?? 0)), winners = members.filter((member) => member.bid === top).length;
  return { pot, available, bid: mine, ended: true, members: members.sort((a, b) => (b.bid ?? 0) - (a.bid ?? 0)), points: mine === top ? Math.round(pot / winners) : -mine };
}
export function BidBlock({ door, calendar, readOnly = false, given }: Props) {
  const entries = useEntries(calendar, door.day, readOnly, given);
  const pot = Math.max(0, Math.min(100, door.bid?.maxScore ?? 100));
  const [view, setView] = useState<BidView | null>(null), [error, setError] = useState(""), [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const mine = entries.state?.entries.bid?.value.bid ?? null;
  useEffect(() => {
    if (readOnly) return;
    if (!entries.remote) { setView(exampleBid(calendar, door, pot, mine)); return; }
    if (!entries.user) return;
    let alive = true;
    const load = () => void rpcForUser(entries.user!.id, "get_luke_bid", { p_calendar_id: calendar.id, p_day: door.day }).then(({ data, error }) => {
      if (!alive) return;
      if (error) setError(authMessage(error)); else { setError(""); setView(data as BidView); }
    });
    load();
    const timer = setInterval(() => { if (document.visibilityState === "visible") load(); }, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, [entries.remote, entries.user?.id, calendar.id, door.day, mine]);
  const amount = /^\d{1,6}$/.test(text.trim()) ? Number(text.trim()) : null;
  const available = Math.max(0, view?.available ?? 0);
  async function bid() {
    if (amount === null || amount > available || busy) return;
    if (!(await askConfirm({ title: `By ${amount} poeng?`, message: `Vinner du, får du potten på ${pot} poeng. Taper du, mister du ${amount} poeng. Budet kan ikke endres.`, confirm: "By" }))) return;
    setBusy(true); setError("");
    try { await entries.submit("bid", { bid: amount }, { points: entries.remote ? 0 : exampleBid(calendar, door, pot, amount).points ?? 0 }); }
    catch (failure) { setError(authMessage(failure)); } finally { setBusy(false); }
  }
  const others = (view?.members ?? []).filter((member) => !member.self);
  const placed = view?.bid ?? mine;
  const result = view?.ended && placed !== null && placed !== undefined;
  if (readOnly) return (
    <Section readOnly block="bid" title="Hemmelig bud">
      <div className="timed-quiz timed-quiz-idle"><strong>Hemmelig bud</strong><p>{mine === null ? "Bød ikke." : `Bød ${mine} poeng.`}</p>{mine !== null && <ScoreLine score={entryScore(entries.state, "bid")} />}</div>
    </Section>
  );
  return (
    <Section readOnly={readOnly} block="bid" title="Hemmelig bud" badge={{ max: pot, minus: 0 }}>
      <div className="bid-game">
        {readOnly && <Header block="bid" />}
        <div className="bid-facts">
          <div><span>Potten</span><strong>{pot} p</strong></div>
          <div><span>{placed !== null && placed !== undefined ? "Ditt bud" : "Dine poeng"}</span><strong>{placed !== null && placed !== undefined ? `${placed} p` : `${available} p`}</strong>
            {(placed === null || placed === undefined) && amount !== null && amount > 0 && <small className={amount > available ? "is-over" : ""}>− {amount} = {available - amount} p</small>}</div>
        </div>
        {others.length > 0 && <div className="bid-opponents">
          <span className="bid-label">{view?.all ? "Mot alle" : others.length === 1 ? "Motstander" : "Motstandere"}</span>
          <ul>{(result ? view!.members : others).map((member) => (
            <li key={member.id} className={`${member.self ? "is-self" : ""}${result && member.bid !== null && member.bid === Math.max(...view!.members.map((m) => m.bid ?? -1)) ? " is-winner" : ""}`}>
              <AvatarFigure className="leaderboard-avatar" value={member.avatar ?? null} seed={member.name} />
              <span>{member.self ? "Du" : member.name}</span>
              {result ? <strong>{member.bid ?? "–"}{member.bid !== null && member.bid !== undefined ? " p" : ""}</strong> : member.done ? <Icon name="check" size={14} /> : null}
            </li>
          ))}</ul>
        </div>}
        {result ? (
          <div className={`quiz-result-message ${(view?.points ?? 0) > 0 ? "is-right" : "is-wrong"}`} role="status">
            <p className="quiz-result-status">{(view?.points ?? 0) > 0 ? "Du vant potten!" : (view?.points ?? 0) < 0 ? `Du tapte budet ditt på ${placed} poeng` : "Du bød 0 og tapte ingenting"}</p>
            <ScoreLine score={entryScore(entries.state, "bid") ?? { points: view?.points ?? 0, done: true }} />
          </div>
        ) : placed !== null && placed !== undefined ? (
          <p className="field-help" role="status">Du bød {placed} poeng. Resultatet kommer når {view?.all ? "alle" : "alle i gruppen"} har budt, eller når dagen er over ({others.filter((member) => member.done).length} av {others.length} har budt).</p>
        ) : !readOnly ? (
          <div className="bid-form">
            <input type="text" inputMode="numeric" pattern="[0-9]*" placeholder="Antall poeng" aria-label="Ditt bud i poeng" value={text} onChange={(event) => setText(event.target.value.replace(/\D/g, "").slice(0, 6))} />
            <button type="button" className="button primary" disabled={amount === null || amount > available || busy} onClick={() => void bid()}>{busy ? "Byr …" : "By"}</button>
          </div>
        ) : null}
        {!readOnly && !result && (placed === null || placed === undefined) && <p className="field-help">Høyeste bud vinner potten. De andre taper det de bød. Ingen ser budene før runden er avgjort.{!entries.remote ? " Forhåndsvisning: eksemplene byr, og poengene dine er et eksempel." : ""}</p>}
        {(error || entries.error) && <p className="form-error" role="alert">{error || entries.error}</p>}
        <EntryNote note={door.bid} sender={calendar.sender} show={!readOnly && !!result} />
      </div>
    </Section>
  );
}
