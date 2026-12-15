"use client";
/*
 * Spill mot en annen deltaker (11. des. 2026): Snøballkrig, Kortduell, Nissens lager og Sledelasten.
 * Samme oppsett som Stein, saks, papir: motstanderen øverst, potten, ett skjult trekk og resultatet når begge har valgt
 * (eller dagen er over). Brikkene kan dras på plass eller trykkes (trykk brikken, så plassen), og trykkes/dras tilbake.
 * Reglene og poengene ligger i lib/duels.ts (samme som tjeneren).
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { AdventCalendar, Door } from "@/lib/model";
import { authMessage } from "@/lib/cloud/client";
import { EXAMPLE_NAMES, exampleRandom } from "@/lib/examples";
import { entryScoring } from "@/lib/scoring";
import { seedOf, seededRandom } from "@/lib/more-games";
import {
  LOAD_WEIGHTS, decodeDuel, decodeLoad, decodeSnowball, decodeStore, duelBlockPoints, duelCardCount, duelCards, duelWins,
  encodeDuel, encodeLoad, encodeSnowball, loadCount, loadTotal, snowballCount, snowballHits, snowballSize, type DuelBlock, type SnowballMove,
  firstNameOf,
} from "@/lib/duels";
import { AvatarFigure } from "./avatar";
import { Icon } from "./icons";
import { ScoreLine } from "./score-parts";
import { CardBack, GiftShape, PlayingCard } from "./more-games";
import { EntryNote, EntryStart, OwnerOpponent, Section, SummaryHeader, entryScore, useDuelState, useEntries, useOpened, type EntryState, type StealCard } from "./competition-blocks";

type Props = { door: Door; calendar: AdventCalendar; readOnly?: boolean; given?: EntryState };
type DuelServer = { partner: StealCard | null; choice: string | null; ended: boolean; result?: { partner: StealCard | null; partnerChoice: string | null; points: number } };
const TITLES: Record<DuelBlock, string> = { snowball: "Snøballkrig", duel: "Kortduell", store: "Nissens lager", load: "Sledelasten" };

/* ---------------- Dra eller trykk ---------------- */
/** Dra en brikke til en plass ([data-drop]). Uten bevegelse regnes det som et trykk. Brikken følger fingeren. */
function useDrag<T>(onDrop: (item: T, target: string | null) => void, onTap: (item: T) => void) {
  type Drag = { item: T; x: number; y: number; ox: number; oy: number; moved: boolean; ghost: ReactNode; over: string | null; root: HTMLElement; dx: number; dy: number; width: number };
  const [drag, setDrag] = useState<Drag | null>(null);
  // Ref oppdateres med en gang (slippet kan komme før neste tegning); siste onDrop/onTap brukes alltid.
  const current = useRef<Drag | null>(null);
  const handlers = useRef({ onDrop, onTap });
  handlers.current = { onDrop, onTap };
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const update = (next: Drag | null) => { current.current = next; setDrag(next); };
  const targetAt = (x: number, y: number) => (document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop]")?.dataset.drop) ?? null;
  const bind = (item: T, ghost: ReactNode, disabled = false) => disabled ? {} : {
    "data-drag": "",
    draggable: false,
    onDragStart: (event: React.DragEvent) => event.preventDefault(),
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (event.pointerType === "mouse") event.preventDefault(); // ingen tekstmarkering eller nettleserens egen dra
      document.documentElement.classList.add("is-duel-dragging");
      window.getSelection()?.removeAllRanges();
      stop.current?.();
      const id = event.pointerId;
      // I lukevinduet (<dialog>) må brikken tegnes inne i vinduet, ellers havner den bak det.
      const root = event.currentTarget.closest<HTMLElement>("dialog[open]") ?? document.body;
      // Et vindu med transform flytter «fixed»: mål hvor (0, 0) faktisk havner og trekk det fra.
      const probe = document.createElement("span");
      probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;visibility:hidden";
      root.appendChild(probe);
      const origin = probe.getBoundingClientRect();
      probe.remove();
      update({ item, x: event.clientX, y: event.clientY, ox: event.clientX, oy: event.clientY, moved: false, ghost, over: null, root, dx: origin.left, dy: origin.top, width: (event.currentTarget as HTMLElement).getBoundingClientRect().width });
      // Bevegelsen følges på hele vinduet (virker selv om kortet tegnes på nytt eller flyttes under fingeren).
      const move = (e: PointerEvent) => {
        const value = current.current;
        if (!value || e.pointerId !== id) return;
        const moved = value.moved || Math.hypot(e.clientX - value.ox, e.clientY - value.oy) > 7;
        if (moved && e.cancelable) e.preventDefault();
        update({ ...value, x: e.clientX, y: e.clientY, moved, over: moved ? targetAt(e.clientX, e.clientY) : null });
      };
      const up = (e: PointerEvent) => {
        if (e.pointerId !== id) return;
        const value = current.current;
        cleanup(); update(null);
        if (!value) return;
        // Sluppet et annet sted enn der den ble tatt: alltid et drag (også når bevegelsen kom i én hendelse).
        if (!value.moved && Math.hypot(e.clientX - value.ox, e.clientY - value.oy) <= 7) { handlers.current.onTap(value.item); return; }
        handlers.current.onDrop(value.item, targetAt(e.clientX, e.clientY));
      };
      const cancel = (e: PointerEvent) => { if (e.pointerId === id) { cleanup(); update(null); } };
      // Hindrer at siden ruller mens man drar på mobil (touch-action gjelder bare der fingeren startet).
      const noSelect = (e: Event) => e.preventDefault();
      const touch = (e: TouchEvent) => { if (current.current?.moved && e.cancelable) e.preventDefault(); };
      function cleanup() {
        window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel); window.removeEventListener("touchmove", touch);
        stop.current = null;
        document.documentElement.classList.remove("is-duel-dragging");
        document.removeEventListener("selectstart", noSelect, true);
        window.getSelection()?.removeAllRanges();
      }
      document.addEventListener("selectstart", noSelect, true);
      window.addEventListener("pointermove", move, { passive: false });
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
      window.addEventListener("touchmove", touch, { passive: false });
      stop.current = cleanup;
    },
    // Tastatur: Enter/mellomrom gir et klikk uten pekerhendelser.
    onClick: (event: React.MouseEvent) => { if (event.detail === 0) handlers.current.onTap(item); },
  };
  const ghost = drag?.moved && typeof document !== "undefined"
    ? createPortal(<span className="duel-ghost" style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, "--ghost-width": `${drag.width}px` } as React.CSSProperties} aria-hidden="true">{drag.ghost}</span>, drag.root) : null;
  return { bind, ghost, dragging: drag?.moved ? drag.item : null, over: drag?.moved ? drag.over : null };
}

