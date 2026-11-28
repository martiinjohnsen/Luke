import type { ReactNode } from "react";
import type { Avatar } from "@/lib/avatar";
import { AvatarArt } from "./avatar";
/** Small vector details share the main illustration's muted winter palette. */
export function Reindeer({ x = 474, y = 323, scale = 1, grounded = true }: { x?: number; y?: number; scale?: number; grounded?: boolean }) {
  const antlers = "m25-36-8-18m5 11-10-4m14 10 4-21m-2 11 10-6";
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {grounded && <ellipse cy="25" rx="35" ry="5" fill="var(--scene-roof)" opacity=".13" />}
      <path d="m-17 0-5 22m17-18-2 19m17-20 4 20m8-25 7 23" stroke="#79543e" strokeWidth="4.5" strokeLinecap="round" />
      <path d="m-22-8-10-8" stroke="#a47951" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M-24-7c2-18 34-19 46-5l8-24 11 2-7 30c-9 13-44 12-54 4Z" fill="#a47951" />
      <path d="m21-7 7-21 7 3-7 25Z" fill="#e4cba3" />
      <path d={antlers} stroke="#72513c" strokeWidth="2.4" strokeLinecap="round" />
      <path d="m25-36-8-7 11 1m10 8 10-7-5 10" fill="#b99068" />
      <path d="M23-36c3-10 20-8 21 0l9 5c2 5-4 8-13 6l-13-2Z" fill="#b99068" />
      <ellipse cx="46" cy="-29" rx="6" ry="4.3" fill="#e5c7a0" />
      <circle cx="51" cy="-30" r="3.4" fill="#b65d69" />
      <circle cx="36" cy="-35" r="1.8" fill="#3f3544" />
      <circle cx="36.5" cy="-35.5" r=".6" fill="white" />
      <path d="m-23 22 4 1m10 0 4 1m16-1 4 1m9-2 5 1" stroke="#524251" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}
