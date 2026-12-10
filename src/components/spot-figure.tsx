"use client";
import { AvatarArt } from "./avatar";
import type { Avatar } from "@/lib/avatar";
import type { SpotCharacter, SpotPart } from "@/lib/model";

/**
 * «Finn forskjellen»: en avatar med lue, halsplagg, knapper, nål, julekule og snøfnugg.
 * Hver ting har tre varianter (1–3); variant 0 er originalen. Koordinatene er avatarens (0 0 180 180).
 */
export const spotPartNames: Record<SpotPart, string> = { hat: "Hodeplagget", neck: "Halsplagget", buttons: "Knappene", pin: "Nålen", bauble: "Julekula", flake: "Snøfnugget" };

/** Områdene man kan trykke på for hver ting (litt romslige, så det er lett å treffe på mobil).
 *  Små ting sjekkes først, så julekula og snøfnugget i hjørnene vinner over lua. */
export const spotAreas: Record<SpotPart, { x: number; y: number; w: number; h: number }[]> = {
  bauble: [{ x: 0, y: 0, w: 40, h: 50 }],
  flake: [{ x: 138, y: 0, w: 42, h: 46 }],
  pin: [{ x: 44, y: 144, w: 32, h: 30 }],
  buttons: [{ x: 77, y: 140, w: 26, h: 40 }],
  neck: [{ x: 42, y: 106, w: 96, h: 38 }, { x: 103, y: 136, w: 34, h: 44 }],
  hat: [{ x: 38, y: 4, w: 118, h: 68 }],
};
export function spotPartAt(x: number, y: number): SpotPart | null {
  for (const part of Object.keys(spotAreas) as SpotPart[])
    if (spotAreas[part].some((area) => x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h)) return part;
  return null;
}

const santaLike = ["santa", "mrs_claus", "santa_kid", "santa_girl"];
function baseHat(character: SpotCharacter): Avatar["hat"] {
  if (santaLike.includes(character)) return "santa";
  if (character === "snowman") return "tophat";
  if (character === "angel" || character === "angel_girl") return "halo";
  if (character === "elf" || character === "elf_woman") return "beanie";
  return "wintercap";
}
/** Figuren med eventuell endring. Endringene er små: fasong, størrelse, plassering eller noe som mangler – ikke farge. */
function avatarFor(character: SpotCharacter, part: SpotPart | undefined, variant: number) {
  const hat = baseHat(character);
  const santa = santaLike.includes(character), elf = character.startsWith("elf");
  const hatTint = santa ? "#c0505a" : elf ? "#3f7f60" : "#465b7d";
  const tint = santa ? "#426a5a" : "#ad5966";
  const avatar: { -readonly [K in keyof Avatar]: Avatar[K] } = { character, sweater: "knit", color: "berry", scarf: "classic", glasses: "none", hat };
  let hatTransform: string | undefined, neckTransform: string | undefined;
  if (part === "hat") {
    // På skrå, eller byttet til et hodeplagg som likner.
    const similar: Record<string, [Avatar["hat"], Avatar["hat"]]> = { santa: ["party", "beanie"], beanie: ["wintercap", "beret"], wintercap: ["beanie", "beret"], tophat: ["beret", "crown"], halo: ["starband", "crown"] };
    if (variant === 1) hatTransform = "rotate(-13 90 56)";
    if (variant === 2) avatar.hat = similar[hat][0];
    if (variant === 3) avatar.hat = similar[hat][1];
  }
  if (part === "neck") {
    // Tykkere skjerf, smalere skjerf, eller sløyfe i stedet.
    if (variant === 1) avatar.scarf = "thick";
    if (variant === 2) neckTransform = "translate(90 0) scale(.8 1) translate(-90 0)";
    if (variant === 3) avatar.scarf = "bow";
  }
  return { avatar: avatar as Avatar, tint, hatTint, hatTransform, neckTransform };
}

