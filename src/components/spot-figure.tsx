"use client";
import { AvatarArt } from "./avatar";
import type { Avatar } from "@/lib/avatar";
import type { SpotCharacter, SpotPart } from "@/lib/model";

/**
 * «Finn forskjellen»: en avatar med lue, halsplagg, knapper, nål, julekule og snøfnugg.
 * Hver ting har tre varianter (1–3); variant 0 er originalen. Koordinatene er avatarens (0 0 180 180).
 */
export const spotPartNames: Record<SpotPart, string> = { hat: "Hodeplagget", neck: "Halsplagget", buttons: "Knappene", pin: "Nålen", bauble: "Julekula", flake: "Snøfnugget" };

/** Områdene man kan trykke på for hver ting (litt romslige, så det er lett å treffe på mobil). */
export const spotAreas: Record<SpotPart, { x: number; y: number; w: number; h: number }[]> = {
  hat: [{ x: 36, y: 4, w: 118, h: 68 }],
  neck: [{ x: 42, y: 106, w: 96, h: 40 }, { x: 100, y: 138, w: 36, h: 42 }],
  buttons: [{ x: 78, y: 142, w: 22, h: 38 }],
  pin: [{ x: 44, y: 145, w: 30, h: 28 }],
  bauble: [{ x: 4, y: 0, w: 32, h: 40 }],
  flake: [{ x: 142, y: 4, w: 36, h: 38 }],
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
/** Figuren med eventuell endring: avatar pluss farge på halsplagg (tint) og hodeplagg (hatTint). */
function avatarFor(character: SpotCharacter, part: SpotPart | undefined, variant: number) {
  const hat = baseHat(character);
  const santa = santaLike.includes(character), elf = character.startsWith("elf");
  let hatTint = santa ? "#c0505a" : elf ? "#3f7f60" : "#465b7d";
  let tint = santa ? "#426a5a" : "#ad5966";
  const avatar: { -readonly [K in keyof Avatar]: Avatar[K] } = { character, sweater: "knit", color: "berry", scarf: "classic", glasses: "none", hat };
  if (part === "hat") {
    if (variant === 1) { if (hat === "halo") avatar.hat = "starband"; else hatTint = elf ? "#ba8d4d" : "#426a5a"; }
    if (variant === 2) avatar.hat = hat === "crown" ? "beret" : "crown";
    if (variant === 3) avatar.hat = hat === "party" ? "beret" : "party";
  }
  if (part === "neck") {
    if (variant === 1) tint = santa ? "#ba8d4d" : "#465b7d";
    if (variant === 2) avatar.scarf = "bow";
    if (variant === 3) avatar.scarf = "thick";
  }
  return { avatar: avatar as Avatar, tint, hatTint };
}

const gold = "#e3b84f", red = "#c0505a", green = "#3f7f60", ice = "#7fa3c4";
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

/** Tilbehøret som tegnes oppå avataren (knapper, nål, julekule, snøfnugg). */
function Extras({ part, variant }: { part?: SpotPart; variant: number }) {
  const v = (name: SpotPart) => part === name ? variant : 0;
  const buttons = v("buttons"), pin = v("pin"), bauble = v("bauble"), flake = v("flake");
  return <>
    {/* Knapper */}
    {[150, 162, 174].map((y, index) => {
      if (buttons === 3 && index === 2) return null;
      const middle = index === 1;
      if (buttons === 2 && middle) return <polygon key={y} points={starPoints(90, y, 6.2)} fill={gold} stroke="#a77f2e" strokeWidth="1" />;
      return <circle key={y} cx="90" cy={y} r="4.4" fill={buttons === 1 && middle ? red : gold} stroke={buttons === 1 && middle ? "#8e3540" : "#a77f2e"} strokeWidth="1.2" />;
    })}
    {/* Nål på brystet */}
    {pin === 1 ? <Heart x={59} y={159} size={7} fill={red} />
      : pin === 3 ? <circle cx="59" cy="159" r="6.5" fill={green} stroke="#2c5a44" strokeWidth="1.2" />
      : <polygon points={starPoints(59, 159, 8.5)} fill={pin === 2 ? "#dfe4ea" : gold} stroke={pin === 2 ? "#9aa4ae" : "#a77f2e"} strokeWidth="1" />}
    {/* Julekule som henger i hjørnet */}
    <path d="M20 0v13" stroke="#9a8f86" strokeWidth="1.5" />
    <rect x="16" y="12" width="8" height="5" rx="1.5" fill="#c9b27a" />
    {bauble === 2 ? <polygon points={starPoints(20, 27, 11)} fill={gold} />
      : <>
        <circle cx="20" cy="27" r="10" fill={bauble === 1 ? green : red} />
        {bauble === 3 && <path d="M10.5 26q9.5 4 19 0" stroke="#fff" strokeWidth="2.6" fill="none" />}
        <circle cx="16.5" cy="23.5" r="2.4" fill="#fff" opacity=".55" />
      </>}
    {/* Snøfnugg i hjørnet */}
    {flake === 2 ? <polygon points={starPoints(160, 22, 11)} fill={ice} /> : <Flake x={160} y={22} r={flake === 3 ? 6.5 : 11} color={flake === 1 ? gold : ice} />}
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
      {(() => { const look = avatarFor(character, changed, variant); return <AvatarArt value={look.avatar} tint={look.tint} hatTint={look.hatTint} />; })()}
      <Extras part={changed} variant={variant} />
      {highlight && spotAreas[highlight].slice(0, 1).map((area, index) => (
        <ellipse key={index} className="spot-ring" cx={area.x + area.w / 2} cy={area.y + area.h / 2} rx={area.w / 2 + 4} ry={area.h / 2 + 4} />
      ))}
      {marks.map((mark) => <g key={mark.id} className="spot-miss"><circle cx={mark.x} cy={mark.y} r="11" /><path d={`M${mark.x - 5} ${mark.y - 5}l10 10m0-10-10 10`} /></g>)}
    </svg>
  );
}
