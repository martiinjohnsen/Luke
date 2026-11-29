/** Eksempeldeltakere i forhåndsvisningen (bare for eieren; vises aldri for ekte mottakere). */
export const EXAMPLE_NAMES = ["Eksempel A", "Eksempel B", "Eksempel C", "Eksempel D", "Eksempel E"];
/** Fast «tilfeldig» tall 0–1, så eksemplene ikke hopper rundt hver gang noe åpnes. */
export function exampleRandom(...parts: (string | number)[]) {
  let hash = 2166136261;
  for (const char of parts.join(":")) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507) >>> 0;
  return (hash % 10000) / 10000;
}
/** Tallene (1–5) eksemplene velger i «Velg et tall» en gitt dag. */
export function exampleNumberPicks(calendarId: string, day: number): number[] {
  return EXAMPLE_NAMES.map((name) => 1 + Math.floor(exampleRandom(calendarId, name, "number", day) * 5));
}
/** Fordelingen av tall når eksemplene og ditt eget tall er med. */
export function exampleNumberCounts(calendarId: string, day: number, mine: number | null): Record<string, number> {
  return [...(mine ? [mine] : []), ...exampleNumberPicks(calendarId, day)].reduce<Record<string, number>>((counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }), {});
}
/** Valgene (A/B) eksemplene tar i «Enten eller» en gitt dag. */
export function exampleEitherPicks(calendarId: string, day: number): ("a" | "b")[] {
  return EXAMPLE_NAMES.map((name) => exampleRandom(calendarId, name, "either", day) < 0.5 ? "a" : "b");
}
export function exampleEitherCounts(calendarId: string, day: number, mine: "a" | "b" | null): { a: number; b: number } {
  const picks = [...(mine ? [mine] : []), ...exampleEitherPicks(calendarId, day)];
  return { a: picks.filter((pick) => pick === "a").length, b: picks.filter((pick) => pick === "b").length };
}
/** Boksene (10–100) eksemplene velger i «Poengsamling» en gitt dag. De fleste går høyt. */
export function exampleCollectPicks(calendarId: string, day: number, values: number[]): number[] {
  // Flest velger blant de høyeste boksene.
  return EXAMPLE_NAMES.map((name) => values[Math.min(values.length - 1, Math.floor((1 - Math.sqrt(exampleRandom(calendarId, name, "collect", day))) * values.length))]);
}
export function exampleCollectCounts(calendarId: string, day: number, mine: number | null, values: number[]): Record<string, number> {
  return [...(mine ? [mine] : []), ...exampleCollectPicks(calendarId, day, values)].reduce<Record<string, number>>((counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }), {});
}