const gold = "#e3b84f", red = "#c0505a", ice = "#7fa3c4";
const bust = "M34 180C36 142 58 121 90 121s54 21 56 59Z";
function starPoints(cx: number, cy: number, outer: number, inner = outer * 0.45) {
  return Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? inner : outer; return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`; }).join(" ");
}
function Heart({ x, y, size, fill }: { x: number; y: number; size: number; fill: string }) {
  const s = size;
  return <path d={`M${x} ${y + s * 0.9}C${x - s * 1.4} ${y} ${x - s * 0.9} ${y - s * 1.1} ${x} ${y - s * 0.35}C${x + s * 0.9} ${y - s * 1.1} ${x + s * 1.4} ${y} ${x} ${y + s * 0.9}Z`} fill={fill} />;
}
function Flake({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return <g stroke={color} strokeWidth="2.6" strokeLinecap="round">
    {[0, 60, 120].map((angle) => <path key={angle} transform={`rotate(${angle} ${x} ${y})`} d={`M${x} ${y - r}v${r * 2}M${x - r * 0.3} ${y - r * 0.75}l${r * 0.3} ${r * 0.3} ${r * 0.3} -${r * 0.3}M${x - r * 0.3} ${y + r * 0.75}l${r * 0.3} -${r * 0.3} ${r * 0.3} ${r * 0.3}`} fill="none" />)}
  </g>;
}

function diamond(cx: number, cy: number, r: number) { return `${cx},${cy - r} ${cx + r * 0.8},${cy} ${cx},${cy + r} ${cx - r * 0.8},${cy}`; }
/** Tilbehøret som tegnes oppå avataren (knapper, nål, julekule, snøfnugg). Endringene er nye former eller noe som mangler. */
function Extras({ part, variant }: { part?: SpotPart; variant: number }) {
  const v = (name: SpotPart) => part === name ? variant : 0;
  const buttons = v("buttons"), pin = v("pin"), bauble = v("bauble"), flake = v("flake");
  return <>
    {/* Knapper: den nederste mangler, den midterste er en stjerne, eller den øverste mangler */}
    {[150, 162, 174].map((y, index) => {
      if ((buttons === 1 && index === 2) || (buttons === 3 && index === 0)) return null;
      if (buttons === 2 && index === 1) return <polygon key={y} points={starPoints(90, y, 6)} fill={gold} stroke="#a77f2e" strokeWidth="1" />;
      return <circle key={y} cx="90" cy={y} r="4.4" fill={gold} stroke="#a77f2e" strokeWidth="1.2" />;
    })}
    {/* Nål på brystet: stjerne som blir sirkel, hjerte eller rute (samme farge) */}
    {pin === 1 ? <circle cx="59" cy="159" r="6.8" fill={gold} stroke="#a77f2e" strokeWidth="1" />
      : pin === 2 ? <Heart x={59} y={159} size={7.2} fill={gold} />
      : pin === 3 ? <polygon points={diamond(59, 159, 8.5)} fill={gold} stroke="#a77f2e" strokeWidth="1" />
      : <polygon points={starPoints(59, 159, 8.5)} fill={gold} stroke="#a77f2e" strokeWidth="1" />}
    {/* Julekule: hvit stripe, stjerneformet, eller dråpeformet */}
    <path d="M20 0v13" stroke="#9a8f86" strokeWidth="1.5" />
    <rect x="16" y="12" width="8" height="5" rx="1.5" fill="#c9b27a" />
    {bauble === 2 ? <polygon points={starPoints(20, 28, 11)} fill={red} />
      : bauble === 3 ? <path d="M20 16c7 7 10 12 10 17a10 10 0 0 1-20 0c0-5 3-10 10-17Z" fill={red} />
      : <circle cx="20" cy="27" r="10" fill={red} />}
    {bauble === 1 && <path d="M10.5 26q9.5 4 19 0" stroke="#fff" strokeWidth="2.6" fill="none" />}
    {bauble !== 2 && <circle cx="16.5" cy={bauble === 3 ? 30 : 23.5} r="2.2" fill="#fff" opacity=".55" />}
    {/* Snøfnugg: stjerne, kors med fire armer, eller snøball */}
    {flake === 1 ? <polygon points={starPoints(160, 22, 10)} fill={ice} />
      : flake === 2 ? <g stroke={ice} strokeWidth="2.6" strokeLinecap="round"><path d="M160 11v22M149 22h22" /></g>
      : flake === 3 ? <circle cx="160" cy="22" r="9" fill="#fff" stroke={ice} strokeWidth="2.2" />
      : <Flake x={160} y={22} r={11} color={ice} />}
  </>;
}

/** Hele figuren med eventuell endring. highlight ringer inn en ting (når forskjellen er funnet). */
export function SpotFigure({ character, part, variant = 0, highlight, marks = [], onPick, label }: {
  character: SpotCharacter; part?: SpotPart; variant?: number; highlight?: SpotPart | null;
  marks?: { x: number; y: number; id: number }[]; onPick?: (x: number, y: number) => void; label: string;
}) {
  const changed = part && variant > 0 ? part : undefined;
  return (
    <svg className={`spot-figure${onPick ? " is-interactive" : ""}`} viewBox="0 0 180 180" role="img" aria-label={label}
      onPointerDown={onPick ? (event) => {
        event.preventDefault();
        const box = event.currentTarget.getBoundingClientRect();
        onPick((event.clientX - box.left) / box.width * 180, (event.clientY - box.top) / box.height * 180);
      } : undefined}>
      {/* Snømannen og pepperkakemannen har egne knapper på magen: tegn en glatt overkropp i stedet. */}
      {character === "snowman" && <path d={bust} fill="#f4f6f8" stroke="#e2e6ec" strokeWidth="1.5" />}
      {character === "gingerbread" && <path d={bust} fill="#c98a4e" />}
      {(() => { const look = avatarFor(character, changed, variant); return <AvatarArt value={look.avatar} tint={look.tint} hatTint={look.hatTint} hatTransform={look.hatTransform} neckTransform={look.neckTransform} headOnly={character === "snowman" || character === "gingerbread"} />; })()}
      <Extras part={changed} variant={variant} />
      {highlight && spotAreas[highlight].slice(0, 1).map((area, index) => {
        // Ringen holdes innenfor bildet (ting helt i kanten, som snøfnugget, ble ellers kuttet av rammen).
        const rx = Math.min(area.w / 2 + 4, 86), ry = Math.min(area.h / 2 + 4, 86);
        const cx = Math.min(178 - rx, Math.max(2 + rx, area.x + area.w / 2)), cy = Math.min(178 - ry, Math.max(2 + ry, area.y + area.h / 2));
        return <ellipse key={index} className="spot-ring" cx={cx} cy={cy} rx={rx} ry={ry} />;
      })}
      {marks.map((mark) => <g key={mark.id} className="spot-miss"><circle cx={mark.x} cy={mark.y} r="11" /><path d={`M${mark.x - 5} ${mark.y - 5}l10 10m0-10-10 10`} /></g>)}
    </svg>
  );
}
