import type { AdventCalendar, AppData } from "./model.ts";
import {doorPayloads,mapDoorPayloads,MEMORY_SYMBOLS} from "./model.ts";
import { mediaBelongsTo } from "./media-reference.ts";
export function needsMediaMigration(calendar: AdventCalendar): boolean {
  return calendar.access !== "received" && calendar.doors.some(door =>
    doorPayloads(door).some(payload=>[payload.image,payload.audio,payload.scratch?.image,...(payload.questions ?? []).flatMap(question=>[question.explanationImage,question.explanationAudio]),...(payload.memory?.cards ?? []).filter(card=>!card.startsWith("sym:")),payload.puzzle?.image].some(value => !!value && !mediaBelongsTo(value,calendar.id,door.day,"door"))));
}
/** Create the calendar before uploading its attachments, without sending large inline files. */
export function stageNewMedia(data:AppData,versions:Record<string,number>,ids:Set<string>) {
  const pending=new Set<string>();
  return {pending,data:{...data,calendars:data.calendars.map(calendar=>{
    if(!ids.has(calendar.id) || versions[calendar.id] || !needsMediaMigration(calendar)) return calendar;
    pending.add(calendar.id);
    return {...calendar,doors:calendar.doors.map(door=>mapDoorPayloads(door,payload=>({...payload,...(payload.image ? {image:""} : {}),...(payload.audio ? {audio:""} : {}),...(payload.scratch?.image ? {scratch:{...payload.scratch,image:""}} : {}),...(payload.memory ? {memory:{...payload.memory,cards:payload.memory.cards.map((card,index)=>card.startsWith("sym:") ? card : `sym:${MEMORY_SYMBOLS[index % MEMORY_SYMBOLS.length]}`)}} : {}),...(payload.puzzle?.image ? {puzzle:{...payload.puzzle,image:""}} : {}),...(payload.questions ? {questions:payload.questions.map(question=>question.explanationImage || question.explanationAudio ? {...question,...(question.explanationImage ? {explanationImage:""} : {}),...(question.explanationAudio ? {explanationAudio:""} : {})} : question)} : {})})))};
  })}};
}
export function restoreStagedMedia(server:AppData,current:AppData,pending:Set<string>):AppData {
  return {...server,calendars:server.calendars.map(calendar=>pending.has(calendar.id)
    ? current.calendars.find(local=>local.id===calendar.id) ?? calendar : calendar)};
}
