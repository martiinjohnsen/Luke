import type { quizSummary } from './quiz-progress.ts';
import type { QuizProgress } from './quiz-progress.ts';
import type { Avatar } from './avatar.ts';
export type Participant={id:string;name:string;email?:string;role?:'recipient'|'collaborator';self:boolean;joinedAt:string;openedCount:number;opened:number[];avatar?:Avatar|null;streak?:number;bestStreak?:number;openDelay?:number|null;todayDone?:boolean;answers?:QuizProgress;summary:ReturnType<typeof quizSummary>};
export type Participants={owner:boolean;available:number;todayCompetition?:boolean;participants:Participant[]};
export const participantPoints=(person:Participant)=>person.summary.points ?? person.summary.correct;
/** Equal scores share a position. Answer speed and participation never break a tie. */
export function leaderboard(people:readonly Participant[]) {
  const sorted=people.slice().sort((a,b)=>participantPoints(b)-participantPoints(a) || a.name.localeCompare(b.name,'nb') || a.id.localeCompare(b.id));
  let rank=0,last=-1;
  return sorted.map((person,index)=>{const points=participantPoints(person);if(points!==last) rank=index+1;last=points;return {person,rank};});
}

/** Utmerkelser: Morgenfugl (lavest snitt fra luka ble tilgjengelig til den ble åpnet) og Lengst quizstreak. */
export function awards(people:readonly Participant[]) {
  const timed=people.filter(person=>typeof person.openDelay==="number");
  const morningBird=timed.length ? timed.reduce((best,person)=>person.openDelay!<best.openDelay! ? person : best) : null;
  const streaker=people.reduce((best,person)=>(person.bestStreak ?? 0)>(best?.bestStreak ?? 0) ? person : best,null as Participant|null);
  return {morningBird,streak:streaker && (streaker.bestStreak ?? 0)>0 ? streaker : null};
}
export function awardsFor(person:Participant|undefined,people:readonly Participant[]) {
  if(!person) return [] as string[];
  const {morningBird,streak}=awards(people);
  return [morningBird?.id===person.id ? "Morgenfugl" : "",streak?.id===person.id ? "Lengst quizstreak" : ""].filter(Boolean);
}
/** Minutter etter at luka ble tilgjengelig, som lesbar tekst. */
export function delayText(minutes:number) {
  if(minutes<60) return `${Math.round(minutes)} min etter åpning`;
  const hours=minutes/60;
  return hours<24 ? `${hours.toFixed(1).replace(".",",")} t etter åpning` : `${Math.round(hours/24)} døgn etter åpning`;
}
