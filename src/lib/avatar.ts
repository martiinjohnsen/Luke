export const avatarChoices = {
  character: ["santa", "snowman", "reindeer", "elf", "gingerbread", "polar_bear", "penguin"],
  sweater: ["knit", "stripes", "stars", "cardigan", "hearts", "snowflakes"],
  color: ["berry", "forest", "plum", "navy", "cocoa", "gold"],
  scarf: ["none", "berry", "forest", "plum", "gold", "ice"],
  glasses: ["none", "round", "square", "star"],
  hat: ["none", "santa", "beanie", "earmuffs", "crown", "tophat"],
} as const;
export type Avatar = { [K in keyof typeof avatarChoices]: (typeof avatarChoices)[K][number] };
export const avatarLabels: Record<keyof Avatar, Record<string,string>> = {
  character: {santa:"Julenisse",snowman:"Snømann",reindeer:"Reinsdyr",elf:"Alv",gingerbread:"Pepperkakemann",polar_bear:"Isbjørn",penguin:"Pingvin"},
  sweater: {knit:"Strikk",stripes:"Striper",stars:"Stjerner",cardigan:"Kardigan",hearts:"Hjerter",snowflakes:"Snøfnugg"},
  color: {berry:"Vinterbær",forest:"Granskog",plum:"Advent",navy:"Midnatt",cocoa:"Kakao",gold:"Honning"},
  scarf: {none:"Uten skjerf",berry:"Rødt",forest:"Grønt",plum:"Lilla",gold:"Gull",ice:"Isblått"},
  glasses: {none:"Uten briller",round:"Runde",square:"Kantete",star:"Spisse"},
  hat: {none:"Uten lue",santa:"Nisselue",beanie:"Vinterlue",earmuffs:"Ørevarmere",crown:"Julekrone",tophat:"Flosshatt"},
};
export function isAvatar(value:unknown):value is Avatar {
  if(!value || typeof value!=="object" || Array.isArray(value)) return false;
  const fields=Object.keys(avatarChoices) as (keyof Avatar)[];
  const record=value as Record<string,unknown>;
  return Object.keys(record).length===fields.length && fields.every(key=>(avatarChoices[key] as readonly unknown[]).includes(record[key]));
}
export function defaultAvatar(seed:string):Avatar {
  let hash=2166136261;
  for(const char of seed) hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
  const pick=<K extends keyof Avatar>(key:K):Avatar[K]=>{
    hash=Math.imul(hash^ (hash>>>13),16777619)>>>0;
    return avatarChoices[key][hash%avatarChoices[key].length] as Avatar[K];
  };
  return {character:pick("character"),sweater:pick("sweater"),color:pick("color"),scarf:pick("scarf"),glasses:pick("glasses"),hat:pick("hat")};
}