export function ChristmasTree() {
  return (
    <g transform="translate(49 327)">
      <ellipse cy="8" rx="32" ry="5" fill="var(--scene-roof)" opacity=".12" />
      <path d="M-10-14h20l-3 21H-7Z" fill="#b78069" />
      <path d="m0-128-21 39h11l-21 36h13l-23 38h82L18-53h13L10-89h11Z" fill="#466c60" strokeLinejoin="round" />
      <path d="m-10-89 22 8m-30 24 36 9m-45 23 52 6" stroke="#dfc78f" strokeWidth="2.5" strokeLinecap="round" />
      {[[-6,-99],[7,-77],[-12,-62],[18,-45],[-19,-29],[4,-21]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4" fill={i%2 ? "#dfbd75" : "#c47d81"} stroke="#f7e9cc" strokeWidth=".8" />)}
      <path d="m0-140 3 8 9 1-7 5 2 9-7-5-7 5 2-9-7-5 9-1Z" fill="#efd092" stroke="#fff1cf" strokeWidth="1" />
    </g>
  );
}
export function Skis() {
  return (
    <g transform="translate(212 324)" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cy="3" rx="21" ry="3" fill="var(--scene-roof)" opacity=".1" />
      <path d="M-15-82q-9-9-10 2L-3 0h8Zm19-3q-4-11-9-4L8-1h9Z" fill="#c17a7a" stroke="#f7e9d2" strokeWidth="2" />
      <path d="m-18-73 16 57m1-63 12 63" stroke="#e6c38e" strokeWidth="2" />
      <path d="m-4-80-17 81m36-77-2 77" stroke="#716077" strokeWidth="2" />
      <path d="m-6-80 5 1m11 2 8 1m-42 68 9 2m2-1h9" stroke="#e6d8be" strokeWidth="3" />
      <path d="m-9-30 7-2m8 3 8-1" stroke="#5f4b61" strokeWidth="4" />
    </g>
  );
}
export function Lanterns() {
  return (
    <g>
      {[[34,366,1.05],[552,366,1.05]].map(([x,y,scale],i)=>(
        <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
          <circle cy="-16" r="23" fill="#f1d39b" opacity=".12" />
          <ellipse cy="1" rx="12" ry="3" fill="var(--scene-roof)" opacity=".1" />
          <path d="M-8-22h16L10 0h-20Z" fill="#f4d491" stroke="#6e5967" strokeWidth="2.5" />
          <path d="M-10-23h20l-5-7H-5Z" fill="#6e5967" />
          <path d="M-4-30v-3a4 4 0 0 1 8 0v3m-4 12v17" stroke="#6e5967" strokeWidth="2" />
          <path d="M-2-5q-4-6 2-11 5 5 2 11Z" fill="#fff8dd" />
        </g>
      ))}
    </g>
  );
}
export function Sleigh() {
  return (
    <g className="scene-sleigh-flight">
      <g transform="translate(32 83) scale(.65)">
        <path d="M-10-5q20 16 71 5l4-24H43l-8 13H2l-6-14h-13Z" fill="#b56a75" stroke="#f6e2bb" strokeWidth="2" />
        <path d="M-6 7q16 8 69 0 13-2 16-10M3-3l5 12m39-13 3 11" stroke="#e9c987" strokeWidth="3" strokeLinecap="round" />
        <path d="M16-13v-16q12-14 24 0v17" fill="#b55b69" />
        <circle cx="28" cy="-34" r="9" fill="#efd0ad" />
        <path d="m20-35 8 16 9-16" fill="#fff2dc" />
        <path d="M17-41q4-17 18-9l5 8H18Z" fill="#b55b69" />
        <path d="M18-40h18" stroke="#fff2dc" strokeWidth="4" strokeLinecap="round" />
        <path d="M51-22q15-28 21 3v15H46Z" fill="#b79c71" />
        <path d="M39-18q34 9 71-6" stroke="#e5d0aa" strokeWidth="1.8" />
        <Reindeer x={127} y={-13} scale={.7} grounded={false} />
        <path d="M-32-7h8m-20 10h5" stroke="#f8e6bf" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
}
export function SkyClouds() {
  return (
    <g fill="#ddd8e7" stroke="#f5edf3" strokeWidth="1.1">
      <path d="M42 77c-25-4-25-30 0-32 3-24 40-24 46-4 24-10 45 5 40 22 25 3 24 22 3 25H48Z" opacity=".62" />
      <path d="M239 63c-21-1-23-23-4-28 8-24 39-20 44-1 20-7 38 6 35 19 24 1 25 20 6 22h-73Z" opacity=".48" />
      <path d="M423 104c-28-1-30-27-7-33 3-32 47-35 59-9 25-10 47 5 44 23 27-2 31 24 8 28h-90Z" opacity=".56" />
    </g>
  );
}

export function SkyFireworks() {
  return (
    <g className="scene-fireworks">
      {[[96,122,0],[415,84,-3.4],[312,44,-6.2]].map(([x,y,delay],i)=>(
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="scene-firework-burst" style={{ animationDelay: `${delay}s`, animationDuration: `${7 + i*.6}s` }}>
            {Array.from({length:12},(_,ray)=>{
              const angle = ray*Math.PI/6;
              return <path key={ray} d={`M${Math.cos(angle)*13} ${Math.sin(angle)*13}l${Math.cos(angle)*28} ${Math.sin(angle)*28}`} />;
            })}
            <circle r="3" fill="#fff5d9" stroke="none" />
          </g>
        </g>
      ))}
    </g>
  );
}

/* Figurer i forsiden tegnet med samme hoder som avatarene (AvatarArt, 0 0 180 180).
   x/y er føttene i scenen; kroppen under skuldrene tegnes her i avatarens enheter. */
const look = (character: Avatar["character"], hat: Avatar["hat"], scarf: Avatar["scarf"] = "none"): Avatar =>
  ({ character, hat, scarf, sweater: "knit", glasses: "none", color: "berry", hatColor: "berry" });
function Placed({ x, y, scale, feet, children }: { x: number; y: number; scale: number; feet: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) scale(${scale}) translate(-90 ${-feet})`}>{children}</g>;
}
const suit = "#c0505a", cream = "#fbf7f0", boot = "#4c3f4a";
export function SceneSanta({ x = 100, y = 362 }: { x?: number; y?: number }) {
  return (
    <Placed x={x} y={y} scale={0.4} feet={228}>
      <ellipse cx="90" cy="228" rx="64" ry="9" fill="var(--scene-roof)" opacity=".14" />
      <rect x="56" y="200" width="30" height="28" rx="8" fill={boot} />
      <rect x="94" y="200" width="30" height="28" rx="8" fill={boot} />
      <path d="M36 172 28 210q62 14 124 0l-8-38Z" fill={suit} />
      <path d="M29 203q61 13 122 0l2 9q-63 14-126 0Z" fill={cream} />
      <path d="M46 140 24 188m110-48 22 48" stroke={suit} strokeWidth="22" strokeLinecap="round" />
      <circle cx="22" cy="194" r="12" fill={boot} />
      <circle cx="158" cy="194" r="12" fill={boot} />
      <AvatarArt value={look("santa", "santa")} tint={suit} />
      <rect x="36" y="176" width="108" height="13" fill={boot} />
      <rect x="80" y="173" width="20" height="19" rx="3" fill="none" stroke="#e3b84f" strokeWidth="4" />
    </Placed>
  );
}
export function SceneSnowman({ x = 166, y = 362 }: { x?: number; y?: number }) {
  return (
    <Placed x={x} y={y} scale={0.36} feet={262}>
      <ellipse cx="90" cy="260" rx="70" ry="10" fill="var(--scene-roof)" opacity=".14" />
      <path d="M44 150 6 112m14 14-14 2m14-14 2-14M136 150l38-38m-14 14 14 2m-14-14-2-14" stroke="#8a6448" strokeWidth="6" strokeLinecap="round" />
      <circle cx="90" cy="202" r="60" fill="#f4f6f8" stroke="#e2e6ec" strokeWidth="1.5" />
      <circle cx="90" cy="198" r="5" fill="#3a3340" /><circle cx="90" cy="222" r="5" fill="#3a3340" />
      <AvatarArt value={look("snowman", "tophat", "classic")} tint={suit} hatTint="#3a3340" />
    </Placed>
  );
}
export function SceneReindeer({ x = 462, y = 362 }: { x?: number; y?: number }) {
  const fur = "#a86f47", dark = "#7a5238";
  return (
    <Placed x={x} y={y} scale={0.36} feet={252}>
      <ellipse cx="150" cy="252" rx="112" ry="10" fill="var(--scene-roof)" opacity=".14" />
      <path d="M200 200v46m34-48v48" stroke={dark} strokeWidth="13" strokeLinecap="round" />
      <path d="M242 152q22-14 24 6-10 6-24 2Z" fill={cream} />
      <ellipse cx="170" cy="172" rx="80" ry="36" fill={fur} />
      <path d="M72 186v60m36-60v60" stroke={dark} strokeWidth="13" strokeLinecap="round" />
      <path d="M62 246h20m16 0h20m84 0h20m14 0h20" stroke="#4c3f4a" strokeWidth="9" strokeLinecap="round" />
      <AvatarArt value={look("reindeer", "none")} />
    </Placed>
  );
}
export function SceneFox({ x = 540, y = 322 }: { x?: number; y?: number }) {
  return (
    <Placed x={x} y={y} scale={0.2} feet={186}>
      <ellipse cx="96" cy="186" rx="70" ry="8" fill="var(--scene-roof)" opacity=".14" />
      <path d="M130 178c40 4 62-22 50-58-6-18-22-24-32-18 14 12 16 34 2 48-10 10-24 12-34 10Z" fill="#d9773a" />
      <path d="M150 104c8-6 22-2 30 14-10 2-22-2-30-14Z" fill={cream} />
      <AvatarArt value={look("fox", "none")} />
      <ellipse cx="72" cy="180" rx="15" ry="8" fill={cream} /><ellipse cx="108" cy="180" rx="15" ry="8" fill={cream} />
    </Placed>
  );
}
export function ScenePenguin({ x = 352, y = 362 }: { x?: number; y?: number }) {
  return (
    <Placed x={x} y={y} scale={0.22} feet={232}>
      <ellipse cx="90" cy="232" rx="58" ry="8" fill="var(--scene-roof)" opacity=".14" />
      <ellipse cx="72" cy="224" rx="18" ry="8" fill="#ec9a45" /><ellipse cx="108" cy="224" rx="18" ry="8" fill="#ec9a45" />
      <ellipse cx="90" cy="186" rx="58" ry="38" fill="#33343c" />
      <ellipse cx="90" cy="186" rx="30" ry="32" fill="#fbfaf6" />
      <AvatarArt value={look("penguin", "beanie")} tint="#3f7f60" />
    </Placed>
  );
}
export function SceneAngels() {
  return (
    <g>
      {([["angel", 170, 92, 0], ["angel_girl", 242, 72, -2.2]] as const).map(([character, x, y, delay]) => (
        <g key={character} className="scene-angel" style={{ animationDelay: `${delay}s` }}>
          <Placed x={x} y={y} scale={0.24} feet={238}>
            <path d="M46 170 30 230q60 16 120 0l-16-60Z" fill="#f7f2ea" />
            <path d="M31 226q59 15 118 0" stroke="#e3b84f" strokeWidth="5" fill="none" strokeLinecap="round" />
            <AvatarArt value={look(character, "halo")} />
          </Placed>
        </g>
      ))}
    </g>
  );
}
export function SceneSled({ x = 360, y = 362 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinecap="round" strokeLinejoin="round">
      <ellipse cy="1" rx="34" ry="3.5" fill="var(--scene-roof)" opacity=".12" />
      <path d="M-34-3h56q14 0 16-12" stroke="#6e5967" strokeWidth="3.4" />
      <path d="M-22-3v-9m36 9v-9" stroke="#6e5967" strokeWidth="3" />
      <rect x="-32" y="-18" width="54" height="7" rx="3" fill="#c0505a" />
      <path d="M-26-15h42" stroke="#f3dfc4" strokeWidth="1.6" />
      <path d="M38-15q8-4 10 6" stroke="#e6c38e" strokeWidth="1.6" />
    </g>
  );
}
