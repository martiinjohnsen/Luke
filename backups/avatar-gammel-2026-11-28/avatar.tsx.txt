import { useId } from "react";
import { defaultAvatar, type Avatar } from "@/lib/avatar";

const colors = { berry:"#bd5961", forest:"#368064", plum:"#836ca2", navy:"#4e6a91", cocoa:"#956e56", gold:"#d29a4e", black:"#35343d", ice:"#718a9e", rose:"#b77f99", champagne:"#c2a46e", terracotta:"#b76e4e", silver:"#8d969e" };
const cream = "#fffaf0", ink = "#352f38", skin = "#f4c49c";

export function AvatarFigure({value,seed="luke",className="",title,inset=false}:{value?:Avatar|null;seed?:string;className?:string;title?:string;inset?:boolean}) {
  const a=value??defaultAvatar(seed), neckColor=colors[a.color], hatColor=colors[a.color];
  const biteMaskId=useId();
  const santa=a.character==="santa", santaWoman=a.character==="mrs_claus", snow=a.character==="snowman", deer=a.character==="reindeer", elf=a.character==="elf", elfWoman=a.character==="elf_woman", cookie=a.character==="gingerbread", bear=a.character==="polar_bear", penguin=a.character==="penguin";
  const headTop=(elf||elfWoman)?47:deer?39:bear?39:santa?34:39;
  const hatScale=deer?.82:(elf||elfWoman)?.82:cookie?.94:bear?.91:penguin?.9:santaWoman?.96:1;
  const neckY=snow?125:deer?143:(elf||elfWoman)?132:cookie?130:bear?132:penguin?136:santaWoman?132:santa?137:139;
  const neckScale=snow?.88:deer?1.07:(elf||elfWoman)?.76:cookie?1.04:bear?.91:penguin?.91:santaWoman?.92:santa?1.2:1;
  const neckStyle=({berry:"classic",forest:"thick",plum:"classic",thin:"classic",gold:"bow",ice:"tie",collar:"thick"} as Record<string,string>)[a.scarf]??a.scarf;
  const hatStyle=a.hat==="wintercap"?"beanie":a.hat;
  const fittedHatScale=hatScale;
  return <svg className={"avatar-figure "+className} viewBox={inset?"-10 -10 200 200":"0 0 180 180"} role={title?"img":undefined} aria-label={title} aria-hidden={title?undefined:true} xmlns="http://www.w3.org/2000/svg">
    {santa && <>
      <path d="M32 178q3-42 33-51h50q30 9 33 51Z" fill="#b64f57"/>
      <path d="M90 132v46" stroke={cream} strokeWidth="9"/><path d="M40 169h100" stroke={cream} strokeWidth="5"/>
      {neckStyle==="tie" && <g transform="translate(90 137) scale(1.2) translate(-90 0)" fill={neckColor}>
        <path d="M64-7q26 10 52 0l-7 10H71Z"/><path d="M82 3h16l-8 11Z"/><path d="m85 14h10l5 22-10 8-10-8Z"/>
      </g>}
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
    {santaWoman && <>
      <path d="M43 178q3-37 28-49h38q25 12 28 49Z" fill="#b64f57"/>
      <path d="M90 142v36M52 171h76" stroke={cream} strokeWidth="5"/>
      <path d="M49 80q-3-47 41-48 44 1 41 48l-4 47-12 2 4-38H61l4 38-12-2Z" fill="#f5f2e9"/>
      <ellipse cx="90" cy="83" rx="43" ry="48" fill={skin}/>
      <path d="M47 80q-3-42 43-47 46 5 43 47-13-21-24-23-16 13-39 8-15 0-23 15Z" fill="#f8f5ed"/>
      <path d="M49 65Q43 91 50 122q3 10 16 12l-4-16q-5-23-2-38 2-10 10-18Zm82 0q6 26-1 57-3 10-16 12l4-16q5-23 2-38-2-10-10-18Z" fill="#f8f5ed"/>
      <path d="M64 76q10-6 19 0m14 0q9-6 19 0" fill="none" stroke="#eee8dc" strokeWidth="4" strokeLinecap="round"/>
      <ellipse cx="73" cy="82" rx="5.3" ry="6.5" fill="white"/><ellipse cx="107" cy="82" rx="5.3" ry="6.5" fill="white"/>
      <circle cx="74" cy="83" r="3" fill={ink}/><circle cx="106" cy="83" r="3" fill={ink}/>
      <circle cx="65" cy="99" r="6" fill="#e99fa3"/><circle cx="115" cy="99" r="6" fill="#e99fa3"/>
      <circle cx="90" cy="96" r="4" fill="#d79383"/>
      <path d="M77 110q13 11 26 0" fill="none" stroke="#a66c68" strokeWidth="3" strokeLinecap="round"/>
    </>}
    {snow && <>
      <path d="M47 178q4-52 28-59h30q24 7 28 59Z" fill="#f4f9f7"/>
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
    {(elf||elfWoman) && <>
      <path d="M48 178q3-43 27-54h30q24 11 27 54Z" fill="#348263"/>
      {elfWoman && <path d="M50 91q-8-53 40-55 48 2 40 55l4 56-25-7-19-9-19 9-25 7Z" fill="#805041"/>}
      <path d="m65 137 25 21 25-21-7-8-18 14-18-14Z" fill="#b94950"/><path d="M90 153v25" stroke={cream} strokeWidth="4"/>
      <path d="M56 83 25 67l12 36 20-6m67-14 31-16-12 36-20-6" fill={skin}/>
      <ellipse cx="90" cy="87" rx="40" ry="46" fill={skin}/>
      <path d="M51 70q5-36 39-36t39 36q-19-16-39-9-20-7-39 9Z" fill={elfWoman?"#805041":"#754a3f"}/>
      {elfWoman && <><path d="M50 67q-4 31 5 59l9 13-5-55Zm80 0q4 31-5 59l-9 13 5-55Z" fill="#805041"/><path d="M67 50q22 15 45 0" fill="none" stroke="#805041" strokeWidth="9" strokeLinecap="round"/></>}
      <ellipse cx="73" cy="83" rx="5" ry="6" fill="white"/><ellipse cx="107" cy="83" rx="5" ry="6" fill="white"/>
      <circle cx="74" cy="84" r="3" fill={ink}/><circle cx="106" cy="84" r="3" fill={ink}/>
      <circle cx={elfWoman?70:61} cy="99" r={elfWoman?6:7} fill="#e99e9f"/><circle cx={elfWoman?110:119} cy="99" r={elfWoman?6:7} fill="#e99e9f"/>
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
      <path d="M67 136Q42 138 28 167l22-6q8-17 23-17Zm46 0q25 2 39 31l-22-6q-8-17-23-17Z" fill="#30323b"/>
      <ellipse cx="90" cy="86" rx="47" ry="52" fill="#30323b"/>
      <path d="M89 55Q63 42 55 64q-11 31 3 51 10 16 31 23 21-7 31-23 14-20 3-51-8-22-34-9Z" fill="#fffdf6"/>
      <circle cx="73" cy="81" r="5" fill={ink}/><circle cx="107" cy="81" r="5" fill={ink}/>
      <path d="m77 98 13 13 13-13-13-4Z" fill="#e7a14f"/>
    </>}
    {cookie && <>
      <path d="M47 178q4-43 28-49h30q24 6 28 49Z" fill="#d99a4b"/>
      <path d="M70 137 25 155l7 19 47-19Zm40 0 45 18-7 19-47-19Z" fill="#d99a4b"/>
      <defs><mask id={biteMaskId} maskUnits="userSpaceOnUse"><rect width="180" height="180" fill="white"/><circle cx="136" cy="70" r="11" fill="black"/></mask></defs>
      <circle cx="90" cy="86" r="47" fill="#d99a4b" mask={`url(#${biteMaskId})`}/>
      <path d="M61 72q2-10 12-10m35 0q10 0 12 10" fill="none" stroke={cream} strokeWidth="4" strokeLinecap="round"/>
      <circle cx="72" cy="83" r="5" fill={ink}/><circle cx="108" cy="83" r="5" fill={ink}/>
      <circle cx="57" cy="101" r="9" fill="#ee9ca4"/><circle cx="123" cy="101" r="9" fill="#ee9ca4"/>
      <path d="M70 107q20 23 40 0-20-8-40 0Z" fill="none" stroke={cream} strokeWidth="5" strokeLinejoin="round"/>
      <circle cx="90" cy="158" r="3.7" fill={cream}/><circle cx="90" cy="174" r="3.7" fill={cream}/>
    </>}

    {neckStyle!=="none" && !(santa&&neckStyle==="tie") && <g transform={`translate(90 ${neckY}) scale(${santa&&["classic","thick"].includes(neckStyle)?1:neckScale}) translate(-90 0)`} fill={neckColor}>
      {neckStyle==="classic" && (santa?<><path d="M44-9q46 17 92 0l-6 17q-40 13-80 0Z"/><path d="M116 7h14l-3 28h-14Z"/></>:<><path d="M58-9q32 13 64 0l-5 16q-27 10-54 0Z"/><path d="M108 5h11l-2 24h-11Z"/></>)}
      {neckStyle==="thick" && <>
        <path d={santa?"M43-12q47 18 94 0l-5 20q-6 9-15 5-8 9-17 3-9 7-18 1-9 5-18-1-10 4-16-5Z":"M55-12q35 15 70 0l-4 19q-4 9-11 5-5 8-12 3-7 7-14 1-7 6-14 0-7 4-12-4Z"}/>
        <path d={santa?"M114 12h17l-3 27h-17Z":"M106 11h16l-2 26h-16Z"}/>
        <path d="M104 37v5m5-5v5m6-5v5m5-5v5" fill="none" stroke={neckColor} strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M63 0q27 10 54 0m-45 7 3 2m11 1 3 2m11-2 3 2m10-4 2 1" stroke={cream} strokeWidth="2" strokeLinecap="round" fill="none" opacity=".72"/>
      </>}
      {neckStyle==="thin" && <><path d="M62-6q28 10 56 0l-3 8q-25 7-50 0Z"/><path d="M109 1h7l-1 24h-7Z"/></>}
      {neckStyle==="bow" && <><path d="M89 1Q62-13 63 2q0 13 26 6 26 7 27-6 1-15-27-1Z"/><circle cx="90" cy="5" r="6"/><path d="M68 4q9-2 15 1m29-1q-9-2-15 1" stroke={cream} strokeWidth="1.7" fill="none" opacity=".65"/></>}
      {neckStyle==="tie" && <><path d="M64-7q26 10 52 0l-7 10H71Z"/><path d="M82 3h16l-8 11Z"/><path d="m85 14h10l5 22-10 8-10-8Z"/></>}
      {neckStyle==="kerchief" && <><path d={santa?"M52-5q38 15 76 0L90 28Z":cookie?"M60-3q30 11 60 0L90 27Z":"M59-8q31 12 62 0L90 27Z"}/><path d={santa?"M61 4q29 9 58 0":cookie?"M67 4q23 7 46 0":"M66 1q24 8 48 0"} stroke={cream} strokeWidth="2.2" fill="none" opacity=".8"/></>}
    </g>}

    {(elf||elfWoman) && ["classic","thick"].includes(neckStyle) && <path d="M103 130h11l-2 33h-11Z" fill={neckColor}/>}

    {hatStyle!=="none" && <g transform={`translate(90 ${headTop}) scale(${hatStyle==="earmuffs"?1:fittedHatScale}) translate(-90 -34)`}>
      {hatStyle==="santa" && <><path d="M43 54Q44 10 91 11q34 0 50 40l-19-4q-37-15-79 7Z" fill={hatColor}/><path d="M43 54q42-19 84-2" fill="none" stroke={cream} strokeWidth="11" strokeLinecap="round"/><circle cx="141" cy="53" r="10" fill={cream}/></>}
      {hatStyle==="beanie" && <><path d="M43 56q0-43 47-43t47 43Z" fill={hatColor}/><path d="M44 55h92" stroke={cream} strokeWidth="10" strokeLinecap="round"/></>}
      {hatStyle==="earmuffs" && <><path d="M45 78q0-55 45-55t45 55" fill="none" stroke={hatColor} strokeWidth="7"/><rect x="38" y="70" width="15" height="25" rx="7" fill={hatColor}/><rect x="127" y="70" width="15" height="25" rx="7" fill={hatColor}/></>}
      {hatStyle==="crown" && <path d="m42 56-4-27 28 10 24-23 24 23 28-10-4 27Z" fill={hatColor} stroke={cream} strokeWidth="3"/>}
      {hatStyle==="tophat" && <><path d="M43 51 55 6h70l12 45Z" fill={hatColor}/><path d="M46 43h88" stroke={cream} strokeWidth="8"/><path d="M33 52q57 7 114 0" fill="none" stroke={hatColor} strokeWidth="10" strokeLinecap="round"/></>}
      {hatStyle==="beret" && <><path d="M42 56Q46 20 85 16q44-5 53 40Z" fill={hatColor}/><rect x="40" y="50" width="100" height="10" rx="5" fill={hatColor}/><path d="M88 18q2-10 8-13" fill="none" stroke={hatColor} strokeWidth="5" strokeLinecap="round"/></>}
      {hatStyle==="hood" && <><path d="M41 82Q35 9 90 9t49 73l-13-19q-8-31-36-31T54 63Z" fill={hatColor}/><path d="M53 62q8-36 37-36t37 36" fill="none" stroke={cream} strokeWidth="5"/></>}
      {hatStyle==="party" && <><path d="M35 58 90 4l55 54Z" fill={hatColor}/><path d="M35 57q55 9 110 0" fill="none" stroke={cream} strokeWidth="8" strokeLinecap="round"/><circle cx="90" cy="5" r="7" fill={cream}/></>}
    </g>}
  </svg>;
}
