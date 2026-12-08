"use client";
/* Tårn, Slå nissen, Trykk, Rytme og Kjøp potten. */
import { backgroundOk } from "@/lib/cloud/shared-rpc";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { AdventCalendar, Door, EntryBlock } from "@/lib/model";
import { RHYTHM_END, RHYTHM_LIMITS, rhythmPossible, rhythmProgress, ringDistance, ringPossible, ringSpeed } from "@/lib/model";
import { relativePoints } from "@/lib/scoring";
import { EXAMPLE_NAMES, exampleRandom } from "@/lib/examples";
import { authMessage, rpcForUser } from "@/lib/cloud/client";
import { askConfirm } from "@/lib/confirm";
import { useAccount } from "./account-provider";
import { useDemo } from "./demo-context";
import { centerCompetition, confirmStart } from "@/lib/center-competition";
import { Icon } from "./icons";
import { AvatarFigure } from "./avatar";
import type { Avatar } from "@/lib/avatar";
import { ScoreLine } from "./score-parts";
import { EntryNote, GAME_END, GAME_LEAD, GameCountdown, GameTimeBar, giftPalette, GameFailure, GameHeader, GameStart, NotPlayed, Section, entryIcons, entryNames, entryScore, useEntries, useTimedGame, type EntryState, type GameBlock } from "./competition-blocks";

type Props = { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState };
const LEAD = GAME_LEAD;

