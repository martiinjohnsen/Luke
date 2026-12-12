"use client";
/*
 * «Legg til ting» og «Legg til konkurranse» (8. des. 2026, foreløpig bare for Martin): et vindu med alle typene som kort,
 * søk, sortering (navn A–Å eller sist brukt) og en liten forhåndsvisning på hvert kort, slik mottakeren ser det.
 * Spillene er i gang med en gang, har ingen synlig tid, går ikke fortere og starter på nytt når de er ferdige.
 * Valg- og poengkonkurransene vises som et stillbilde (som om maks poeng var 100).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { createCalendar, defaultMemoryCards, emptyDoor, MEMORY_SYMBOLS, type MemorySymbol, SPOT_CHARACTERS, SPOT_PARTS, SPOT_VARIANTS, type AdventCalendar, type Door, type QuizQuestion, type RepeatableBlockKind } from "@/lib/model";
import type { QuizProgress } from "@/lib/quiz-progress";
import { questionKey } from "@/lib/quiz-progress";
import { Dialog } from "./dialog";
import { ListTools } from "./list-tools";
import { Icon, type IconName } from "./icons";
import { DemoContext, type Demo } from "./demo-context";
import { GiftCardView } from "./door-content";
import { AvatarFigure } from "./avatar";
import { MemorySymbolArt } from "./memory-symbols";
import { ScratchCard } from "./scratch-card";
import { AudioControls } from "./audio-controls";
import { DoorQuizPlayer } from "./door-quiz-player";
import { BidBlock, MiddleBlock, PunchBlock, RhythmBlock, RingBlock, TowerBlock } from "./arcade-games";
import { ConnectBlock, DiceBlock, HigherBlock, SleighBlock, StackBlock } from "./more-games";
import { DuelBlock, LoadBlock, SnowballBlock, StoreBlock } from "./duel-games";
import { PersonFilters } from "./person-filters";
import { useRememberedSort } from "./list-tools";
import { ChallengeBlock, CollectBlock, EitherBlock, LuckBlock, MemoryBlock, NumberBlock, PuzzleBlock, RpsBlock, ShellBlock, SpotBlock, StealBlock, WhackBlock, clearLocalCompetitions } from "./competition-blocks";

export type AddKind = RepeatableBlockKind | "sentence";
export type AddItem = { kind: AddKind; name: string; icon: IconName; disabled: boolean; /** Hvor mange flere som kan legges til (vises når det kan være flere). */ left?: number };

/** Kalender-ID-en forhåndsvisningene bruker (det som likevel havner på enheten, ryddes når vinduet lukkes). */
const DEMO_ID = "~luke-add-demo";
const RECENT_KEY = "luke:add-recent";
type Sort = "name" | "recent";

