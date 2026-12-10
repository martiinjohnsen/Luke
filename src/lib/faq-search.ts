/**
 * Søk i ofte stilte spørsmål (10. des. 2026). Søket er tilgivende: bøyninger («deler», «delingen»), skrivefeil
 * («kalnder») og ord som betyr omtrent det samme («pris» ↔ «koster», «betale», «kjøp») gir treff. Treff i spørsmålet
 * teller mer enn treff i svaret.
 */
const STOP = new Set(["hvordan", "hvorfor", "hva", "hvor", "hvem", "når", "jeg", "kan", "man", "en", "et", "ei", "det", "den", "de", "å", "på", "i", "og",
  "til", "er", "med", "meg", "du", "deg", "som", "for", "av", "om", "min", "mitt", "mine", "din", "ditt", "dine", "seg", "så", "har", "få",
  "får", "vil", "skal", "må", "noe", "noen", "eller", "fra", "ikke", "the", "a"]);

/** Ord som hører sammen. Treffer søket ett av dem, teller de andre også. */
const GROUPS: string[][] = [
  ["del", "dele", "deling", "delt", "sende", "send", "invitere", "invitasjon", "mottaker", "lenke", "link", "share"],
  ["pris", "koste", "koster", "kost", "betale", "betaling", "kjøp", "kjøpe", "penger", "gratis", "kr", "kroner", "faktura"],
  ["slette", "slett", "fjerne", "fjern", "stoppe", "stopp", "avslutte", "angre"],
  ["redigere", "endre", "samarbeid", "samarbeidspartner", "sammen", "hjelpe", "skrive"],
  ["varsel", "varsling", "notifikasjon", "push", "beskjed", "bjelle", "påminnelse"],
  ["mørk", "lys", "tema", "farge", "utseende", "dark", "knapp"],
  ["app", "hjemskjerm", "installere", "iphone", "android", "mobil", "telefon"],
  ["luke", "dør", "dag", "åpne", "dato", "desember", "julaften"],
  ["konkurranse", "spill", "quiz", "poeng", "resultat", "vinne", "premie", "leder"],
  ["konto", "logge", "logg", "innlogging", "google", "bruker", "passord"],
  ["avatar", "profil", "navn", "figur"],
  ["hilsen", "melding", "takk", "svar"],
  ["personvern", "data", "lagre", "sikker", "privat", "opplysning"],
  ["forhåndsvise", "forhåndsvisning", "se", "test", "prøve"],
  ["epost", "mail", "søppelpost", "spam", "kampanje", "invitasjon"],
  ["kalender", "julekalender", "adventskalender"],
  ["bilde", "video", "lyd", "skrapelodd", "gavekort", "innhold", "ting"],
];
const ENDINGS = ["ene", "ane", "ens", "ets", "ing", "er", "en", "et", "es", "e", "a", "s"];

export function normalize(text: string): string {
  return text.toLowerCase().replace(/e-post/g, "epost").replace(/[^a-zæøå0-9]+/g, " ").trim();
}
/** Grunnformen (grovt): vanlige norske endelser tas bort fra ord på mer enn fire bokstaver. */
export function stem(word: string): string {
  for (const ending of ENDINGS) if (word.length - ending.length >= 4 && word.endsWith(ending)) return word.slice(0, -ending.length);
  return word;
}
export function words(text: string): string[] {
  return normalize(text).split(" ").filter((word) => word && !STOP.has(word)).map(stem);
}
/** Hvor mange tegn som må endres (høyst `limit`; mer gir limit + 1). */
export function distance(a: string, b: string, limit = 2): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, row[j]);
    }
    if (best > limit) return limit + 1;
    previous = row;
  }
  return previous[b.length];
}
const GROUP_STEMS = GROUPS.map((group) => new Set(group.map((word) => stem(normalize(word)))));

/** Hvor godt ett søkeord treffer ett ord i teksten (0 = ikke). */
function wordScore(query: string, word: string): number {
  if (query === word) return 3;
  if (query.length >= 3 && (word.startsWith(query) || (query.startsWith(word) && word.length >= 4))) return 2.2;
  const allowed = query.length >= 7 ? 2 : query.length >= 4 ? 1 : 0;
  if (allowed && distance(query, word, allowed) <= allowed) return 1.6;
  return 0;
}
/** Treff på ord som betyr omtrent det samme (fra GROUPS), også når søkeordet er stavet litt feil. */
function relatedScore(query: string, text: Set<string>): number {
  let best = 0;
  for (const group of GROUP_STEMS) {
    const member = [...group].some((word) => wordScore(query, word) >= 1.6);
    if (member && [...group].some((word) => text.has(word))) best = 1.4;
  }
  return best;
}
function fieldScore(query: string[], text: string[]): number {
  const set = new Set(text);
  let total = 0;
  for (const word of query) {
    let best = 0;
    for (const candidate of set) best = Math.max(best, wordScore(word, candidate));
    total += Math.max(best, relatedScore(word, set));
  }
  return total;
}

export type FaqItem = { question: string; answer: string; keywords?: string };
/** Spørsmålene som passer søket, best først. Tomt søk gir ingen treff. */
export function searchFaq<T extends FaqItem>(items: readonly T[], search: string, limit = Infinity): T[] {
  const query = words(search);
  if (!query.length) return literal(items, search, limit);
  const typed = normalize(search).split(" ").filter(Boolean);
  const found = items
    .map((item, index) => {
      // Står alle ordene (også småordene, som «hvorfor») i spørsmålet slik de er skrevet, kommer det først.
      const own = normalize(item.question).split(" "), exact = typed.every((word) => own.some((candidate) => candidate.startsWith(word))) ? 4 : 0;
      const score = fieldScore(query, words(item.question)) * 2 + fieldScore(query, words(item.keywords ?? "")) * 1.5 + fieldScore(query, words(item.answer)) + exact;
      return { item, index, score };
    })
    // Alle søkeordene bør treffe noe; med flere ord holder det at treffene til sammen er gode nok.
    .filter((entry) => entry.score >= Math.max(2.8, query.length * 1.6))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.item);
  // Ingen treff mens man skriver (f.eks. «hvorf»): les søket bokstavelig.
  return found.length ? found : literal(items, search, limit);
}

/**
 * Bare småord («hvor», «hva», «kan jeg»): søket leses bokstavelig mens man skriver, så «hvor» finner spørsmål med
 * «hvordan» og «hvorfor». Hvert ord må være starten på et ord i spørsmålet (eller i svaret, som teller mindre).
 */
function literal<T extends FaqItem>(items: readonly T[], search: string, limit: number): T[] {
  const typed = normalize(search).split(" ").filter(Boolean);
  if (!typed.length || typed.join("").length < 2) return [];
  const covers = (text: string) => { const list = normalize(text).split(" "); return typed.every((word) => list.some((candidate) => candidate.startsWith(word))); };
  return items
    .map((item, index) => ({ item, index, score: covers(item.question) ? 2 + (normalize(item.question).startsWith(typed.join(" ")) ? 1 : 0) + (typed.every((word) => normalize(item.question).split(" ").includes(word)) ? 1 : 0) : covers(item.answer) ? 1 : 0 }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.item);
}
