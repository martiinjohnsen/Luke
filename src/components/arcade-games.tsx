"use client";
/* Tårn, Slå nissen, Trykk, Rytme og Hemmelig bud. */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { AdventCalendar, Door, EntryBlock } from "@/lib/model";
import { RHYTHM_LIMITS, ringPossible, rhythmPossible, ringSpeed, ringDistance } from "@/lib/model";
import { relativePoints } from "@/lib/scoring";
import { EXAMPLE_NAMES, exampleRandom } from "@/lib/examples";
import { authMessage, rpcForUser } from "@/lib/cloud/client";
import { askConfirm } from "@/lib/confirm";
import { centerCompetition } from "@/lib/center-competition";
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
/** Mens et spill går: ingen markering av tekst eller «hold inne»-meny på telefonen. */
function useNoSelect(active: boolean) {
  useEffect(() => {
    if (!active) return;
    document.body.classList.add("game-active");
    const block = (event: Event) => event.preventDefault();
    document.addEventListener("selectstart", block);
    document.addEventListener("contextmenu", block);
    return () => { document.body.classList.remove("game-active"); document.removeEventListener("selectstart", block); document.removeEventListener("contextmenu", block); };
  }, [active]);
}
function Header({ block, right }: { block: EntryBlock; right?: React.ReactNode }) {
  return <header className="timed-quiz-header"><strong><Icon name={entryIcons[block]} size={16} />{entryNames[block]}</strong>{right}</header>;
}
function Clock({ remaining }: { remaining: number }) {
  return <span className={`timed-quiz-clock${remaining <= 5 ? " is-urgent" : ""}`} role="timer" aria-live="off">{Math.ceil(remaining)} s</span>;
}
/** Starter spillet eller viser «Ikke spilt» i oversikten. Kalles som funksjon, så boksen (Section) blir den samme når spillet starter og kan rulles fram. */
function notStarted(block: GameBlock, game: ReturnType<typeof useTimedGame>, limit: number, readOnly: boolean) {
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
const TOWER_SPEED = { low: 1.4, medium: 2.2, high: 3.1 } as const;
const LAYER = 0.24, RANGE = 1.55, UNIT = 92, FALL = 1.2;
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
  useFrame(playing || falling.some((item) => performance.now() - item.born < FALL * 1000));
  useNoSelect(playing);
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
      // Bom: klossen faller ned først, så kommer resultatet.
      setFalling((list) => [...list, { slab: moving, y, born: now }]);
      setOver(true); sent.current = true;
      setTimeout(() => void game.finish({ count }, 0, count > 0 ? game.scoring.max : 0), FALL * 1000);
      return;
    }
    const start = (axis === "x" ? top.x : top.z), lo = Math.max(start, start + delta), hi = Math.min(start + size, start + delta + size);
    const kept: Slab = axis === "x" ? { ...top, x: lo, w: hi - lo } : { ...top, z: lo, d: hi - lo };
    if (delta !== 0) {
      const cut: Slab = axis === "x" ? { ...top, x: delta > 0 ? hi : start + delta, w: Math.abs(delta) } : { ...top, z: delta > 0 ? hi : start + delta, d: Math.abs(delta) };
      setFalling((list) => [...list.filter((item) => now - item.born < FALL * 1000), { slab: cut, y, born: now }]);
    }
    setStack((list) => [...list, kept]);
    moveStart.current = now;
    game.saveProgress({ moves: count + 1 });
  }
  if (!game.done && game.startedAt === null) return notStarted("tower", game, 0, readOnly);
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
        ) : (
          <div className="tower-board" role="button" tabIndex={0} aria-label="Legg klossen på tårnet"
            onPointerDown={(event) => { event.preventDefault(); place(); }} onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); place(); } }}>
            <svg viewBox="-190 -250 380 420" aria-hidden="true">
              <text className="tower-count" x="0" y="-150" textAnchor="middle">{count}</text>
              <g className="tower-world" style={{ transform: `translateY(${(height * UNIT).toFixed(1)}px)` }}>
                <Box slab={stack[0]} bottom={-4} top={0} color={layerColor(0)} />
                {stack.slice(1).map((slab, index) => <Box key={index} slab={slab} bottom={index * LAYER} top={(index + 1) * LAYER} color={layerColor(index + 1)} className={perfect && index === count - 1 && now - perfect < 400 ? "is-perfect" : undefined} />)}
                {falling.map((item, index) => {
                  const t = (now - item.born) / 1000;
                  if (t > FALL) return null;
                  const drop = 5 * t * t;
                  return <g key={`f${index}`} opacity={Math.max(0, 1 - t / FALL)}><Box slab={item.slab} bottom={item.y - drop} top={item.y + LAYER - drop} color={layerColor(count + 1)} /></g>;
                })}
                {playing && <Box slab={moving} bottom={height} top={height + LAYER} color={layerColor(count + 1)} />}
              </g>
            </svg>
            {count === 0 && playing && <p className="tower-hint">Trykk for å legge på klossen</p>}
          </div>
        )}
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
/**
 * Nissen blir mer forslått og lei seg jo flere slag: 1 blåmerke på kinnet, 2 kutt over øyet, 3 blått øye,
 * 4 revnet lue, 5 neseblod, 6 plaster og sprukken tann, 7 kutt ved tinningen og nesten lukket øye.
 */
