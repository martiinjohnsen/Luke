import type { quizSummary } from './quiz-progress.ts';
import type { QuizProgress } from './quiz-progress.ts';
import type { Avatar } from './avatar.ts';
import type { EntryBlock } from './model.ts';
/** Innsending i tall/utfordring/memory/puslespill. value finnes bare for eieren og en selv. */
export type ParticipantEntry={day:number;block:EntryBlock;points:number;seconds?:number|null;rank?:number|null;value?:{number?:number;text?:string;image?:string|null;audio?:string|null}};
/** Poeng per konkurranse (blokk-ID) og dag, regnet ut på tjeneren. */
export type ParticipantScore={day:number;block:string;points:number;done:boolean;failed?:boolean;seconds?:number|null;provisional?:boolean};
export type Participant={id:string;name:string;email?:string;role?:'recipient'|'collaborator';self:boolean;joinedAt:string;openedCount:number;opened:number[];avatar?:Avatar|null;streak?:number;bestStreak?:number;openDelay?:number|null;todayDone?:boolean;answers?:QuizProgress;entries?:ParticipantEntry[];scores?:ParticipantScore[];summary:ReturnType<typeof quizSummary>};
export type Participants={owner:boolean;available:number;todayCompetition?:boolean;participants:Participant[]};
export const participantPoints=(person:Participant)=>person.summary.points ?? person.summary.correct;
/** Equal scores share a position. Answer speed and participation never break a tie. */
export function leaderboard(people:readonly Participant[]) {
  const sorted=people.slice().sort((a,b)=>participantPoints(b)-participantPoints(a) || a.name.localeCompare(b.name,'nb') || a.id.localeCompare(b.id));
  let rank=0,last=-1;
  return sorted.map((person,index)=>{const points=participantPoints(person);if(points!==last) rank=index+1;last=points;return {person,rank};});
}

/** Stabil «tilfeldig» vinner når ingen har kvalifisert seg ennå. */
function pick(people:readonly Participant[],salt:string) {
  if(!people.length) return [] as Participant[];
  let hash=2166136261;
  for(const char of salt+people.map(person=>person.id).join("|")) hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
  return [people[hash%people.length]];
}
/** Utmerkelser: Morgenfugl (lavest snitt fra luka ble tilgjengelig til den ble åpnet) og Lengst quizstreak.
 *  Likt resultat gir utmerkelsen til alle som deler det. Har ingen kvalifisert seg, går den til en tilfeldig deltaker. */
export function awards(people:readonly Participant[],salt="luke") {
  const timed=people.filter(person=>typeof person.openDelay==="number");
  const bestDelay=timed.length ? Math.min(...timed.map(person=>person.openDelay!)) : null;
  const morningBird=bestDelay===null ? pick(people,salt+":morgen") : timed.filter(person=>person.openDelay===bestDelay);
  const bestStreak=Math.max(0,...people.map(person=>person.bestStreak ?? 0));
  const streak=bestStreak>0 ? people.filter(person=>(person.bestStreak ?? 0)===bestStreak) : pick(people,salt+":streak");
  return {morningBird,streak,bestStreak};
}
export function awardsFor(person:Participant|undefined,people:readonly Participant[],salt="luke") {
  if(!person) return [] as string[];
  const {morningBird,streak}=awards(people,salt);
  return [morningBird.some(p=>p.id===person.id) ? "Morgenfugl" : "",streak.some(p=>p.id===person.id) ? "Lengst quizstreak" : ""].filter(Boolean);
}
/** Minutter etter at luka ble tilgjengelig, som lesbar tekst. */
export function delayText(minutes:number) {
  if(minutes<60) return `${Math.round(minutes)} min etter åpning`;
  const hours=minutes/60;
  return hours<24 ? `${hours.toFixed(1).replace(".",",")} t etter åpning` : `${Math.round(hours/24)} døgn etter åpning`;
}