/** Kjører step hver skjermoppdatering mens spillet går (uten å tegne komponenten på nytt). */
export function useLoop(running: boolean, step: (dt: number) => void) {
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!running) return;
    let frame = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      stepRef.current(dt);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [running]);
}
/** Som useLoop, men tegner komponenten på nytt hver gang (enkle spill). */
export function useFrame(running: boolean, step?: (dt: number) => void) {
  const [, setTick] = useState(0);
  useLoop(running, (dt) => { step?.(dt); setTick((tick) => (tick + 1) % 1000000); });
}
/** Mens et spill går: ingen markering, «hold inne»-meny eller zoom på telefonen. */
export function useGameTouch(running: boolean, board: React.RefObject<HTMLElement | null>) {
  const demo = !!useDemo(), active = running && !demo;
  useEffect(() => {
    if (!active) return;
    document.body.classList.add("game-active");
    const block = (event: Event) => event.preventDefault();
    document.addEventListener("selectstart", block);
    document.addEventListener("contextmenu", block);
    const element = board.current;
    // Berøringer på brettet skal bare være spilltrykk (ikke zoom, rulling eller forstørrelsesglass).
    element?.addEventListener("touchstart", block, { passive: false });
    element?.addEventListener("touchmove", block, { passive: false });
    element?.addEventListener("touchend", block, { passive: false });
    element?.addEventListener("dblclick", block);
    return () => {
      document.body.classList.remove("game-active");
      document.removeEventListener("selectstart", block); document.removeEventListener("contextmenu", block);
      element?.removeEventListener("touchstart", block); element?.removeEventListener("touchmove", block); element?.removeEventListener("touchend", block); element?.removeEventListener("dblclick", block);
    };
  }, [active, board]);
}
const Countdown = GameCountdown;
/** Resultatet, med beste kombo der spillet har det. Rulles fram når spillet er ferdig (se showResult i center-competition.ts). */
export function Result({ text, score, best }: { text: string; score: Parameters<typeof ScoreLine>[0]["score"]; best?: number }) {
  return <div className="quiz-result-message is-right" role="status"><p className="quiz-result-status">{text}</p>
    {best !== undefined && <p className="result-combo">Beste kombo: {best}</p>}<ScoreLine score={score} /></div>;
}
/** Starter spillet eller viser «Ikke spilt» i oversikten. Kalles som funksjon, så boksen (Section) blir den samme når spillet starter og kan rulles fram. */
export function notStarted(block: GameBlock, game: ReturnType<typeof useTimedGame>, limit: number, readOnly: boolean) {
  if (readOnly) return <Section readOnly block={block} title={entryNames[block]}><NotPlayed block={block} /></Section>;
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
/** En gave sett ovenfra på skrå. rx/rz er midten av båndet (gaven den kom fra), så en avkuttet bit beholder båndet der det var. */
/** Tårnet til lagring: hver gave som [x, z, w, d, rx, rz, whole] (avrundet). */
function packTower(list: Slab[]): number[][] {
  const r = (value: number) => Math.round(value * 1e4) / 1e4;
  return list.map((slab) => [slab.x, slab.z, slab.w, slab.d, ...(slab.rx !== undefined ? [slab.rx, slab.rz ?? 0, slab.whole ?? Math.min(slab.w, slab.d)] : [])].map(r));
}
function unpackTower(value: unknown): Slab[] | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const list = value.filter((item): item is number[] => Array.isArray(item) && item.length >= 4 && item.every((n) => typeof n === "number"));
  if (list.length !== value.length) return null;
  return list.map(([x, z, w, d, rx, rz, whole]) => rx === undefined ? { x, z, w, d } : { x, z, w, d, rx, rz, whole });
}
type Slab = { x: number; z: number; w: number; d: number; rx?: number; rz?: number; /** Størrelsen på gaven biten kom fra (bånd og sløyfe like store på alle bitene). */ whole?: number };
type Falling = { slab: Slab; y: number; born: number; color: string; behind: boolean };
const TOWER_SPEED = { low: 1.9, medium: 2.5, high: 3.3 } as const;
const LAYER = 0.24, RANGE = 1.55, UNIT = 92, FALL = 1.2, RIBBON = "#fbf3df";
const isoXY = (x: number, y: number, z: number) => [(x - z) * 0.866 * UNIT, (x + z) * 0.5 * UNIT - y * UNIT];
const iso = (x: number, y: number, z: number) => isoXY(x, y, z).map((value) => value.toFixed(1)).join(",");
/** Kalenderfargen, som glir jevnt lysere oppover (5 % per gave, opptil halvveis mot hvitt) og tilbake igjen. */
function layerColor(index: number) {
  const phase = index % 20, step = phase <= 10 ? phase : 20 - phase;
  return `color-mix(in srgb, var(--theme-color) ${100 - step * 5}%, #fff)`;
}
function Box({ slab, bottom, top, color, ribbon = RIBBON, bow = false, className }: { slab: Slab; bottom: number; top: number; color: string; ribbon?: string | null; bow?: boolean; className?: string }) {
  const { x, z, w, d } = slab;
  // Båndet og sløyfa blir mindre når gaven blir smal (ellers stikker de ut).
  const small = Math.min(w, d), whole = slab.whole ?? small, band = Math.min(0.075, whole * 0.16), cx = slab.rx ?? x + w / 2, cz = slab.rz ?? z + d / 2;
  const bowScale = Math.max(0.25, Math.min(1, whole / 0.7));
  const quad = (points: [number, number, number][]) => points.map(([px, py, pz]) => iso(px, py, pz)).join(" ");
  const shade = (base: string, amount: number) => `color-mix(in srgb, ${base} ${amount}%, #000)`;
  const bx0 = Math.max(x, cx - band), bx1 = Math.min(x + w, cx + band), bz0 = Math.max(z, cz - band), bz1 = Math.min(z + d, cz + band);
  const alongX = ribbon && bx1 > bx0, alongZ = ribbon && bz1 > bz0;
  const [px, py] = isoXY(cx, top, cz);
  return (
    <g className={className}>
      <polygon points={quad([[x, top, z + d], [x + w, top, z + d], [x + w, bottom, z + d], [x, bottom, z + d]])} style={{ fill: shade(color, 62) }} />
      {alongX && <polygon points={quad([[bx0, top, z + d], [bx1, top, z + d], [bx1, bottom, z + d], [bx0, bottom, z + d]])} style={{ fill: shade(ribbon!, 72) }} />}
      <polygon points={quad([[x + w, top, z], [x + w, top, z + d], [x + w, bottom, z + d], [x + w, bottom, z]])} style={{ fill: shade(color, 78) }} />
      {alongZ && <polygon points={quad([[x + w, top, bz0], [x + w, top, bz1], [x + w, bottom, bz1], [x + w, bottom, bz0]])} style={{ fill: shade(ribbon!, 86) }} />}
      <polygon points={quad([[x, top, z], [x + w, top, z], [x + w, top, z + d], [x, top, z + d]])} style={{ fill: color }} />
      {alongX && <polygon points={quad([[bx0, top, z], [bx1, top, z], [bx1, top, z + d], [bx0, top, z + d]])} style={{ fill: ribbon! }} />}
      {alongZ && <polygon points={quad([[x, top, bz0], [x + w, top, bz0], [x + w, top, bz1], [x, top, bz1]])} style={{ fill: ribbon! }} />}
      {/* Sløyfe på toppen (bare når midten av båndet er på denne biten) */}
      {bow && alongX && alongZ && small > 0.08 && <g transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${bowScale.toFixed(2)})`} style={{ fill: ribbon! }}>
        {/* Skygge på lokket, haler, løkker med mørk fold inni og blank kant, og knuten */}
        <ellipse cx="2" cy="4" rx="17" ry="5" fill="#000" opacity=".22" />
        <path d="M-1 1c-3 6-8 11-12 13l3 1c3-2 7-7 10-13ZM1 1c3 6 8 11 12 13l-3 1c-3-2-7-7-10-13Z" style={{ fill: shade(ribbon!, 80) }} />
        <path d="M0 0c-6-11-18-12-18-3 0 6 11 6 18 3Z" />
        <path d="M0 0c6-11 18-12 18-3 0 6-11 6-18 3Z" />
        <path d="M-1 0c-5-6-11-7-12-3 3 2 8 3 12 3ZM1 0c5-6 11-7 12-3-3 2-8 3-12 3Z" style={{ fill: shade(ribbon!, 72) }} />
        <path d="M-4-5c-4-3-9-4-11-1M4-5c4-3 9-4 11-1" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <circle r="4" style={{ fill: shade(ribbon!, 86) }} />
        <circle cx="-1.2" cy="-1.4" r="1.4" fill="#fff" opacity=".7" />
      </g>}
    </g>
  );
}
/** Tårnet som står (tegnes bare på nytt når en gave legges på). Bare den øverste har sløyfe synlig. */
const StackBoxes = memo(function StackBoxes({ stack, perfect }: { stack: Slab[]; perfect: number }) {
  // Perfekt plassert: et mykt lys som toner ut over lokket (ikke et filter, som kunne blinke hvitt i nettleseren).
  return <>{stack.slice(1).map((slab, index) => <g key={index}>
    <Box slab={slab} bottom={index * LAYER} top={(index + 1) * LAYER} color={layerColor(index + 1)} />
    {index === perfect && <polygon className="tower-glow" points={[[slab.x, slab.z], [slab.x + slab.w, slab.z], [slab.x + slab.w, slab.z + slab.d], [slab.x, slab.z + slab.d]].map(([px, pz]) => iso(px, (index + 1) * LAYER, pz)).join(" ")} />}
  </g>)}</>;
});
/** Kombo: «x3» spretter fram midt på brettet, under tallet (i kalenderfargen). */
function Combo({ value, x, y }: { value: number; x: number; y: number }) {
  // Tallet ligger i en gruppe flyttet dit det skal stå, så det spretter fram akkurat der (ikke inn fra siden).
  return value >= 2 ? <g transform={`translate(${x} ${y})`}><text key={value} x="0" y="0" textAnchor="middle" dominantBaseline="middle" className="game-combo">x{value}</text></g> : null;
}
export function TowerBlock({ door, calendar, readOnly = false, given }: Props) {
  const tower = door.tower!;
  const game = useTimedGame(calendar, door, "tower", 86400, readOnly, given);
  const speed = TOWER_SPEED[tower.speed] ?? TOWER_SPEED.medium;
  const [stack, setStack] = useState<Slab[]>([{ x: -0.5, z: -0.5, w: 1, d: 1 }]);
  const [falling, setFalling] = useState<Falling[]>([]);
  const [over, setOver] = useState(false), [perfect, setPerfect] = useState(0), [combo, setCombo] = useState(0);
  const moveStart = useRef(performance.now());
  const sent = useRef(false), best = useRef(0);
  const board = useRef<HTMLDivElement>(null);
  // Det ferdige tårnet blir stående etter spillet (som nissen i «Slå nissen»); lagres på enheten så det også vises senere.
  const towerKey = `luke:tower:${calendar.id}:${door.day}`;
  const [savedStack] = useState<Slab[] | null>(() => {
    if (readOnly) return null;
    try { const value = JSON.parse(window.localStorage.getItem(towerKey) ?? "null"); return Array.isArray(value) && value.length > 1 ? value as Slab[] : null; } catch { return null; }
  });
  const keepTower = (list: Slab[]) => { if (demo) return; try { window.localStorage.setItem(towerKey, JSON.stringify(list)); } catch {} };
  // Tårnet lagres også på tjeneren (etter innsendingen), så eieren og deltakerens andre enheter ser det i oversikten.
  const shareTower = (list: Slab[]) => {
    if (!game.remote || !game.user) return;
    void Promise.resolve(rpcForUser(game.user.id, "save_luke_tower_stack", { p_calendar_id: calendar.id, p_day: door.day, p_stack: packTower(list) })).catch(() => {});
  };
  const playing = game.startedAt !== null && !game.done && !readOnly && !over;
  // Nedtelling før gaven begynner å gli.
  // Gaven begynner å gli etter nedtellingen, som starter når spillet vises (rammen har vokst ferdig).
  const demo = !!useDemo();
  useEffect(() => { moveStart.current = performance.now() + (demo ? 0 : Math.max(0, (game.startedAt ?? 0) - Date.now()) + LEAD * 1000); }, [game.startedAt]);
  useFrame(playing || falling.some((item) => performance.now() - item.born < FALL * 1000));
  const waiting = playing && performance.now() < moveStart.current;
  useGameTouch(playing, board);
  const count = stack.length - 1;
  // Fortsatt etter at luka ble lukket midt i spillet: høyden som var nådd, sendes inn.
  useEffect(() => {
    if (readOnly || game.done || game.startedAt === null || sent.current) return;
    const saved = game.session?.moves ?? 0;
    if (saved > 0 && count === 0) { sent.current = true; setOver(true); void game.finish({ count: saved }, 0, game.scoring.max); }
  }, [game.startedAt, game.session?.moves]);
  const top = stack[stack.length - 1];
  const axis: "x" | "z" = stack.length % 2 === 1 ? "x" : "z";
  const elapsed = Math.max(0, (performance.now() - moveStart.current) / 1000);
  const travel = (elapsed * speed) % (4 * RANGE);
  const offset = travel < 2 * RANGE ? -RANGE + travel : 3 * RANGE - travel;
  // Ny gave: samme størrelse som toppen, med båndet midt på seg selv.
  const base = { x: top.x, z: top.z, w: top.w, d: top.d };
  const moving: Slab = axis === "x" ? { ...base, x: top.x + offset } : { ...base, z: top.z + offset };
  function place() {
    if (!playing || performance.now() < moveStart.current) return;
    let delta = offset;
    const size = axis === "x" ? top.w : top.d;
    const now = performance.now(), color = layerColor(count + 1);
    const centered = Math.abs(delta) < 0.033 * size + 0.008;
    if (centered) { delta = 0; setPerfect(now); setCombo((value) => { best.current = Math.max(best.current, value + 1); return value + 1; }); } else setCombo(0);
    const y = count * LAYER;
    const placed: Slab = axis === "x" ? { ...base, x: top.x + delta } : { ...base, z: top.z + delta };
    const rx = placed.x + placed.w / 2, rz = placed.z + placed.d / 2, whole = Math.min(placed.w, placed.d);
    if (Math.abs(delta) >= size) {
      // Bom: gaven faller ned først, så kommer resultatet.
      setFalling((list) => [...list, { slab: { ...placed, rx, rz, whole }, y, born: now, color, behind: delta < 0 }]);
      setOver(true); sent.current = true; keepTower(stack);
      const built = stack;
      setTimeout(() => void game.finish({ count, best: best.current }, 0, count > 0 ? game.scoring.max : 0).then(() => shareTower(built)), FALL * 1000);
      return;
    }
    const start = (axis === "x" ? top.x : top.z), lo = Math.max(start, start + delta), hi = Math.min(start + size, start + delta + size);
    const kept: Slab = axis === "x" ? { ...base, x: lo, w: hi - lo, rx, rz, whole } : { ...base, z: lo, d: hi - lo, rx, rz, whole };
    if (delta !== 0) {
      // Biten som stakk utenfor (med båndet der det var). Bak tårnet tegnes den bak, foran tegnes den foran.
      const cut: Slab = axis === "x" ? { ...base, x: delta > 0 ? hi : start + delta, w: Math.abs(delta), rx, rz, whole } : { ...base, z: delta > 0 ? hi : start + delta, d: Math.abs(delta), rx, rz, whole };
      setFalling((list) => [...list.filter((item) => now - item.born < FALL * 1000), { slab: cut, y, born: now, color, behind: delta < 0 }]);
    }
    setStack((list) => [...list, kept]);
    moveStart.current = now;
    game.saveProgress({ moves: count + 1 });
  }
  if (!game.done && game.startedAt === null) return notStarted("tower", game, 0, readOnly);
  const result = game.done?.value.count ?? count;
  // Ferdig: tårnet fra denne økten, ellers det lagrede (bare om høyden stemmer med resultatet).
  const serverStack = unpackTower(game.done?.value.stack);
  const finalStack = game.done && stack.length === 1
    ? (serverStack && serverStack.length - 1 === result ? serverStack : savedStack && savedStack.length - 1 === result ? savedStack : null) : null;
  const view = finalStack ?? stack, shownCount = view.length - 1;
  const height = shownCount * LAYER;
  const now = performance.now();
  const fallingGroup = (behind: boolean) => falling.filter((item) => item.behind === behind).map((item, index) => {
    const t = (now - item.born) / 1000;
    if (t > FALL) return null;
    const drop = 5 * t * t;
    return <g key={`${behind}${index}${item.born}`} opacity={Math.max(0, 1 - t / FALL)}><Box slab={item.slab} bottom={item.y - drop} top={item.y + LAYER - drop} color={item.color} /></g>;
  });
  const finished = !!game.done;
  // I oversikten (også eieren): det ferdige tårnet når det er lagret.
  const showBoard = readOnly ? !!finalStack && view.length > 1 : (!finished || view.length > 1);
  return (
    <Section readOnly={readOnly} block="tower" title="Tårn" badge={game.scoring}>
      <div className={`timed-quiz${playing ? " is-running" : ""}`}>
        <GameHeader block="tower" running={false} remaining={0} used={null} over={false} />
        {showBoard && (
          <div ref={board} className={`tower-board${finished ? " is-final" : ""}`} {...(finished ? {} : { role: "button", tabIndex: 0, "aria-label": "Legg gaven på tårnet",
            onPointerDown: (event: React.PointerEvent) => { event.preventDefault(); place(); }, onKeyDown: (event: React.KeyboardEvent) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); place(); } } })}>
            <svg viewBox="-190 -232 380 396" aria-hidden="true">
              <text className="tower-count" x="0" y="-136" textAnchor="middle">{shownCount}</text>
              {!finished && <Combo value={combo} x={0} y={-110} />}
              <g className="tower-world" style={{ transform: `translateY(${(height * UNIT).toFixed(1)}px)` }}>
                {fallingGroup(true)}
                <Box slab={view[0]} bottom={-4} top={0} color="color-mix(in srgb, var(--theme-color) 55%, #fff)" ribbon={null} />
                <StackBoxes stack={view} perfect={!finished && perfect && now - perfect < 400 ? count - 1 : -1} />
                {playing && <Box slab={moving} bottom={height} top={height + LAYER} color={layerColor(count + 1)} />}
                {fallingGroup(false)}
              </g>
            </svg>
            {count === 0 && playing && !waiting && <p className="tower-hint">Trykk for å legge på gaven</p>}
            {waiting && <Countdown value={Math.ceil((moveStart.current - performance.now()) / 1000)} />}
          </div>
        )}
        {(game.done || readOnly) && <Result best={game.done?.value.best} text={`${readOnly ? "Bygde" : "Du bygde"} et tårn på ${result} ${result === 1 ? "gave" : "gaver"}`} score={entryScore(game.state, "tower")} />}
        <EntryNote note={door.tower} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Slå nissen ---------------- */
/** Hvor forslått nissen er (0–7), ut fra antall slag og spilletiden. */
export function punchDamage(hits: number, limit: number) {
  // Per sekund spilletid. Med én finger av gangen (v431) klarer de raskeste rundt 7–8 slag i sekundet, så skadene kommer tidligere.
  const steps = [0.6, 1.4, 2.3, 3.3, 4.4, 5.5, 6.6];
  return steps.filter((step) => hits >= Math.max(1, Math.round(step * limit))).length;
}
/**
 * Nissen blir mer forslått og lei seg jo flere slag: 1 blåmerke på kinnet, 2 kutt ved øyet, 3 blått øye,
 * 4 revnet lue, 5 neseblod, 6 plaster, 7 nesten lukket øye og en tåre. Han ser lik ut når tiden er ute.
 */
export function BeatenSanta({ damage, hit = false }: { damage: number; hit?: boolean }) {
  const skin = "#f2c4a2", lip = "#7a2e2e";
  const mood = damage <= 1 ? 0 : damage <= 3 ? 1 : damage <= 5 ? 2 : 3;
  const mouth = mood === 0 ? "M90 162c6 5 14 5 20 0" : mood === 1 ? "M90 164h20" : mood === 2 ? "M90 166c6-4 14-4 20 0" : "M88 168c6-7 18-7 24 0";
  const brows = mood >= 2 ? ["M71 110l16-5", "M129 110l-16-5"] : mood === 1 ? ["M71 107h16", "M129 107h-16"] : ["M71 108c6-5 13-5 17-1", "M129 108c-6-5-13-5-17-1"];
  return (
    <svg className="punch-santa" viewBox="0 0 200 222" aria-hidden="true">
      {/* Ansikt og skjegg; lua ligger oppå hodet */}
      <ellipse cx="100" cy="128" rx="48" ry="43" fill={skin} />
      <circle cx="69" cy="138" r="8.5" fill="#f29b96" opacity=".5" />
      <circle cx="131" cy="138" r="8.5" fill="#f29b96" opacity=".5" />
      <path d="M54 134c-3 30 10 62 46 72 36-10 49-42 46-72-10 13-24 18-46 18s-36-5-46-18Z" fill="#fbf7f0" />
      {/* Lua: rød helt ned til kanten (ingen glipe mot den hvite kanten) */}
      <path d={damage >= 4 ? "M58 92C59 66 79 46 104 44c17-1 29 5 36 14l-6 6 8 4-7 6 5 7 4 11Z" : "M58 92C59 64 80 45 105 44c21-1 35 10 42 26l3 22Z"} fill="#c0392f" />
      {damage < 4 && <circle cx="150" cy="74" r="8.5" fill="#fbf7f0" />}
      <rect x="52" y="85" width="96" height="15" rx="7.5" fill="#fbf7f0" />
      {/* Øyne og bryn */}
      <path d={brows[0]} stroke="#fbf7f0" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d={brows[1]} stroke="#fbf7f0" strokeWidth="5" strokeLinecap="round" fill="none" />
      {damage >= 3 && <ellipse cx="121" cy="121" rx="12" ry="10" fill="#6d4c8f" opacity=".55" />}
      {hit ? (
        <path d="M73 118l8 4-8 4M127 118l-8 4 8 4" stroke="#3a2a2a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ) : <>
        <circle cx="79" cy="121" r="5" fill="#3a2a2a" />
        {damage >= 7 ? <path d="M114 122c4 2 9 2 13 0" stroke="#3a2a2a" strokeWidth="3" strokeLinecap="round" fill="none" /> : <circle cx="121" cy="121" r="5" fill="#3a2a2a" />}
      </>}
      {damage >= 7 && <path d="M74 127c-3 6-3 11 0 13 3-2 3-7 0-13Z" fill="#7cc3ea" />}
      {/* Nese, bart og munn */}
      <circle cx="100" cy="134" r="9" fill="#e89a86" />
      <path d="M100 146c-8-6-23-8-32 2 9 4 23 4 32-2Zm0 0c8-6 23-8 32 2-9 4-23 4-32-2Z" fill="#fbf7f0" />
      {damage >= 5 && <path d="M103 141q-3 7 0 13q3 3 5 0q0-6-5-13Z" fill="#b3261e" />}
      {hit ? <ellipse cx="100" cy="164" rx="10" ry="8" fill={lip} /> : <path d={mouth} stroke={lip} strokeWidth="4" strokeLinecap="round" fill="none" />}
      {/* Skader */}
      {damage >= 1 && <ellipse cx="63" cy="130" rx="8.5" ry="5.5" fill="#8a5aa6" opacity=".45" />}
      {damage >= 2 && <path d="M137 112l7 8M138 117l3-2M141 120l3-2" stroke="#b3261e" strokeWidth="2.5" strokeLinecap="round" />}
      {damage >= 6 && <path d="M128 142l10 8M126 150l14-6" stroke="#e9d7b8" strokeWidth="6" strokeLinecap="round" />}
    </svg>
  );
}
type Burst = { id: number; x: number; y: number };
export function PunchBlock({ door, calendar, readOnly = false, given }: Props) {
  const limit = door.punch!.timeLimit;
  const game = useTimedGame(calendar, door, "punch", limit + LEAD + GAME_END, readOnly, given);
  const demo = !!useDemo();
  const [hits, setHits] = useState(0), [bursts, setBursts] = useState<Burst[]>([]), [hitAt, setHitAt] = useState(0), [kick, setKick] = useState(1);
  const id = useRef(0);
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => { setHits(game.session?.moves ?? 0); }, [game.startedAt]);
  useAutoFinish(game, readOnly, () => void game.finish({ count: hits }, 0, hits > 0 ? game.scoring.max : 0));
  // Ansiktet etter et slag: tilbake etter 140 ms (klokka tegner ellers spillet på nytt 20 ganger i sekundet).
  const [, setCalm] = useState(0);
  useEffect(() => { if (!hitAt) return; const timer = setTimeout(() => setCalm((value) => value + 1), 150); return () => clearTimeout(timer); }, [hitAt]);
  useGameTouch(game.running, board);
  const play = game.elapsedNow() - LEAD, active = game.running && play >= 0 && play < limit;
  // Flere fingre går fint (f.eks. to tomler annenhver gang), men trykk i samme øyeblikk teller som ett slag:
  // et trykk under 45 ms etter forrige slag telles ikke.
  const lastHit = useRef(0);
  function punch(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!active) return;
    const now = performance.now();
    if (now - lastHit.current < 45) return;
    lastHit.current = now;
    const box = event.currentTarget.getBoundingClientRect();
    const burst = { id: ++id.current, x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 };
    setBursts((list) => [...list.slice(-5), burst]);
    setHitAt(performance.now()); setKick(Math.random() < 0.5 ? -1 : 1);
    setHits((value) => { const next = value + 1; game.saveProgress({ moves: next }); return next; });
  }
  if (!game.done && game.startedAt === null) return notStarted("punch", game, limit, readOnly);
  const count = game.done?.value.count ?? hits;
  const hit = active && performance.now() - hitAt < 140;
  return (
    <Section readOnly={readOnly} block="punch" title="Slå nissen" badge={game.scoring}>
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <GameHeader block="punch" running={game.running} remaining={Math.max(0, limit - Math.max(0, play))} used={null} over={false} />
        {game.running && <GameTimeBar limit={limit} left={Math.max(0, limit - Math.max(0, play))} />}
        <div ref={board} className={`punch-board${active ? " is-running" : ""}`} onPointerDown={punch} role={active ? "button" : undefined} aria-label={active ? "Slå nissen" : undefined}>
          <div key={hitAt} className={`punch-shake${hit ? " is-hit" : ""}`} style={{ ["--kick" as string]: `${kick * (4 + (Math.round(hitAt) % 5))}deg` }}>
            <BeatenSanta damage={demo ? punchDamage(count % 80, 10) : punchDamage(count, limit)} hit={hit} />
          </div>
          {bursts.map((burst) => <span key={burst.id} className="punch-burst" style={{ left: `${burst.x}%`, top: `${burst.y}%` }} aria-hidden="true" />)}
          {(game.running || game.done) && <span className="punch-count" aria-live="off">{count}</span>}
          {game.running && <Countdown value={game.countdown()} />}
        </div>
        {game.done ? <Result text={`${readOnly ? "Slo" : "Du slo"} nissen ${count} ${count === 1 ? "gang" : "ganger"}`} score={entryScore(game.state, "punch")} />
          : !game.running && <p className="field-help" role="status">Sender …</p>}
        <EntryNote note={door.punch} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Trykk ---------------- */
const RING_HIT = 12, RING_OVER = 26;
/** Julekula ligger litt innenfor midten av feltet, så den med hetta ser midtstilt ut. */
const BAUBLE_R = 100;
type RingState = { line: number; dir: 1 | -1; ball: number; turns: number; hits: number; tries: number; combo: number; best: number; flash: { at: number; ok: boolean; angle: number } | null; frameAt: number };
/** Ny ball: lenger unna jo fortere streken går, aldri helt inntil (snittet er det tjeneren regner med). */
function nextBall(line: number, dir: 1 | -1, turns: number) { return line + dir * ringDistance(turns) * (0.85 + Math.random() * 0.3); }
export function RingBlock({ door, calendar, readOnly = false, given }: Props) {
  const limit = door.ring!.timeLimit;
  // Nedtelling, spilletid og et lite opphold før resultatet.
  const game = useTimedGame(calendar, door, "ring", limit + LEAD + GAME_END, readOnly, given);
  // Forhåndsvisning: treet går like fort hele tiden.
  const demo = !!useDemo();
  const state = useRef<RingState>({ line: -90, dir: 1, ball: nextBall(-90, 1, 0), turns: 0, hits: 0, tries: 0, combo: 0, best: 0, flash: null, frameAt: 0 });
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hits = game.session?.moves ?? 0, misses = game.session?.misses ?? 0;
    state.current = { ...state.current, hits, tries: hits + misses, turns: hits + misses };
  }, [game.startedAt]);
  const play = () => game.elapsedNow() - LEAD;
  const live = () => { const t = play(); return t >= 0 && t < limit; };
  function judge(ok: boolean) {
    const s = state.current;
    s.tries++; if (ok) { s.hits++; s.combo++; s.best = Math.max(s.best, s.combo); } else s.combo = 0;
    s.flash = { at: performance.now(), ok, angle: s.ball };
    s.dir = (s.dir === 1 ? -1 : 1); if (!demo) s.turns++;
    s.ball = nextBall(s.line, s.dir, s.turns);
    game.saveProgress({ moves: s.hits, misses: s.tries - s.hits });
    setShown({ hits: s.hits, combo: s.combo, flash: s.flash });
  }
  // Streken, gaven og tidsringen flyttes direkte hver skjermoppdatering (ingen ny tegning av spillet, ingen hakking).
  const ballRef = useRef<SVGGElement>(null), treeRef = useRef<SVGGElement>(null), arcRef = useRef<SVGCircleElement>(null);
  const [shown, setShown] = useState<{ hits: number; combo: number; flash: RingState["flash"] }>({ hits: 0, combo: 0, flash: null });
  useEffect(() => { setShown({ hits: state.current.hits, combo: 0, flash: null }); }, [game.startedAt]);
  useLoop(game.running, (dt) => {
    const s = state.current;
    s.frameAt = performance.now();
    if (live()) {
      s.line += s.dir * ringSpeed(s.turns) * dt;
      // Avstanden måles langs veien treet går (ikke korteste vei rundt ringen), så en kule mer enn en halv runde unna ikke ser ut som passert.
      if ((s.ball - s.line) * s.dir < -RING_OVER) judge(false);
    }
    const at = (angle: number, radius: number) => [150 + radius * Math.cos((angle * Math.PI) / 180), 150 + radius * Math.sin((angle * Math.PI) / 180)];
    const [bx, by] = at(s.ball, BAUBLE_R);
    // Kula henger alltid likt (oppheng utover), og juletreet går rundt med toppen utover.
    ballRef.current?.setAttribute("transform", `translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${(s.ball + 90).toFixed(1)})`);
    treeRef.current?.setAttribute("transform", `rotate(${s.line.toFixed(2)} 150 150)`);
    const circle = 2 * Math.PI * 68, left = Math.min(1, Math.max(0, limit - Math.max(0, play())) / limit);
    arcRef.current?.setAttribute("stroke-dasharray", `${(circle * left).toFixed(1)} ${circle.toFixed(1)}`);
  });
  useGameTouch(game.running, board);
  useAutoFinish(game, readOnly, () => void game.finish({ count: state.current.hits, tries: state.current.tries, best: state.current.best }, 0, relativePoints(game.scoring.max, state.current.hits, ringPossible(limit))));
  function tap(event: React.PointerEvent) {
    event.preventDefault();
    if (!game.running || !live()) return;
    const s = state.current;
    // Streken der den er akkurat nå (ikke ved forrige skjermoppdatering), så treffsonen er lik hver gang.
    const line = s.line + s.dir * ringSpeed(s.turns) * Math.min(0.05, Math.max(0, (performance.now() - s.frameAt) / 1000));
    // Gaven foran streken: må nesten være nådd (8 grader). Streken litt forbi: inntil 12 grader.
    const ahead = (s.ball - line) * s.dir;
    judge(ahead <= 8 && ahead >= -RING_HIT);
  }
  if (!game.done && game.startedAt === null) return notStarted("ring", game, limit, readOnly);
  const s = state.current, t = play();
  const point = (angle: number, radius: number) => ({ x: 150 + radius * Math.cos((angle * Math.PI) / 180), y: 150 + radius * Math.sin((angle * Math.PI) / 180) });
  const ball = point(s.ball, BAUBLE_R);
  const flash = shown.flash && performance.now() - shown.flash.at < 350 ? shown.flash : null;
  const done = game.done?.value;
  const playing = game.running && t < limit;
  const share = Math.min(1, Math.max(0, limit - Math.max(0, t)) / limit), inner = 2 * Math.PI * 68;
  const showBoard = !readOnly && game.running;
  return (
    <Section readOnly={readOnly} block="ring" title="Trykk" badge={game.scoring}>
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <GameHeader block="ring" running={game.running} remaining={Math.max(0, limit - Math.max(0, t))} used={null} over={false} />
        {game.running && <GameTimeBar limit={limit} left={Math.max(0, limit - Math.max(0, t))} />}
        {showBoard && (
          <div ref={board} className="ring-board" onPointerDown={tap} role="button" aria-label="Trykk når juletreet er over julekula">
            <svg viewBox="0 0 300 300" aria-hidden="true">
              <circle cx="150" cy="150" r="104" className="ring-track" />
              <circle cx="150" cy="150" r="68" className="ring-time-track" />
              <circle ref={arcRef} cx="150" cy="150" r="68" className="ring-time" strokeDasharray={`${(inner * share).toFixed(1)} ${inner.toFixed(1)}`} transform="rotate(-90 150 150)" />
              {playing && flash && (() => { const p = point(flash.angle, BAUBLE_R); return <circle key={flash.at} cx={p.x} cy={p.y} r="16" className={`ring-pop${flash.ok ? " is-hit" : " is-miss"}`} />; })()}
              {/* Julekula man skal treffe (kalenderfargen) */}
              <g ref={ballRef} transform={`translate(${ball.x.toFixed(1)} ${ball.y.toFixed(1)}) rotate(${(s.ball + 90).toFixed(1)})`}>
                <circle r="12.5" className="ring-bauble" />
                <rect x="-4" y="-16" width="8" height="5" rx="1.5" fill="#d9b24c" />
                <circle cy="-18" r="2.2" fill="none" stroke="#d9b24c" strokeWidth="1.4" />
                <circle cx="-4" cy="-4" r="3.4" fill="#fff" opacity=".45" />
              </g>
              {/* Juletreet (det som før var streken): smalt og innenfor feltet */}
              <g ref={treeRef} transform={`rotate(${s.line.toFixed(2)} 150 150)`} className="ring-tree">
                <rect x="234" y="148" width="7" height="4" rx="1" fill="#7a4b2a" />
                <polygon points="240,141 259,150 240,159" fill="#2f7a4b" />
                <polygon points="248,143 265,150 248,157" fill="#378a55" />
                <polygon points="255,145 270,150 255,155" fill="#3f9960" />
              </g>
              {t >= 0 && <text x="150" y="162" textAnchor="middle" className="ring-score">{done?.count ?? shown.hits}</text>}
              <Combo value={shown.combo} x={150} y={186} />
            </svg>
            {game.running && <Countdown value={game.countdown()} />}
          </div>
        )}
        {game.done ? <Result best={done?.best} text={`${readOnly ? "Traff" : "Du traff"} ${done?.count ?? 0} av ${ringPossible(limit)} mulige`} score={entryScore(game.state, "ring")} />
          : !game.running && <p className="field-help" role="status">Sender …</p>}
        <EntryNote note={door.ring} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Rytme ---------------- */
/** Spilletiden i velgerens forhåndsvisning (sekunder). */
const DEMO_RHYTHM = 140;
type Note = { lane: number; row: number; len: number };
const WINDOW = 0.46, ROW = 92, HIT = 352, HEIGHT = 400;
/** Lange gaver er snillere: de kan trykkes litt senere og slippes litt før slutten (i rader). */
const HOLD_LATE = 0.75, HOLD_EARLY = 0.5;
const LANE_COLORS = ["#c0505a", "#e0ad45", "#5b7fb0"];
/** Brikkene: én per rad (aldri to ved siden av hverandre), noen lange. Samme for alle den dagen. */
function rhythmChart(seed: string, rows: number): Note[] {
  const notes: Note[] = [];
  let row = 0, previous = -1;
  while (row < rows) {
    const random = (part: string) => exampleRandom(seed, row, part);
    let lane = Math.floor(random("lane") * 3);
    if (lane === previous && random("again") < 0.6) lane = (lane + 1 + Math.floor(random("shift") * 2)) % 3;
    // Lange gaver er alltid tre ruter.
    const long = 3;
    // Den første lange gaven kommer tidlig (rad 3), mens det ennå går sakte, så man rekker å lese «hold inne».
    const len = row === 3 && rows > 8 ? long : row > 3 && row + long <= rows && random("long") < 0.11 ? long : 1;
    notes.push({ lane, row, len });
    previous = lane; row += len;
  }
  return notes;
}
/** Brikkene er gaver i banefargen med lokk, bånd på langs og tvers og sløyfe. Lange gaver har «hold inne» under seg. */
function NoteShape({ note }: { note: Note }) {
  const head = HIT - (note.row + 1) * ROW, tail = HIT - (note.row + note.len) * ROW;
  const bottom = head + 22, top = tail - 22, color = LANE_COLORS[note.lane], x = note.lane * 100;
  const height = bottom - top, ribbon = "#fbf3df", lid = 11;
  return (
    <>
      <rect x={x + 20} y={top + lid - 2} width="60" height={height - lid + 2} rx="5" fill={color} />
      <rect x={x + 16} y={top} width="68" height={lid} rx="4" fill={color} />
      <rect x={x + 16} y={top} width="68" height={lid} rx="4" fill="#000" opacity=".12" />
      <rect x={x + 45} y={top} width="10" height={height} fill={ribbon} />
      <rect x={x + 20} y={top + lid + (height - lid) / 2 - 4} width="60" height="8" fill={ribbon} />
      <path d={`M${x + 50} ${top + 1}c-9-10-19-8-17-1Zm0 0c9-10 19-8 17-1Z`} fill={ribbon} />
      {note.len > 1 && <text x={x + 50} y={bottom + 15} textAnchor="middle" className="rhythm-hold" style={{ fill: color }}>hold inne</text>}
    </>
  );
}
/** Brikkene og radene tegnes én gang og flyttes samlet. Treff, bom og hold endres direkte på brikken (ingen ny tegning, ingen hakking). */
const NoteLayer = memo(function NoteLayer({ notes, rows, layer, clip }: { notes: Note[]; rows: number; layer: React.RefObject<SVGGElement | null>; clip: string }) {
  return (
    <g ref={layer}>
      {/* Én klippeflate per bane: en lang gave som holdes inne, spises der fingeren er. */}
      <defs>{[0, 1, 2].map((lane) => <clipPath key={lane} id={`${clip}-${lane}`} clipPathUnits="userSpaceOnUse"><rect className="rhythm-clip" data-lane={lane} x="0" y={-100000} width="300" height={100000 + HIT + 24} /></clipPath>)}</defs>
      {Array.from({ length: rows + 8 }, (_, k) => <line key={k} x1="0" x2="300" y1={HIT + ROW / 2 - k * ROW} y2={HIT + ROW / 2 - k * ROW} className="rhythm-row" />)}
      {notes.map((note, index) => <g key={index} data-note={index}><NoteShape note={note} /></g>)}
    </g>
  );
});
type Splash = { id: number; lane: number; y: number };
/** Faste «tilfeldige» tall for sprut og gnister (samme hver gang, ingen ny tegning). */
const jitter = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
const SPRAY = Array.from({ length: 34 }, (_, i) => {
  const angle = Math.PI * (1.08 + jitter(i) * 0.84), reach = 50 + jitter(i + 40) * 70;
  return { x0: (jitter(i + 7) - 0.5) * 40, dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach - 10, r: 2.5 + jitter(i + 3) * 5, delay: Math.round(jitter(i + 11) * 420), time: Math.round(320 + jitter(i + 19) * 220) };
});
const BURST = Array.from({ length: 26 }, (_, i) => {
  const angle = (i / 26) * Math.PI * 2 + jitter(i + 90) * 0.4, reach = 50 + jitter(i + 100) * 70;
  return { dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach * 0.75 - 14, r: 2.5 + jitter(i + 110) * 6, time: Math.round(380 + jitter(i + 120) * 200) };
});
export function RhythmBlock({ door, calendar, readOnly = false, given }: Props) {
  // Forhåndsvisning: jevn fart (ingen økning) i over to minutter, så starter den på nytt.
  const demo = !!useDemo();
  const limit = demo ? DEMO_RHYTHM : RHYTHM_LIMITS.includes(door.rhythm!.timeLimit as never) ? door.rhythm!.timeLimit : 30;
  const progress = (t: number) => demo ? 1.8 * t : rhythmProgress(t, limit);
  // Nedtelling pluss spilletiden. Det siste sekundet kommer det ingen brikker.
  const game = useTimedGame(calendar, door, "rhythm", limit + LEAD + GAME_END, readOnly, given);
  const rows = demo ? Math.floor(1.8 * (limit - RHYTHM_END)) : rhythmPossible(limit);
  const notes = useMemo(() => rhythmChart(`${calendar.id}:${door.day}:rhythm`, rows), [calendar.id, door.day, rows]);
  const judged = useRef(new Map<number, "hit" | "miss">());
  /** Lange gaver som holdes inne: hvilken finger, og hvor fingeren er (y på brettet). */
  const holds = useRef(new Map<number, { pointer: number; y: number }>());
  const score = useRef(0), best = useRef(0);
  const [holding, setHolding] = useState<number[]>([]), [count, setCount] = useState(0), [shown, setShown] = useState(0);
  const [splashes, setSplashes] = useState<Splash[]>([]), [combo, setCombo] = useState(0);
  const splashId = useRef(0);
  const layer = useRef<SVGGElement>(null), board = useRef<HTMLDivElement>(null);
  const clip = `rhythm-cut-${door.day}`;
  useEffect(() => { score.current = game.session?.moves ?? 0; setShown(score.current); judged.current = new Map(); holds.current = new Map(); setHolding([]); }, [game.startedAt]);
  const noteElement = (index: number) => layer.current?.querySelector<SVGGElement>(`[data-note="${index}"]`);
  const syncHolding = () => setHolding([...new Set([...holds.current.keys()].map((index) => notes[index].lane))]);
  /** Der gaven er på skjermen nå (bunnen og toppen, i brettets koordinater). Gaver som har nådd linja, «spises» der. */
  const noteSpan = (note: Note, p: number) => ({
    bottom: HIT - (note.row + 1) * ROW + 22 + p * ROW,
    top: HIT - (note.row + note.len) * ROW - 22 + p * ROW,
  });
  const splash = (lane: number, y = HIT) => {
    const id = ++splashId.current;
    setSplashes((list) => [...list.slice(-6), { id, lane, y: Math.min(HIT, y) }]);
    setTimeout(() => setSplashes((list) => list.filter((item) => item.id !== id)), 640);
  };
  const hit = (index: number, points: number, at?: number) => {
    judged.current.set(index, "hit"); score.current += points; setShown(score.current);
    const element = noteElement(index); if (element) element.style.display = "none";
    const note = notes[index], span = noteSpan(note, progress(playTime()));
    game.saveProgress({ moves: score.current }); splash(note.lane, at ?? (span.top + span.bottom) / 2); setCombo((value) => { best.current = Math.max(best.current, value + 1); return value + 1; });
  };
  const miss = (index: number) => {
    judged.current.set(index, "miss"); setCombo(0);
    const element = noteElement(index); if (element) { element.removeAttribute("clip-path"); element.setAttribute("opacity", "0.25"); }
  };
  const playTime = () => game.elapsedNow() - LEAD;
  const running = game.running && !readOnly;
  useLoop(running, () => {
    const t = playTime(), p = progress(t);
    layer.current?.setAttribute("transform", `translate(0 ${(p * ROW).toFixed(2)})`);
    const next = game.countdown();
    setCount((value) => value === next ? value : next);
    let released = false;
    notes.forEach((note, index) => {
      if (judged.current.has(index)) return;
      const held = holds.current.get(index);
      if (held) {
        // Gaven spises der fingeren er, og er klar når hele gaven er spist.
        layer.current?.querySelector(`.rhythm-clip[data-lane="${note.lane}"]`)?.setAttribute("height", String(100000 + held.y - p * ROW));
        if (noteSpan(note, p).top >= held.y) { holds.current.delete(index); hit(index, note.len, held.y); released = true; }
      } else if (p > note.row + 1 + (note.len > 1 ? HOLD_LATE : WINDOW)) miss(index);
    });
    if (released) syncHolding();
    // Fontenen spruter der fingeren spiser gaven.
    for (const [index, held] of holds.current) {
      board.current?.querySelector(`[data-fountain="${notes[index].lane}"]`)?.setAttribute("transform", `translate(0 ${(held.y - (HIT - 10)).toFixed(1)})`);
    }
  });
  useGameTouch(running, board);
  useAutoFinish(game, readOnly, () => void game.finish({ count: score.current, best: best.current }, 0, relativePoints(game.scoring.max, score.current, rhythmPossible(limit))));
  /** Trykk rett på en gave, hvor som helst mens den er på skjermen. Lange gaver holdes inne. */
  /** Fingerens plass på brettet (brettets koordinater). */
  const boardPoint = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = board.current?.querySelector("svg")?.getBoundingClientRect();
    return rect ? { x: ((event.clientX - rect.left) / rect.width) * 300, y: ((event.clientY - rect.top) / rect.height) * HEIGHT } : null;
  };
  function press(event: React.PointerEvent<HTMLDivElement>) {
    if (!running) return;
    const point = boardPoint(event);
    if (!point) return;
    const { x, y } = point;
    const lane = Math.max(0, Math.min(2, Math.floor(x / 100)));
    const p = progress(playTime());
    const index = notes.findIndex((note, i) => {
      if (note.lane !== lane || judged.current.has(i) || holds.current.has(i)) return false;
      // Hele ruten gaven står i (hele banen i bredden, hele raden(e) i høyden) treffer.
      const top = HIT - (note.row + note.len + 0.5) * ROW + p * ROW, bottom = HIT - (note.row + 0.5) * ROW + p * ROW;
      return bottom > 0 && y >= top && y <= bottom;
    });
    if (index < 0) return;
    // Fingeren holdes fast på brettet; feiler det (nettleseren godtar ikke fingeren), telles trykket likevel.
    try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* Ingen fastholding. */ }
    if (notes[index].len === 1) hit(index, 1);
    else {
      const note = notes[index];
      layer.current?.querySelector(`.rhythm-clip[data-lane="${note.lane}"]`)?.setAttribute("height", String(100000 + y - p * ROW));
      holds.current.set(index, { pointer: event.pointerId, y });
      noteElement(index)?.setAttribute("clip-path", `url(#${clip}-${note.lane})`); syncHolding();
    }
  }
  function move(event: React.PointerEvent<HTMLDivElement>) {
    const point = boardPoint(event);
    if (!point) return;
    for (const held of holds.current.values()) if (held.pointer === event.pointerId) held.y = point.y;
  }
  function release(pointer: number) {
    let changed = false;
    const p = progress(playTime());
    for (const [index, held] of holds.current) if (held.pointer === pointer) {
      holds.current.delete(index);
      // Sluppet litt før hele gaven er spist: teller som klart.
      const note = notes[index];
      if (noteSpan(note, p).top >= held.y - HOLD_EARLY * ROW) hit(index, note.len, held.y); else miss(index);
      changed = true;
    }
    if (changed) syncHolding();
  }
  if (!game.done && game.startedAt === null) return notStarted("rhythm", game, limit, readOnly);
  const showBoard = !readOnly && running;
  const remaining = limit - Math.max(0, playTime());
  return (
    <Section readOnly={readOnly} block="rhythm" title="Rytme" badge={game.scoring}>
      <div className={`timed-quiz${game.running ? " is-running" : ""}`}>
        <GameHeader block="rhythm" running={game.running} remaining={Math.max(0, Math.min(limit, remaining))} used={null} over={false} />
        {game.running && <GameTimeBar limit={limit} left={Math.max(0, Math.min(limit, remaining))} />}
        {showBoard && (
          <div ref={board} className="rhythm-board">
            <svg viewBox={`0 0 300 ${HEIGHT}`} aria-hidden="true">
              {[1, 2].map((lane) => <line key={lane} x1={lane * 100} x2={lane * 100} y1="0" y2={HEIGHT} className="rhythm-lane" />)}
              <NoteLayer key={game.startedAt ?? 0} notes={notes} rows={rows} layer={layer} clip={clip} />
              {/* Holder du inne en lang gave, spruter det tett og hele tiden der fingeren er. */}
              {holding.map((lane) => <g key={`h${lane}`} data-fountain={lane} className="rhythm-fountain" style={{ color: LANE_COLORS[lane] }}>
                {SPRAY.map((drop, i) => <circle key={i} cx={lane * 100 + 50 + drop.x0} cy={HIT - 10} r={drop.r} fill="currentColor" style={{ ["--dx" as string]: `${drop.dx}px`, ["--dy" as string]: `${drop.dy}px`, animationDelay: `${drop.delay}ms`, animationDuration: `${drop.time}ms` }} />)}
              </g>)}
              {/* Treff: dråper i ulike størrelser spruter langt. */}
              {splashes.map((item) => <g key={item.id} className="rhythm-splash" style={{ color: LANE_COLORS[item.lane] }}>
                {BURST.map((drop, i) => <circle key={i} cx={item.lane * 100 + 50} cy={item.y} r={drop.r} fill="currentColor" style={{ ["--dx" as string]: `${drop.dx}px`, ["--dy" as string]: `${drop.dy}px`, animationDuration: `${drop.time}ms` }} />)}
              </g>)}
              <text x="150" y="28" textAnchor="middle" className="rhythm-score">{shown}</text>
              <Combo value={combo} x={150} y={50} />
            </svg>
            {running && <Countdown value={count} />}
            <div className="rhythm-touch"
              onPointerDown={(event) => { event.preventDefault(); press(event); }}
              onPointerMove={move}
              onPointerUp={(event) => release(event.pointerId)} onPointerCancel={(event) => release(event.pointerId)}
              onContextMenu={(event) => event.preventDefault()} />
          </div>
        )}
        {game.done ? <Result best={game.done.value.best} text={`${readOnly ? "Traff" : "Du traff"} ${game.done.value.count ?? 0} av ${rhythmPossible(limit)} mulige`} score={entryScore(game.state, "rhythm")} />
          : !game.running && <p className="field-help" role="status">Sender …</p>}
        <EntryNote note={door.rhythm} sender={calendar.sender} show={!readOnly && !!game.done} />
        <GameFailure game={game} />
      </div>
    </Section>
  );
}

