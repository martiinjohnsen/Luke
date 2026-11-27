import type { quizSummary } from './quiz-progress.ts';
import type { QuizProgress } from './quiz-progress.ts';
import type { Avatar } from './avatar.ts';
export type Participant={id:string;name:string;email?:string;role?:'recipient'|'collaborator';self:boolean;joinedAt:string;openedCount:number;opened:number[];avatar?:Avatar|null;streak?:number;bestStreak?:number;answers?:QuizProgress;summary:ReturnType<typeof quizSummary>};
export type Participants={owner:boolean;available:number;participants:Participant[]};
export const participantPoints=(person:Participant)=>person.summary.points ?? person.summary.correct;
/** Equal scores share a position. Answer speed and participation never break a tie. */
export function leaderboard(people:readonly Participant[]) {
  const sorted=people.slice().sort((a,b)=>participantPoints(b)-participantPoints(a) || a.name.localeCompare(b.name,'nb') || a.id.localeCompare(b.id));
  let rank=0,last=-1;
  return sorted.map((person,index)=>{const points=participantPoints(person);if(points!==last) rank=index+1;last=points;return {person,rank};});
}
