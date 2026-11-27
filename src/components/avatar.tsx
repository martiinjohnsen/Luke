import { defaultAvatar, type Avatar } from "@/lib/avatar";

const colors={berry:"#ad5966",forest:"#426a5a",plum:"#76608b",navy:"#465b7d",cocoa:"#88634d",gold:"#ba8d4d",ice:"#83aeba"};
export function AvatarFigure({value,seed="luke",className="",title}:{value?:Avatar|null;seed?:string;className?:string;title?:string}) {
  const a=value ?? defaultAvatar(seed),coat=colors[a.color],scarf=colors[a.scarf as keyof typeof colors];
  const snow=a.character==="snowman",deer=a.character==="reindeer",elf=a.character==="elf",santa=a.character==="santa";
  const face=snow?"#f8f6ed":deer?"#bd8b65":elf?"#edc5a1":"#eac09d";
  return <svg className={`avatar-figure ${className}`} viewBox="0 0 160 170" role={title?"img":undefined} aria-label={title} aria-hidden={title?undefined:true} xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="80" cy="163" rx="65" ry="6" fill="#2d2340" opacity=".09"/>
    {deer && <g fill="none" stroke="#805e48" strokeWidth="8" strokeLinecap="round"><path d="M50 66 30 29m5 13L20 34m16 10 6-20M110 66l20-37m-5 13 15-8m-16 10-6-20"/></g>}
    <path d="M20 166c0-42 17-56 60-56s60 14 60 56" fill={coat} stroke="#4a4055" strokeWidth="2"/>
    <path d="M22 157c6-30 17-40 28-42m88 42c-6-30-17-40-28-42" fill="none" stroke="#fff" strokeOpacity=".24" strokeWidth="7"/>
    {a.sweater==="stripes" && <g stroke="#fff4df" strokeWidth="7" opacity=".75"><path d="M40 132h80M30 152h100"/></g>}
    {a.sweater==="cardigan" && <><path d="M80 112v54" stroke="#f3d6ad" strokeWidth="8"/><circle cx="80" cy="136" r="2" fill="#694b4c"/><circle cx="80" cy="153" r="2" fill="#694b4c"/></>}
    {a.sweater==="knit" && <path d="M49 143q8-11 16 0t16 0t16 0t16 0M48 151q8-11 16 0t16 0t16 0t16 0" fill="none" stroke="#fff7e7" strokeWidth="2" opacity=".7"/>}
    {a.sweater==="stars" && <g fill="#f7d889"><path d="m55 139 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Zm50 0 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z"/></g>}
    {a.sweater==="hearts" && <path d="M80 147c-13-8-16-15-9-19 4-2 8 0 9 3 2-3 6-5 10-3 7 4 4 11-10 19Z" fill="#f4d7bd"/>}
    {a.sweater==="snowflakes" && <g stroke="#e6f2f0" strokeWidth="2" strokeLinecap="round"><path d="M55 133v22m-11-11h22m-19-8 16 16m0-16-16 16M105 133v22m-11-11h22m-19-8 16 16m0-16-16 16"/></g>}
    {elf && <><path d="M46 81 22 72l14 22 14-4M114 81l24-9-14 22-14-4" fill={face} stroke="#a77867" strokeWidth="2"/></>}
    {deer && <><ellipse cx="42" cy="85" rx="18" ry="24" fill={face}/><ellipse cx="118" cy="85" rx="18" ry="24" fill={face}/><ellipse cx="42" cy="84" rx="9" ry="13" fill="#dfaca0"/><ellipse cx="118" cy="84" rx="9" ry="13" fill="#dfaca0"/></>}
    <ellipse cx="80" cy="75" rx="43" ry="47" fill={face} stroke={snow?"#d7e4e3":"#a97563"} strokeWidth="2"/>
    {santa && <><path d="M50 92q30 19 60 0c0 30-12 40-30 40S50 122 50 92Z" fill="#faf5e9"/><path d="M57 98q24 15 46 0" fill="none" stroke="#dfd7ca" strokeWidth="2"/></>}
    <g fill="#38323d"><ellipse cx="65" cy="72" rx="3.2" ry="4.5"/><ellipse cx="95" cy="72" rx="3.2" ry="4.5"/></g>
    {snow ? <path d="m80 78 15 7-15 4Z" fill="#d79254"/> : deer ? <ellipse cx="80" cy="91" rx="9" ry="7" fill="#8f4f4c"/> : <ellipse cx="80" cy="87" rx="4" ry="3" fill="#bc8a78"/>}
    {!santa && <path d="M71 99q9 8 18 0" fill="none" stroke="#745256" strokeWidth="2.5" strokeLinecap="round"/>}
    {a.glasses!=="none" && <g fill="none" stroke="#544656" strokeWidth="3"><path d="M79 73h3M38 71l10 2m64 0 10-2"/>{a.glasses==="round"?<><circle cx="65" cy="72" r="12"/><circle cx="95" cy="72" r="12"/></>:a.glasses==="square"?<><rect x="53" y="60" width="24" height="23" rx="5"/><rect x="83" y="60" width="24" height="23" rx="5"/></>:<><path d="m65 57 4 9 9 1-7 7 2 9-8-5-8 5 2-9-7-7 9-1Z"/><path d="m95 57 4 9 9 1-7 7 2 9-8-5-8 5 2-9-7-7 9-1Z"/></>}</g>}
    {a.scarf!=="none" && <><path d="M43 112q37 17 74 0l-7 15q-30 11-61 0Z" fill={scarf} stroke="#634e59" strokeWidth="2"/><path d="M101 121h13l-1 37-15-2Z" fill={scarf} stroke="#634e59" strokeWidth="2"/><path d="M101 147h12" stroke="#fff" strokeOpacity=".5" strokeWidth="3"/></>}
    {a.hat==="santa" && <><path d="M39 50Q49 7 99 14q30 5 33 35l-21-7q-36-17-72 8Z" fill="#af5565" stroke="#6b4a58" strokeWidth="2"/><path d="M37 50q41-26 84-2" fill="none" stroke="#fcf6e9" strokeWidth="12" strokeLinecap="round"/><circle cx="132" cy="49" r="11" fill="#fcf6e9"/></>}
    {a.hat==="beanie" && <><path d="M39 54q1-41 41-43t41 43Z" fill={coat} stroke="#5d4d64" strokeWidth="2"/><path d="M39 54q41-11 82 0" fill="none" stroke="#f7dfbd" strokeWidth="10"/><circle cx="80" cy="11" r="9" fill="#f7dfbd"/></>}
    {a.hat==="earmuffs" && <><path d="M36 76q0-56 44-56t44 56" fill="none" stroke={coat} strokeWidth="8"/><rect x="29" y="67" width="15" height="25" rx="7" fill="#f6dfc5"/><rect x="116" y="67" width="15" height="25" rx="7" fill="#f6dfc5"/></>}
    {a.hat==="crown" && <><path d="m42 47-7-27 27 12 18-25 18 25 27-12-7 27Z" fill="#e8c57f" stroke="#ae844e" strokeWidth="2"/><circle cx="80" cy="34" r="4" fill="#a75667"/></>}
  </svg>;
}
