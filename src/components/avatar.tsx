import { defaultAvatar, type Avatar } from "@/lib/avatar";

const colors = { berry:"#ad5966", forest:"#426a5a", plum:"#76608b", navy:"#465b7d", cocoa:"#88634d", gold:"#ba8d4d", ice:"#83aeba" };
const cream = "#fff8ea", ink = "#493f4c";

export function AvatarFigure({value,seed="luke",className="",title}:{value?:Avatar|null;seed?:string;className?:string;title?:string}) {
  const a=value??defaultAvatar(seed), coat=colors[a.color], scarf=a.scarf==="none"?"":colors[a.scarf];
  const santa=a.character==="santa", snowman=a.character==="snowman", deer=a.character==="reindeer", elf=a.character==="elf";
  const eyeY=elf?89:snowman?67:deer?72:77;
  return <svg className={`avatar-figure ${className}`} viewBox="0 0 160 170" role={title?"img":undefined} aria-label={title} aria-hidden={title?undefined:true} xmlns="http://www.w3.org/2000/svg">
    {santa && <>
      <path d="M16 165c2-34 14-52 41-57h46c27 5 39 23 41 57Z" fill={coat}/>
      <path d="M29 153c6-17 14-24 26-27m76 27c-6-17-14-24-26-27" fill="none" stroke={cream} strokeWidth="7" strokeLinecap="round" opacity=".55"/>
      <ellipse cx="80" cy="69" rx="35" ry="39" fill="#eac09d"/>
      <path d="M44 80c1 39 15 66 36 66s35-27 36-66c-11 9-23 11-36 11s-25-2-36-11Z" fill={cream}/>
      <path d="M55 72q10-7 18-2m14 0q8-5 18 2" fill="none" stroke="#f0e0c9" strokeWidth="6" strokeLinecap="round"/>
      <circle cx="67" cy="77" r="2.5" fill={ink}/><circle cx="93" cy="77" r="2.5" fill={ink}/>
      <ellipse cx="80" cy="91" rx="6" ry="5" fill="#cf9d83"/>
      <path d="M80 95c-8-8-21-4-22 4 0 7 12 8 22-2 10 10 22 9 22 2-1-8-14-12-22-4Z" fill="#fffdf5"/>
      <path d="M76 115q4 3 8 0" fill="none" stroke="#dbc8ad" strokeWidth="2" strokeLinecap="round"/>
    </>}
    {snowman && <>
      <circle cx="80" cy="130" r="47" fill="#ecf3f2"/>
      <path d="M36 146c5-28 21-43 44-43s39 15 44 43l4 19H32Z" fill={coat}/>
      <circle cx="80" cy="66" r="36" fill="#fbfbf5"/>
      <circle cx="67" cy="67" r="3" fill={ink}/><circle cx="93" cy="67" r="3" fill={ink}/>
      <path d="m79 73 20 7-20 3Z" fill="#dc9258"/>
      <path d="M71 91q9 7 18 0" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="80" cy="129" r="3" fill={cream}/><circle cx="80" cy="148" r="3" fill={cream}/>
    </>}
    {deer && <>
      <path d="M35 59 25 24m8 24-15-12m16 9 7-25M125 59l10-35m-8 24 15-12m-16 9-7-25" fill="none" stroke="#735442" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M32 165c1-33 13-51 37-56h22c24 5 36 23 37 56Z" fill={coat}/>
      <path d="M51 49 27 38l5 30 19-3m58-16 24-11-5 30-19-3" fill="#a87858"/>
      <path d="M43 50 35 47l3 13 10-2m69-8 8-3-3 13-10-2" fill="#d5a894"/>
      <path d="M80 31c29 0 40 19 38 49-2 32-18 48-38 48S44 112 42 80C40 50 51 31 80 31Z" fill="#a87858"/>
      <path d="M59 104c0-12 9-20 21-20s21 8 21 20c0 15-9 25-21 25s-21-10-21-25Z" fill="#e8c4a5"/>
      <circle cx="65" cy="72" r="3" fill={ink}/><circle cx="95" cy="72" r="3" fill={ink}/>
      <ellipse cx="80" cy="98" rx="8" ry="6" fill="#734852"/>
      <path d="M75 111q5 4 10 0" fill="none" stroke="#815b4d" strokeWidth="2" strokeLinecap="round"/>
    </>}
    {elf && <>
      <path d="M42 165c2-28 13-42 33-45h10c20 3 31 17 33 45Z" fill={coat}/>
      <path d="m51 130 29 17 29-17-10-7-19 11-19-11Z" fill={cream}/>
      <path d="M52 82 23 65l11 35 20-6m54-12 29-17-11 35-20-6" fill="#e7b78f"/>
      <path d="M48 64c0-22 14-35 32-35s32 13 32 35v28c0 22-14 37-32 37S48 114 48 92Z" fill="#edc5a1"/>
      <path d="M48 67q9-34 32-34t32 34q-14-13-32-13T48 67Z" fill="#664f4a"/>
      <circle cx="68" cy="89" r="2.5" fill={ink}/><circle cx="92" cy="89" r="2.5" fill={ink}/>
      <path d="M76 105q4 4 8 0" fill="none" stroke="#b97973" strokeWidth="2.5" strokeLinecap="round"/>
    </>}
    <g transform={santa?"translate(0 11)":undefined}>
    {a.sweater==="stripes" && <path d="M42 147h76m-66 13h56" stroke={cream} strokeWidth="5" opacity=".78"/>}
    {a.sweater==="knit" && <path d="M55 145q6-8 12 0t12 0t12 0t12 0" fill="none" stroke={cream} strokeWidth="4" strokeLinecap="round" opacity=".8"/>}
    {a.sweater==="cardigan" && <><path d="M80 130v35" stroke={cream} strokeWidth="7" opacity=".85"/><circle cx="80" cy="148" r="2" fill={ink}/></>}
    {a.sweater==="stars" && <path d="m80 135 4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z" fill={cream} opacity=".88"/>}
    {a.sweater==="hearts" && <path d="M80 158c-18-11-18-21-9-23 4-1 7 1 9 5 2-4 5-6 9-5 9 2 9 12-9 23Z" fill={cream} opacity=".88"/>}
    {a.sweater==="snowflakes" && <path d="M80 134v25m-12-12h24m-20-8 16 16m0-16-16 16" fill="none" stroke={cream} strokeWidth="3" strokeLinecap="round" opacity=".85"/>}
    </g>
    {a.glasses!=="none" && <g transform={`translate(80 ${eyeY}) scale(${elf?.78:deer?.9:1}) translate(-80 -70)`} fill="none" stroke={ink} strokeWidth="2.6" strokeLinejoin="round">
      {a.glasses==="round" && <><circle cx="65" cy="70" r="11"/><circle cx="95" cy="70" r="11"/><path d="M76 68q4-3 8 0"/></>}
      {a.glasses==="square" && <><rect x="53" y="60" width="24" height="20" rx="5"/><rect x="83" y="60" width="24" height="20" rx="5"/><path d="M77 67q3-2 6 0"/></>}
      {a.glasses==="star" && <><path d="m51 61 12 3 13-2-2 13q-9 9-19 1Z"/><path d="m109 61-12 3-13-2 2 13q9 9 19 1Z"/><path d="M76 67q4-3 8 0"/></>}
    </g>}
    {scarf && <>
      <path d={elf?"M52 119q28 14 56 0l-5 12q-23 9-46 0Z":snowman?"M49 97q31 14 62 0l-5 13q-26 11-52 0Z":deer?"M50 117q30 15 60 0l-5 13q-25 9-50 0Z":"M50 125q30 15 60 0l-5 13q-25 9-50 0Z"} fill={scarf}/>
      <path d={elf?"M96 127h11v27H96Z":snowman?"M99 106h12v32H99Z":"M99 126h12v30H99Z"} fill={scarf}/>
    </>}
    {a.hat!=="none" && <g transform={elf?"translate(80 21) scale(.78) translate(-80 0)":""}>
      {a.hat==="santa" && <><path d="M42 49Q48 10 89 14q29 0 38 35l-21-7q-34-14-64 7Z" fill="#ad5966"/><path d="M41 49q36-21 76-1" fill="none" stroke={cream} strokeWidth="10" strokeLinecap="round"/><circle cx="127" cy="49" r="9" fill={cream}/></>}
      {a.hat==="beanie" && <><path d="M42 53q1-38 38-38t38 38Z" fill={coat}/><path d="M43 52h74" stroke={cream} strokeWidth="9" strokeLinecap="round"/><circle cx="80" cy="13" r="7" fill={cream}/></>}
      {a.hat==="earmuffs" && <><path d="M42 73q0-48 38-48t38 48" fill="none" stroke={coat} strokeWidth="7"/><rect x="34" y="66" width="13" height="22" rx="6" fill={cream}/><rect x="113" y="66" width="13" height="22" rx="6" fill={cream}/></>}
      {a.hat==="crown" && <><path d="m44 49-5-24 22 10 19-20 19 20 22-10-5 24Z" fill="#e9c77c"/><path d="M44 49h72" stroke="#a68255" strokeWidth="3"/></>}
    </g>}
  </svg>;
}