/* ---------------- Eieren: gruppen til én deltaker (Kjøp potten og Midten) ---------------- */
type GroupMember = { id: string; name: string; avatar?: Avatar | null; self: boolean; value?: number | null; points?: number | null };
type GroupView = { ended: boolean; all?: boolean; members: GroupMember[] };
/** I «Svar dag for dag»: alle i gruppen til personen, med bud/tall og poeng når runden er avgjort. */
function OwnerGroup({ calendar, day, block, subject, unit }: { calendar: AdventCalendar; day: number; block: "bid" | "middle"; subject: string; unit: string }) {
  const { user } = useAccount();
  const [view, setView] = useState<GroupView | null>(null), [error, setError] = useState("");
  // Eksempeldeltakere (forhåndsvisning) finnes ikke på tjeneren.
  const real = /^[0-9a-f-]{36}$/.test(subject);
  useEffect(() => {
    if (!user || !real) return;
    let alive = true;
    void rpcForUser(user.id, "get_luke_group_for", { p_calendar_id: calendar.id, p_day: day, p_block: block, p_user: subject }).then(({ data, error }) => {
      if (!alive) return;
      if (error) setError(authMessage(error)); else { setError(""); setView(data as GroupView); }
    });
    return () => { alive = false; };
  }, [user?.id, real, calendar.id, day, block, subject]);
  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!view || view.members.length < 2) return null;
  const values = view.members.map((member) => member.value).filter((value): value is number => typeof value === "number");
  const lo = values.length ? Math.min(...values) : null, hi = values.length ? Math.max(...values) : null;
  const won = (member: GroupMember) => typeof member.value === "number" && (block === "bid" ? member.value === hi : member.value !== lo && member.value !== hi);
  return (
    <div className="bid-opponents owner-group">
      <span className="bid-label">{view.all ? "Alle" : "Gruppen"}{view.ended ? "" : " (ikke avgjort ennå)"}</span>
      <ul>{view.members.map((member) => (
        <li key={member.id} className={`${member.self ? "is-self" : ""}${view.ended && won(member) ? " is-winner" : ""}`}>
          <AvatarFigure className="leaderboard-avatar" value={member.avatar ?? null} seed={member.name} />
          <span>{member.name}</span>
          <strong>{typeof member.value === "number" ? `${member.value}${unit}` : "–"}{view.ended && typeof member.points === "number" ? ` · ${member.points > 0 ? "+" : ""}${member.points} p` : ""}</strong>
        </li>
      ))}</ul>
    </div>
  );
}

