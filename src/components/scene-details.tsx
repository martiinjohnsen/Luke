import type { CSSProperties, ReactNode } from "react";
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
    <g transform="translate(222 324)" strokeLinecap="round" strokeLinejoin="round">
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
    <g fill="var(--scene-snow)">
      {[[92, 74, 1, .5], [430, 62, .85, .42], [540, 128, 1.1, .5], [330, 34, .7, .36], [40, 160, .75, .38]].map(([x, y, s, o]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
          <circle cx="-26" cy="-6" r="18" /><circle cx="2" cy="-18" r="26" /><circle cx="30" cy="-8" r="19" />
          <rect x="-48" y="-8" width="98" height="18" rx="9" />
        </g>
      ))}
    </g>
  );
}
export function SkyMilkyWay() {
  const stars = Array.from({ length: 70 }, (_, i) => {
    const t = ((i * 37) % 70) / 70, spread = ((i * 53) % 41) - 20;
    return [20 + t * 560 + spread * 0.4, 230 - t * 200 + spread, i % 9 === 0 ? 1.8 : i % 3 === 0 ? 1.2 : 0.8] as const;
  });
  return (
    <g>
      <path d="M-20 250Q300 120 620 10" stroke="#f9ead1" strokeWidth="70" opacity=".08" strokeLinecap="round" />
      <path d="M-20 250Q300 120 620 10" stroke="#f9ead1" strokeWidth="30" opacity=".08" strokeLinecap="round" />
      <g fill="#fbf1dc">{stars.map(([x, y, r], i) => <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r} opacity={0.5 + (i % 4) * 0.12} />)}</g>
    </g>
  );
}
export function SkyAurora() {
  return (
    <g className="scene-aurora">
      <path d="M-10 120C80 60 150 150 250 90s170-40 250-10 120 20 120 20v40c-60-20-90-20-130-30S350 120 260 150 90 110-10 170Z" fill="#86d9ad" opacity=".42" />
      <path d="M-10 70C90 30 170 100 280 60s190-40 330 20v30C470 70 380 70 290 100S80 80-10 110Z" fill="#9cc4ee" opacity=".34" style={{ animationDelay: "-4s" }} />
      <path d="M60 150c80-40 160 10 230-20s150-30 260 0v20c-90-20-170-16-240 12S130 160 60 170Z" fill="#c4f2d3" opacity=".32" style={{ animationDelay: "-2s" }} />
    </g>
  );
}
export function SkyDusk({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`dusk${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1b78f" stopOpacity="0" />
          <stop offset="1" stopColor="#f1b78f" stopOpacity=".55" />
        </linearGradient>
      </defs>
      <rect y="110" width="600" height="220" fill={`url(#dusk${id})`} />
    </g>
  );
}

export function SkyFireworks() {
  const shots = [[96, 122, 0, "#ffe7b0"], [415, 84, -3.4, "#f4b6c2"], [334, 42, -6.2, "#bfe8cf"], [530, 150, -1.7, "#ffe7b0"]] as const;
  return (
    <g className="scene-fireworks">
      {shots.map(([x, y, delay, color], i) => {
        const timing = { animationDelay: `${delay}s`, animationDuration: `${7 + i * 0.6}s` };
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className="scene-firework-rocket" style={{ ...timing, "--rise": `${320 - y}px` } as CSSProperties}>
              <path d="M0 2v12" stroke={color} strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
              <circle r="2" fill="#fff5df" />
            </g>
            <g className="scene-firework-burst" style={{ ...timing, stroke: color }}>
              {Array.from({ length: 12 }, (_, ray) => {
                const angle = ray * Math.PI / 6;
                return <path key={ray} d={`M${Math.cos(angle) * 13} ${Math.sin(angle) * 13}l${Math.cos(angle) * 28} ${Math.sin(angle) * 28}`} />;
              })}
              {Array.from({ length: 12 }, (_, ray) => {
                const angle = ray * Math.PI / 6 + Math.PI / 12;
                return <circle key={`d${ray}`} cx={Math.cos(angle) * 34} cy={Math.sin(angle) * 34} r="1.6" fill={color} stroke="none" />;
              })}
              <circle r="3" fill="#fff5df" stroke="none" />
            </g>
          </g>
        );
      })}
    </g>
  );
}
export function ChimneySmoke({ x, y }: { x: number; y: number }) {
  return (
    <g className="scene-smoke" transform={`translate(${x} ${y})`} fill="var(--scene-snow)">
      {[0, 1, 2, 3].map((i) => <circle key={i} r={5 + i} style={{ animationDelay: `${-i * 1.1}s` }} />)}
    </g>
  );
}
export function SnowCrystals() {
  return (
    <g className="scene-crystals" stroke="#fffaf1" strokeWidth="1.6" strokeLinecap="round">
      {[[60, 0], [170, -3], [280, -6.5], [390, -1.8], [480, -4.6], [560, -8]].map(([x, delay], i) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <g className="scene-crystal" style={{ animationDelay: `${delay}s`, animationDuration: `${10 + (i % 3) * 2}s` }}>
            {[0, 60, 120].map((r) => <path key={r} d="M0-7v14m-3-11 3 3 3-3m-6 8 3 3 3-3" transform={`rotate(${r})`} />)}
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
  const snow = "#f4f6f8", edge = "#e2e6ec";
  return (
    <Placed x={x} y={y} scale={0.34} feet={300}>
      <ellipse cx="90" cy="298" rx="74" ry="11" fill="var(--scene-roof)" opacity=".14" />
      <path d="M50 160 8 124m16 14-16 2m16-16 2-16M130 160l42-36m-16 14 16 2m-16-16-2-16" stroke="#8a6448" strokeWidth="7" strokeLinecap="round" />
      <circle cx="90" cy="238" r="62" fill={snow} stroke={edge} strokeWidth="2" />
      <circle cx="90" cy="160" r="48" fill={snow} stroke={edge} strokeWidth="2" />
      {[146, 170, 196].map((cy) => <circle key={cy} cx="90" cy={cy} r="5.5" fill="#3a3340" />)}
      <AvatarArt value={look("snowman", "tophat", "classic")} tint={suit} hatTint="#3a3340" headOnly />
    </Placed>
  );
}
export function SceneReindeer({ x = 462, y = 362 }: { x?: number; y?: number }) {
  const fur = "#a86f47", leg = "#94603c", hind = "#7f5234", hoof = "#4c3f4a", belly = "#e8cfab";
  return (
    <Placed x={x} y={y} scale={0.38} feet={250}>
      <ellipse cx="90" cy="250" rx="62" ry="9" fill="var(--scene-roof)" opacity=".14" />
      <path d="M54 196v40m72-40v40" stroke={hind} strokeWidth="17" strokeLinecap="round" />
      <path d="M58 122q32-14 64 0 22 34 14 82-8 22-46 22t-46-22q-8-48 14-82Z" fill={fur} />
      <path d="M74 132q16-8 32 0 12 40 4 66-6 12-20 12t-20-12q-8-26 4-66Z" fill={belly} />
      <path d="M74 204v36m32-36v36" stroke={leg} strokeWidth="18" strokeLinecap="round" />
      <path d="M43 240h22m50 0h22" stroke={hoof} strokeWidth="9" strokeLinecap="round" />
      <path d="M66 246h16m16 0h16" stroke={hoof} strokeWidth="10" strokeLinecap="round" />
      <AvatarArt value={look("reindeer", "none")} headOnly />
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
      <AvatarArt value={look("penguin", "none")} />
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

/* Granskog: lagvise grantrær med snø på greinene, lysere bak og mørkere foran. */
function SnowPine({ x, y, scale, back = false }: { x: number; y: number; scale: number; back?: boolean }) {
  const tiers = [[-128, -84, 26], [-104, -52, 38], [-76, -16, 50]] as const;
  const tree = back ? "color-mix(in srgb, var(--scene-tree) 62%, var(--scene-halo))" : "var(--scene-tree)";
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-6" y="-18" width="12" height="20" style={{ fill: tree }} />
      {tiers.map(([top, bottom, w], i) => {
        const b = bottom;
        return (
          <g key={i}>
            <path d={`M0 ${top}L${-w} ${b}H${w}Z`} style={{ fill: tree }} />
            <path d={`M${-w} ${b}H${w}L${w * 0.82} ${b - 7}Q${w * 0.55} ${b - 2} ${w * 0.3} ${b - 7}Q0 ${b - 1} ${-w * 0.3} ${b - 7}Q${-w * 0.55} ${b - 2} ${-w * 0.82} ${b - 7}Z`} fill="var(--scene-snow)" opacity={back ? 0.7 : 0.95} />
          </g>
        );
      })}
      <path d="M0-128l-9 15q9 5 18 0Z" fill="var(--scene-snow)" opacity={back ? 0.7 : 0.95} />
    </g>
  );
}
export function ForestScene({ lights }: { lights: boolean }) {
  const garland = [[-30, -96], [-12, -92], [8, -94], [26, -98], [-40, -60], [-18, -55], [6, -57], [30, -62], [-48, -24], [-22, -18], [6, -20], [34, -26]];
  return (
    <g>
      <SnowPine x={226} y={318} scale={1.05} />
      <SnowPine x={398} y={318} scale={1.1} />
      <g transform="translate(312 322) scale(1.7)">
        <SnowPine x={0} y={0} scale={1} />
        {lights && <g fill="#ffe7a5">{garland.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.2" />)}</g>}
        <path d="m0-140 3 8 9 1-7 5 2 9-7-5-7 5 2-9-7-5 9-1Z" fill="#efd092" />
      </g>
    </g>
  );
}
export function ChurchScene({ lights }: { lights: boolean }) {
  return (
    <g>
      <path d="M214 205h112v115H214Z" fill="#ead4b6" />
      <path d="m202 210 68-62 68 62Z" fill="var(--scene-roof)" />
      <path d="m198 207 72-65 72 65" stroke="#f7efdf" strokeWidth="8" strokeLinejoin="round" />
      <path d="M332 128h56v192h-56Z" fill="#e2c9a8" />
      <path d="m326 132 34-62 34 62Z" fill="var(--scene-roof)" />
      <path d="m323 130 37-66 37 66" stroke="#f7efdf" strokeWidth="6" strokeLinejoin="round" />
      <path d="M360 64V36m-9 9h18" stroke="#e8c77e" strokeWidth="4" strokeLinecap="round" />
      <circle cx="360" cy="166" r="14" fill="#f5d89a" stroke="var(--scene-roof)" strokeWidth="4" />
      <path d="M360 156v10l6 4" stroke="var(--scene-roof)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M346 224v-14a14 14 0 0 1 28 0v14Z" fill="#f5d89a" stroke="var(--scene-roof)" strokeWidth="4" />
      {[230, 290].map((x) => <path key={x} d={`M${x} 262v-26a10 10 0 0 1 20 0v26Z`} fill="#f5d89a" stroke="var(--scene-roof)" strokeWidth="4" />)}
      <path d="M346 320v-42a14 14 0 0 1 28 0v42Z" fill="var(--scene-roof)" />
      <circle cx="270" cy="182" r="9" fill="#f5d89a" stroke="var(--scene-roof)" strokeWidth="3.5" />
      {lights && <g fill="#ffe3a0">{Array.from({ length: 8 }, (_, i) => <circle key={i} cx={220 + i * 14} cy={215 + (i % 2) * 3} r="2.4" />)}</g>}
    </g>
  );
}
export function GingerbreadScene({ lights }: { lights: boolean }) {
  const icing = "#fbf3e6";
  return (
    <g>
      <path d="M216 190h172v130H216Z" fill="#b98252" />
      <path d="m198 196 104-92 104 92Z" fill="#8f5b39" />
      <path d="M198 196q13 14 26 0t26 0 26 0 26 0 26 0 26 0 26 0 26 0" stroke={icing} strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="m198 196 104-92 104 92" stroke={icing} strokeWidth="7" strokeLinejoin="round" fill="none" />
      <path d="M262 160h80M248 176h108" stroke={icing} strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
      {[[236, 220], [334, 220]].map(([x, y]) => (
        <g key={x}>
          <rect x={x} y={y} width="34" height="34" rx="4" fill="#f5d89a" stroke={icing} strokeWidth="4" />
          <path d={`M${x + 17} ${y}v34M${x} ${y + 17}h34`} stroke={icing} strokeWidth="2.5" />
        </g>
      ))}
      <path d="M284 320v-44a18 18 0 0 1 36 0v44Z" fill="#7a4a2f" stroke={icing} strokeWidth="4" />
      <circle cx="302" cy="150" r="13" fill="#f5d89a" stroke={icing} strokeWidth="4" />
      {[[226, 300, "#c0505a"], [376, 300, "#3f7f60"], [226, 274, "#e3b84f"], [376, 274, "#c0505a"]].map(([x, y, c]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill={c as string} stroke={icing} strokeWidth="2" />)}
      {lights && <g fill="#ffe3a0">{Array.from({ length: 9 }, (_, i) => <circle key={i} cx={222 + i * 20} cy={206 + (i % 2) * 3} r="2.4" />)}</g>}
    </g>
  );
}
export function IglooScene({ lights }: { lights: boolean }) {
  return (
    <g>
      <circle cx="302" cy="262" r="70" fill="url(#iglooGlow)" opacity=".5" />
      <path d="M200 320a102 98 0 0 1 204 0Z" fill="#f4f1ec" />
      <path d="M200 320a102 98 0 0 1 204 0" stroke="#e2dde5" strokeWidth="2" fill="none" />
      <path d="M210 290h184M222 262h160M254 236h96M250 290v-28m52 28v-28m52 28v-28M276 262v-26m52 26v-26M226 320v-30m52 30v-30m52 30v-30m52 30v-30" stroke="#ddd6df" strokeWidth="2.4" />
      <path d="M262 320v-30a40 40 0 0 1 80 0v30Z" fill="#f4f1ec" stroke="#e2dde5" strokeWidth="2" />
      <path d="M278 320v-24a24 24 0 0 1 48 0v24Z" fill="#f2c477" />
      <path d="M286 320v-22a16 16 0 0 1 32 0v22Z" fill="#e7a35e" />
      {lights && <g fill="#ffe3a0">{Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.12 + i * 0.095); return <circle key={i} cx={302 - Math.cos(a) * 92} cy={320 - Math.sin(a) * 88} r="2.4" />; })}</g>}
    </g>
  );
}

export function SceneGingerbreadMan({ x = 505, y = 322 }: { x?: number; y?: number }) {
  const dough = "#c98a4e";
  return (
    <Placed x={x} y={y} scale={0.19} feet={246}>
      <ellipse cx="90" cy="246" rx="56" ry="8" fill="var(--scene-roof)" opacity=".14" />
      <path d="M62 120h56q20 4 36 14 12 10 2 20-8 6-24-2l-12-6v38l20 40q6 16-8 20-10 2-16-10l-22-36-22 36q-6 12-16 10-14-4-8-20l20-40v-38l-12 6q-16 8-24 2-10-10 2-20 16-10 36-14Z" fill={dough} />
      <path d="M140 140l8 6m-108-6-8 6M66 226l-8 6m56-6 8 6" stroke={cream} strokeWidth="5" strokeLinecap="round" />
      {[144, 166].map((cy, i) => <circle key={cy} cx="90" cy={cy} r="6" fill={i ? "#3f7f60" : suit} />)}
      <AvatarArt value={look("gingerbread", "none")} headOnly />
    </Placed>
  );
}
export function GingerbreadVillageScene({ lights }: { lights: boolean }) {
  const icing = "#fbf3e6";
  return (
    <g>
      {[[220, 241, 0.75], [309, 215, 1], [395, 243, 0.72]].map(([x, y, scale], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
          <path d="M-44 15h88v85h-88Z" fill={i === 1 ? "#bd8656" : "#b07a4b"} />
          <path d="m-53 20 53-54 53 54Z" fill="#8f5b39" />
          <path d="M-53 20q6.6 9 13.2 0t13.2 0 13.2 0 13.2 0 13.2 0 13.2 0 13.2 0 13.2 0" stroke={icing} strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="m-53 17 53-54 53 54" stroke={icing} strokeWidth="6" strokeLinejoin="round" fill="none" />
          {[-30, 10].map((wx) => <g key={wx}><rect x={wx} y="37" width="20" height="22" rx="3" fill="#f5d89a" stroke={icing} strokeWidth="3" /><path d={`M${wx + 10} 37v22M${wx} 48h20`} stroke={icing} strokeWidth="2" /></g>)}
          <path d="M-9 100V75a9 9 0 0 1 18 0v25Z" fill="#7a4a2f" stroke={icing} strokeWidth="3" />
          {[[-36, 88, "#c0505a"], [36, 88, "#3f7f60"]].map(([cx, cy, c]) => <circle key={cx as number} cx={cx as number} cy={cy as number} r="4.5" fill={c as string} stroke={icing} strokeWidth="1.5" />)}
          {lights && <g fill="#ffe7a5">{Array.from({ length: 6 }, (_, j) => <circle key={j} cx={-37 + j * 15} cy={28 + (j % 2) * 3} r="2.5" />)}</g>}
        </g>
      ))}
    </g>
  );
}
export function MarketScene({ lights }: { lights: boolean }) {
  const stalls = [[222, "#c0505a"], [303, "#3f7f60"], [384, "#c0505a"]] as const;
  return (
    <g>
      {stalls.map(([x, color]) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M-32 262v58m64-58v58" stroke="#8f6b52" strokeWidth="5" />
          <path d="M-30 286h60v34h-60Z" fill="#ead4b6" />
          <path d="M-34 284h68" stroke="#c69c79" strokeWidth="6" strokeLinecap="round" />
          <path d="M-38 262 -30 236h60l8 26Z" fill={color} />
          {[-24, -8, 8].map((sx) => <path key={sx} d={`M${sx} 236h8l2 26h-10Z`} fill="#fbf3e6" />)}
          <path d="M-38 262q6.3 9 12.6 0t12.7 0 12.7 0 12.7 0 12.6 0 12.7 0" fill={color} />
          {lights && <><path d="M-32 264q32 12 64 0" stroke="#6e5967" strokeWidth="1.4" fill="none" />{[-24, -12, 0, 12, 24].map((lx) => <circle key={lx} cx={lx} cy={264 + 9 * (1 - (lx / 32) ** 2) * 0.95} r="2.3" fill="#ffe3a0" />)}</>}
          <circle cx="-14" cy="280" r="5" fill="#f2c477" /><circle cx="2" cy="280" r="5" fill="#c0505a" /><circle cx="16" cy="280" r="5" fill="#e3b84f" />
        </g>
      ))}
    </g>
  );
}
export function MountainScene({ lights }: { lights: boolean }) {
  const far = "color-mix(in srgb, var(--scene-roof) 55%, var(--scene-halo))";
  return (
    <g>
      <path d="M150 318 262 150l70 96 50-66 104 138Z" style={{ fill: far }} />
      <path d="m262 150-30 45 14-6 16 12 14-10 16 14Zm120 30-22 29 12-4 12 9 10-8 13 4Z" fill="var(--scene-snow)" />
      <path d="M196 318 300 186l112 132Z" fill="var(--scene-roof)" />
      <path d="m300 186-30 38 16-6 14 12 16-11 16 6Z" fill="var(--scene-snow)" />
      <g transform="translate(300 318)">
        <path d="M-30 0v-34h60V0Z" fill="#ead4b6" />
        <path d="m-38-30 38-30 38 30" fill="var(--scene-tree)" stroke="#f7efdf" strokeWidth="5" strokeLinejoin="round" />
        <rect x="-20" y="-26" width="14" height="14" rx="2" fill="#f5d89a" stroke="var(--scene-tree)" strokeWidth="3" />
        <path d="M6 0v-20a7 7 0 0 1 14 0V0Z" fill="var(--scene-tree)" />
        <path d="M16-52v-14h8v20" fill="var(--scene-tree)" />
        {lights && <g fill="#ffe3a0">{Array.from({ length: 6 }, (_, i) => <circle key={i} cx={-30 + i * 12} cy={-30 + (i % 2) * 3} r="2.2" />)}</g>}
      </g>
    </g>
  );
}
