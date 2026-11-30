import { useId } from "react";
import { defaultAvatar, type Avatar } from "@/lib/avatar";

// Minimalistiske, flate juleavatarer (versjon 2, 28. november 2026).
// Alle figurer deler samme hode (sentrum 90,86, radius 42) og samme skuldre,
// slik at hodeplagg og halsplagg tegnes én gang og passer på alle figurer.
// Den forrige utgaven ligger i backups/avatar-gammel-2026-11-28/.

const colors = { berry:"#ad5966", forest:"#426a5a", plum:"#76608b", navy:"#465b7d", cocoa:"#88634d", gold:"#ba8d4d", black:"#35343d", ice:"#718a9e", rose:"#b77f99", champagne:"#c2a46e", terracotta:"#b76e4e", silver:"#8d969e", wine:"#7c3e4d", peach:"#c98d78", sage:"#7f987f", pine:"#2f5248", teal:"#3f7479", sky:"#88a9c2", lavender:"#9788b5" };
const cream = "#fbf7f0", rib = "#e6ded2", ink = "#3a3340", skin = "#f6cfb3", blush = "#ef9f98";
const red = "#c0505a", green = "#3f7f60", gold = "#e3b84f";

function star(cx:number,cy:number,outer:number,inner=outer*.45) {
  return Array.from({length:10},(_,i)=>{const angle=-Math.PI/2+i*Math.PI/5, radius=i%2?inner:outer;return `${(cx+Math.cos(angle)*radius).toFixed(1)},${(cy+Math.sin(angle)*radius).toFixed(1)}`;}).join(" ");
}

function mix(hex:string, target:string, amount:number) {
  const parse=(value:string)=>[1,3,5].map(index=>parseInt(value.slice(index,index+2),16));
  const [a,b]=[parse(hex),parse(target)];
  return "#"+a.map((channel,index)=>Math.round(channel+(b[index]-channel)*amount).toString(16).padStart(2,"0")).join("");
}
const shade=(hex:string,amount=.22)=>mix(hex,"#000000",amount);

const bust = "M34 180C36 142 58 121 90 121s54 21 56 59Z";

function Eyes({y=85,dx=17,r=4}:{y?:number;dx?:number;r?:number}) {
  return <><circle cx={90-dx} cy={y} r={r} fill={ink}/><circle cx={90+dx} cy={y} r={r} fill={ink}/></>;
}
function Cheeks({y=99,dx=28,r=6.5,opacity=.55}:{y?:number;dx?:number;r?:number;opacity?:number}) {
  return <><circle cx={90-dx} cy={y} r={r} fill={blush} opacity={opacity}/><circle cx={90+dx} cy={y} r={r} fill={blush} opacity={opacity}/></>;
}
function Smile({y=110,w=9,color="#9a5f5a"}:{y?:number;w?:number;color?:string}) {
  return <path d={`M${90-w} ${y}q${w} ${w*.75} ${w*2} 0`} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round"/>;
}

