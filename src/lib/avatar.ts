export const avatarChoices = {
  character: ["santa", "mrs_claus", "santa_kid", "santa_girl", "elf", "elf_woman", "angel", "angel_girl", "reindeer", "fox", "polar_bear", "penguin", "snowman", "gingerbread"],
  sweater: ["knit", "stripes", "stars", "cardigan", "hearts", "snowflakes"],
  color: ["wine", "berry", "terracotta", "peach", "cocoa", "gold", "champagne", "sage", "forest", "pine", "teal", "ice", "sky", "navy", "lavender", "plum", "rose", "silver", "black"],
  scarf: ["none", "berry", "forest", "plum", "gold", "ice", "classic", "thick", "thin", "bow", "tie", "kerchief", "collar", "bell", "lights", "medal"],
  glasses: ["none", "round", "square", "star"],
  hat: ["none", "santa", "beanie", "earmuffs", "crown", "tophat", "beret", "hood", "party", "wintercap", "starband", "treehat", "halo"],
} as const;
export type AvatarColor = (typeof avatarChoices.color)[number];
export type Avatar = { [K in keyof typeof avatarChoices]: (typeof avatarChoices)[K][number] } & {hatColor?:AvatarColor};
export const avatarLabels: Record<keyof typeof avatarChoices, Record<string,string>> = {
  character: {santa:"Julenisse",mrs_claus:"Nissemor",snowman:"Snømann",reindeer:"Reinsdyr",elf:"Alv",elf_woman:"Alvekvinne",gingerbread:"Pepperkakemann",polar_bear:"Isbjørn",penguin:"Pingvin",fox:"Rev",angel:"Englegutt",angel_girl:"Englejente",santa_kid:"Nissegutt",santa_girl:"Nissejente"},
  sweater: {knit:"Strikk",stripes:"Striper",stars:"Stjerner",cardigan:"Kardigan",hearts:"Hjerter",snowflakes:"Snøfnugg"},
  color: {berry:"Vinterbær",forest:"Granskog",plum:"Advent",navy:"Stjernenatt",cocoa:"Kakao",gold:"Honning",black:"Svart",ice:"Isblå",rose:"Vinterrosa",champagne:"Champagne",terracotta:"Terrakotta",silver:"Sølv",wine:"Gløgg",peach:"Fersken",sage:"Salvie",pine:"Furu",teal:"Nordlys",sky:"Himmelblå",lavender:"Lavendel"},
  scarf: {none:"Uten halsplagg",berry:"Klassisk skjerf",forest:"Tykt skjerf",plum:"Tynt skjerf",gold:"Sløyfe",ice:"Slips",classic:"Klassisk skjerf",thick:"Tykt skjerf",thin:"Tynt skjerf",bow:"Sløyfe",tie:"Slips",kerchief:"Halsduk",collar:"Høy krage",bell:"Bjelle i bånd",lights:"Julelyslenke",medal:"Medalje"},
  glasses: {none:"Uten briller",round:"Runde",square:"Kantete",star:"Spisse"},
  hat: {none:"Uten hodeplagg",santa:"Nisselue",beanie:"Vinterlue",earmuffs:"Ørevarmere",crown:"Julekrone",tophat:"Flosshatt",beret:"Beret",hood:"Vinterhette",party:"Festhatt",wintercap:"Lue med stor dusk",starband:"Stjernebøyle",treehat:"Juletrelue",halo:"Glorie"},
};
export function isAvatar(value:unknown):value is Avatar {
  if(!value || typeof value!=="object" || Array.isArray(value)) return false;
  const fields=Object.keys(avatarChoices) as (keyof typeof avatarChoices)[];
  const record=value as Record<string,unknown>;
  const keys=Object.keys(record);
  return (keys.length===fields.length || (keys.length===fields.length+1 && keys.includes("hatColor")))
    && fields.every(key=>(avatarChoices[key] as readonly unknown[]).includes(record[key]))
    && (record.hatColor===undefined || (avatarChoices.color as readonly unknown[]).includes(record.hatColor));
}
export function defaultAvatar(seed:string):Avatar {
  let hash=2166136261;
  for(const char of seed) hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
  // Fast, opprinnelig rekkefølge her, slik at standardavatarer som allerede er vist ikke endrer seg
  // når rekkefølgen eller antallet valg i redigeringen endres.
  const draw=<T,>(list:readonly T[])=>{hash=Math.imul(hash^(hash>>>13),16777619)>>>0;return list[hash%list.length];};
  const character=draw(["santa","mrs_claus","santa_kid","santa_girl","snowman","reindeer","elf","elf_woman","gingerbread","polar_bear","penguin","fox","angel","angel_girl"] as const);
  const color=draw(["berry","forest","plum","navy","cocoa","gold","black","ice","rose","champagne","terracotta","silver"] as const);
  // Nye kontoer får tilfeldig figur, farge, hodeplagg og halsplagg (bare valg som vises i redigeringen).
  const hats=["none","santa","beanie","wintercap","earmuffs","crown","tophat","beret","hood","party","starband","treehat","halo"] as const;
  const necks=["none","classic","thick","bow","tie","kerchief","bell","lights","medal"] as const;
  const next=(length:number)=>{hash=Math.imul(hash^(hash>>>13),16777619)>>>0;return hash%length;};
  const hat=hats[next(hats.length)];
  let scarf:Avatar["scarf"]=necks[next(necks.length)];
  if(hat==="none" && scarf==="none") scarf="classic";
  return {character,sweater:"knit",color,hatColor:color,scarf,glasses:"none",hat};
}
