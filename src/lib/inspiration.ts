import type { IconName } from "@/components/icons";

/** Inspirasjon (10. des. 2026): ideer til lukene, ferdige eksempelkalendere og hvilke typer de bruker. */
export type IdeaCategory = "greeting" | "memory" | "experience" | "gift" | "competition" | "game";
export const ideaCategories: { id: IdeaCategory; name: string }[] = [
  { id: "greeting", name: "Hilsener" },
  { id: "memory", name: "Minner" },
  { id: "experience", name: "Opplevelser" },
  { id: "gift", name: "Gaver" },
  { id: "competition", name: "Konkurranser" },
  { id: "game", name: "Spill" },
];

export type Idea = { category: IdeaCategory; title: string; body: string; icon: IconName; uses: string };
export const ideas: Idea[] = [
  { category: "greeting", icon: "heart", title: "En liten takk", body: "Fortell om noe mottakeren gjorde i år som du fortsatt setter pris på.", uses: "Hilsen" },
  { category: "greeting", icon: "mic", title: "God morgen på lyd", body: "Spill inn en kort hilsen mottakeren kan høre med kaffen. En stemme sier mer enn tekst.", uses: "Lydhilsen" },
  { category: "greeting", icon: "message", title: "Tre ting jeg liker med deg", body: "Skriv tre små ting, gjerne helt hverdagslige. Det er de som huskes.", uses: "Hilsen" },
  { category: "greeting", icon: "video", title: "En sang som sier det", body: "Del en sang fra YouTube som minner deg om mottakeren, og fortell hvorfor du valgte den.", uses: "Video" },
  { category: "memory", icon: "image", title: "Et bilde med en historie", body: "Finn fram et bilde fra et fint øyeblikk, og skriv hvorfor akkurat dette minnet betyr noe.", uses: "Bilde" },
  { category: "memory", icon: "puzzle", title: "Puslespill av et minne", body: "Gjør et bilde fra en tur eller en fest om til et puslespill. Hvem husker hvor det er tatt?", uses: "Puslespill" },
  { category: "memory", icon: "map", title: "Der det startet", body: "Sett en nål på kartet der dere møttes første gang, eller der dere hadde en fin dag.", uses: "Kart" },
  { category: "memory", icon: "cards", title: "Memory med egne bilder", body: "Lag memory av bilder fra året som gikk. Det blir både et spill og en tur ned minnenes gate.", uses: "Memory" },
  { category: "experience", icon: "coffee", title: "Kakao og en kveldstur", body: "Inviter på en liten tur med noe varmt på termos. Det enkle er ofte det fineste.", uses: "Opplevelse" },
  { category: "experience", icon: "star", title: "En kveld helt uten planer", body: "Gi bort en kveld der dere bare gjør det mottakeren har lyst til.", uses: "Opplevelse" },
  { category: "experience", icon: "map", title: "Skattejakt", body: "Gjem en liten gave og legg ut et kart med hint. Neste luke kan avsløre neste hint.", uses: "Kart og skrapelodd" },
  { category: "experience", icon: "external", title: "Billetter i luka", body: "Legg inn en lenke til konsert, kino eller teater, og la datoen være overraskelsen.", uses: "Lenke" },
  { category: "gift", icon: "gift", title: "Et gavekort på noe godt", body: "Legg inn et gavekort du allerede har, med kode eller lenke, for eksempel til matlevering en travel dag.", uses: "Gavekort" },
  { category: "gift", icon: "scratch", title: "Skrap og vinn", body: "Skjul en liten premie under et skrapelodd: en kinotur, frokost på senga eller en ukes oppvaskfri.", uses: "Skrapelodd" },
  { category: "gift", icon: "gift", title: "Et gavekort på tid", body: "Gi bort en middag, hjelp til noe praktisk eller en hel dag der du ordner alt.", uses: "Opplevelse" },
  { category: "gift", icon: "trophy", title: "Premie til vinneren", body: "Sett opp en premie for den som har flest poeng på julaften. Det gjør hver konkurranse litt viktigere.", uses: "Premie" },
  { category: "competition", icon: "quiz", title: "Hvor godt kjenner du oss?", body: "Lag en quiz om noe dere har opplevd sammen. Interne vitser er absolutt lov.", uses: "Quiz" },
  { category: "competition", icon: "words", title: "Hvem sa det?", body: "Stokk ordene i et kjent sitat fra familien, og la alle sette dem sammen så fort de kan.", uses: "Setningsgåte" },
  { category: "competition", icon: "trophy", title: "Dagens utfordring", body: "Bygg den fineste snømannen, bak pepperkaker eller syng en julesang. Svarene sendes som bilde eller lyd, og du deler ut poengene.", uses: "Utfordring" },
  { category: "competition", icon: "fork", title: "Ribbe eller pinnekjøtt?", body: "Still et enkelt spørsmål med to svar. De som valgte det færrest valgte, vinner – det skaper diskusjon.", uses: "Enten eller" },
  { category: "competition", icon: "flag", title: "Lagkamp i familien", body: "Mottakerne deles tilfeldig i lag for dagen, og alle poengene teller for laget. Det gir heiing på tvers av bordet.", uses: "Lagkamp" },
  { category: "game", icon: "mallet", title: "Raske fingre", body: "Treff nissen, Reaksjonstid og Finn forskjellen passer en kort pause og gir poeng etter hvor fort man er.", uses: "Spill på tid" },
  { category: "game", icon: "sleigh", title: "Nissens slede", body: "Styr sleden og samle flest mulig gaver. Den som samler flest i dag, får mest.", uses: "Nissesleden" },
  { category: "game", icon: "clover", title: "Prøv lykken", body: "Snu kort, følg koppen, gjett høyere eller lavere eller kast terning. Våg mer for flere poeng, eller stikk av i tide.", uses: "Lykkespill" },
  { category: "game", icon: "connect", title: "Hjernetrim", body: "Koble gavene, Gavestabling og puslespill gir alle samme oppgave, så det er rettferdig å sammenligne tidene.", uses: "Spill på tid" },
];