export const addDescriptions: Record<AddKind, string> = {
  giftcard: "Et gavekort med butikk, beløp og kode. Mottakeren trykker for å se koden og kan kopiere den.",
  image: "Et bilde som vises stort i luka, gjerne med en liten bildetekst.",
  audio: "En lydhilsen du spiller inn eller laster opp. Mottakeren spiller den av i luka.",
  video: "En YouTube-video som spilles av rett i luka.",
  link: "En knapp som åpner en nettside, f.eks. en billett, en sang eller en oppskrift.",
  map: "Et kart over et sted, f.eks. der dere skal møtes eller hvor gaven er gjemt.",
  activity: "En opplevelse dere skal gjøre sammen, med tittel og beskrivelse.",
  scratch: "Et skrapelodd: mottakeren skraper fram teksten eller bildet med fingeren.",
  quiz: "Spørsmål med alternativer, fritekst eller riktig rekkefølge – med eller uten tid.",
  sentence: "Ordene i en setning (eller bokstavene i et ord) stokkes. Sett dem i riktig rekkefølge så fort du kan.",
  number: "Alle velger et tall fra 1 til 5. Jo færre som velger samme tall som deg, jo flere poeng.",
  challenge: "En utfordring mottakerne svarer på med tekst, bilde eller lyd. Du vurderer svarene og gir poeng.",
  memory: "Snu to kort om gangen og finn alle parene. Jo raskere, jo flere poeng.",
  puzzle: "Bildet ditt stokkes i biter. Bytt plass på bitene til bildet er helt.",
  collect: "Velg en boks med poeng – men velger noen andre samme boks, får ingen av dere noe.",
  reaction: "Feltet er blankt, så dukker figurene opp. Trykk på riktig figur så fort du kan.",
  steal: "To og to velger å dele eller stjele summen, uten å vite hva den andre velger.",
  teams: "Mottakerne deles i lag, og poengene teller for laget.",
  either: "Velg ett av to alternativer. De som valgte det færrest valgte, får alle poengene.",
  whack: "Nisser titter opp av gavene. Treff nissene, men ikke alvene.",
  spot: "Én ting er forskjellig på bedrageren. Finn feilen så fort du kan.",
  luck: "Snu kort: gull gir flere poeng, rødt betyr at du taper alt. Stikk av med gevinsten når du vil.",
  shell: "Følg gullklumpen under koppene mens de bytter plass. Finner du den, øker poengene.",
  rps: "Stein, saks, papir mot en annen deltaker. Vinneren får hele potten.",
  tower: "En gave glir fram og tilbake. Trykk for å legge den på tårnet – det som stikker utenfor, faller av.",
  punch: "Nissen har vært slem. Slå han så mange ganger du klarer før tiden er ute.",
  ring: "Trykk når juletreet er over julekula. Da snur treet, og en ny kule dukker opp.",
  rhythm: "Gaver faller ned i tre baner. Trykk på dem før de forsvinner, og hold inne de lange.",
  bid: "By av dine egne poeng uten å vite hva de andre byr. Høyeste bud kjøper potten, og alle betaler budet sitt.",
  middle: "Skriv et tall. Høyeste og laveste taper – de i midten får poengene.",
  connect: "Dra en vei mellom gavene med samme farge. Veiene kan ikke krysse hverandre.",
  stack: "Flytt den øverste gaven mellom stablene til hver stabel har én farge.",
  sleigh: "Styr nissens slede og samle gaver. De legger seg bak sleden – ikke kjør i veggen.",
  higher: "Blir neste kort høyere eller lavere? Hver riktig gjetning gir poeng. Stikk av når du vil.",
  dice: "Gjett hva terningen ikke lander på. Det blir vanskeligere for hver runde. Stikk av når du vil.",
  snowball: "Forsvar ditt slott med skjold og angrip motstanderens med snøballer. Jo flere treff, jo flere poeng.",
  duel: "Dere får de samme kortene og legger dem i en rekkefølge. Høyere kort vinner stikket.",
  store: "Ta en andel av nissens lager. Tar dere til sammen mer enn alt, får ingen noe.",
  load: "Fyll sleden med vekter. Vekter dere begge valgte, teller ikke. Tyngst slede tar potten.",
};
/** Bare et stillbilde: konkurransene der man velger eller skriver noe og poengene avhenger av de andre. */
/**
 * Hvor mange som minst må være med for at konkurransen gir mening (vises på kortet i «Legg til konkurranse»).
 * 1: spilles alene mot klokka eller oppgaven. 2: avhenger av hva andre velger, eller spilles mot en annen. 3: «Midten» trenger en høyeste og en laveste.
 */
export const minPlayers: Partial<Record<AddKind, number>> = {
  quiz: 1, sentence: 1, challenge: 1, memory: 1, puzzle: 1, reaction: 1, whack: 1, spot: 1, luck: 1, shell: 1, tower: 1, punch: 1, ring: 1, rhythm: 1, connect: 1, stack: 1, sleigh: 1, higher: 1, dice: 1,
  number: 2, collect: 2, steal: 2, either: 2, rps: 2, bid: 2, snowball: 2, duel: 2, store: 2, load: 2,
  middle: 3,
};
const STILL = new Set<AddKind>(["reaction", "number", "collect", "either", "steal", "rps", "bid", "middle", "challenge", "snowball", "duel", "store", "load"]);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
/**
 * Det tilfeldige i forhåndsvisningene (puslebilde, memory-stokking, «Finn forskjellen», reaksjonsfigurer) velges én
 * gang hver gang velgeren åpnes, og står fast når man blar fram og tilbake.
 */
let session = new Map<string, unknown>();
function once<T>(key: string, make: () => T): T {
  if (!session.has(key)) session.set(key, make());
  return session.get(key) as T;
}