function Neckwear({style,color}:{style:string;color:string}) {
  const dark=shade(color), maskId=useId();
  if(style==="classic"||style==="thick") {
    const thick=style==="thick";
    return <g transform={`translate(90 0) scale(.8 1) translate(-90 0)`}>
      <path d={thick?"M42 118c24 18 72 18 96 0l3 24c-26 18-74 18-102 0Z":"M47 121c22 15 64 15 86 0l2 17c-23 15-67 15-90 0Z"} fill={color}/>
      <path d={thick?"M100 141l27-3 4 38-27 3Z":"M104 138l21-2 3 36-21 2Z"} fill={color}/>
      <g stroke={dark} strokeWidth={thick?2.6:2.2} strokeLinecap="round" opacity=".55">
        {(thick?[54,64,74,84,94,104,114,124]:[60,72,84,96,108,120]).map(x=><path key={x} d={`M${x} ${thick?132:131}v${thick?14:10}`}/>)}
        {(thick?[152,162]:[150,160]).map(y=><path key={y} d={thick?`M104 ${y}l24-2`:`M107 ${y}l19-2`}/>)}
      </g>
      <g stroke={color} strokeWidth="2.4" strokeLinecap="round">
        {(thick?[107,113,119,125]:[110,115,120,125]).map(x=><path key={x} d={`M${x} ${thick?178:173}v5`}/>)}
      </g>
    </g>;
  }
  if(style==="bow") return <g>
    <path d="M90 137 66 124c-7 8-7 20 0 27Zm0 0 24-13c7 8 7 20 0 27Z" fill={color}/>
    <rect x="82" y="129" width="16" height="16" rx="6" fill={dark}/>
  </g>;
  if(style==="tie") return <g>
    <path d="M83 131h14l-3 13h-8Z" fill={dark}/>
    <path d="M86 143h8l7 25-11 11-11-11Z" fill={color}/>
  </g>;
  if(style==="kerchief") return <g transform="translate(90 0) scale(.78 1) translate(-90 0)">
    <path d="M50 123c22 14 58 14 80 0l-2 11c-21 12-55 12-76 0Z" fill={dark}/>
    <path d="M56 129h68l-34 38Z" fill={color}/>
    {[[76,138],[104,138],[90,150],[90,136]].map(([x,y])=><circle key={`${x}-${y}`} cx={x} cy={y} r="2.5" fill={cream} opacity=".85"/>)}
  </g>;
  if(style==="bell") return <g>
    <path d="M60 124c18 10 42 10 60 0l1 7c-18 11-44 11-62 0Z" fill={color}/>
    <path d="M78 153q0-20 12-20t12 20l4 4H74Z" fill={gold}/>
    <rect x="85.5" y="128" width="9" height="6" rx="2.5" fill={shade(gold,.25)}/>
    <circle cx="90" cy="159" r="3.8" fill={shade(gold,.3)}/>
    <path d="M83 144q2-6 7-6" fill="none" stroke="#fff6d8" strokeWidth="2.4" strokeLinecap="round"/>
  </g>;
  if(style==="lights") {
    const bulbs=[color,gold,"#6fa3c7","#d9636b","#5fa77d",color,gold];
    const point=(t:number)=>{const u=1-t;return [u*u*u*56+3*u*u*t*76+3*u*t*t*104+t*t*t*124, u*u*u*124+3*u*u*t*138+3*u*t*t*138+t*t*t*124];};
    return <g transform="translate(90 0) scale(.7 1) translate(-90 0)">
      <path d="M56 124C76 138 104 138 124 124" fill="none" stroke="#2f4f40" strokeWidth="2.6" strokeLinecap="round"/>
      {bulbs.map((fill,index)=>{const t=.08+index*(.84/(bulbs.length-1)), [x,y]=point(t), tilt=(t-.5)*-50;return <g key={index} transform={`rotate(${tilt.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`}>
        <rect x={x-2.5} y={y-1} width="5" height="4" rx="1" fill="#2f4f40"/>
        <ellipse cx={x} cy={y+8} rx="4.6" ry="6" fill={fill}/>
      </g>;})}
    </g>;
  }
  if(style==="medal") return <g>
    <defs><mask id={maskId} maskUnits="userSpaceOnUse"><rect width="180" height="180" fill="white"/><circle cx="90" cy="86" r="43" fill="black"/></mask></defs>
    <g mask={`url(#${maskId})`}>
      <path d="m62 108 24 47 8-4-21-43Zm56 0-24 47-8-4 21-43Z" fill={color}/>
      <path d="m68 110 20 41m24-41-20 41" stroke={cream} strokeWidth="2" opacity=".6"/>
    </g>
    <circle cx="90" cy="162" r="11" fill={gold}/>
    <circle cx="90" cy="162" r="8" fill="none" stroke={shade(gold,.2)} strokeWidth="1.5"/>
    <polygon points={star(90,162,5.5)} fill="#fff6d8"/>
  </g>;
  return null;
}

