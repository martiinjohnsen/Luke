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
/** Utmerkelser: Morgenfugl (lavest snitt fra luka ble tilgjengelig til den ble åpnet), Lengst quizstreak,
 *  Lynrask (raskeste oppgave) og Skarpest (flest riktige quizsvar, likt avgjøres av kortest snittid).
 *  Skilpadden (tregeste oppgave), Dummest (færrest riktige quizsvar) og Taper (færrest poeng).
 *  Lynrask, Skarpest og de tre siste deles bare ut når noen har kvalifisert seg.
 *  Likt resultat avgjøres av snittiden (raskest får de gode, tregest de dårlige); er også den lik, deler de utmerkelsen. Har ingen kvalifisert seg, går den til en tilfeldig deltaker. */
export function awards(people:readonly Participant[],salt="luke") {
  const timed=people.filter(person=>typeof person.openDelay==="number");
  const bestDelay=timed.length ? Math.min(...timed.map(person=>person.openDelay!)) : null;
  const morningBird=bestDelay===null ? pick(people,salt+":morgen") : timed.filter(person=>person.openDelay===bestDelay);
  const bestStreak=Math.max(0,...people.map(person=>person.bestStreak ?? 0));

  // Lynrask: raskeste fullførte oppgave på tid av alle (tidsquiz, setningsgåte, memory, puslespill).
  const fastestOf=(person:Participant)=>Math.min(Infinity,...(person.scores ?? []).filter(score=>score.done && !score.failed && typeof score.seconds==="number" && score.seconds>0).map(score=>Number(score.seconds)));
  const bestTime=Math.min(Infinity,...people.map(fastestOf));
  const fastest=Number.isFinite(bestTime) ? people.filter(person=>fastestOf(person)===bestTime) : [];
  // Skarpest: flest riktige quizsvar. Ved likt antall vinner den som i snitt brukte kortest tid på oppgavene sine.
  const bestCorrect=Math.max(0,...people.map(person=>person.summary.correct ?? 0));
  const averageOf=(person:Participant)=>{const times=(person.scores ?? []).filter(score=>score.done && !score.failed && typeof score.seconds==="number" && score.seconds>0).map(score=>Number(score.seconds));return times.length ? times.reduce((sum,value)=>sum+value,0)/times.length : Infinity;};
  // Likt resultat avgjøres av snittiden på oppgavene: raskest får de gode utmerkelsene, tregest de dårlige.
  const byTime=(list:Participant[],slow=false)=>{if(list.length<2) return list;const times=list.map(averageOf);const target=slow ? Math.max(...times) : Math.min(...times);return list.filter((_,index)=>times[index]===target);};
  const streak=bestStreak>0 ? byTime(people.filter(person=>(person.bestStreak ?? 0)===bestStreak)) : pick(people,salt+":streak");
  const tied=bestCorrect>0 ? people.filter(person=>(person.summary.correct ?? 0)===bestCorrect) : [];
  const sharpest=byTime(tied);
  // Skilpadden: tregeste fullførte oppgave på tid (bare når noen har vært raskere).
  const slowestOf=(person:Participant)=>Math.max(-Infinity,...(person.scores ?? []).filter(score=>score.done && !score.failed && typeof score.seconds==="number" && score.seconds>0).map(score=>Number(score.seconds)));
  const worstTime=Math.max(-Infinity,...people.map(slowestOf));
  const slowest=Number.isFinite(worstTime) && worstTime!==bestTime ? people.filter(person=>slowestOf(person)===worstTime) : [];
  // Dummest: færrest riktige quizsvar. Taper: færrest poeng. Bare når ikke alle står likt.
  const corrects=people.map(person=>person.summary.correct ?? 0);
  const leastCorrect=Math.min(...corrects);
  const dumbest=people.length>1 && Math.max(...corrects)>leastCorrect ? byTime(people.filter(person=>(person.summary.correct ?? 0)===leastCorrect),true) : [];
  const points=people.map(participantPoints);
  const leastPoints=Math.min(...points);
  const loser=people.length>1 && Math.max(...points)>leastPoints ? byTime(people.filter(person=>participantPoints(person)===leastPoints),true) : [];
  return {morningBird,streak,bestStreak,fastest,bestTime:Number.isFinite(bestTime) ? bestTime : null,sharpest,bestCorrect,
    slowest,worstTime:Number.isFinite(worstTime) ? worstTime : null,dumbest,leastCorrect,loser,leastPoints};
}
export function awardsFor(person:Participant|undefined,people:readonly Participant[],salt="luke") {
  if(!person) return [] as string[];
  const {morningBird,streak,fastest,sharpest,slowest,dumbest,loser}=awards(people,salt);
  const has=(list:Participant[])=>list.some(p=>p.id===person.id);
  return [has(morningBird) ? "Morgenfugl" : "",has(streak) ? "Lengst quizstreak" : "",has(fastest) ? "Lynrask" : "",has(sharpest) ? "Skarpest" : "",
    has(slowest) ? "Skilpadden" : "",has(dumbest) ? "Dummest" : "",has(loser) ? "Taper" : ""].filter(Boolean);
}
/** Morgenfugl: snittet (minutter etter 00:00 åpningsdagen) som klokkeslett, f.eks. «kl. 07.32». */
export function openClockText(minutes:number) {
  if(minutes>=24*60) return delayText(minutes);
  const total=Math.max(0,Math.round(minutes));
  return `kl. ${String(Math.floor(total/60)).padStart(2,"0")}.${String(total%60).padStart(2,"0")}`;
}
/** Minutter etter at luka ble tilgjengelig, som lesbar tekst. */
export function delayText(minutes:number) {
  if(minutes<60) return `${Math.round(minutes)} min etter åpning`;
  const hours=minutes/60;
  return hours<24 ? `${hours.toFixed(1).replace(".",",")} t etter åpning` : `${Math.round(hours/24)} døgn etter åpning`;
}
/** Poeng en person fikk på én dag (sum av ferdige konkurranser den dagen). */
export function dayPoints(person:Participant,day:number) {
  return (person.scores ?? []).filter(score=>score.day===day && score.done).reduce((sum,score)=>sum+score.points,0);
}
/** Dagens endring: poeng i dag og hvor mange plasser personen har klatret (positiv) eller falt (negativ) i dag. */
export function dailyTrends(people:readonly Participant[],day:number) {
  const now=new Map(leaderboard(people).map(({person,rank})=>[person.id,rank]));
  const yesterday=people.map(person=>({...person,summary:{...person.summary,points:participantPoints(person)-dayPoints(person,day)}}));
  const before=new Map(leaderboard(yesterday).map(({person,rank})=>[person.id,rank]));
  return new Map(people.map(person=>[person.id,{today:day>0 ? dayPoints(person,day) : 0,climb:day>0 ? (before.get(person.id) ?? 0)-(now.get(person.id) ?? 0) : 0}]));
}