/** Ferdige eksempler: noen dager fra en kalender, så man ser hvordan en hel desember kan bli. */
export type Plan = { title: string; who: string; icon: IconName; days: { day: number; text: string }[] };
export const plans: Plan[] = [
  { title: "Til kjæresten", who: "Personlig og romantisk", icon: "heart", days: [
    { day: 1, text: "En hilsen om hvorfor du gleder deg til desember sammen" },
    { day: 4, text: "Bilde fra første tur dere tok, med historien bak" },
    { day: 8, text: "Skrapelodd: frokost på senga lørdag" },
    { day: 13, text: "Quiz: Hvor godt kjenner du meg?" },
    { day: 18, text: "Kart: der vi møttes første gang" },
    { day: 24, text: "Lydhilsen og billetter til noe dere skal gjøre i januar" },
  ] },
  { title: "Til familien", who: "Konkurranser for store og små", icon: "home", days: [
    { day: 1, text: "Velkomsthilsen og premien for den som vinner" },
    { day: 3, text: "Memory med bilder fra sommerferien" },
    { day: 7, text: "Utfordring: bygg den fineste snømannen" },
    { day: 12, text: "Lagkamp i Treff nissen – poengene teller for laget" },
    { day: 19, text: "Enten eller: ribbe eller pinnekjøtt?" },
    { day: 24, text: "Resultatlista og en hilsen til alle" },
  ] },
  { title: "Til kollegaene", who: "Kort og morsomt i hverdagen", icon: "coffee", days: [
    { day: 1, text: "Hilsen og hvordan konkurransen fungerer" },
    { day: 2, text: "Velg et tall – færrest like vinner" },
    { day: 6, text: "Reaksjonstid før lunsj" },
    { day: 10, text: "Quiz om året som gikk på jobben" },
    { day: 15, text: "Del eller stjel – to og to" },
    { day: 20, text: "Gavekort til lunsj for vinneren" },
  ] },
];