function Headwear({style,color,front}:{style:string;color:string;front:boolean}) {
  const dark=shade(color);
  if(style==="hood") return front
    ? <><path d="M47 102C38 52 62 31 90 31s52 21 43 71C137 66 118 48 90 48S43 66 47 102Z" fill={color}/><path d="M50 100C45 66 64 48 90 48s45 18 40 52" fill="none" stroke={cream} strokeWidth="8" strokeLinecap="round"/></>
    : <path d="M31 136C25 72 50 30 90 30s65 42 59 106Z" fill={dark}/>;
  if(!front) return null;
  if(style==="santa") return <>
    <path d="M50 58C52 28 72 14 96 14s42 16 50 46L130 58Z" fill={color}/>
    <circle cx="146" cy="64" r="9" fill={cream}/>
    <rect x="44" y="50" width="92" height="18" rx="9" fill={cream}/>
    <g stroke={rib} strokeWidth="1.6" strokeLinecap="round">{[54,62,70,78,86,94,102,110,118,126].map(x=><path key={x} d={`M${x} 55v8`}/>)}</g>
  </>;
  if(style==="beanie") return <>
    <path d="M48 60c0-30 18-44 42-44s42 14 42 44Z" fill={color}/>
    <circle cx="90" cy="15" r="7" fill={dark}/>
    <rect x="44" y="50" width="92" height="18" rx="9" fill={dark}/>
    <g stroke={color} strokeWidth="2" strokeLinecap="round" opacity=".7">{[54,63,72,81,90,99,108,117,126].map(x=><path key={x} d={`M${x} 55v8`}/>)}</g>
  </>;
  if(style==="earmuffs") return <>
    <path d="M48 80c-2-34 16-46 42-46s44 12 42 46" fill="none" stroke={dark} strokeWidth="6" strokeLinecap="round"/>
    <ellipse cx="53" cy="90" rx="10" ry="15" fill={color}/><ellipse cx="127" cy="90" rx="10" ry="15" fill={color}/>
    <ellipse cx="48" cy="90" rx="5.5" ry="12" fill={dark}/><ellipse cx="132" cy="90" rx="5.5" ry="12" fill={dark}/>
  </>;
  if(style==="crown") return <>
    <path d="m50 64-4-34 22 14 22-22 22 22 22-14-4 34Z" fill={color}/>
    <rect x="48" y="56" width="84" height="10" rx="4" fill={dark}/>
    {[[46,30],[90,22],[134,30]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4.5" fill={cream}/>)}
    {[70,90,110].map(x=><circle key={x} cx={x} cy="61" r="2.4" fill={cream}/>)}
  </>;
  if(style==="tophat") return <>
    <rect x="60" y="6" width="60" height="52" rx="5" fill={color}/>
    <rect x="60" y="40" width="60" height="11" fill={color===colors.black?colors.berry:shade(color,.35)}/>
    <ellipse cx="90" cy="58" rx="56" ry="9" fill={color}/>
  </>;
  if(style==="beret") return <>
    <path d="M96 26q1-8 8-11" fill="none" stroke={color} strokeWidth="4.5" strokeLinecap="round"/>
    <path d="M40 57c-3-21 28-33 56-31s46 14 42 31c-18 7-79 7-98 0Z" fill={color}/>
    <path d="M50 57c20 7 60 7 80 0v8c-20 7-60 7-80 0Z" fill={dark}/>
  </>;
  if(style==="party") return <g transform="rotate(-8 90 56)">
    <path d="M66 58 90 6l24 52Z" fill={color}/>
    {[[84,32],[97,42],[80,48],[92,22]].map(([x,y])=><circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill={cream}/>)}
    <path d="M65 57h50" stroke={dark} strokeWidth="6" strokeLinecap="round"/>
    <circle cx="90" cy="7" r="7" fill={cream}/>
  </g>;
  if(style==="wintercap") return <>
    <path d="M48 60c0-30 18-44 42-44s42 14 42 44Z" fill={color}/>
    <rect x="44" y="50" width="92" height="18" rx="9" fill={dark}/>
    <g stroke={color} strokeWidth="2" strokeLinecap="round" opacity=".7">{[54,63,72,81,90,99,108,117,126].map(x=><path key={x} d={`M${x} 55v8`}/>)}</g>
    <circle cx="90" cy="14" r="15" fill={cream}/>
    <circle cx="84" cy="9" r="4" fill="#ffffff" opacity=".7"/>
  </>;
  if(style==="starband") return <>
    <path d="M49 82c-2-28 16-42 41-42s43 14 41 42" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"/>
    <polygon points={star(106,36,15)} fill={gold} stroke={gold} strokeWidth="2" strokeLinejoin="round"/>
    <polygon points={star(106,36,6)} fill="#fff6d8" opacity=".75"/>
  </>;
  if(style==="treehat") return <>
    <path d="M44 66h92l-22-24H66Z" fill={green}/>
    <path d="M58 46h64l-18-22H76Z" fill={shade(green,.08)}/>
    <path d="M70 28h40L90 6Z" fill={green}/>
    {[[64,58,color],[88,54,gold],[114,59,color],[78,38,gold],[102,36,color],[90,22,color]].map(([x,y,fill])=><circle key={`${x}-${y}`} cx={x} cy={y} r="3.6" fill={fill as string}/>)}
    <polygon points={star(90,6,9)} fill={gold} stroke={gold} strokeWidth="1.5" strokeLinejoin="round"/>
  </>;
  if(style==="halo") return <>
    <ellipse cx="90" cy="30" rx="34" ry="9" fill="none" stroke={gold} strokeWidth="12" opacity=".25"/>
    <ellipse cx="90" cy="30" rx="34" ry="9" fill="none" stroke={gold} strokeWidth="5"/>
  </>;
  return null;
}

export function AvatarFigure({value,seed="luke",className="",title,inset=false}:{value?:Avatar|null;seed?:string;className?:string;title?:string;inset?:boolean}) {
  return <svg className={"avatar-figure "+className} viewBox={inset?"-10 -10 200 200":"0 0 180 180"} role={title?"img":undefined} aria-label={title} aria-hidden={title?undefined:true} xmlns="http://www.w3.org/2000/svg">
    <AvatarArt value={value??defaultAvatar(seed)}/>
  </svg>;
}

/** Selve avatartegningen (0 0 180 180) uten svg-ramme, brukt også i kalenderforsiden. */
export function AvatarArt({value:a,tint,hatTint,headOnly=false,neckTransform,hatTransform}:{value:Avatar;tint?:string;hatTint?:string;headOnly?:boolean;neckTransform?:string;hatTransform?:string}) {
  const color=tint??colors[a.color], hatColor=hatTint??color;
  const biteMaskId=useId();
  const c=a.character;
  const neckStyle=({berry:"classic",forest:"thick",plum:"classic",thin:"classic",gold:"bow",ice:"tie",collar:"thick"} as Record<string,string>)[a.scarf]??a.scarf;
  const hatStyle=a.hat;
  const neck=neckStyle!=="none" && <g transform={`translate(0 ${neckStyle==="kerchief"?-9:["tie","bow","bell"].includes(neckStyle)?-6:neckStyle==="medal"?0:neckStyle==="lights"?-3:-11})`}><g transform={neckTransform}><Neckwear style={neckStyle} color={color}/></g></g>;
  return <>
    {hatStyle!=="none" && <Headwear style={hatStyle} color={hatColor} front={false}/>}

    {c==="santa" && <>
      <path d={bust} fill={red}/>
      <rect x="83" y="128" width="14" height="52" fill={cream}/>
      <ellipse cx="50" cy="92" rx="9" ry="15" fill={cream}/><ellipse cx="130" cy="92" rx="9" ry="15" fill={cream}/>
      <circle cx="90" cy="86" r="42" fill={skin}/>
      {neck}
      <path d="M48 90c-2 42 18 66 42 70 24-4 44-28 42-70-6 16-20 24-42 24S54 106 48 90Z" fill="#f3efe8"/>
      <path d="M64 73q8-6 16-1m20 0q8-5 16 1" fill="none" stroke={cream} strokeWidth="5" strokeLinecap="round"/>
      <path d="M66 86q6-6 12 0m24 0q6-6 12 0" fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round"/>
      <Cheeks y={97}/>
      <path d="M90 105c-8-8-22-6-24 2 6 6 18 4 24-2Zm0 0c8-8 22-6 24 2-6 6-18 4-24-2Z" fill="#ffffff"/>
      <circle cx="90" cy="98" r="7" fill="#e79c88"/>
      <path d="M84 121q6 5 12 0" fill="none" stroke="#b5706a" strokeWidth="2.6" strokeLinecap="round"/>
    </>}

    {c==="mrs_claus" && <>
      <path d={bust} fill={red}/>
      <path d="M62 133c16 12 40 12 56 0l4 10c-18 14-46 14-64 0Z" fill={cream}/>
      <circle cx="90" cy="35" r="14" fill="#ffffff" stroke="#e3dde6" strokeWidth="1.5"/>
      <circle cx="90" cy="83" r="47" fill="#ffffff" stroke="#e3dde6" strokeWidth="1.5"/>
      <circle cx="90" cy="86" r="42" fill={skin}/>
      <path d="M50 78c2-24 18-36 40-36s38 12 40 36c-10-12-24-16-40-12-16-4-30 0-40 12Z" fill="#ffffff"/>
      <Eyes y={87}/>
      <g fill="none" stroke="#c9a463" strokeWidth="2.2"><circle cx="73" cy="87" r="9"/><circle cx="107" cy="87" r="9"/><path d="M82 86q8-4 16 0"/></g>
      <Cheeks y={101} dx={26}/>
      <circle cx="90" cy="98" r="3.6" fill="#e39d8c"/>
      <Smile y={109}/>
    </>}

    {c==="snowman" && <>
      {!headOnly && <><path d={bust} fill="#f4f6f8" stroke="#e2e6ec" strokeWidth="1.5"/>
      <circle cx="90" cy="150" r="4" fill={ink}/><circle cx="90" cy="168" r="4" fill={ink}/></>}
      <circle cx="90" cy="86" r="42" fill="#ffffff" stroke="#e2e6ec" strokeWidth="1.5"/>
      <Eyes y={82} dx={16} r={4.4}/>
      <path d="M88 91l26 7-26 4Z" fill="#e98d3d" stroke="#e98d3d" strokeWidth="2" strokeLinejoin="round"/>
      {[[74,108],[81,113],[90,115],[99,113],[106,108]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2.6" fill={ink}/>)}
      <Cheeks y={104} dx={30} r={6} opacity={.4}/>
    </>}

    {c==="reindeer" && <>
      <path d="M66 52C60 38 56 30 50 16m8 18-16-4m12-6 6-12m54 40c6-14 10-22 16-36m-8 18 16-4m-12-6-6-12" fill="none" stroke="#7a5238" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
      {!headOnly && <><path d={bust} fill="#a86f47"/>
      <path d="M66 180c4-28 14-40 24-40s20 12 24 40Z" fill="#e8cfab"/></>}
      <path d="M54 74c-18-12-30-10-34-4 8 12 22 14 34 12Z" fill="#a86f47"/><path d="M126 74c18-12 30-10 34-4-8 12-22 14-34 12Z" fill="#a86f47"/>
      <path d="M50 76c-12-6-20-6-23-4 6 7 15 8 23 7Z" fill="#e8b9a4"/><path d="M130 76c12-6 20-6 23-4-6 7-15 8-23 7Z" fill="#e8b9a4"/>
      <ellipse cx="90" cy="86" rx="40" ry="43" fill="#b9804f"/>
      <path d="M90 46c-6 12-8 24-4 34h8c4-10 2-22-4-34Z" fill="#d39a62" opacity=".75"/>
      <ellipse cx="90" cy="104" rx="23" ry="16" fill="#eed5b3"/>
      <Eyes y={80} dx={18}/>
      <Cheeks y={95} dx={29} r={6} opacity={.5}/>
      <ellipse cx="90" cy="96" rx="10" ry="8" fill="#c6474f"/><circle cx="86" cy="93" r="2.4" fill="#ffffff" opacity=".6"/>
      <path d="M83 110q7 6 14 0" fill="none" stroke="#7a5238" strokeWidth="2.8" strokeLinecap="round"/>
    </>}

    {(c==="elf"||c==="elf_woman") && <>
      {c==="elf_woman" && <path d="M46 86c0-32 18-46 44-46s44 14 44 46l2 46c-8 6-18 4-24-2H68c-6 6-16 8-24 2Z" fill="#9a5a3e"/>}
      <path d={bust} fill={green}/>
      <path d="M50 140c10-10 70-10 80 0l-6 16-10-10-12 14-12-12-12 12-12-14-10 10Z" fill={red}/>
      <path d="M52 84 28 70l12 28c4 4 10 4 14 0Zm76 0 24-14-12 28c-4 4-10 4-14 0Z" fill={skin}/>
      <path d="M48 84 36 77l6 13Zm84 0 12-7-6 13Z" fill={blush} opacity=".7"/>
      <circle cx="90" cy="86" r="42" fill={skin}/>
      <path d="M48 80c0-26 18-38 42-38s42 12 42 38c-8-10-16-14-24-16-8 8-20 10-32 4-10 2-20 6-28 12Z" fill={c==="elf_woman"?"#9a5a3e":"#6d4535"}/>
      <Eyes y={88} dx={16} r={3.8}/>
      <Cheeks y={101} dx={26}/>
      <path d="M90 93l-3 7h6Z" fill="#e3a58c"/>
      <Smile y={110} w={8}/>
    </>}

    {c==="gingerbread" && <>
      {!headOnly && <><path d={bust} fill="#c98a4e"/>
      <path d="M48 160q5-6 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0" fill="none" stroke={cream} strokeWidth="3" strokeLinecap="round"/>
      <circle cx="90" cy="172" r="4" fill={red}/></>}
      <defs><mask id={biteMaskId} maskUnits="userSpaceOnUse"><rect width="180" height="180" fill="white"/><circle cx="134" cy="84" r="9" fill="black"/><circle cx="131" cy="99" r="9" fill="black"/></mask></defs>
      <circle cx="90" cy="86" r="42" fill="#c98a4e" mask={`url(#${biteMaskId})`}/>
      <path d="M58 70q4-6 10-6m44 0q6 0 10 6" fill="none" stroke={cream} strokeWidth="3" strokeLinecap="round"/>
      <Eyes y={83} dx={16} r={4.4}/>
      <Cheeks y={98} dx={28} opacity={.7}/>
      <path d="M74 104q16 14 32 0" fill="none" stroke={cream} strokeWidth="4" strokeLinecap="round"/>
    </>}

    {c==="polar_bear" && <>
      <path d={bust} fill="#f3f4f1" stroke="#e4e5e0" strokeWidth="1.5"/>
      <circle cx="53" cy="57" r="14" fill="#f7f7f4" stroke="#e4e5e0" strokeWidth="1.5"/><circle cx="127" cy="57" r="14" fill="#f7f7f4" stroke="#e4e5e0" strokeWidth="1.5"/>
      <circle cx="53" cy="57" r="7" fill="#e7d6d6"/><circle cx="127" cy="57" r="7" fill="#e7d6d6"/>
      <circle cx="90" cy="86" r="42" fill="#fbfbf8" stroke="#e4e5e0" strokeWidth="1.5"/>
      <ellipse cx="90" cy="106" rx="20" ry="15" fill="#e7e7e3"/>
      <Eyes y={84} dx={18} r={4.2}/>
      <Cheeks y={98} dx={30}/>
      <path d="M82 98q8-4 16 0-2 8-8 9-6-1-8-9Z" fill={ink}/>
      <path d="M90 107v5m-8 0q4 5 8 0 4 5 8 0" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
    </>}

    {c==="penguin" && <>
      <path d={bust} fill="#33343c"/>
      <path d="M66 180c2-26 12-38 24-38s22 12 24 38Z" fill="#fbfaf6"/>
      <circle cx="90" cy="86" r="44" fill="#33343c"/>
      <path d="M90 66c-10-14-36-10-36 16 0 24 16 40 36 42 20-2 36-18 36-42 0-26-26-30-36-16Z" fill="#fbfaf6"/>
      <Eyes y={86} dx={16} r={4.2}/>
      <Cheeks y={102} dx={26}/>
      <path d="M80 98h20l-10 12Z" fill="#ec9a45" stroke="#ec9a45" strokeWidth="2" strokeLinejoin="round"/>
    </>}

    {c==="fox" && <>
      <path d={bust} fill="#d9773a"/>
      <path d="M66 180c4-28 14-40 24-40s20 12 24 40Z" fill={cream}/>
      <path d="M52 66 48 26l32 22Zm76 0 4-40-32 22Z" fill="#d9773a"/>
      <path d="m56 58-3-22 18 13Zm68 0 3-22-18 13Z" fill="#7a3f24"/>
      <circle cx="90" cy="86" r="42" fill="#d9773a"/>
      <path d="M48 90c6 20 24 34 42 34s36-14 42-34c-12 8-28 8-42-4-14 12-30 12-42 4Z" fill={cream}/>
      <Eyes y={82} dx={17}/>
      <Cheeks y={98} dx={30} opacity={.45}/>
      <ellipse cx="90" cy="102" rx="6" ry="4.5" fill={ink}/>
      <path d="M90 106v4m-7 1q3.5 4 7 0 3.5 4 7 0" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
    </>}

    {(c==="angel"||c==="angel_girl") && <>
      <path d="M48 148C22 142 8 120 12 98c14 14 30 22 44 26ZM132 148c26-6 40-28 36-50-14 14-30 22-44 26Z" fill="#fbf8f2" stroke="#e8dfd2" strokeWidth="1.5"/>
      <path d="M30 128c6 3 12 5 18 6m102-6c-6 3-12 5-18 6" stroke="#e8dfd2" strokeWidth="2" strokeLinecap="round"/>
      {c==="angel_girl" && <path d="M46 86c0-32 18-46 44-46s44 14 44 46l2 46c-8 6-18 4-24-2H68c-6 6-16 8-24 2Z" fill="#e7c06a"/>}
      <path d={bust} fill="#f7f2ea"/>
      <path d="M62 128c16 10 40 10 56 0" fill="none" stroke={gold} strokeWidth="4" strokeLinecap="round"/>
      <circle cx="90" cy="86" r="42" fill={skin}/>
      <path d="M48 82c-2-26 16-40 42-40s44 14 42 40c-6-8-12-10-16-6-4-10-12-12-18-6-6-8-14-8-20 0-6-6-14-4-18 6-4-4-10-2-12 6Z" fill="#e7c06a"/>
      {c==="angel" && <><circle cx="54" cy="70" r="7" fill="#e7c06a"/><circle cx="126" cy="70" r="7" fill="#e7c06a"/><circle cx="72" cy="46" r="8" fill="#e7c06a"/><circle cx="108" cy="46" r="8" fill="#e7c06a"/><circle cx="90" cy="42" r="8" fill="#e7c06a"/></>}
      <Eyes y={88} dx={16} r={4.4}/>
      <circle cx="75" cy="86" r="1.4" fill="#ffffff"/><circle cx="107" cy="86" r="1.4" fill="#ffffff"/>
      <Cheeks y={101} dx={26}/>
      <circle cx="90" cy="97" r="3" fill="#e3a58c"/>
      <Smile y={109} w={8}/>
    </>}

    {(c==="santa_kid"||c==="santa_girl") && <>
      {c==="santa_girl" && <><circle cx="44" cy="104" r="13" fill="#b4643a"/><circle cx="136" cy="104" r="13" fill="#b4643a"/><circle cx="50" cy="94" r="4" fill={red}/><circle cx="130" cy="94" r="4" fill={red}/></>}
      <path d={bust} fill={red}/>
      <path d="M50 136c20-12 60-12 80 0l-3 11c-20-10-54-10-74 0Z" fill={cream}/>
      <rect x="85" y="146" width="10" height="34" fill={cream}/>
      <circle cx="90" cy="86" r="42" fill={skin}/>
      {c==="santa_girl"
        ? <path d="M48 88c-2-30 16-46 42-46s44 16 42 46c-4-10-10-16-18-18-8 2-16 0-24-6-8 6-16 8-24 6-8 2-14 8-18 18Z" fill="#b4643a"/>
        : <path d="M48 82c0-28 18-40 42-40s42 12 42 40c-6-8-14-14-24-14l-4-8-8 7c-12 3-24 1-34-5-4 8-10 14-14 20Z" fill="#8a5636"/>}
      <Eyes y={88} dx={16} r={4.4}/>
      <circle cx="75" cy="86" r="1.4" fill="#ffffff"/><circle cx="107" cy="86" r="1.4" fill="#ffffff"/>
      <Cheeks y={102} dx={27}/>
      {[[58,98],[64,102],[60,104],[122,98],[116,102],[120,104]].map(([x,y])=><circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="#c98466"/>)}
      <path d="M90 94l-3 6h6Z" fill="#e3a58c"/>
      <path d="M81 108q9 9 18 0Z" fill="#a65a5a"/>
    </>}

    {c!=="santa" && neck}
    {hatStyle!=="none" && <g transform={hatTransform}><Headwear style={hatStyle} color={hatColor} front/></g>}
  </>;
}