/** Eksempelluka for en type (samme oppsett som når den legges til, men uten tid og med eksempelinnhold). */
function demoDoor(kind: AddKind, day: number): Door {
  const door: Door = { ...emptyDoor(day) };
  const long = 3600;
  switch (kind) {
    case "quiz": door.questions = [{ type: "choice", title: "Hva heter reinsdyret med rød nese?", options: ["Rudolf", "Komet", "Lynet"], answerIndex: 0, explanation: "" }]; break;
    case "sentence": door.questions = [{ type: "order", sentence: true, title: "Sett ordene i riktig rekkefølge!", options: ["Snart", "er", "det", "jul"], answerIndex: 0, explanation: "" } as QuizQuestion]; break;
    case "number": door.number = { prompt: "Velg et tall!" }; break;
    case "challenge": door.challenge = { title: "Bygg den fineste snømannen", body: "Send et bilde av snømannen din før kvelden." }; break;
    case "memory": door.memory = { size: 4, cards: defaultMemoryCards(4), timeLimit: long }; break;
    case "puzzle": door.puzzle = { image: "", size: 3, timeLimit: long }; break;
    case "collect": door.collect = {}; break;
    case "reaction": door.reaction = { target: "sym:star", count: 4 }; break;
    case "steal": door.steal = {}; break;
    case "either": door.either = { question: "Hva er best på julaften?", a: "Ribbe", b: "Pinnekjøtt" }; break;
    case "whack": door.whack = { grid: 9, timeLimit: 300, minusScore: 2 }; break;
    case "spot": door.spot = { character: pick(SPOT_CHARACTERS), part: pick(SPOT_PARTS), variant: Math.floor(Math.random() * SPOT_VARIANTS), timeLimit: long, minusScore: 10 }; break;
    case "luck": door.luck = {}; break;
    case "shell": door.shell = {}; break;
    case "rps": door.rps = {}; break;
    case "tower": door.tower = { speed: "medium" }; break;
    case "punch": door.punch = { timeLimit: long }; break;
    case "ring": door.ring = { timeLimit: long }; break;
    case "rhythm": door.rhythm = { timeLimit: 30 }; break;
    case "bid": door.bid = {}; break;
    case "middle": door.middle = {}; break;
    case "connect": door.connect = { size: 6, pairs: 5, timeLimit: long }; break;
    case "stack": door.stack = { stacks: 4, timeLimit: long }; break;
    case "sleigh": door.sleigh = {}; break;
    case "higher": door.higher = { rounds: 10 }; break;
    case "dice": door.dice = {}; break;
    case "snowball": door.snowball = {}; break;
    case "duel": door.duel = {}; break;
    case "store": door.store = {}; break;
    case "load": door.load = {}; break;
  }
  return door;
}
type BlockProps = { door: Door; calendar: AdventCalendar };
const games: Partial<Record<AddKind, ComponentType<BlockProps>>> = {
  number: NumberBlock, challenge: ChallengeBlock, memory: MemoryBlock, puzzle: PuzzleDemo, collect: CollectBlock, reaction: ReactionDemo,
  steal: StealBlock, either: EitherBlock, whack: WhackBlock, spot: SpotBlock, luck: LuckBlock, shell: ShellBlock, rps: RpsBlock,
  tower: TowerBlock, punch: PunchBlock, ring: RingBlock, rhythm: RhythmBlock, bid: BidBlock, middle: MiddleBlock,
  connect: ConnectBlock, stack: StackBlock, sleigh: SleighBlock, higher: HigherBlock, dice: DiceBlock,
  snowball: SnowballBlock, duel: DuelBlock, store: StoreBlock, load: LoadBlock,
};