/* ---------------- Felles ramme (som Stein, saks, papir) ---------------- */
type Frame = {
  block: DuelBlock; door: Door; calendar: AdventCalendar; readOnly: boolean; given?: EntryState;
  /** Forklaringen i startboksen (kort og presis). */
  intro: string;
  /** Motstanderens trekk i forhåndsvisningen. */
  example: () => string;
  /** Valget: brettet og knappen. send(trekk) sender inn. */
  pick: (send: (move: string) => Promise<void>, sending: boolean, opponent: string) => ReactNode;
  /** Trekket ditt (og motstanderens når resultatet er klart). */
  board: (mine: string, other: string | null, opponent: string) => ReactNode;
  /** Resultatteksten. */
  verdict: (mine: string, other: string | null, opponent: string, points: number, max: number) => string;
  /** Mens man venter: hva som gir poeng. */
  waiting: (opponent: string) => string;
  /** Instruksen – står alltid rett under «Din motstander i dag» mens man velger. */
  hint: (opponent: string) => ReactNode;
};
function DuelFrame({ block, door, calendar, readOnly, given, intro, example, pick, board, verdict, waiting, hint }: Frame) {
  const { state, error, submit } = useEntries(calendar, door.day, readOnly, given);
  const mine = state?.entries[block];
  const remote = calendar.access === "received";
  const server = useDuelState<DuelServer>("get_luke_duel", calendar, door.day, remote && !readOnly, mine?.value.choice ?? null, block);
  const scoring = entryScoring(door, block);
  const score = entryScore(state, block);
  const [sending, setSending] = useState(false), [failure, setFailure] = useState("");
  const exampleName = EXAMPLE_NAMES[Math.floor(exampleRandom(calendar.id, `${block}-partner`, door.day) * EXAMPLE_NAMES.length)];
  const exampleMove = useMemo(example, [calendar.id, door.day, block]);
  const partner: StealCard | null = remote ? server?.partner ?? null : { name: exampleName };
  const chosen = (mine?.value.choice ?? server?.choice ?? null) as string | null;
  // Eieren («Svar dag for dag»): motstanderen og trekket fra get_luke_owner_live.
  const live = readOnly ? given?.live?.[block] : undefined;
  const result = live && chosen && !live.waiting ? { partner: live.partner ? { name: live.partner } as StealCard : null, partnerChoice: live.partnerChoice, points: score?.points ?? 0 }
    : readOnly ? undefined : remote ? server?.result
    : chosen ? { partner: { name: exampleName } as StealCard, partnerChoice: exampleMove, points: duelBlockPoints(block, scoring.max, chosen, exampleMove, scoring.minus) } : undefined;
  const [opened, open] = useOpened(calendar, door.day, block);
  const title = TITLES[block];
  const opponent = firstNameOf(result?.partner?.name ?? partner?.name) ?? "motstanderen";
  if (!readOnly && chosen === null && !opened) return (
    <Section block={block} title={title} badge={scoring}>
      <EntryStart title={`Trykk for å starte ${title}`} onStart={open}>{intro}</EntryStart>
    </Section>
  );
  async function send(move: string) {
    setSending(true); setFailure("");
    try { await submit(block, { choice: move }, { points: remote ? 0 : duelBlockPoints(block, scoring.max, move, exampleMove, scoring.minus) }); }
    catch (failed) { setFailure(authMessage(failed)); } finally { setSending(false); }
  }
  return (
    <Section readOnly={readOnly} block={block} title={title} badge={scoring}>
      <div className={`number-game steal-game duel-game duel-${block}`}>
        {readOnly && <SummaryHeader block={block} points={score?.points} />}
        {readOnly && <OwnerOpponent given={given} block={block} />}
        {!readOnly && (
          <div className="steal-partner">
            {partner ? <AvatarFigure className="steal-avatar" value={partner.avatar ?? null} seed={partner.name} /> : <span className="steal-avatar is-empty" aria-hidden="true" />}
            <span><small>Din motstander i dag</small><strong>{partner?.name ?? (remote ? "Henter …" : "Ingen ennå")}</strong></span>
          </div>
        )}
        {!readOnly && chosen === null && <p className="field-help duel-hint">{hint(opponent)}</p>}
        {!readOnly && <p className="gamble-points steal-pot"><small>Potten er</small> {scoring.max} <small>poeng</small></p>}
        {chosen === null && !readOnly && pick(send, sending, opponent)}
        {readOnly && chosen === null && <p className="quiz-not-answered">Ikke valgt</p>}
        {chosen !== null && (result ? (
          <>
            {board(chosen, result.partnerChoice, opponent)}
            <div className={`quiz-result-message ${result.points > 0 ? "is-right" : "is-wrong"}`} role="status">
              <p className="quiz-result-status">{verdict(chosen, result.partnerChoice, opponent, result.points, scoring.max)}</p>
              <ScoreLine score={score ?? { points: result.points, done: true }} />
              {!remote && <p className="score-note">I forhåndsvisningen ser du resultatet med en gang. Mottakerne får det når begge har valgt.</p>}
            </div>
          </>
        ) : (
          <>
            {board(chosen, null, opponent)}
            <div className="quiz-result-message" role="status">
              {live?.waiting ? <p className="score-note">{capital(firstNameOf(live.partner) ?? "motstanderen")} har ikke valgt ennå.</p> : readOnly && score && !score.provisional ? <ScoreLine score={score} /> : <p className="score-note">{waiting(opponent)}</p>}
            </div>
          </>
        ))}
        <EntryNote note={door[block]} sender={calendar.sender} show={!readOnly && chosen !== null} />
        {(error || failure) && <p className="form-error" role="alert">{error || failure}</p>}
      </div>
    </Section>
  );
}
const waitText = (rest: string) => (opponent: string) => `Resultatet kommer så snart ${opponent} har valgt eller dagen er over. ${rest}`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/* ---------------- Snøballkrig ---------------- */
function ShieldArt() {
  return (
    <svg className="snow-shield" viewBox="0 0 40 44" aria-hidden="true">
      <path d="M20 2 4 8v12c0 10 7 18 16 22 9-4 16-12 16-22V8Z" fill="#a8743f" stroke="#6b4423" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M13 5.2v32M27 5.2v32" stroke="#7d5330" strokeWidth="1.6" opacity=".7" />
      <path d="M4.5 19h31" stroke="#5d5f66" strokeWidth="4" />
      <circle cx="20" cy="19" r="4.2" fill="#8d9098" stroke="#5d5f66" strokeWidth="1.6" />
    </svg>
  );
}
function SnowballArt({ hit }: { hit?: boolean }) {
  return (
    <svg className={`snow-ball${hit ? " is-hit" : ""}`} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="12.5" fill="url(#snowball-shade)" stroke="#8ea8c6" strokeWidth="2" />
      <path d="M13 17c2-2 5-3 7-2M22 26c3 0 5-1 6-3" stroke="#a9bfd8" strokeWidth="2" fill="none" strokeLinecap="round" />
      <defs><radialGradient id="snowball-shade" cx=".38" cy=".34" r=".75"><stop offset="0" stopColor="#ffffff" /><stop offset=".7" stopColor="#eef4fb" /><stop offset="1" stopColor="#cfdcec" /></radialGradient></defs>
    </svg>
  );
}
/** Feltet: himmel og snødekt bakke, delt i like store, kvadratiske ruter. footer: brikkene som hører til feltet (under midten av det). */
/** Snøslottet bak rutene i Snøballkrig: hovedtårn og to tårn med tinder og mur av snøblokker med tinder, port og vinduer. Fyller det meste av feltet. */
function SnowCastle({ id }: { id: string }) {
  const brick = `url(#${id})`;
  // Tinder (små blokker på toppen) med snø på.
  const merlons = (x0: number, x1: number, y: number, w: number, gap: number) => {
    const items: ReactNode[] = [];
    for (let x = x0; x + w <= x1 + .01; x += w + gap) items.push(<g key={x}><rect x={x} y={y} width={w} height={5} fill={brick} /><path d={`M${x - .3} ${y + .6}q${w / 2 + .3} -1.6 ${w + .6} 0`} fill="#ffffff" /></g>);
    return items;
  };
  return (
    <g className="snow-castle" stroke="#bccde0" strokeWidth=".35" strokeLinejoin="round">
      <defs>
        <pattern id={id} width="10" height="6" patternUnits="userSpaceOnUse">
          <rect width="10" height="6" fill="#e3edf7" stroke="none" />
          <path d="M0 .2H10M0 3.2H10M2.5 .2V3.2M7.5 3.2V6.2" fill="none" stroke="#c9d8e8" strokeWidth=".4" />
        </pattern>
      </defs>
      {/* Hovedtårnet bak, med fire tinder som sidetårnene */}
      <rect x="40" y="13" width="20" height="53" fill={brick} />
      {merlons(40, 60, 8, 3.5, 2)}
      <path d="M47.6 29V24.4a2.4 2.4 0 0 1 4.8 0V29Z" fill="#a8bccf" />
      {/* Muren */}
      <rect x="18" y="38" width="64" height="57" fill={brick} />
      {merlons(18, 82, 33, 4, 3.14)}
      {/* Tårnene */}
      <rect x="5" y="22" width="21" height="73" fill={brick} />
      {merlons(5, 26, 17, 4, 4.5)}
      <rect x="74" y="22" width="21" height="73" fill={brick} />
      {merlons(74, 95, 17, 4, 4.5)}
      <path d="M21 22h5v73h-5Z M90 22h5v73h-5Z" fill="#9fb6cc" opacity=".22" stroke="none" />
      <path d="M13 43V38a2.5 2.5 0 0 1 5 0V43Z M82 43V38a2.5 2.5 0 0 1 5 0V43Z" fill="#a8bccf" />
      {/* Porten */}
      <path d="M41 95V77a9 9 0 0 1 18 0V95Z" fill="#9fb4ca" />
      <path d="M43.5 95V78a6.5 6.5 0 0 1 13 0V95Z" fill="#8aa1b9" stroke="none" />
      {/* Snø på kantene (muren bare mellom tårnene) */}
      <path d="M26.6 38.4H73.4M5 22.4h21M74 22.4h21M40 13.4h20" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
}
function SnowField({ size, label, side, armed = false, footer, children }: { size: number; label: string; side: "own" | "enemy"; armed?: boolean; footer?: ReactNode; children: (cell: number) => ReactNode }) {
  return (
    <div className={`snow-field is-${side}${armed ? " is-armed" : ""}`}>
      <span className="snow-field-label">{label}</span>
      <div className="snow-grid" style={{ "--size": size } as React.CSSProperties}>
        <svg className="snow-drift" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <rect width="100" height="100" fill={`url(#snow-sky-${side})`} />
          <g fill="#ffffff" opacity=".8"><circle cx="14" cy="8" r=".9" /><circle cx="33" cy="15" r=".7" /><circle cx="67" cy="6" r="1" /><circle cx="88" cy="13" r=".8" /></g>
          <path d="M0 74C16 69 30 73 48 71S80 67 100 72V100H0Z" fill="#e9f2fb" />
          <SnowCastle id={`snow-brick-${side}`} />
          <path d="M0 92C22 89 40 94 60 91.5S86 89 100 92V100H0Z" fill="#ffffff" />
          <path d="M0 96.5C24 95 44 98 64 96.5S88 95 100 96.5V100H0Z" fill="#f2f7fd" />
          <defs><linearGradient id={`snow-sky-${side}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfe2f5" /><stop offset=".6" stopColor="#eaf3fc" /></linearGradient></defs>
        </svg>
        {Array.from({ length: size * size }, (_, cell) => children(cell))}
      </div>
      {footer && <div className="snow-field-footer">{footer}</div>}
    </div>
  );
}
function snowballExample(calendarId: string, day: number, size: number): string {
  const random = seededRandom(seedOf(calendarId, day, "snowball-example")), count = snowballCount(size);
  const take = () => { const cells = Array.from({ length: size * size }, (_, i) => i); for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; } return cells.slice(0, count); };
  return encodeSnowball({ shields: take(), balls: take() });
}
type SnowPiece = { kind: "shield" | "ball"; from: number | null };
function SnowballPick({ size, send, sending, opponent }: { size: number; send: (move: string) => Promise<void>; sending: boolean; opponent: string }) {
  const count = snowballCount(size);
  const [shields, setShields] = useState<number[]>([]), [balls, setBalls] = useState<number[]>([]);
  const [armed, setArmed] = useState<"shield" | "ball" | null>(null);
  // Alltid fra siste tilstand (flere raske trykk før neste tegning går ikke tapt).
  const place = (kind: "shield" | "ball", cell: number, from: number | null = null) => (kind === "shield" ? setShields : setBalls)((list) => {
    if (list.includes(cell)) return list;
    if (from !== null) return list.map((item) => item === from ? cell : item);
    return list.length >= count ? list : [...list, cell];
  });
  const remove = (kind: "shield" | "ball", cell: number) => (kind === "shield" ? setShields : setBalls)((list) => list.filter((item) => item !== cell));
  const drag = useDrag<SnowPiece>((piece, target) => {
    const [side, cell] = (target ?? "").split(":");
    const fits = (piece.kind === "shield" && side === "own") || (piece.kind === "ball" && side === "enemy");
    if (fits) place(piece.kind, Number(cell), piece.from);
    else if (piece.from !== null) remove(piece.kind, piece.from);
  }, (piece) => { if (piece.from !== null) remove(piece.kind, piece.from); else setArmed(armed === piece.kind ? null : piece.kind); });
  // Trykk på en rute: legg ut (eller ta tilbake) et skjold i ditt slott eller en snøball i motstanderens.
  const tapCell = (kind: "shield" | "ball", cell: number) => { const list = kind === "shield" ? shields : balls; if (list.includes(cell)) remove(kind, cell); else place(kind, cell); };
  const leftShields = count - shields.length, leftBalls = count - balls.length;
  const label = leftShields > 0 ? `Legg ut ${leftShields} ${leftShields === 1 ? "skjold" : "skjold"} til` : leftBalls > 0 ? `Kast ${leftBalls} ${leftBalls === 1 ? "snøball" : "snøballer"} til` : "Kast snøballene";
  const cellClass = (side: string, cell: number) => `snow-cell${drag.over === `${side}:${cell}` ? " is-over" : ""}`;
  return (
    <>
      <div className="snow-fields">
        <SnowField size={size} label="Forsvar ditt slott" side="own" armed={armed === "shield"} footer={
          <button type="button" className={`rps-choice duel-tray-item${armed === "shield" ? " is-picked" : ""}`} data-drop="tray" disabled={sending || leftShields === 0} {...drag.bind({ kind: "shield", from: null }, <ShieldArt />, leftShields === 0)}>
            <ShieldArt /><span><strong>{leftShields}</strong> skjold</span>
          </button>}>{(cell) => (
          <button key={cell} type="button" data-drop={`own:${cell}`} className={cellClass("own", cell)} disabled={sending} aria-label={`Ditt slott, rute ${cell + 1}${shields.includes(cell) ? ", skjold" : ""}`}
            onClick={() => tapCell("shield", cell)}>
            {shields.includes(cell) && <span className="snow-piece" {...drag.bind({ kind: "shield", from: cell }, <ShieldArt />)} onClick={(event) => { event.stopPropagation(); if (event.detail === 0) remove("shield", cell); }}><ShieldArt /></span>}
          </button>
        )}</SnowField>
        <SnowField size={size} label={`Angrip ${opponent} sitt slott`} side="enemy" armed={armed === "ball"} footer={
          <button type="button" className={`rps-choice duel-tray-item${armed === "ball" ? " is-picked" : ""}`} data-drop="tray" disabled={sending || leftBalls === 0} {...drag.bind({ kind: "ball", from: null }, <SnowballArt />, leftBalls === 0)}>
            <SnowballArt /><span><strong>{leftBalls}</strong> {leftBalls === 1 ? "snøball" : "snøballer"}</span>
          </button>}>{(cell) => (
          <button key={cell} type="button" data-drop={`enemy:${cell}`} className={cellClass("enemy", cell)} disabled={sending} aria-label={`Motstanderens slott, rute ${cell + 1}${balls.includes(cell) ? ", snøball" : ""}`}
            onClick={() => tapCell("ball", cell)}>
            {balls.includes(cell) && <span className="snow-piece" {...drag.bind({ kind: "ball", from: cell }, <SnowballArt />)} onClick={(event) => { event.stopPropagation(); if (event.detail === 0) remove("ball", cell); }}><SnowballArt /></span>}
          </button>
        )}</SnowField>
      </div>
      <button type="button" className="button primary quiz-submit" disabled={sending || leftShields > 0 || leftBalls > 0}
        onClick={() => void send(encodeSnowball({ shields, balls }))}>{sending ? "Sender …" : label}<Icon name="arrow" size={15} /></button>
      {drag.ghost}
    </>
  );
}
export function SnowballBlock({ door, calendar, readOnly = false, given }: Props) {
  const size = snowballSize(door.snowball?.size), count = snowballCount(size);
  return <DuelFrame block="snowball" door={door} calendar={calendar} readOnly={readOnly} given={given}
    hint={(opponent) => <>Forsvar ditt slott med skjoldene og angrip {opponent} sitt med snøballene: trykk på rutene eller dra. Dra mellom rutene for å flytte, og trykk igjen for å ta tilbake.</>}
    intro={`Forsvar ditt slott med skjold og angrip motstanderens med snøballer – uten å vite hvor den andre forsvarer seg. Hver snøball som treffer, gir poeng.`}
    example={() => snowballExample(calendar.id, door.day, size)}
    pick={(send, sending, opponent) => <SnowballPick size={size} send={send} sending={sending} opponent={opponent} />}
    board={(mine, other, opponent) => {
      const a = decodeSnowball(mine) ?? { shields: [], balls: [] }, b: SnowballMove | null = other === null ? null : decodeSnowball(other);
      return (
        <div className="snow-fields is-result">
          <SnowField size={size} label={readOnly ? "Slottet" : "Ditt slott"} side="own">{(cell) => (
            <span key={cell} className="snow-cell">
              {a.shields.includes(cell) && <ShieldArt />}
              {b?.balls.includes(cell) && <span className={`snow-landed${a.shields.includes(cell) ? " is-blocked" : " is-hit"}`}>{!a.shields.includes(cell) && <i className="snow-burst" aria-hidden="true" />}<SnowballArt hit={!a.shields.includes(cell)} /></span>}
            </span>
          )}</SnowField>
          <SnowField size={size} label={b ? `${opponent} sitt slott` : "Kastene"} side="enemy">{(cell) => (
            <span key={cell} className="snow-cell">
              {b?.shields.includes(cell) && <ShieldArt />}
              {a.balls.includes(cell) && <span className={`snow-landed${b?.shields.includes(cell) ? " is-blocked" : b ? " is-hit" : ""}`}>{!!b && !b.shields.includes(cell) && <i className="snow-burst" aria-hidden="true" />}<SnowballArt hit={!!b && !b.shields.includes(cell)} /></span>}
            </span>
          )}</SnowField>
        </div>
      );
    }}
    verdict={(mine, other, opponent, points) => {
      const a = decodeSnowball(mine), b = other === null ? null : decodeSnowball(other);
      if (!a || !b) return "Ingen motstander kastet – du får halve potten.";
      const hits = snowballHits(a, b).length, theirs = snowballHits(b, a).length;
      return `${hits === count ? "Fullt treff! " : hits === 0 ? "Alle snøballene ble stoppet. " : ""}Du traff ${hits} av ${count}, ${opponent} traff ${theirs} av ${count}. Du får ${points} poeng.`;
    }}
    waiting={waitText("Hver snøball som treffer, gir poeng.")} />;
}

/* ---------------- Kortduell ---------------- */
type CardPiece = { card: number; from: number | null };
/** Et kort i Kortduell (fast størrelse; kortene fra Høyere eller lavere fyller rammen). null: baksiden. */
function DuelCard({ card }: { card: number | null }) {
  // Samme kort som i Høyere eller lavere (felles PlayingCard, skalert etter bredden).
  return <span className="duel-card">{card === null ? <CardBack /> : <PlayingCard card={card} />}</span>;
}
function DuelPick({ cards, send, sending, opponent }: { cards: number[]; send: (move: string) => Promise<void>; sending: boolean; opponent: string }) {
  // Plassene på bordet: indeksen (0 = laveste kort) eller null.
  const [slots, setSlots] = useState<(number | null)[]>(() => cards.map(() => null));
  const [armed, setArmed] = useState<number | null>(null);
  useEffect(() => { setSlots(cards.map(() => null)); setArmed(null); }, [cards.length]);
  const hand = cards.map((_, index) => index).filter((index) => !slots.includes(index));
  function put(card: number, slot: number, from: number | null) {
    setSlots((list) => {
      const next = [...list], occupant = next[slot];
      if (from !== null) next[from] = occupant; // bytter plass
      next[slot] = card;
      return next;
    });
    setArmed(null);
  }
  const takeBack = (slot: number) => setSlots((list) => list.map((value, index) => index === slot ? null : value));
  const drag = useDrag<CardPiece>((piece, target) => {
    if (target?.startsWith("slot:")) put(piece.card, Number(target.slice(5)), piece.from);
    else if (piece.from !== null) takeBack(piece.from);
  }, (piece) => { if (piece.from !== null) takeBack(piece.from); else setArmed(armed === piece.card ? null : piece.card); });
  function tapSlot(slot: number) {
    if (armed !== null) put(armed, slot, null);
    else if (slots[slot] !== null) takeBack(slot);
  }
  const left = slots.filter((value) => value === null).length;
  return (
    <>
      <div className="duel-table">
        <div className="duel-row is-theirs" style={{ "--cards": cards.length } as React.CSSProperties}>{cards.map((_, index) => <span key={index} className="duel-card-slot is-filled"><DuelCard card={null} /></span>)}</div>
        <div className="duel-row is-mine" style={{ "--cards": cards.length } as React.CSSProperties}>
          {slots.map((card, slot) => (
            <button key={slot} type="button" data-drop={`slot:${slot}`} disabled={sending} className={`duel-card-slot${card !== null ? " is-filled" : ""}${drag.over === `slot:${slot}` ? " is-over" : ""}${armed !== null && card === null ? " is-ready" : ""}`}
              aria-label={card === null ? `Plass ${slot + 1}, tom` : `Plass ${slot + 1}`} onClick={() => tapSlot(slot)}>
              {card !== null ? <span className="duel-piece" {...drag.bind({ card, from: slot }, <DuelCard card={cards[card]} />)} onClick={(event) => { event.stopPropagation(); if (event.detail === 0) takeBack(slot); }}><DuelCard card={cards[card]} /></span>
                : <span className="duel-slot-number">{slot + 1}</span>}
            </button>
          ))}
        </div>
        <span className="duel-row-label">Dine kort</span>
      </div>
      <div className={`duel-tray duel-hand${hand.length ? "" : " is-empty"}`} data-drop="tray" style={{ "--cards": cards.length } as React.CSSProperties}>
        {hand.length ? hand.map((card) => (
          <button key={card} type="button" disabled={sending} className={`rps-choice duel-tray-card${armed === card ? " is-picked" : ""}`} {...drag.bind({ card, from: null }, <DuelCard card={cards[card]} />)}><DuelCard card={cards[card]} /></button>
        )) : null}
      </div>
      <button type="button" className="button primary quiz-submit" disabled={sending || left > 0}
        onClick={() => void send(encodeDuel(slots as number[]))}>{sending ? "Sender …" : left > 0 ? `Legg ut ${left} ${left === 1 ? "kort" : "kort"} til` : "Legg ned kortene"}<Icon name="arrow" size={15} /></button>
      {drag.ghost}
    </>
  );
}
export function DuelBlock({ door, calendar, readOnly = false, given }: Props) {
  const count = duelCardCount(door.duel?.cards);
  const cards = useMemo(() => duelCards(calendar.id, door.day, count), [calendar.id, door.day, count]);
  return <DuelFrame block="duel" door={door} calendar={calendar} readOnly={readOnly} given={given}
    hint={() => <>Dra kortene til bordet, eller trykk på et kort og så på plassen. Trykk på et kort på bordet for å ta det tilbake.</>}
    intro={`Dere får de samme kortene og legger dem i en rekkefølge. Kortene møtes ett og ett: høyeste kort vinner stikket, og likt er tap for begge. Hvert stikk du vinner, gir poeng.`}
    example={() => { const random = seededRandom(seedOf(calendar.id, door.day, "duel-example")); const order = cards.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } return encodeDuel(order); }}
    pick={(send, sending, opponent) => <DuelPick cards={cards} send={send} sending={sending} opponent={opponent} />}
    board={(mine, other, opponent) => {
      const a = decodeDuel(mine) ?? [], b = other === null ? null : decodeDuel(other);
      return (
        <div className="duel-table is-result">
          <span className="duel-row-label">{opponent}</span>
          <div className="duel-row is-theirs" style={{ "--cards": count } as React.CSSProperties}>{a.map((_, slot) => <span key={slot} className={`duel-card-slot is-filled${b ? (b[slot] > a[slot] ? " is-won" : "") : ""}`}>{b && cards[b[slot]] !== undefined ? <DuelCard card={cards[b[slot]]} /> : <DuelCard card={null} />}</span>)}</div>
          <div className="duel-row is-mine" style={{ "--cards": count } as React.CSSProperties}>{a.map((card, slot) => <span key={slot} className={`duel-card-slot is-filled${b ? (card > b[slot] ? " is-won" : " is-lost") : ""}`}>{cards[card] !== undefined && <DuelCard card={cards[card]} />}</span>)}</div>
          <span className="duel-row-label">{readOnly ? "Rekkefølgen" : "Dine kort"}</span>
        </div>
      );
    }}
    verdict={(mine, other, opponent, points) => {
      const a = decodeDuel(mine), b = other === null ? null : decodeDuel(other);
      if (!a || !b) return "Ingen motstander la ut kort – du får halve potten.";
      const wins = duelWins(a, b), theirs = duelWins(b, a), ties = a.length - wins - theirs;
      return `Du vant ${wins} av ${a.length} stikk, ${opponent} vant ${theirs}${ties ? ` (${ties} likt – tap for begge)` : ""}. Du får ${points} poeng.`;
    }}
    waiting={waitText("Hvert stikk du vinner, gir poeng.")} />;
}

/* ---------------- Nissens lager ---------------- */
const STORE_ITEMS = 40;
const STORE_COLORS = ["#d64550", "#3f8f5f", "#4a78c2", "#e0a83a", "#9a5bbf", "#2fa3a8"];
/** Rekkefølgen gavene forsvinner i (spredt utover hyllene, men fast). */
const STORE_ORDER = (() => { const random = seededRandom(20261211); const order = Array.from({ length: STORE_ITEMS }, (_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } return order; })();
/** Lageret: hyller fulle av gaver. «mine» (og «theirs») viser hvor mye som er tatt. */
function Storehouse({ mine, theirs = 0, over = false }: { mine: number; theirs?: number; over?: boolean }) {
  const takenMine = Math.round(STORE_ITEMS * Math.min(100, mine) / 100), takenTheirs = Math.round(STORE_ITEMS * Math.min(100 - Math.min(100, mine), theirs) / 100);
  const state = new Map<number, "mine" | "theirs">();
  STORE_ORDER.slice(0, takenMine).forEach((item) => state.set(item, "mine"));
  STORE_ORDER.slice(takenMine, takenMine + takenTheirs).forEach((item) => state.set(item, "theirs"));
  return (
    <div className={`storehouse${over ? " is-over" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 100 74">
        <path d="M2 24 50 3l48 21v48H2Z" className="storehouse-wall" />
        <path d="M2 24 50 3l48 21" className="storehouse-roof" />
        {[0, 1, 2, 3].map((row) => <rect key={row} x="10" y={30 + row * 10.5 + 7.2} width="80" height="1.6" rx=".6" className="storehouse-shelf" />)}
        {Array.from({ length: STORE_ITEMS }, (_, item) => {
          const row = Math.floor(item / 10), col = item % 10, taken = state.get(item);
          return <g key={item} className={`storehouse-item${taken ? ` is-taken is-${taken}` : ""}`} style={{ "--i": STORE_ORDER.indexOf(item) } as React.CSSProperties}>
            <GiftShape x={11 + col * 7.9} y={29.6 + row * 10.5} size={7.6} color={STORE_COLORS[(item * 7) % STORE_COLORS.length]} />
          </g>;
        })}
      </svg>
    </div>
  );
}
function StorePick({ max, send, sending }: { max: number; send: (move: string) => Promise<void>; sending: boolean }) {
  const [value, setValue] = useState(30);
  const points = Math.round(max * value / 100);
  return (
    <>
      <Storehouse mine={value} />
      <div className="store-controls">
        <label className="store-percent">Hvor mye tar du?
          <span><input type="number" inputMode="numeric" min={0} max={100} value={value} disabled={sending}
            onChange={(event) => setValue(Math.max(0, Math.min(100, Math.round(Number(event.target.value) || 0))))} /><b>%</b></span>
        </label>
        <input type="range" className="store-slider" min={0} max={100} value={value} disabled={sending} aria-label="Andel av lageret" onChange={(event) => setValue(Number(event.target.value))} style={{ "--value": `${value}%` } as React.CSSProperties} />
      </div>
      <button type="button" className="button primary quiz-submit" disabled={sending} onClick={() => void send(String(value))}>{sending ? "Sender …" : `Ta ${value} % · ${points} p`}<Icon name="arrow" size={15} /></button>
    </>
  );
}
export function StoreBlock({ door, calendar, readOnly = false, given }: Props) {
  const { max, minus } = entryScoring(door, "store");
  const empty = minus > 0 ? "blir lageret tomt og dere får begge minuspoeng" : "blir lageret tomt og ingen får noe";
  return <DuelFrame block="store" door={door} calendar={calendar} readOnly={readOnly} given={given}
    hint={() => <>Tar dere til sammen 100 % eller mindre, får dere det dere tok. Tar dere mer, {empty}.</>}
    intro={`Tar dere til sammen 100 % eller mindre, får dere det dere tok. Tar dere mer, ${empty}. Velg hvor mange prosent du tar – uten å vite hva motstanderen tar.`}
    example={() => String(10 + Math.round(exampleRandom(calendar.id, "store-example", door.day) * 14) * 5)}
    pick={(send, sending) => <StorePick max={max} send={send} sending={sending} />}
    board={(mine, other, opponent) => {
      const a = decodeStore(mine) ?? 0, b = other === null ? null : decodeStore(other) ?? 0;
      return <>
        <Storehouse mine={a} theirs={b ?? 0} over={b !== null && a + b > 100} />
        <p className="store-legend"><span className="is-mine">{readOnly ? "Tok" : "Du tok"} {a} %</span>{b !== null && <span className="is-theirs">{capital(opponent)} tok {b} %</span>}</p>
      </>;
    }}
    verdict={(mine, other, opponent, points) => {
      const a = decodeStore(mine) ?? 0, b = other === null ? null : decodeStore(other);
      if (b === null) return `Ingen motstander – du får det du tok, opptil halve lageret: ${points} poeng.`;
      return a + b > 100 ? (points < 0 ? `Dere tok ${a + b} % til sammen. Lageret ble tomt, og du får ${points} poeng.` : `Dere tok ${a + b} % til sammen. Lageret ble tomt, og ingen fikk noe.`) : `Du tok ${a} %, ${opponent} tok ${b} %. Det gikk! Du får ${points} poeng.`;
    }}
    waiting={waitText(minus > 0 ? "Tar dere til sammen 100 % eller mindre, får du det du tok. Tar dere mer, får dere begge minuspoeng." : "Tar dere til sammen 100 % eller mindre, får du det du tok.")} />;
}

/* ---------------- Sledelasten ---------------- */
function Kettlebell({ kg, muted = false }: { kg: number; muted?: boolean }) {
  // Alle vektene er like store (bare tallet skiller dem); hele håndtaket og den runde bunnen får plass i tegningen.
  return (
    <svg className={`kettlebell${muted ? " is-muted" : ""}`} viewBox="0 0 40 46" aria-hidden="true">
      <path d="M12.6 18 11.6 11.8a8.4 8.4 0 0 1 16.8 0L27.4 18" className="kettlebell-handle" fill="none" stroke="#2c2a30" strokeWidth="4.2" strokeLinecap="round" />
      <rect x="12" y="39.5" width="16" height="4" rx="2" className="kettlebell-body" fill="#2c2a30" />
      <circle cx="20" cy="29" r="13.4" className="kettlebell-body" fill="#2c2a30" />
      <path d="M11.4 24.5a9.6 9.6 0 0 1 5.6-4.6" stroke="#ffffff30" strokeWidth="2" strokeLinecap="round" fill="none" />
      <text x="20" y="32.6" textAnchor="middle" className="kettlebell-kg">{kg}</text>
      <text x="20" y="37.8" textAnchor="middle" className="kettlebell-unit">KG</text>
    </svg>
  );
}
function Sled({ weights, count, dropping, over, shared = [], label, children }: { weights: number[]; count: number; dropping?: number | null; over?: boolean; shared?: number[]; label?: string; children?: (kg: number) => ReactNode }) {
  return (
    <div className={`load-sled${over ? " is-over" : ""}`}>
      {label && <span className="load-sled-label">{label}</span>}
      <div className="load-bed" style={{ "--count": count } as React.CSSProperties}>
        {Array.from({ length: count }, (_, slot) => {
          const kg = weights[slot];
          return <span key={slot} className={`load-slot${kg ? " is-filled" : ""}${kg && dropping === kg ? " is-dropping" : ""}`}>
            {kg ? (children ? children(kg) : <Kettlebell kg={kg} muted={shared.includes(kg)} />) : null}
            {kg && shared.includes(kg) && <svg className="load-cancel" viewBox="0 0 40 46" aria-hidden="true">
              {/* Skarpt kryss midt over vekten: begge valgte den, så den teller ikke. */}
              <path d="M9 15 31 41M31 15 9 41" stroke="#00000033" strokeWidth="6" strokeLinecap="round" />
              <path d="M9 15 31 41M31 15 9 41" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
            </svg>}
          </span>;
        })}
      </div>
      <svg className="load-runner" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M8 4h170c10 0 14 4 14 10v2" className="load-rim" />
        <path d="M2 30h176c12 0 18-6 18-14" className="load-skid" />
        <path d="M30 6v24M100 6v24M160 6v24" className="load-strut" />
      </svg>
    </div>
  );
}
function LoadPick({ count, send, sending, opponent }: { count: number; send: (move: string) => Promise<void>; sending: boolean; opponent: string }) {
  const [picked, setPicked] = useState<number[]>([]), [armed, setArmed] = useState<number | null>(null), [dropping, setDropping] = useState<number | null>(null);
  const add = (kg: number) => { if (picked.includes(kg) || picked.length >= count) return; setPicked([...picked, kg]); setArmed(null); setDropping(kg); setTimeout(() => setDropping((value) => value === kg ? null : value), 520); };
  const remove = (kg: number) => setPicked((list) => list.filter((value) => value !== kg));
  const drag = useDrag<{ kg: number; inSled: boolean }>((piece, target) => {
    if (target === "sled") { if (!piece.inSled) add(piece.kg); }
    else if (piece.inSled) remove(piece.kg);
  }, (piece) => { if (piece.inSled) remove(piece.kg); else if (picked.length < count) setArmed(armed === piece.kg ? null : piece.kg); });
  const left = count - picked.length, total = picked.reduce((sum, kg) => sum + kg, 0);
  return (
    <>
      <div className="load-stage" data-drop="sled" onClick={() => { if (armed !== null) add(armed); }}>
        <Sled weights={picked} count={count} dropping={dropping} over={drag.over === "sled"}>{(kg) => (
          <button type="button" className="load-piece" disabled={sending} aria-label={`${kg} kg i sleden, trykk for å ta ut`} {...drag.bind({ kg, inSled: true }, <Kettlebell kg={kg} />)}
            onClick={(event) => { event.stopPropagation(); if (event.detail === 0) remove(kg); }}><Kettlebell kg={kg} /></button>
        )}</Sled>
        <p className="load-total"><small>Sleden veier</small> {total} <small>kg</small></p>
      </div>
      <div className="duel-tray load-rack" data-drop="tray">
        {LOAD_WEIGHTS.map((kg) => {
          const inSled = picked.includes(kg);
          return <button key={kg} type="button" className={`rps-choice load-rack-item${armed === kg ? " is-picked" : ""}${inSled ? " is-used" : ""}`} disabled={sending || inSled || (left === 0)}
            aria-label={`${kg} kg`} {...drag.bind({ kg, inSled: false }, <Kettlebell kg={kg} />, inSled || left === 0)}><Kettlebell kg={kg} /></button>;
        })}
      </div>
      <button type="button" className="button primary quiz-submit" disabled={sending || left > 0}
        onClick={() => void send(encodeLoad(picked))}>{sending ? "Sender …" : left > 0 ? `Legg ${left} ${left === 1 ? "vekt" : "vekter"} til i sleden` : `Send sleden · ${total} kg`}<Icon name="arrow" size={15} /></button>
      {drag.ghost}
    </>
  );
}
export function LoadBlock({ door, calendar, readOnly = false, given }: Props) {
  const count = loadCount(door.load?.weights);
  return <DuelFrame block="load" door={door} calendar={calendar} readOnly={readOnly} given={given}
    hint={(opponent) => <>Dra vektene inn i sleden, eller trykk på en vekt og så på sleden. Vekter du og {opponent} begge velger, teller ikke.</>}
    intro={`Legg vektene (1–10 kg) i sleden din. Vekter dere begge velger, faller av og teller ikke. Tyngst slede vinner hele potten, og like tunge deler den.`}
    example={() => { const random = seededRandom(seedOf(calendar.id, door.day, "load-example")); const pool = [...LOAD_WEIGHTS] as number[]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } return encodeLoad(pool.slice(0, count)); }}
    pick={(send, sending, opponent) => <LoadPick count={count} send={send} sending={sending} opponent={opponent} />}
    board={(mine, other, opponent) => {
      const a = decodeLoad(mine) ?? [], b = other === null ? null : decodeLoad(other) ?? [];
      const shared = b ? a.filter((kg) => b.includes(kg)) : [];
      return <div className="load-result">
        <div><Sled weights={a} count={a.length} shared={shared} label={readOnly ? "Sleden" : "Din slede"} /><p className="load-total"><small>{b ? "Teller" : "Veier"}</small> {b ? loadTotal(a, b) : a.reduce((s, kg) => s + kg, 0)} <small>kg</small></p></div>
        {b && <div><Sled weights={b} count={b.length} shared={shared} label={`${opponent} sin slede`} /><p className="load-total"><small>Teller</small> {loadTotal(b, a)} <small>kg</small></p></div>}
      </div>;
    }}
    verdict={(mine, other, opponent, points, max) => {
      const a = decodeLoad(mine), b = other === null ? null : decodeLoad(other);
      if (!a || !b) return "Ingen motstander – du får halve potten.";
      const x = loadTotal(a, b), y = loadTotal(b, a);
      return `${x > y ? "Tyngst slede!" : x === y ? "Like tunge – dere deler potten." : `${opponent} hadde tyngst slede.`} ${x} mot ${y} kg. Du får ${points === max ? "hele potten" : `${points} poeng`}.`;
    }}
    waiting={waitText("Tyngst slede får hele potten.")} />;
}
