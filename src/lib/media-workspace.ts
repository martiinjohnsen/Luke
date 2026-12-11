import type { AdventCalendar, AppData, AuthorNote, Door } from "./model.ts";
import {doorPayloads,mapDoorPayloads,MEMORY_SYMBOLS} from "./model.ts";
import { mediaBelongsTo } from "./media-reference.ts";
export function needsMediaMigration(calendar: AdventCalendar): boolean {
  return calendar.access !== "received" && calendar.doors.some(door =>
    doorPayloads(door).some(payload=>[payload.image,payload.audio,payload.scratch?.image,...(payload.questions ?? []).flatMap(question=>[question.explanationImage,question.explanationAudio]),...(payload.memory?.cards ?? []).filter(card=>!card.startsWith("sym:")),payload.puzzle?.image,payload.reaction && !payload.reaction.target.startsWith("sym:") ? payload.reaction.target : "",...entryNotes(payload).flatMap(note=>[note.explanationImage,note.explanationAudio])].some(value => !!value && !mediaBelongsTo(value,calendar.id,door.day,"door"))));
}
/** Create the calendar before uploading its attachments, without sending large inline files. */
export function stageNewMedia(data:AppData,versions:Record<string,number>,ids:Set<string>) {
  const pending=new Set<string>();
  return {pending,data:{...data,calendars:data.calendars.map(calendar=>{
    if(!ids.has(calendar.id) || versions[calendar.id] || !needsMediaMigration(calendar)) return calendar;
    pending.add(calendar.id);
    return {...calendar,doors:calendar.doors.map(door=>mapDoorPayloads(door,payload=>stagePayload(payload,{...payload,...(payload.image ? {image:""} : {}),...(payload.audio ? {audio:""} : {}),...(payload.scratch?.image ? {scratch:{...payload.scratch,image:""}} : {}),...(payload.memory ? {memory:{...payload.memory,cards:payload.memory.cards.map((card,index)=>card.startsWith("sym:") ? card : `sym:${MEMORY_SYMBOLS[index % MEMORY_SYMBOLS.length]}`)}} : {}),...(payload.puzzle?.image ? {puzzle:{...payload.puzzle,image:""}} : {}),...Object.fromEntries((["number","challenge","memory","puzzle","collect","reaction","steal","either"] as const).filter(block=>payload[block]?.explanationImage || payload[block]?.explanationAudio).map(block=>[block,{...payload[block]!,...(payload[block]!.explanationImage ? {explanationImage:""} : {}),...(payload[block]!.explanationAudio ? {explanationAudio:""} : {})}])),...(payload.questions ? {questions:payload.questions.map(question=>question.explanationImage || question.explanationAudio ? {...question,...(question.explanationImage ? {explanationImage:""} : {}),...(question.explanationAudio ? {explanationAudio:""} : {})} : question)} : {})})))};
  })}};
}
export function restoreStagedMedia(server:AppData,current:AppData,pending:Set<string>):AppData {
  return {...server,calendars:server.calendars.map(calendar=>pending.has(calendar.id)
    ? current.calendars.find(local=>local.id===calendar.id) ?? calendar : calendar)};
}

/** Kommentarene på konkurranser med innsending (tall, utfordring, memory, puslespill). */
export function entryNotes(payload: Door): AuthorNote[] {
  return [payload.number, payload.challenge, payload.memory, payload.puzzle, payload.collect, payload.reaction, payload.steal, payload.either, payload.whack, payload.spot, payload.luck, payload.shell, payload.rps, payload.tower, payload.punch, payload.ring, payload.rhythm, payload.bid, payload.middle, payload.connect, payload.stack, payload.sleigh, payload.higher, payload.dice, payload.snowball, payload.duel, payload.store, payload.load].filter((value): value is NonNullable<typeof value> => !!value);
}

/** Etter at vedleggene er tatt ut: memorykort og reaksjonsfigur får et symbol til bildet er lastet opp. */
function stagePayload(payload: Door, staged: Door): Door {
  const next = { ...staged };
  if (payload.memory && staged.memory) next.memory = { ...staged.memory, cards: payload.memory.cards.map((card, index) => card.startsWith("sym:") ? card : `sym:${MEMORY_SYMBOLS[index % MEMORY_SYMBOLS.length]}`) };
  if (payload.reaction && !payload.reaction.target.startsWith("sym:")) next.reaction = { ...(staged.reaction ?? payload.reaction), target: "sym:star" };
  return next;
}