/** En kort, lys bjellemelodi (lages på enheten), så lydhilsenen kan spilles av i forhåndsvisningen. */
function chimeUrl() {
  const rate = 22050, notes = [784, 659, 784, 1047, 988, 784, 880, 1047], step = 0.26, length = Math.ceil(rate * (step * notes.length + 1.1));
  const data = new Int16Array(length);
  notes.forEach((frequency, index) => {
    const start = Math.floor(index * step * rate);
    for (let i = 0; i < rate * 1.2 && start + i < length; i++) {
      const t = i / rate, envelope = Math.exp(-4.2 * t) * Math.min(1, t * 300);
      const value = (Math.sin(2 * Math.PI * frequency * t) + 0.35 * Math.sin(2 * Math.PI * frequency * 2.01 * t) + 0.12 * Math.sin(2 * Math.PI * frequency * 3.02 * t)) * envelope;
      data[start + i] = Math.max(-32767, Math.min(32767, data[start + i] + value * 7000));
    }
  });
  const header = new DataView(new ArrayBuffer(44));
  const text = (offset: number, value: string) => [...value].forEach((char, i) => header.setUint8(offset + i, char.charCodeAt(0)));
  text(0, "RIFF"); header.setUint32(4, 36 + data.byteLength, true); text(8, "WAVE"); text(12, "fmt ");
  header.setUint32(16, 16, true); header.setUint16(20, 1, true); header.setUint16(22, 1, true); header.setUint32(24, rate, true);
  header.setUint32(28, rate * 2, true); header.setUint16(32, 2, true); header.setUint16(34, 16, true); text(36, "data"); header.setUint32(40, data.byteLength, true);
  return URL.createObjectURL(new Blob([header.buffer, data.buffer], { type: "audio/wav" }));
}
function AudioDemo() {
  const [url, setUrl] = useState("");
  useEffect(() => { const next = chimeUrl(); setUrl(next); return () => URL.revokeObjectURL(next); }, []);
  return <div className="audio-player"><span>Lydhilsen</span>{url && <AudioControls url={url} label="Lydhilsen" />}</div>;
}
function MapDemo() {
  return (
    <figure className="map-reveal add-demo-map">
      <svg viewBox="0 0 320 200" role="img" aria-label="Kart med en nål">
        <rect width="320" height="200" fill="#e8eee4" />
        <path d="M0 150C60 130 90 170 150 150S260 110 320 128V200H0Z" fill="#cfe1ee" />
        <path d="M-10 60L330 92M70 -10L120 210M210 -10L250 210" stroke="#fff" strokeWidth="10" />
        <path d="M-10 60L330 92M70 -10L120 210M210 -10L250 210" stroke="#f3d27a" strokeWidth="3" />
        <rect x="140" y="20" width="44" height="30" rx="5" fill="#cfe3c6" /><rect x="20" y="96" width="38" height="34" rx="5" fill="#cfe3c6" />
        <g transform="translate(176 92)"><ellipse cy="26" rx="10" ry="3.5" fill="#0002" /><path d="M0 24C-6 12-16 4-16-8a16 16 0 0 1 32 0C16 4 6 12 0 24Z" fill="#c0505a" /><circle cy="-8" r="6" fill="#fff" /></g>
      </svg>
      <figcaption>Nordpolen, Juleveien 1</figcaption>
    </figure>
  );
}
/** Stort ikon midt i forhåndsvisningen (bilde, video, lyd og lenke har ikke noe eget å vise fram). */
function Hero({ icon, children }: { icon: IconName; children?: React.ReactNode }) {
  return <div className="add-demo-hero"><span className="add-demo-hero-icon"><Icon name={icon} size={54} /></span>{children}</div>;
}
/** Innhold (ikke konkurranser): slik det ser ut i luka. */
function ContentDemo({ kind, onDone }: { kind: AddKind; onDone: () => void }) {
  switch (kind) {
    case "giftcard": return <GiftCardView gift={{ merchant: "Bokhandelen", amount: 500, currency: "NOK", code: "JUL-2026-LUKE", url: "", expiresOn: "" }} />;
    case "scratch": return <ScratchCard text="Du har vunnet en kinotur!" image="" onReveal={onDone} />;
    case "image": return <Hero icon="image" />;
    case "video": return <Hero icon="video" />;
    case "audio": return <Hero icon="mic"><AudioDemo /></Hero>;
    case "link": return <Hero icon="external"><span className="button secondary reveal-link">Åpne lenken<Icon name="external" size={16} /></span></Hero>;
    case "map": return <MapDemo />;
    case "activity": return <section className="activity-reveal"><h3>Skøytetur i kveld</h3><p>Vi møtes ved isen klokka seks. Jeg tar med varm kakao på termos.</p></section>;
    default: return null;
  }
}
/** Puslespillet: en tilfeldig figur (avatar) på farget bunn, tegnet som bilde på enheten. */
const PUZZLE_BACKGROUNDS = ["#f3d27a", "#cfe3c6", "#cfe1ee", "#f2c9cf", "#e3d6f0"];
function PuzzleDemo({ door, calendar }: BlockProps) {
  const holder = useRef<HTMLDivElement>(null);
  const look = once("puzzle", () => ({ seed: String(Math.random()), background: pick(PUZZLE_BACKGROUNDS) }));
  const seed = look.seed;
  const [image, setImage] = useState(() => (session.get("puzzle-image") as string | undefined) ?? "");
  useEffect(() => {
    if (image) return;
    const svg = holder.current?.querySelector("svg");
    if (!svg) return;
    const text = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect width="180" height="180" fill="${look.background}"/>${svg.innerHTML}</svg>`;
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
    session.set("puzzle-image", url);
    setImage(url);
  }, []);
  if (!image) return <div ref={holder} hidden><AvatarFigure seed={seed} /></div>;
  const shown: Door = { ...door, puzzle: { ...door.puzzle!, image } };
  return <PuzzleBlock door={shown} calendar={{ ...calendar, doors: [shown] }} />;
}
/** Reaksjonstid som stillbilde: figuren du skal trykke på øverst, og ni forskjellige figurer (med den) på brettet. */
function ReactionDemo() {
  const [shown] = useState(() => once("reaction", () => {
    const target = pick(MEMORY_SYMBOLS);
    const others = MEMORY_SYMBOLS.filter((symbol) => symbol !== target).sort(() => Math.random() - 0.5).slice(0, 8);
    const figures: MemorySymbol[] = [...others];
    figures.splice(Math.floor(Math.random() * 9), 0, target);
    return { target, figures };
  }));
  return (
    <div className="add-demo-reaction">
      <p className="reaction-target reaction-demo-target"><MemorySymbolArt symbol={shown.target} size={30} /><span>Trykk på denne figuren</span></p>
      <div className="reaction-board is-showing" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gridTemplateRows: "repeat(3, minmax(0, 1fr))", aspectRatio: "1 / 1" }}>
        {shown.figures.map((symbol) => <span key={symbol} className="reaction-figure"><MemorySymbolArt symbol={symbol} size={24} /></span>)}
      </div>
    </div>
  );
}
/** Quiz og setningsgåte: svar, se resultatet, og den starter på nytt. */
function QuizDemo({ door, calendar, demo }: { door: Door; calendar: AdventCalendar; demo: Demo }) {
  const [answers, setAnswers] = useState<QuizProgress>({});
  useEffect(() => { if (Object.keys(answers).length) demo.restart(); }, [answers]);
  return <DoorQuizPlayer door={door} calendar={calendar} answers={answers} onAnswer={(index, question, response) => setAnswers((previous) => ({ ...previous, [questionKey(door.day, index, question)]: response }))} />;
}
/** Bredden forhåndsvisningene tegnes i, før de krympes til kortet. */
const PREVIEW_WIDTH = 340;
/** Skalerer innholdet ned (aldri opp) så det får plass i forhåndsvisningen. */
function Fit({ children }: { children: React.ReactNode }) {
  const stage = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const outer = stage.current, content = inner.current;
    if (!outer || !content) return;
    const measure = () => {
      // Innholdet tegnes i fast bredde (PREVIEW_WIDTH) og krympes som et miniatyrbilde til det får plass i bredde og høyde.
      const style = getComputedStyle(outer);
      const height = content.offsetHeight, room = outer.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const across = outer.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      setScale(Math.min(1, across / PREVIEW_WIDTH, height > 0 ? room / height : 1));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content); observer.observe(outer);
    return () => observer.disconnect();
  }, []);
  return <div ref={stage} className="add-preview-stage"><div ref={inner} className="add-preview-inner" style={{ width: PREVIEW_WIDTH, transform: scale < 1 ? `scale(${scale})` : undefined }}>{children}</div></div>;
}
function Preview({ kind, calendar, day }: { kind: AddKind; calendar: AdventCalendar; day: number }) {
  const [round, setRound] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Ferdig: resultatet vises en liten stund, så starter det på nytt.
  const demo = useMemo<Demo>(() => ({ seed: once(`seed:${kind}:${round}`, () => Math.floor(Math.random() * 1e9)), restart: () => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setRound((value) => value + 1), 2200); } }), []);
  const door = useMemo(() => once(`door:${kind}:${day}:${round}`, () => demoDoor(kind, day)), [kind, day, round]);
  const shown = useMemo<AdventCalendar>(() => ({ ...calendar, id: DEMO_ID, access: "owner", doors: [door] }), [calendar, door]);
  const Game = games[kind];
  const still = STILL.has(kind);
  return (
    <DemoContext.Provider value={demo}>
      <Fit>
        <div key={round} className={`add-preview-content${still ? " is-still" : ""}`} {...(still ? { inert: true } : {})}>
          {Game ? <Game door={door} calendar={shown} /> : kind === "quiz" || kind === "sentence" ? <QuizDemo door={door} calendar={shown} demo={demo} /> : <ContentDemo kind={kind} onDone={demo.restart} />}
        </div>
      </Fit>
    </DemoContext.Provider>
  );
}
/**
 * Forhåndsvisningene lastes én etter én i bakgrunnen rett etter at vinduet er åpnet (de på skjermen med en gang),
 * og blir liggende. Da er spillene ferdig startet når man blar til dem (før lagget de i starten). Kort utenfor
 * skjermen tegnes ikke (content-visibility i CSS).
 */
function useLoaded(index: number, budget: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); observer.disconnect(); } }, { rootMargin: "300px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, seen || index < budget] as const;
}
function AddCard({ item, calendar, day, onAdd, competition, index, budget }: { item: AddItem; calendar: AdventCalendar; day: number; /** Uten: bare visning (Inspirasjon). */ onAdd?: () => void; competition: boolean; index: number; budget: number }) {
  const [ref, visible] = useLoaded(index, budget);
  const players = competition ? minPlayers[item.kind] : undefined;
  // Vinduet blir stående etter «Legg til» (10. des. 2026); knappen viser en liten stund at det ble lagt til.
  const [added, setAdded] = useState(false);
  useEffect(() => { if (!added) return; const timer = window.setTimeout(() => setAdded(false), 1400); return () => clearTimeout(timer); }, [added]);
  return (
    <article className={`add-card${item.disabled ? " is-disabled" : ""}`}>
      <div ref={ref} className="add-preview" data-demo>
        {visible ? <Preview kind={item.kind} calendar={calendar} day={day} /> : <span className="add-preview-placeholder"><Icon name={item.icon} size={34} /></span>}
      </div>
      <div className="add-card-body">
        <h4><span className="add-card-icon"><Icon name={item.icon} size={20} /></span><span className="add-card-name">{item.name}</span>{item.left !== undefined && <span className="add-block-count">{item.left}</span>}{players !== undefined && <span className="add-card-players" title={`Minst ${players} ${players === 1 ? "deltaker" : "deltakere"}`} aria-label={`Minst ${players} ${players === 1 ? "deltaker" : "deltakere"}`}><Icon name={players > 1 ? "pair" : "user"} size={17} />{players}+</span>}</h4>
        <p>{addDescriptions[item.kind]}</p>
      </div>
      {onAdd && <button type="button" className="button primary small-button add-card-button" disabled={item.disabled} onClick={() => { onAdd(); setAdded(true); }}>
        {item.disabled || added ? "Lagt til" : "Legg til"}{!item.disabled && <Icon name={added ? "check" : "plus"} size={15} />}
      </button>}
    </article>
  );
}
function readRecent(): Record<string, number> {
  try { const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "{}"); return value && typeof value === "object" ? value : {}; } catch { return {}; }
}
/**
 * «Legg til» (10. des. 2026): ting og konkurranser i samme vindu. Valgboksene over søket (som under Personer)
 * viser alle, bare ting eller bare konkurranser; konkurransekortene viser hvor mange som minst må være med.
 */
type Group = "all" | "content" | "competition";
export function AddPicker({ content, competitions, calendar, day, onAdd, onClose, origin }: {
  content: readonly AddItem[]; competitions: readonly AddItem[]; calendar: AdventCalendar; day: number;
  onAdd: (kind: AddKind) => void; onClose: () => void; origin?: Element | null;
}) {
  const [group, setGroup] = useState<Group>("all");
  const isCompetition = useMemo(() => new Set(competitions.map((item) => item.kind)), [competitions]);
  const items = group === "content" ? content : group === "competition" ? competitions : [...content, ...competitions];
  // Nytt utvalg av figurer og bilder hver gang velgeren åpnes.
  useState(() => { session = new Map(); });
  // Hvor mange kort som er lastet i bakgrunnen: starter etter at vinduet har åpnet seg, så ett kort om gangen.
  const [budget, setBudget] = useState(0);
  useEffect(() => {
    let count = 0, timer = 0;
    const next = () => { count += 1; setBudget(count); if (count < items.length) timer = window.setTimeout(next, 90); };
    timer = window.setTimeout(next, 450);
    return () => clearTimeout(timer);
  }, []);
  const [query, setQuery] = useState("");
  // Sist valgte sortering huskes.
  const [sort, choose] = useRememberedSort<Sort>("add", "name", ["name", "recent"]);
  const [recent, setRecent] = useState<Record<string, number>>({});
  useEffect(() => {
    setRecent(readRecent());
    return () => clearLocalCompetitions(DEMO_ID);
  }, []);
  function add(kind: AddKind) {
    const next = { ...readRecent(), [kind]: Date.now() };
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch {}
    onAdd(kind);
  }
  const search = query.trim().toLocaleLowerCase("nb");
  const shown = items
    .filter((item) => !search || item.name.toLocaleLowerCase("nb").includes(search) || addDescriptions[item.kind].toLocaleLowerCase("nb").includes(search) || (item.kind === "sentence" && "ordgåte".includes(search)))
    .sort((a, b) => sort === "recent" ? (recent[b.kind] ?? 0) - (recent[a.kind] ?? 0) || a.name.localeCompare(b.name, "nb") : a.name.localeCompare(b.name, "nb"));
  return (
    <Dialog title="Legg til" onClose={onClose} wide className="add-picker-dialog" origin={origin}>
      <div className="add-picker">
      <PersonFilters label="Vis" value={group} onChange={(id) => setGroup(id as Group)} total={content.length + competitions.length}
        people={[{ id: "content", name: "Ting", count: content.length }, { id: "competition", name: "Konkurranser", count: competitions.length }]} />
      <div className="add-picker-tools">
        <ListTools search={query} onSearch={setQuery} sort={sort} onSort={choose} label="Søk" recentLabel="Sist brukt" />
      </div>
      {shown.length ? (
        <div className="add-picker-grid">
          {shown.map((item, index) => <AddCard key={item.kind} item={item} calendar={calendar} day={day} competition={isCompetition.has(item.kind)} index={index} budget={budget} onAdd={() => add(item.kind)} />)}
        </div>
      ) : <p className="field-help add-picker-empty">Ingen treff på «{query.trim()}».</p>}
      </div>
    </Dialog>
  );
}

/**
 * Inspirasjon (10. des. 2026): de samme levende forhåndsvisningene som i «Legg til», uten knapp. Valgboksene
 * (Alle, Ting, Konkurranser) og søket fungerer som i «Legg til». Kortene lastes når de kommer inn på skjermen.
 */
export function AddShowcase({ content, competitions }: { content: readonly AddItem[]; competitions: readonly AddItem[] }) {
  const [group, setGroup] = useState<Group>("all");
  const [query, setQuery] = useState("");
  const calendar = useMemo<AdventCalendar>(() => ({ ...createCalendar({ title: "Eksempel", recipient: "", sender: "", year: new Date().getFullYear(), theme: "berry" }), id: DEMO_ID, access: "owner" }), []);
  const isCompetition = useMemo(() => new Set(competitions.map((item) => item.kind)), [competitions]);
  useState(() => { session = new Map(); });
  useEffect(() => () => clearLocalCompetitions(DEMO_ID), []);
  const items = group === "content" ? content : group === "competition" ? competitions : [...content, ...competitions];
  const search = query.trim().toLocaleLowerCase("nb");
  const shown = items.filter((item) => !search || item.name.toLocaleLowerCase("nb").includes(search) || addDescriptions[item.kind].toLocaleLowerCase("nb").includes(search));
  return (
    <div className="add-showcase">
      <PersonFilters label="Vis" value={group} onChange={(id) => setGroup(id as Group)} total={content.length + competitions.length}
        people={[{ id: "content", name: "Ting", count: content.length }, { id: "competition", name: "Konkurranser", count: competitions.length }]} />
      <div className="list-tools"><div className="search-field">
        <Icon name="search" size={16} />
        <input type="search" aria-label="Søk" placeholder="Søk, f.eks. «quiz» eller «bilde»" value={query} autoComplete="off" spellCheck={false} onChange={(event) => setQuery(event.target.value)} />
        {query && <button type="button" className="icon-button" aria-label="Tøm søk" onClick={() => setQuery("")}><Icon name="close" size={14} /></button>}
      </div></div>
      {shown.length ? (
        <div className="add-picker-grid">
          {shown.map((item, index) => <AddCard key={item.kind} item={item} calendar={calendar} day={1} competition={isCompetition.has(item.kind)} index={index} budget={0} />)}
        </div>
      ) : <p className="field-help add-picker-empty">Ingen treff på «{query.trim()}».</p>}
    </div>
  );
}