/* ---------------- Kjøp potten ---------------- */
type BidMember = { id: string; name: string; avatar?: Avatar | null; self: boolean; done: boolean; bid?: number | null };
type BidView = { pot: number; available: number; bid?: number | null; ended: boolean; all?: boolean; members: BidMember[]; points?: number };
/** Forhåndsvisning: eksemplene byr, og eieren kan se resultatet som når runden er avgjort. */
function exampleBid(calendar: AdventCalendar, door: Door, pot: number, mine: number | null, reveal: boolean): BidView {
  const size = door.bid?.groupSize ? Math.min(door.bid.groupSize, EXAMPLE_NAMES.length + 1) : EXAMPLE_NAMES.length + 1;
  const available = 300;
  const others: BidMember[] = EXAMPLE_NAMES.slice(0, size - 1).map((name) => ({ id: name, name, self: false, done: true, bid: Math.round(exampleRandom(calendar.id, door.day, name, "bid") * pot * 1.2) }));
  const members = [{ id: "self", name: "Du", self: true, done: mine !== null, bid: mine }, ...others];
  if (mine === null || !reveal) return { pot, available, bid: mine, ended: false, members: members.map((member) => ({ ...member, bid: member.self ? mine : null })) };
  const top = Math.max(...members.map((member) => member.bid ?? 0)), winners = members.filter((member) => member.bid === top).length;
  return { pot, available, bid: mine, ended: true, members: members.sort((a, b) => (b.bid ?? 0) - (a.bid ?? 0)), points: mine === top ? Math.round(pot / winners) - mine : -mine };
}
export function BidBlock({ door, calendar, readOnly = false, given }: Props) {
  const entries = useEntries(calendar, door.day, readOnly, given);
  const pot = Math.max(0, Math.min(100, door.bid?.maxScore ?? 100));
  const [view, setView] = useState<BidView | null>(null), [error, setError] = useState(""), [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState(false);
  // Startet: lagres som de andre spillene (nullstilles med forhåndsvisningen).
  const openKey = `luke:game:${calendar.id}:${door.day}:bid`;
  const demo = !!useDemo();
  const [open, setOpen] = useState(demo);
  useEffect(() => { if (demo) return; try { setOpen(!!localStorage.getItem(openKey)); } catch { /* Start på nytt. */ } }, [openKey]);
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
    const timer = setInterval(() => { if (backgroundOk()) load(); }, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, [entries.remote, entries.user?.id, calendar.id, door.day, mine, reveal]);
  const amount = /^\d{1,6}$/.test(text.trim()) ? Number(text.trim()) : null;
  const available = Math.max(0, view?.available ?? 0);
  // Høyst alle poengene dine, og aldri mer enn dobbelt så mye som potten.
  const most = Math.min(available, 2 * pot);
  async function bid() {
    if (amount === null || amount > most || busy) return;
    if (!(await askConfirm({ title: `Er du sikker på at du vil by ${amount} poeng?`, message: `Budet ditt på ${amount} poeng trekkes uansett. Vinner du, får du potten på ${pot} poeng tilbake (${pot - amount >= 0 ? "+" : "−"}${Math.abs(pot - amount)} til sammen). Budet kan ikke endres.`, confirm: "By" }))) return;
    setBusy(true); setError("");
    try { await entries.submit("bid", { bid: amount }, { points: entries.remote ? 0 : exampleBid(calendar, door, pot, amount, true).points ?? 0 }); }
    catch (failure) { setError(authMessage(failure)); } finally { setBusy(false); }
  }
  const placed = view?.bid ?? mine;
  const hasBid = placed !== null && placed !== undefined;
  const result = !!view?.ended && hasBid;
  if (readOnly) return (
    <Section readOnly block="bid" title="Kjøp potten">
      <div className="timed-quiz timed-quiz-idle"><strong>Kjøp potten</strong><p>{mine === null ? "Bød ikke." : `Bød ${mine} poeng.`}</p>{mine !== null && <ScoreLine score={entryScore(entries.state, "bid")} />}
        {given?.subject && <OwnerGroup calendar={calendar} day={door.day} block="bid" subject={given.subject} unit=" p" />}</div>
    </Section>
  );
  if (!open && !hasBid) return (
    <Section block="bid" title="Kjøp potten" badge={{ max: pot, minus: 0 }}>
      <div className="timed-quiz timed-quiz-start">
        <button type="button" className="timed-quiz-tap" onClick={async (event) => {
          const box = event.currentTarget.closest(".competition-block");
          if (!(await confirmStart())) return;
          try { localStorage.setItem(openKey, "1"); } catch { /* Bare denne gangen. */ }
          setOpen(true); centerCompetition(box);
        }}>
          <Icon name="tap" size={34} />
          <strong>Trykk for å starte Kjøp potten</strong>
          <span className="timed-quiz-warning">By av dine egne poeng, uten å vite hva de andre byr. Alle betaler det de byr. Det høyeste budet kjøper potten, så vinneren får potten minus budet sitt, og de andre taper det de bød. Byr du mer enn potten, taper du poeng selv om du vinner. Ingen ser budene før alle har budt, eller dagen er over.</span>
        </button>
      </div>
    </Section>
  );
  const others = (view?.members ?? []).filter((member) => !member.self);
  const winnerBid = result ? Math.max(...view!.members.map((member) => member.bid ?? -1)) : null;
  return (
    <Section block="bid" title="Kjøp potten" badge={{ max: pot, minus: 0 }}>
      <div className="number-game bid-game">
        <div className="bid-facts">
          <div><span>Potten</span><strong>{pot} p</strong></div>
          <div><span>{hasBid ? "Ditt bud" : "Alle poengene dine"}</span><strong>{hasBid ? `${placed} p` : `${available} p`}</strong>
            {!hasBid && amount !== null && amount > 0 && <small className={amount > most ? "is-over" : ""}>− {amount} = {available - amount} p</small>}</div>
        </div>
        {!hasBid && <>
          <div className="bid-form">
            <input type="text" inputMode="numeric" pattern="[0-9]*" placeholder={`Ditt bud (høyst ${most})`} aria-label="Ditt bud i poeng" value={text} onChange={(event) => setText(event.target.value.replace(/\D/g, "").slice(0, 6))} />
            <button type="button" className="button primary" disabled={amount === null || amount > most || busy} onClick={() => void bid()}>{busy ? "Byr …" : "By"}</button>
          </div>
          {amount !== null && amount > most && <p className="form-error">Du kan by høyst {most} poeng{most < 2 * pot ? " (det er alle poengene dine)" : ` (dobbelt så mye som potten)`}.</p>}
        </>}
        {/* Deltakerne (visualiseringen) over poengboksen, som brettet i de andre spillene. */}
        {others.length > 0 && <div className="bid-opponents">
          <span className="bid-label">{view?.all ? "Mot alle" : others.length === 1 ? "Motstander" : "Motstandere"}</span>
          <ul>{(result ? view!.members : others).map((member) => (
            <li key={member.id} className={`${member.self ? "is-self" : ""}${result && member.bid === winnerBid ? " is-winner" : ""}`}>
              <AvatarFigure className="leaderboard-avatar" value={member.avatar ?? null} seed={member.name} />
              <span>{member.self ? "Du" : member.name}</span>
              {result ? <strong>{member.bid ?? "–"}{member.bid !== null && member.bid !== undefined ? " p" : ""}</strong> : <span />}
            </li>
          ))}</ul>
        </div>}
        {result ? (
          <div className={`quiz-result-message ${(view?.points ?? 0) > 0 ? "is-right" : "is-wrong"}`} role="status">
            <p className="quiz-result-status">{placed === winnerBid ? `Du kjøpte potten for ${placed} poeng` : placed ? `Du tapte budet ditt på ${placed} poeng` : "Du bød 0 og tapte ingenting"}</p>
            <ScoreLine score={entryScore(entries.state, "bid") ?? { points: view?.points ?? 0, done: true }} />
          </div>
        ) : hasBid ? (
          <p className="field-help" role="status">Du bød {placed} poeng. Resultatet kommer når alle {view?.all ? "" : "i gruppen "}har budt, eller når dagen er over.</p>
        ) : null}
        {!entries.remote && hasBid && !result && <button type="button" className="button secondary small-button bid-reveal" onClick={() => setReveal(true)}>Se resultatet (bare i forhåndsvisningen)</button>}
        {(error || entries.error) && <p className="form-error" role="alert">{error || entries.error}</p>}
        <EntryNote note={door.bid} sender={calendar.sender} show={result} />
      </div>
    </Section>
  );
}

/* ---------------- Midten ---------------- */
type MiddleMember = { id: string; name: string; avatar?: Avatar | null; self: boolean; done: boolean; pick?: number | null };
type MiddleView = { pot: number; pick?: number | null; ended: boolean; all?: boolean; members: MiddleMember[]; points?: number };
/** Forhåndsvisning: eksemplene velger tall, og eieren kan se resultatet som når runden er avgjort. */
function exampleMiddle(calendar: AdventCalendar, door: Door, pot: number, mine: number | null, reveal: boolean): MiddleView {
  const size = door.middle?.groupSize ? Math.min(door.middle.groupSize, EXAMPLE_NAMES.length + 1) : EXAMPLE_NAMES.length + 1;
  const others: MiddleMember[] = EXAMPLE_NAMES.slice(0, size - 1).map((name) => ({ id: name, name, self: false, done: true, pick: 1 + Math.floor(exampleRandom(calendar.id, door.day, name, "middle") * 100) }));
  const members = [{ id: "self", name: "Du", self: true, done: mine !== null, pick: mine }, ...others];
  if (mine === null || !reveal) return { pot, pick: mine, ended: false, members: members.map((member) => ({ ...member, pick: member.self ? mine : null })) };
  const picks = members.map((member) => member.pick ?? 0), lo = Math.min(...picks), hi = Math.max(...picks);
  return { pot, pick: mine, ended: true, members: members.sort((a, b) => (a.pick ?? 0) - (b.pick ?? 0)), points: mine > lo && mine < hi ? pot : 0 };
}
export function MiddleBlock({ door, calendar, readOnly = false, given }: Props) {
  const entries = useEntries(calendar, door.day, readOnly, given);
  const pot = Math.max(0, Math.min(100, door.middle?.maxScore ?? 100));
  const [view, setView] = useState<MiddleView | null>(null), [error, setError] = useState(""), [text, setText] = useState(""), [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState(false);
  const openKey = `luke:game:${calendar.id}:${door.day}:middle`;
  const demo = !!useDemo();
  const [open, setOpen] = useState(demo);
  useEffect(() => { if (demo) return; try { setOpen(!!localStorage.getItem(openKey)); } catch { /* Start på nytt. */ } }, [openKey]);
  const mine = entries.state?.entries.middle?.value.pick ?? null;
  useEffect(() => {
    if (readOnly) return;
    if (!entries.remote) { setView(exampleMiddle(calendar, door, pot, mine, reveal)); return; }
    if (!entries.user) return;
    let alive = true;
    const load = () => void rpcForUser(entries.user!.id, "get_luke_middle", { p_calendar_id: calendar.id, p_day: door.day }).then(({ data, error }) => {
      if (!alive) return;
      if (error) setError(authMessage(error)); else { setError(""); setView(data as MiddleView); }
    });
    load();
    const timer = setInterval(() => { if (backgroundOk()) load(); }, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, [entries.remote, entries.user?.id, calendar.id, door.day, mine, reveal]);
  const value = /^\d{1,3}$/.test(text.trim()) ? Number(text.trim()) : null;
  const valid = value !== null && value >= 1 && value <= 100;
  async function choose() {
    if (!valid || busy) return;
    if (!(await askConfirm({ title: `Er du sikker på at du vil velge ${value}?`, message: "Lavest og høyest tall i gruppen får 0 poeng. Valget kan ikke endres.", confirm: "Velg" }))) return;
    setBusy(true); setError("");
    try { await entries.submit("middle", { pick: value! }, { points: entries.remote ? 0 : exampleMiddle(calendar, door, pot, value, true).points ?? 0 }); }
    catch (failure) { setError(authMessage(failure)); } finally { setBusy(false); }
  }
  const placed = view?.pick ?? mine;
  const hasPick = placed !== null && placed !== undefined;
  const result = !!view?.ended && hasPick;
  if (readOnly) return (
    <Section readOnly block="middle" title="Midten">
      <div className="timed-quiz timed-quiz-idle"><strong>Midten</strong><p>{mine === null ? "Valgte ikke." : `Valgte ${mine}.`}</p>{mine !== null && <ScoreLine score={entryScore(entries.state, "middle")} />}
        {given?.subject && <OwnerGroup calendar={calendar} day={door.day} block="middle" subject={given.subject} unit="" />}</div>
    </Section>
  );
  if (!open && !hasPick) return (
    <Section block="middle" title="Midten" badge={{ max: pot, minus: 0 }}>
      <div className="timed-quiz timed-quiz-start">
        <button type="button" className="timed-quiz-tap" onClick={async (event) => {
          const box = event.currentTarget.closest(".competition-block");
          if (!(await confirmStart())) return;
          try { localStorage.setItem(openKey, "1"); } catch { /* Bare denne gangen. */ }
          setOpen(true); centerCompetition(box);
        }}>
          <Icon name="tap" size={34} />
          <strong>Trykk for å starte Midten</strong>
          <span className="timed-quiz-warning">Skriv et tall. De som skriver det høyeste eller laveste tallet taper, og resten får poeng. Du vil altså skrive et tall som er i midten. Ingen ser tallene før alle har valgt eller dagen er over.</span>
        </button>
      </div>
    </Section>
  );
  const others = (view?.members ?? []).filter((member) => !member.self);
  const picks = result ? view!.members.map((member) => member.pick).filter((pick): pick is number => typeof pick === "number") : [];
  const lo = picks.length ? Math.min(...picks) : null, hi = picks.length ? Math.max(...picks) : null;
  return (
    <Section block="middle" title="Midten" badge={{ max: pot, minus: 0 }}>
      <div className="number-game bid-game">
        {/* Før valget: bare «Poeng i midten», midtstilt (feltet sier allerede 1–100). Etterpå: også ditt tall. */}
        <div className={`bid-facts${hasPick ? "" : " is-single"}`}>
          <div><span>Poeng i midten</span><strong>{pot} p</strong></div>
          {hasPick && <div><span>Ditt tall</span><strong>{placed}</strong></div>}
        </div>
        {!hasPick && <>
          <div className="bid-form">
            <input type="text" inputMode="numeric" pattern="[0-9]*" placeholder="Tall fra 1 til 100" aria-label="Ditt tall fra 1 til 100" value={text} onChange={(event) => setText(event.target.value.replace(/\D/g, "").slice(0, 3))} />
            <button type="button" className="button primary" disabled={!valid || busy} onClick={() => void choose()}>{busy ? "Velger …" : "Velg"}</button>
          </div>
          {value !== null && !valid && <p className="form-error">Velg et tall fra 1 til 100.</p>}
        </>}
        {/* Deltakerne (visualiseringen) over poengboksen, som brettet i de andre spillene. */}
        {others.length > 0 && <div className="bid-opponents">
          <span className="bid-label">{view?.all ? "Mot alle" : others.length === 1 ? "Motstander" : "Motstandere"}</span>
          <ul>{(result ? view!.members : others).map((member) => (
            <li key={member.id} className={`${member.self ? "is-self" : ""}${result && member.pick !== lo && member.pick !== hi ? " is-winner" : ""}`}>
              <AvatarFigure className="leaderboard-avatar" value={member.avatar ?? null} seed={member.name} />
              <span>{member.self ? "Du" : member.name}</span>
              {result ? <strong>{member.pick ?? "–"}</strong> : <span />}
            </li>
          ))}</ul>
        </div>}
        {result ? (
          <div className={`quiz-result-message ${(view?.points ?? 0) > 0 ? "is-right" : "is-wrong"}`} role="status">
            <p className="quiz-result-status">{(view?.points ?? 0) > 0 ? "Du var i midten!" : placed === lo ? "Du hadde det laveste tallet" : placed === hi ? "Du hadde det høyeste tallet" : "Ingen poeng denne gangen"}</p>
            <ScoreLine score={entryScore(entries.state, "middle") ?? { points: view?.points ?? 0, done: true }} />
          </div>
        ) : hasPick ? (
          <p className="field-help" role="status">Du valgte {placed}. Resultatet kommer når alle {view?.all ? "" : "i gruppen "}har valgt, eller når dagen er over.</p>
        ) : null}
        {!entries.remote && hasPick && !result && <button type="button" className="button secondary small-button bid-reveal" onClick={() => setReveal(true)}>Se resultatet (bare i forhåndsvisningen)</button>}
        {(error || entries.error) && <p className="form-error" role="alert">{error || entries.error}</p>}
        <EntryNote note={door.middle} sender={calendar.sender} show={result} />
      </div>
    </Section>
  );
}