export function BeatenSanta({ damage, hit = false, done = false }: { damage: number; hit?: boolean; done?: boolean }) {
  const id = useId().replace(/:/g, "");
  const skin = "#f2c4a2", mouthColor = "#7a2e2e";
  // Humøret: smil, rett munn, surt, lei seg.
  const mood = done ? 3 : damage <= 1 ? 0 : damage <= 3 ? 1 : damage <= 5 ? 2 : 3;
  const mouth = hit ? "M88 164a12 10 0 1 0 24 0a12 10 0 1 0-24 0Z"
    : mood === 0 ? "M86 158Q100 176 114 158Q100 164 86 158Z"
    : mood === 1 ? "M88 162Q100 167 112 162Q100 170 88 162Z"
    : mood === 2 ? "M88 168Q100 158 112 168Q100 164 88 168Z"
    : "M86 171Q100 154 114 171Q100 165 86 171Z";
  const brows = mood >= 2 ? ["M70 110l17-5", "M130 110l-17-5"] : mood === 1 ? ["M70 107h17", "M130 107h-17"] : ["M70 108c6-5 14-5 18-1", "M130 108c-6-5-14-5-18-1"];
  const teethTop = hit ? 152 : mood === 0 ? 157 : mood === 1 ? 159 : 157;
  return (
    <svg className="punch-santa" viewBox="0 0 200 230" aria-hidden="true">
      <defs><clipPath id={`m${id}`}><path d={mouth} /></clipPath></defs>
      {/* Ansikt og skjegg (lua ligger oppå hodet, over panna) */}
      <ellipse cx="100" cy="128" rx="50" ry="44" fill={skin} />
      <circle cx="68" cy="138" r="9" fill="#f29b96" opacity=".5" />
      <circle cx="132" cy="138" r="9" fill="#f29b96" opacity=".5" />
      <path d="M48 132c-4 34 12 74 52 86 40-12 56-52 52-86-10 14-26 20-52 20s-42-6-52-20Z" fill="#fbf7f0" />
      {/* Lue */}
      <path d={damage >= 4 ? "M40 92C42 56 68 28 104 24c22-2 38 6 50 18l-8 10 10 6-12 8 6 10C138 66 118 72 100 76 78 80 58 86 40 92Z" : "M40 92C42 54 70 26 108 24c28-2 46 12 58 34 4 8 6 20 2 26-10-14-22-20-34-18-30 4-60 16-94 26Z"} fill="#c0392f" />
      {damage >= 4 ? <circle cx="178" cy="206" r="11" fill="#fbf7f0" /> : <circle cx="170" cy="88" r="13" fill="#fbf7f0" />}
      <rect x="32" y="80" width="136" height="20" rx="10" fill="#fbf7f0" />
      {damage >= 4 && <path d="M118 82l6 9 5-8 6 9" stroke="#c9bfb5" strokeWidth="2" fill="none" />}
      {/* Øyne og bryn */}
      <path d={brows[0]} stroke="#fbf7f0" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d={brows[1]} stroke="#fbf7f0" strokeWidth="5" strokeLinecap="round" fill="none" />
      {damage >= 3 && <ellipse cx="121" cy="121" rx="12" ry="10" fill="#6d4c8f" opacity=".55" />}
      {hit ? (
        <path d="M73 118l8 4-8 4M127 118l-8 4 8 4" stroke="#3a2a2a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ) : <>
        {done ? <path d="M73 121c4 3 9 3 13 0" stroke="#3a2a2a" strokeWidth="3" strokeLinecap="round" fill="none" /> : <circle cx="79" cy="121" r="5" fill="#3a2a2a" />}
        {damage >= 7 || done ? <path d="M114 122c4 2 9 2 13 0" stroke="#3a2a2a" strokeWidth="3" strokeLinecap="round" fill="none" /> : <circle cx="121" cy="121" r="5" fill="#3a2a2a" />}
      </>}
      {done && <path d="M74 127c-3 6-3 11 0 13 3-2 3-7 0-13Z" fill="#7cc3ea" />}
      {/* Nese og bart */}
      <circle cx="100" cy="134" r="9" fill="#e89a86" />
      <path d="M100 146c-8-6-24-8-34 2 10 4 24 4 34-2Zm0 0c8-6 24-8 34 2-10 4-24 4-34-2Z" fill="#fbf7f0" />
      {damage >= 5 && <path d="M103 141q-3 7 0 13q3 3 5 0q0-6-5-13Z" fill="#b3261e" />}
      {/* Munn med tenner (én sprekker etter hvert) */}
      <path d={mouth} fill={mouthColor} />
      <g clipPath={`url(#m${id})`}>
        <rect x="80" y={teethTop} width="40" height={hit ? 6 : 4.5} fill="#fbf7f0" />
        <path d={`M96 ${teethTop}v8M104 ${teethTop}v8`} stroke="#e2d8cc" strokeWidth="1" />
        {damage >= 6 && <path d={`M99 ${teethTop}l3 2.5-2 2 3 2.5`} stroke={mouthColor} strokeWidth="1.6" fill="none" />}
      </g>
      {/* Skader */}
      {damage >= 1 && <ellipse cx="62" cy="130" rx="9" ry="6" fill="#8a5aa6" opacity=".45" />}
      {damage >= 2 && <path d="M108 98l13 7M112 98l-2 4M118 101l-2 4" stroke="#b3261e" strokeWidth="2.5" strokeLinecap="round" />}
      {damage >= 6 && <path d="M131 142l10 8M129 150l14-6" stroke="#e9d7b8" strokeWidth="6" strokeLinecap="round" />}
      {damage >= 7 && <path d="M70 100l-5 8M68 104l-6 2" stroke="#b3261e" strokeWidth="2.5" strokeLinecap="round" />}
    </svg>
  );
}
type Burst = { id: number; x: number; y: number };
export function PunchBlock({ door, calendar, readOnly = false, given }: Props) {
  const limit = door.punch!.timeLimit;
  const game = useTimedGame(calendar, door, "punch", limit, readOnly, given);
  const [hits, setHits] = useState(0), [bursts, setBursts] = useState<Burst[]>([]), [hitAt, setHitAt] = useState(0), [kick, setKick] = useState(1);
  const id = useRef(0);
  useEffect(() => { setHits(game.session?.moves ?? 0); }, [game.startedAt]);
  useAutoFinish(game, readOnly, () => void game.finish({ count: hits }, 0, hits > 0 ? game.scoring.max : 0));
  useFrame(game.running);
  useNoSelect(game.running);
  function punch(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!game.running) return;
    const box = event.currentTarget.getBoundingClientRect();
    const burst = { id: ++id.current, x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 };
    setBursts((list) => [...list.slice(-5), burst]);
    setHitAt(performance.now()); setKick(Math.random() < 0.5 ? -1 : 1);
    setHits((value) => { const next = value + 1; game.saveProgress({ moves: next }); return next; });
  }
  if (!game.done && game.startedAt === null) return notStarted("punch", game, limit, readOnly);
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
          <div key={hitAt} className={`punch-shake${hit ? " is-hit" : ""}`} style={{ ["--kick" as string]: `${kick * (4 + (Math.round(hitAt) % 5))}deg` }}>
            <BeatenSanta damage={punchDamage(count, limit)} hit={hit} done={!game.running} />
          </div>
          {bursts.map((burst) => <span key={burst.id} className="punch-burst" style={{ left: `${burst.x}%`, top: `${burst.y}%` }} aria-hidden="true" />)}
          {game.running && <span className="punch-count" aria-live="off">{hits}</span>}
        </div>
        {!game.done && !game.running && <p className="field-help" role="status">Sender …</p>}
        <EntryNote note={door.punch} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Trykk ---------------- */
const RING_HIT = 12, RING_OVER = 26;
const norm = (angle: number) => ((angle % 360) + 540) % 360 - 180;
type RingState = { line: number; dir: 1 | -1; ball: number; turns: number; hits: number; tries: number; flash: { at: number; ok: boolean; angle: number } | null };
/** Ny ball: lenger unna jo fortere streken går, så man rekker å reagere (samme snitt som tjeneren regner med). */
function nextBall(line: number, dir: 1 | -1, turns: number) { return line + dir * ringDistance(turns) * (0.6 + Math.random() * 0.8); }
export function RingBlock({ door, calendar, readOnly = false, given }: Props) {
  const limit = door.ring!.timeLimit;
  const game = useTimedGame(calendar, door, "ring", limit, readOnly, given);
  const state = useRef<RingState>({ line: -90, dir: 1, ball: nextBall(-90, 1, 0), turns: 0, hits: 0, tries: 0, flash: null });
  useEffect(() => {
    const hits = game.session?.moves ?? 0, misses = game.session?.misses ?? 0;
    state.current = { ...state.current, hits, tries: hits + misses, turns: hits + misses };
  }, [game.startedAt]);
  function judge(ok: boolean) {
    const s = state.current;
    s.tries++; if (ok) s.hits++;
    s.flash = { at: performance.now(), ok, angle: s.ball };
    s.dir = (s.dir === 1 ? -1 : 1); s.turns++;
    s.ball = nextBall(s.line, s.dir, s.turns);
    game.saveProgress({ moves: s.hits, misses: s.tries - s.hits });
  }
  useFrame(game.running, (dt) => {
    const s = state.current;
    s.line += s.dir * ringSpeed(s.turns) * dt;
    if (norm(s.ball - s.line) * s.dir < -RING_OVER) judge(false);
  });
  useNoSelect(game.running);
  useAutoFinish(game, readOnly, () => void game.finish({ count: state.current.hits, tries: state.current.tries }, 0, relativePoints(game.scoring.max, state.current.hits, ringPossible(limit))));
  function tap(event: React.PointerEvent) {
    event.preventDefault();
    if (!game.running) return;
    const s = state.current;
    judge(Math.abs(norm(s.ball - s.line)) <= RING_HIT);
  }
  if (!game.done && game.startedAt === null) return notStarted("ring", game, limit, readOnly);
  const s = state.current;
  const point = (angle: number, radius: number) => ({ x: 150 + radius * Math.cos((angle * Math.PI) / 180), y: 150 + radius * Math.sin((angle * Math.PI) / 180) });
  const ball = point(s.ball, 104), a = point(s.line, 86), b = point(s.line, 122);
  const flash = s.flash && performance.now() - s.flash.at < 350 ? s.flash : null;
  const done = game.done?.value;
  const share = Math.max(0, limit - game.elapsedNow()) / limit, inner = 2 * Math.PI * 68;
  return (
    <Section readOnly={readOnly} block="ring" title="Trykk">
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <Header block="ring" right={game.running ? <Clock remaining={game.remaining} /> : undefined} />
        {game.done ? (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Traff" : "Du traff"} {done?.count ?? 0} {(done?.count ?? 0) === 1 ? "gang" : "ganger"} (mulig: {ringPossible(limit)})</p>
            <ScoreLine score={entryScore(game.state, "ring")} />
          </div>
        ) : game.running ? (
          <div className="ring-board" onPointerDown={tap} role="button" aria-label="Trykk når streken er over ballen">
            <svg viewBox="0 0 300 300" aria-hidden="true">
              <circle cx="150" cy="150" r="104" className="ring-track" />
              <circle cx="150" cy="150" r="68" className="ring-time-track" />
              <circle cx="150" cy="150" r="68" className="ring-time" strokeDasharray={`${(inner * share).toFixed(1)} ${inner.toFixed(1)}`} transform="rotate(-90 150 150)" />
              {flash && (() => { const p = point(flash.angle, 104); return <circle cx={p.x} cy={p.y} r="16" className={`ring-pop${flash.ok ? " is-hit" : " is-miss"}`} />; })()}
              <circle cx={ball.x} cy={ball.y} r="14" className="ring-ball" />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="ring-line" />
              <text x="150" y="164" textAnchor="middle" className="ring-score">{s.hits}</text>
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
type Splash = { id: number; lane: number; at: number };
const R0 = 1.5, R1 = 3.5, WINDOW = 0.26, LEAD = 3;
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
/** Rader som har passert ringen etter t sekunder spilletid (farten øker jevnt fra 1,5 til 3,5 rader i sekundet). Før start: nedtelling. */
const progressAt = (t: number, limit: number) => t < 0 ? R0 * t : R0 * t + ((R1 - R0) * t * t) / (2 * limit);
export function RhythmBlock({ door, calendar, readOnly = false, given }: Props) {
  const limit = RHYTHM_LIMITS.includes(door.rhythm!.timeLimit as never) ? door.rhythm!.timeLimit : 30;
  // Spilletiden pluss nedtellingen før brikkene kommer.
  const game = useTimedGame(calendar, door, "rhythm", limit + LEAD, readOnly, given);
  const notes = useMemo(() => rhythmChart(`${calendar.id}:${door.day}:rhythm`, Math.ceil(progressAt(limit, limit)) + 8), [calendar.id, door.day, limit]);
  const judged = useRef(new Map<number, "hit" | "miss">());
  const holds = useRef(new Map<number, number>());
  const score = useRef(0);
  const pressed = useRef(new Set<number>());
  const [splashes, setSplashes] = useState<Splash[]>([]);
  const splashId = useRef(0);
  useEffect(() => { score.current = game.session?.moves ?? 0; judged.current = new Map(); holds.current = new Map(); }, [game.startedAt]);
  const splash = (lane: number) => setSplashes((list) => [...list.filter((item) => performance.now() - item.at < 600), { id: ++splashId.current, lane, at: performance.now() }]);
  const playTime = () => game.elapsedNow() - LEAD;
  useFrame(game.running, () => {
    const now = progressAt(playTime(), limit);
    notes.forEach((note, index) => {
      if (judged.current.has(index)) return;
      if (holds.current.has(index)) {
        if (now >= note.row + note.len) { judged.current.set(index, "hit"); holds.current.delete(index); score.current += note.len; game.saveProgress({ moves: score.current }); splash(note.lane); }
      } else if (now > note.row + 1 + WINDOW) judged.current.set(index, "miss");
    });
  });
  useNoSelect(game.running);
  useAutoFinish(game, readOnly, () => void game.finish({ count: score.current }, 0, relativePoints(game.scoring.max, score.current, rhythmPossible(limit))));
  function press(lane: number, pointer: number) {
    if (!game.running) return;
    pressed.current.add(lane);
    const p = progressAt(playTime(), limit);
    const index = notes.findIndex((note, i) => note.lane === lane && !judged.current.has(i) && !holds.current.has(i) && Math.abs(note.row + 1 - p) <= WINDOW);
    if (index < 0) return;
    if (notes[index].len === 1) { judged.current.set(index, "hit"); score.current += 1; game.saveProgress({ moves: score.current }); splash(lane); }
    else holds.current.set(index, pointer);
  }
  function release(lane: number, pointer: number) {
    pressed.current.delete(lane);
    for (const [index, owner] of holds.current) if (owner === pointer) { holds.current.delete(index); judged.current.set(index, "miss"); }
  }
  if (!game.done && game.startedAt === null) return notStarted("rhythm", game, limit, readOnly);
  const ROW = 92, HIT = 352, HEIGHT = 400;
  const t = playTime(), p = progressAt(t, limit), now = performance.now();
  const holding = new Set([...holds.current.keys()].map((index) => notes[index].lane));
  return (
    <Section readOnly={readOnly} block="rhythm" title="Rytme">
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <Header block="rhythm" right={game.running ? <Clock remaining={Math.min(limit, game.remaining)} /> : undefined} />
        {game.done ? (
          <div className="quiz-result-message is-right" role="status">
            <p className="quiz-result-status">{readOnly ? "Traff" : "Du traff"} {game.done.value.count ?? 0} av {rhythmPossible(limit)} mulige</p>
            <ScoreLine score={entryScore(game.state, "rhythm")} />
          </div>
        ) : game.running ? (
          <div className="rhythm-board">
            <svg viewBox={`0 0 300 ${HEIGHT}`} aria-hidden="true">
              {[1, 2].map((lane) => <line key={lane} x1={lane * 100} x2={lane * 100} y1="0" y2={HEIGHT} className="rhythm-lane" />)}
              {Array.from({ length: 6 }, (_, i) => { const y = HIT + ROW / 2 - (Math.ceil(p) + i - p) * ROW; return <line key={i} x1="0" x2="300" y1={y} y2={y} className="rhythm-row" />; })}
              {LANE_COLORS.map((color, lane) => <rect key={lane} x={lane * 100 + 10} y={HIT - 26} width="80" height="52" rx="26" className={`rhythm-target${pressed.current.has(lane) ? " is-pressed" : ""}`} style={{ stroke: color }} />)}
              {notes.map((note, index) => {
                const state = judged.current.get(index), held = holds.current.has(index);
                if (state === "hit") return null;
                const head = HIT - (note.row + 1 - p) * ROW, tail = HIT - (note.row + note.len - p) * ROW;
                if (head < -ROW || tail > HEIGHT + ROW) return null;
                // Holdes den inne, spises brikken opp nedenfra i ringen.
                const bottom = (held ? Math.min(head, HIT) : head) + 20, top = tail - 20, color = LANE_COLORS[note.lane];
                if (bottom - top < 8) return null;
                return (
                  <g key={index} opacity={state === "miss" ? 0.25 : 1}>
                    <rect x={note.lane * 100 + 16} y={top} width="68" height={bottom - top} rx="20" fill={color} />
                    {note.len > 1 && bottom - top > 60 && <>
                      <path d={`M${note.lane * 100 + 50} ${top + 16}l-9 9m9-9 9 9m-9-9v${Math.max(8, bottom - top - 48)}`} stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
                      <text x={note.lane * 100 + 50} y={bottom - 10} textAnchor="middle" className="rhythm-hold">hold</text>
                    </>}
                  </g>
                );
              })}
              {[...holding].map((lane) => <g key={`h${lane}`}>{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={lane * 100 + 50 + Math.sin(now / 90 + i * 1.3) * 26} cy={HIT - 4 + Math.cos(now / 110 + i) * 10} r="4" fill={LANE_COLORS[lane]} />)}</g>)}
              {splashes.filter((item) => now - item.at < 450).map((item) => {
                const k = (now - item.at) / 450;
                return <g key={item.id} opacity={1 - k}>{Array.from({ length: 8 }, (_, i) => { const angle = (i / 8) * Math.PI * 2; return <circle key={i} cx={item.lane * 100 + 50 + Math.cos(angle) * (10 + k * 46)} cy={HIT + Math.sin(angle) * (6 + k * 30)} r={6 * (1 - k) + 1.5} fill={LANE_COLORS[item.lane]} />; })}</g>;
              })}
              <text x="150" y="32" textAnchor="middle" className="rhythm-score">{score.current}</text>
              {t < 0 && <text x="150" y="210" textAnchor="middle" className="rhythm-countdown">{Math.ceil(-t)}</text>}
            </svg>
            <div className="rhythm-lanes">
              {[0, 1, 2].map((lane) => <button key={lane} type="button" aria-label={`Bane ${lane + 1}`}
                onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture?.(event.pointerId); press(lane, event.pointerId); }}
                onPointerUp={(event) => release(lane, event.pointerId)} onPointerCancel={(event) => release(lane, event.pointerId)}
                onContextMenu={(event) => event.preventDefault()} />)}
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
/** Forhåndsvisning: eksemplene byr (én venter), og eieren kan se resultatet som når runden er avgjort. */
function exampleBid(calendar: AdventCalendar, door: Door, pot: number, mine: number | null, reveal: boolean): BidView {
  const size = door.bid?.groupSize ? Math.min(door.bid.groupSize, EXAMPLE_NAMES.length + 1) : EXAMPLE_NAMES.length + 1;
  const available = 300;
  const others: BidMember[] = EXAMPLE_NAMES.slice(0, size - 1).map((name, index, list) => ({ id: name, name, self: false, done: reveal || index < list.length - 1, bid: Math.round(exampleRandom(calendar.id, door.day, name, "bid") * pot * 1.2) }));
  const members = [{ id: "self", name: "Du", self: true, done: mine !== null, bid: mine }, ...others];
  if (mine === null || !reveal) return { pot, available, bid: mine, ended: false, members: members.map((member) => ({ ...member, bid: member.self ? mine : null })) };
  const top = Math.max(...members.map((member) => member.bid ?? 0)), winners = members.filter((member) => member.bid === top).length;
  return { pot, available, bid: mine, ended: true, members: members.sort((a, b) => (b.bid ?? 0) - (a.bid ?? 0)), points: mine === top ? Math.round(pot / winners) : -mine };
}
export function BidBlock({ door, calendar, readOnly = false, given }: Props) {
  const entries = useEntries(calendar, door.day, readOnly, given);
  const pot = Math.max(0, Math.min(100, door.bid?.maxScore ?? 100));
  const [view, setView] = useState<BidView | null>(null), [error, setError] = useState(""), [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState(false);
  const openKey = `luke:bid-open:${calendar.id}:${door.day}`;
  const [open, setOpen] = useState(false);
  useEffect(() => { try { setOpen(sessionStorage.getItem(openKey) === "1"); } catch { /* Start på nytt. */ } }, [openKey]);
  const mine = entries.state?.entries.bid?.value.bid ?? null;
  useEffect(() => {
    if (readOnly) return;
    if (!entries.remote) { setView(exampleBid(calendar, door, pot, mine, reveal)); return; }
    if (!entries.user) return;
    let alive = true;
    const load = () => void rpcForUser(entries.user!.id, "get_luke_bid", { p_calendar_id: calendar.id, p_day: door.day }).then(({ data, error }) => {
      if (!alive) return;
      if (error) setError(authMessage(error)); else { setError(""); setView(data as BidView); }
    });
    load();
    const timer = setInterval(() => { if (document.visibilityState === "visible") load(); }, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, [entries.remote, entries.user?.id, calendar.id, door.day, mine, reveal]);
  const amount = /^\d{1,6}$/.test(text.trim()) ? Number(text.trim()) : null;
  const available = Math.max(0, view?.available ?? 0);
  async function bid() {
    if (amount === null || amount > available || busy) return;
    if (!(await askConfirm({ title: `By ${amount} poeng?`, message: `Vinner du, får du potten på ${pot} poeng. Taper du, mister du ${amount} poeng. Budet kan ikke endres.`, confirm: "By" }))) return;
    setBusy(true); setError("");
    try { await entries.submit("bid", { bid: amount }, { points: entries.remote ? 0 : exampleBid(calendar, door, pot, amount, true).points ?? 0 }); }
    catch (failure) { setError(authMessage(failure)); } finally { setBusy(false); }
  }
  const placed = view?.bid ?? mine;
  const hasBid = placed !== null && placed !== undefined;
  const result = !!view?.ended && hasBid;
  if (readOnly) return (
    <Section readOnly block="bid" title="Hemmelig bud">
      <div className="timed-quiz timed-quiz-idle"><strong>Hemmelig bud</strong><p>{mine === null ? "Bød ikke." : `Bød ${mine} poeng.`}</p>{mine !== null && <ScoreLine score={entryScore(entries.state, "bid")} />}</div>
    </Section>
  );
  if (!open && !hasBid) return (
    <Section block="bid" title="Hemmelig bud" badge={{ max: pot, minus: 0 }}>
      <div className="timed-quiz timed-quiz-start">
        <button type="button" className="timed-quiz-tap" onClick={(event) => { const box = event.currentTarget.closest(".competition-block"); try { sessionStorage.setItem(openKey, "1"); } catch { /* Bare denne gangen. */ } setOpen(true); centerCompetition(box); }}>
          <Icon name="tap" size={34} />
          <strong>Trykk for å starte Hemmelig bud</strong>
          <span className="timed-quiz-limit"><Icon name="gavel" size={15} />Potten er {pot} poeng</span>
          <span className="timed-quiz-warning">By av poengene dine uten å vite hva de andre byr. Høyeste bud vinner potten, de andre taper det de bød. Ingen ser budene før alle har budt eller dagen er over.</span>
        </button>
      </div>
    </Section>
  );
  const others = (view?.members ?? []).filter((member) => !member.self);
  const winnerBid = result ? Math.max(...view!.members.map((member) => member.bid ?? -1)) : null;
  return (
    <Section block="bid" title="Hemmelig bud" badge={{ max: pot, minus: 0 }}>
      <div className="number-game bid-game">
        <div className="bid-facts">
          <div><span>Potten</span><strong>{pot} p</strong></div>
          <div><span>{hasBid ? "Ditt bud" : "Dine poeng"}</span><strong>{hasBid ? `${placed} p` : `${available} p`}</strong>
            {!hasBid && amount !== null && amount > 0 && <small className={amount > available ? "is-over" : ""}>− {amount} = {available - amount} p</small>}</div>
        </div>
        {!hasBid && (
          <div className="bid-form">
            <input type="text" inputMode="numeric" pattern="[0-9]*" placeholder="Ditt bud i poeng" aria-label="Ditt bud i poeng" value={text} onChange={(event) => setText(event.target.value.replace(/\D/g, "").slice(0, 6))} />
            <button type="button" className="button primary" disabled={amount === null || amount > available || busy} onClick={() => void bid()}>{busy ? "Byr …" : "By"}</button>
          </div>
        )}
        {result ? (
          <div className={`quiz-result-message ${(view?.points ?? 0) > 0 ? "is-right" : "is-wrong"}`} role="status">
            <p className="quiz-result-status">{(view?.points ?? 0) > 0 ? "Du vant potten!" : (view?.points ?? 0) < 0 ? `Du tapte budet ditt på ${placed} poeng` : "Du bød 0 og tapte ingenting"}</p>
            <ScoreLine score={entryScore(entries.state, "bid") ?? { points: view?.points ?? 0, done: true }} />
          </div>
        ) : hasBid ? (
          <p className="field-help" role="status">Du bød {placed} poeng. Resultatet kommer når alle {view?.all ? "" : "i gruppen "}har budt, eller når dagen er over ({others.filter((member) => member.done).length} av {others.length} har budt).</p>
        ) : null}
        {others.length > 0 && <div className="bid-opponents">
          <span className="bid-label">{view?.all ? "Mot alle" : others.length === 1 ? "Motstander" : "Motstandere"}</span>
          <ul>{(result ? view!.members : others).map((member) => (
            <li key={member.id} className={`${member.self ? "is-self" : ""}${result && member.bid === winnerBid ? " is-winner" : ""}`}>
              <AvatarFigure className="leaderboard-avatar" value={member.avatar ?? null} seed={member.name} />
              <span>{member.self ? "Du" : member.name}</span>
              {result ? <strong>{member.bid ?? "–"}{member.bid !== null && member.bid !== undefined ? " p" : ""}</strong> : member.done ? <small className="bid-done"><Icon name="check" size={13} />Har budt</small> : <small className="bid-waiting">Venter</small>}
            </li>
          ))}</ul>
        </div>}
        {!entries.remote && hasBid && !result && <button type="button" className="button secondary small-button bid-reveal" onClick={() => setReveal(true)}>Se resultatet (bare i forhåndsvisningen)</button>}
        {(error || entries.error) && <p className="form-error" role="alert">{error || entries.error}</p>}
        <EntryNote note={door.bid} sender={calendar.sender} show={result} />
      </div>
    </Section>
  );
}
