import { defaultAvatar, type Avatar } from "@/lib/avatar";

const colors = { berry:"#bd5961", forest:"#368064", plum:"#836ca2", navy:"#4e6a91", cocoa:"#956e56", gold:"#d29a4e", black:"#35343d", ice:"#718a9e", rose:"#b77f99", champagne:"#c2a46e", terracotta:"#b76e4e", silver:"#8d969e" };
const cream = "#fffaf0", ink = "#352f38", skin = "#f4c49c";

export function AvatarFigure({value,seed="luke",className="",title}:{value?:Avatar|null;seed?:string;className?:string;title?:string}) {
  const a=value??defaultAvatar(seed), coat=colors[a.color];
  const santa=a.character==="santa", snow=a.character==="snowman", deer=a.character==="reindeer", elf=a.character==="elf", cookie=a.character==="gingerbread", bear=a.character==="polar_bear", penguin=a.character==="penguin";
  const headTop=santa?34:snow?37:deer?37:elf?44:32;
  const neckY=snow?124:deer?147:elf?138:cookie?142:bear?136:penguin?139:151;
  const neckStyle=({berry:"classic",forest:"thick",plum:"thin",gold:"bow",ice:"tie"} as Record<string,string>)[a.scarf]??a.scarf;
  return <svg className={"avatar-figure "+className} viewBox="0 0 180 180" role={title?"img":undefined} aria-label={title} aria-hidden={title?undefined:true} xmlns="http://www.w3.org/2000/svg">
    {santa && <>
      <path d="M32 178q3-42 33-51h50q30 9 33 51Z" fill="#b64f57"/>
      <path d="M90 132v46" stroke={cream} strokeWidth="9"/><path d="M40 169h100" stroke={cream} strokeWidth="5"/>
      <circle cx="90" cy="78" r="45" fill={skin}/>
      <circle cx="52" cy="94" r="10" fill={skin}/><circle cx="128" cy="94" r="10" fill={skin}/>
      <path d="M44 96q-1 49 46 52 47-3 46-52-13 10-46 10T44 96Z" fill="white"/>
      <path d="M55 68q11-7 22-1m26 0q11-6 22 1" fill="none" stroke="#fff9ed" strokeWidth="8" strokeLinecap="round"/>
      <ellipse cx="73" cy="77" rx="5.3" ry="6.5" fill="white"/><ellipse cx="107" cy="77" rx="5.3" ry="6.5" fill="white"/>
      <circle cx="74" cy="78" r="3" fill={ink}/><circle cx="106" cy="78" r="3" fill={ink}/>
      <circle cx="59" cy="93" r="7" fill="#e7a0a0" opacity=".72"/><circle cx="121" cy="93" r="7" fill="#e7a0a0" opacity=".72"/>
      <circle cx="90" cy="93" r="8" fill="#db8d80"/>
      <path d="M90 100q-17-9-26 1-4 8 7 11 9 1 19-8 10 9 19 8 11-3 7-11-9-10-26-1Z" fill="white"/>
      <path d="M84 121q6 4 12 0" fill="none" stroke="#9b625d" strokeWidth="3" strokeLinecap="round"/>
    </>}
    {snow && <>
      <path d="M50 178q-2-37 18-52 10-7 22-7t22 7q20 15 18 52Z" fill="#f4f9f7"/>
      <circle cx="90" cy="79" r="45" fill="#fff"/>
      <path d="M52 155 34 143m94 12 18-12" fill="none" stroke="#906d54" strokeWidth="5" strokeLinecap="round"/>
      <circle cx="73" cy="75" r="5" fill={ink}/><circle cx="107" cy="75" r="5" fill={ink}/>
      <path d="m87 81 26 9-26 4Z" fill="#e59850"/>
      <path d="M70 106q20 18 40 0" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round"/>
      <circle cx="90" cy="150" r="3.5" fill={ink}/><circle cx="90" cy="168" r="3.5" fill={ink}/>
    </>}
    {deer && <>
      <path d="M56 56q-15-12-17-38m11 25L29 30m20 7 1-19m74 38q15-12 17-38m-11 25 21-13m-20 7-1-19" fill="none" stroke="#77513c" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M46 178q3-35 23-42h42q20 7 23 42Z" fill="#b9824f"/>
      <path d="M73 145q17-8 34 0l9 33H64Z" fill="#e7c69f"/>
      <path d="M55 63 24 49q-1 29 30 33m71-19 31-14q1 29-30 33" fill="#a96847"/>
      <path d="M45 60 31 55q1 15 20 19m84-14 14-5q-1 15-20 19" fill="#edb8a3"/>
      <path d="M90 37c31 0 46 25 46 56 0 34-20 55-46 55S44 127 44 93c0-31 15-56 46-56Z" fill="#c88b53"/>
      <path d="M90 39q-10 21-11 42l11 11 11-11q-1-21-11-42Z" fill="#e2a66a" opacity=".65"/>
      <circle cx="71" cy="82" r="5" fill="white"/><circle cx="109" cy="82" r="5" fill="white"/>
      <circle cx="72" cy="83" r="3.5" fill={ink}/><circle cx="108" cy="83" r="3.5" fill={ink}/>
      <circle cx="59" cy="100" r="8" fill="#e8a1a3"/><circle cx="121" cy="100" r="8" fill="#e8a1a3"/>
      <ellipse cx="90" cy="116" rx="26" ry="19" fill="#eed2ae"/>
      <ellipse cx="90" cy="106" rx="15" ry="12" fill="#c64e55"/>
      <path d="M81 126q9 8 18 0" fill="none" stroke="#795247" strokeWidth="3" strokeLinecap="round"/>
    </>}
    {elf && <>
      <path d="M48 178q4-38 28-44h28q24 6 28 44Z" fill="#348263"/>
      <path d="m53 139 37 19 37-19-10-8-27 14-27-14Z" fill="#b94950"/><path d="M90 153v25" stroke={cream} strokeWidth="4"/>
      <path d="M56 83 25 67l12 36 20-6m67-14 31-16-12 36-20-6" fill="#efbd96"/>
      <ellipse cx="90" cy="87" rx="40" ry="46" fill={skin}/>
      <path d="M51 70q5-36 39-36t39 36q-19-16-39-9-20-7-39 9Z" fill="#754a3f"/>
      <ellipse cx="73" cy="83" rx="5" ry="6" fill="white"/><ellipse cx="107" cy="83" rx="5" ry="6" fill="white"/>
      <circle cx="74" cy="84" r="3" fill={ink}/><circle cx="106" cy="84" r="3" fill={ink}/>
      <circle cx="61" cy="99" r="7" fill="#e99e9f"/><circle cx="119" cy="99" r="7" fill="#e99e9f"/>
      <circle cx="90" cy="95" r="3" fill="#c98d78"/>
      <path d="M80 108q10 9 20 0" fill="none" stroke="#a36c61" strokeWidth="3" strokeLinecap="round"/>
    </>}
    {bear && <>
      <path d="M47 178q4-46 31-52h24q27 6 31 52Z" fill="#f8faf7"/>
      <path d="M69 156q21-14 42 0l7 22H62Z" fill="#eaf0ed"/>
      <circle cx="53" cy="51" r="16" fill="#f8faf7"/><circle cx="127" cy="51" r="16" fill="#f8faf7"/>
      <circle cx="53" cy="51" r="8" fill="#e9d8d7"/><circle cx="127" cy="51" r="8" fill="#e9d8d7"/>
      <circle cx="90" cy="85" r="46" fill="#f8faf7"/>
      <circle cx="72" cy="80" r="5" fill={ink}/><circle cx="108" cy="80" r="5" fill={ink}/>
      <circle cx="58" cy="98" r="7" fill="#efc0bd"/><circle cx="122" cy="98" r="7" fill="#efc0bd"/>
      <ellipse cx="90" cy="107" rx="22" ry="17" fill="#fff"/>
      <path d="M82 101q8-6 16 0l-8 8Z" fill={ink}/>
      <path d="M90 109v7m-9 0q9 9 18 0" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round"/>
    </>}
    {penguin && <>
      <path d="M47 178q4-39 28-45h30q24 6 28 45Z" fill="#30323b"/>
      <path d="M74 147q16-8 32 0l11 31H63Z" fill="#fffdf6"/>
      <path d="M48 146q-16 11-17 29l16-6m85-23q16 11 17 29l-16-6" fill="#30323b"/>
      <ellipse cx="90" cy="86" rx="47" ry="52" fill="#30323b"/>
      <path d="M89 55Q63 42 55 64q-11 31 3 51 10 16 31 23 21-7 31-23 14-20 3-51-8-22-34-9Z" fill="#fffdf6"/>
      <circle cx="73" cy="81" r="5" fill={ink}/><circle cx="107" cy="81" r="5" fill={ink}/>
      <path d="m77 98 13 13 13-13-13-4Z" fill="#e7a14f"/>
    </>}
    {cookie && <>
      <path d="M56 178q-2-22 10-34l-27 11-8-19 35-22 48 1 35 21-8 19-27-11q12 12 10 34Z" fill="#cf8f46"/>
      <path d="M46 82c0-29 18-48 46-48 15 0 25 5 33 14-7 5-6 13 2 17-7 5-6 12 2 16 4 32-13 59-38 59-28 0-45-23-45-58Z" fill="#d99a4b"/>
      <path d="M61 72q2-10 12-10m35 0q10 0 12 10" fill="none" stroke={cream} strokeWidth="4" strokeLinecap="round"/>
      <circle cx="72" cy="83" r="5" fill={ink}/><circle cx="108" cy="83" r="5" fill={ink}/>
      <circle cx="57" cy="101" r="9" fill="#ee9ca4"/><circle cx="123" cy="101" r="9" fill="#ee9ca4"/>
      <path d="M70 107q20 23 40 0-20-8-40 0Z" fill="none" stroke={cream} strokeWidth="5" strokeLinejoin="round"/>
    </>}

    {neckStyle!=="none" && <g transform={`translate(0 ${neckY})`} fill={coat}>
      {neckStyle==="classic" && <><path d="M54-11q36 16 72 0l-7 21q-29 12-58 0Z"/><path d="M110 7h12l-2 31h-13Z"/></>}
      {neckStyle==="thick" && <><path d="M51-15q39 18 78 0l-8 28q-31 14-62 0Z"/><path d="M109 12h17l-3 37h-17Z"/><path d="M58 2q32 12 64 0" stroke={cream} strokeWidth="2" fill="none" opacity=".75"/></>}
      {neckStyle==="thin" && <><path d="M55-7q35 14 70 0l-4 10q-31 9-62 0Z"/><path d="M112 1h8l-1 37h-8Z"/></>}
      {neckStyle==="bow" && <><path d="M89 2Q57-20 57 0q0 18 32 7Q121 18 123 0q0-20-34 2Z"/><circle cx="90" cy="5" r="7"/><path d="M64 4q11-3 20 1m32-1q-11-3-20 1" stroke={cream} strokeWidth="2" fill="none" opacity=".7"/></>}
      {neckStyle==="tie" && <><path d="M61-10q29 15 58 0l-13 17H74Z"/><path d="M81 7h18l-9 11Z"/><path d="m85 18 10 0 6 30-11 10-11-10Z"/></>}
      {neckStyle==="kerchief" && <><path d="M52-11q38 18 76 0L90 38Z"/><path d="M65 1q25 9 50 0" stroke={cream} strokeWidth="2.5" fill="none" opacity=".8"/></>}
      {neckStyle==="collar" && <><path d="M55-13q35 15 70 0l-7 24q-28 10-56 0Z"/><path d="M62 8q28 9 56 0" stroke={cream} strokeWidth="3" fill="none" opacity=".8"/></>}
    </g>}

    {a.hat!=="none" && <g transform={"translate(90 "+headTop+") translate(-90 -34)"}>
      {a.hat==="santa" && <><path d="M48 58Q48 8 94 12q32 2 46 43l-19-5q-37-18-73 8Z" fill={coat}/><path d="M48 56q40-22 80-2" fill="none" stroke={cream} strokeWidth="11" strokeLinecap="round"/><circle cx="140" cy="55" r="10" fill={cream}/></>}
      {a.hat==="beanie" && <><path d="M48 55q0-41 42-41t42 41Z" fill={coat}/><path d="M49 55h82" stroke={cream} strokeWidth="10" strokeLinecap="round"/><circle cx="90" cy="12" r="8" fill={cream}/></>}
      {a.hat==="earmuffs" && <><path d="M47 80q0-57 43-57t43 57" fill="none" stroke={coat} strokeWidth="8"/><rect x="39" y="72" width="15" height="25" rx="7" fill={coat}/><rect x="126" y="72" width="15" height="25" rx="7" fill={coat}/></>}
      {a.hat==="crown" && <path d="m49 55-5-26 24 10 22-23 22 23 24-10-5 26Z" fill={coat} stroke={cream} strokeWidth="3"/>}
      {a.hat==="tophat" && <><path d="M62 49 67 8h46l5 41Z" fill={coat}/><rect x="63" y="38" width="54" height="7" fill={cream}/><path d="M45 50q45 7 90 0" fill="none" stroke={coat} strokeWidth="9" strokeLinecap="round"/></>}
      {a.hat==="beret" && <><path d="M45 50q7-31 45-33 39-1 46 33Z" fill={coat}/><path d="M42 52q48 9 96 0" fill="none" stroke={coat} strokeWidth="8" strokeLinecap="round"/><path d="M87 18q3-11 9-12" fill="none" stroke={coat} strokeWidth="5" strokeLinecap="round"/></>}
      {a.hat==="hood" && <><path d="M42 79Q36 9 90 9t48 70l-13-19q-8-28-35-28T55 60Z" fill={coat}/><path d="M54 60q7-34 36-34t36 34" fill="none" stroke={cream} strokeWidth="5"/></>}
      {a.hat==="party" && <><path d="M58 53 91 6l31 47Z" fill={coat}/><path d="M53 54q37 8 74 0" fill="none" stroke={cream} strokeWidth="7" strokeLinecap="round"/><circle cx="91" cy="7" r="7" fill={cream}/></>}
      {a.hat==="wintercap" && <><path d="M48 55q0-41 42-41t42 41Z" fill={coat}/><path d="M49 55h82" stroke={cream} strokeWidth="10" strokeLinecap="round"/><circle cx="90" cy="10" r="11" fill={coat}/></>}
    </g>}
  </svg>;
}
