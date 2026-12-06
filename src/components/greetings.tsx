"use client";
import { useEffect, useId, useRef, useState } from "react";
import { askConfirm } from "@/lib/confirm";
import Link from "next/link";
import { compressImage } from "@/lib/storage";
import { uploadMedia } from "@/lib/cloud/media";
import { authMessage } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
import { useStore } from "./provider";
import { useGreetings, type Greeting, type PreviewGreeting } from "./greetings-provider";
import { sameGreeting, greetingsForCalendar } from "@/lib/greetings";
import type { Participant } from "@/lib/participants";
import { PersonFilters } from "./person-filters";
import { Dialog } from "./dialog";
import { Icon } from "./icons";
import { AudioInput } from "./audio-input";
import { MediaImage, AudioPlayer } from "./media";
import { VideoBlock } from "./door-content";
import { VideoLinkButton, VideoLinkField, useVideoField } from "./video-link";
import { youtubeId } from "@/lib/model";
export function GreetingBadge({calendarId}:{calendarId:string}) {
  const {items}=useGreetings();
  const unread=items.filter(item=>item.owner && item.calendarId===calendarId && item.revision>item.seenRevision).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
  const count=unread.length;
  // Trykk tar deg til den nyeste nye hilsenen (uten å åpne den).
  return count ? <Link className="greeting-badge glass-choice" href={`/calendar/${calendarId}#hilsen-${unread[0].previewMode ? "__preview" : unread[0].userId}`} aria-label={`${count} uleste hilsener`}><Icon name="message" size={14}/><span>{count}</span></Link> : null;
}
export function GreetingComposer({calendarId,day,onClose,preview,origin:openFrom}:{calendarId:string;day:number;onClose:()=>void;preview?:PreviewGreeting;/** Knappen vinduet kommer ut av (f.eks. «Gi hilsen» på luka). */origin?:()=>Element|null}) {
  const greetings=useGreetings();
  const {user}=useAccount();
  const record=greetings.items.find(item=>sameGreeting(item,calendarId,day,user?.id ?? "",preview?.mode) && !!item.temporary===!!(preview && !preview.save));
  if(!greetings.ready && (!preview || preview.save)) return <Dialog origin={openFrom} title={`En hilsen tilbake · ${day}. desember`} onClose={onClose}><div className="dialog-content"><p role="status">{greetings.error || "Henter hilsenen din …"}</p><button type="button" className="button secondary" onClick={()=>void greetings.refresh()}>Prøv igjen</button></div></Dialog>;
  return user ? <GreetingForm key={`${calendarId}:${day}:${user.id}:${preview?.mode ?? "recipient"}:${preview?.save ?? false}`} calendarId={calendarId} day={day} userId={user.id} record={record} preview={preview} openFrom={openFrom} onClose={onClose}/> : null;
}
function GreetingForm({calendarId,day,userId,record,onClose,preview,openFrom}:{calendarId:string;day:number;userId:string;record?:Greeting;onClose:()=>void;preview?:PreviewGreeting;openFrom?:()=>Element|null}) {
  const greetings=useGreetings(),{toast}=useStore();
  const formId=useId();
  const initial=()=>({body:record?.body ?? "",image:record?.image ?? null,audio:record?.audio ?? null,video:record?.video ?? null});
  const video=useVideoField();
  const [draft,setDraft]=useState(initial),[revision,setRevision]=useState(record?.revision ?? 0),[busy,setBusy]=useState(false),[audioBusy,setAudioBusy]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState("");
  const baseline=useRef(JSON.stringify(initial())),alive=useRef(true),uploadToken=useRef(0);
  const dirty=JSON.stringify(draft)!==baseline.current;
  const changedElsewhere=!!record && record.revision!==revision;
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false;uploadToken.current++;};},[]);
  function reload() {const next=initial();setDraft(next);baseline.current=JSON.stringify(next);setRevision(record?.revision ?? 0);setError("");}
  useEffect(()=>{if(!dirty && !busy && !audioBusy && changedElsewhere) reload();},[record?.revision,dirty,busy,audioBusy]);
  useEffect(()=>{const warn=(event:BeforeUnloadEvent)=>{if(dirty || busy || audioBusy || saving) event.preventDefault();};window.addEventListener("beforeunload",warn);return ()=>window.removeEventListener("beforeunload",warn);},[dirty,busy,audioBusy,saving]);
  async function image(file?:File) {
    if(!file) return;const attempt=++uploadToken.current;setBusy(true);setError("");
    try {const compressed=await compressImage(file,true);const source=await uploadMedia(await(await fetch(compressed)).blob(),{userId,calendarId,day,scope:preview ? "door" : "reply"});if(alive.current && uploadToken.current===attempt) setDraft(previous=>({...previous,image:source}));}
    catch(error){if(alive.current && uploadToken.current===attempt) setError(authMessage(error));}
    finally{if(alive.current && uploadToken.current===attempt) setBusy(false);}
  }
  const blocked=busy || audioBusy || saving;
  async function close(){if(saving) return;if((!dirty && !busy && !audioBusy) || await askConfirm({title:"Lukke uten å lagre?",message:"Hilsenen er ikke lagret.",confirm:"Lukk",danger:true})) onClose();}
  return <Dialog origin={openFrom} title={`En hilsen tilbake · ${day}. desember`} onClose={close} className="greeting-dialog" footer={<div className="dialog-actions"><button type="button" className="button secondary" disabled={saving} onClick={close}>Lukk</button><button type="submit" form={formId} className="button primary" disabled={blocked || changedElsewhere || (!draft.body.trim() && !draft.image && !draft.audio && !draft.video)}>{saving ? "Lagrer …" : revision ? "Oppdater hilsen" : "Send hilsen"}<Icon name="heart" size={16}/></button></div>}>
  <form id={formId} className="greeting-form" onSubmit={async event=>{
    event.preventDefault();if(blocked || changedElsewhere) return;setSaving(true);setError("");
    try {await greetings.save(calendarId,day,draft,revision,preview);if(alive.current) {toast(preview ? "Prøvehilsenen vises under Hilsener tilbake i redigeringen." : revision ? "Hilsenen er oppdatert." : "Hilsenen er sendt.");onClose();}}
    catch(error){if(alive.current) {setError(authMessage(error));void greetings.refresh();}}
    finally{if(alive.current) setSaving(false);}
  }}>
    <label>Din hilsen<textarea rows={3} maxLength={3000} placeholder="Tusen takk for dagens luke …" value={draft.body} onChange={event=>setDraft({...draft,body:event.target.value})}/></label>
    {draft.image && <div className="greeting-image"><MediaImage src={draft.image} alt="Bildet i hilsenen din"/><button type="button" className="icon-button" aria-label="Fjern bildet" disabled={blocked} onClick={()=>setDraft({...draft,image:null})}><Icon name="trash" size={16}/></button></div>}
    {/* «Bilde» og «Spill inn» ved siden av hverandre; opptaket starter rett fra knappen. */}
    <div className="greeting-attachment-actions">
      <AudioInput inline before={<><label className="button secondary small-button"><Icon name="image" size={16}/>{busy ? "Lagrer bildet …" : "Bilde"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={blocked} onChange={event=>{void image(event.target.files?.[0]);event.target.value="";}}/></label><VideoLinkButton value={draft.video ?? undefined} open={video.open} onOpen={video.show} disabled={blocked}/></>}
        value={draft.audio ?? undefined} context={{userId,calendarId,day,scope:preview ? "door" : "reply"}} disabled={busy || saving} onBusyChange={setAudioBusy} onChange={audio=>setDraft(previous=>({...previous,audio:audio || null}))}/>
    </div>
    <VideoLinkField value={draft.video ?? undefined} open={video.open} disabled={blocked} onChange={value=>setDraft(previous=>({...previous,video:value ?? null}))} onClose={video.hide}/>
    {changedElsewhere && <div className="form-error" role="alert">Hilsenen er endret på en annen enhet. Utkastet ditt er beholdt.<button type="button" className="button secondary small-button" onClick={reload}>Hent nyeste hilsen</button></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </form></Dialog>;
}
/** Når hilsenen ble sendt (sist endret): «1. des. kl. 09.42». */
function sentAt(value:string) {
  const date=new Date(value);
  return `${date.toLocaleDateString("nb-NO",{day:"numeric",month:"short"})} kl. ${date.toLocaleTimeString("nb-NO",{hour:"2-digit",minute:"2-digit"}).replace(":",".")}`;
}
/** Kort tid for raden: «kl. 09.42». */
function sentTime(value:string) {
  return `kl. ${new Date(value).toLocaleTimeString("nb-NO",{hour:"2-digit",minute:"2-digit"}).replace(":",".")}`;
}
const greetingKey=(item:Greeting)=>`${item.userId}:${item.day}:${item.previewMode ?? "recipient"}:${item.temporary ?? false}`;
export function GreetingInbox({calendarId,enabled,onEnabledChange}:{calendarId:string;participants?:readonly Participant[];enabled?:boolean;onEnabledChange?:(on:boolean)=>void}) {
  const greetings=useGreetings();
  const [open,setOpen]=useState(false),[error,setError]=useState(""),[visibleCount,setVisibleCount]=useState(30);
  const [dayFilter,setDayFilter]=useState("all");
  // Åpne hilsener (flere kan være åpne samtidig).
  const [expanded,setExpanded]=useState<Set<string>>(new Set());
  const items=greetingsForCalendar(greetings.items,calendarId);
  const days=[...new Set(items.map(item=>item.day))].sort((a,b)=>a-b).map(day=>({id:`d${day}`,name:`${day}. des.`,count:items.filter(item=>item.day===day).length}));
  // Nyeste først.
  const filtered=(dayFilter==="all" ? items : items.filter(item=>`d${item.day}`===dayFilter)).slice().sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
  const unread=items.filter(item=>item.revision>item.seenRevision);
  const visible=filtered.slice(0,visibleCount);
  useEffect(()=>{const hash=()=>{if(location.hash.startsWith("#hilsen")) setOpen(true);};hash();window.addEventListener("hashchange",hash);return ()=>window.removeEventListener("hashchange",hash);},[]);
  function toggle(item:Greeting) {
    const key=greetingKey(item);
    setExpanded(previous=>{const next=new Set(previous);if(next.has(key)) next.delete(key); else next.add(key);return next;});
    // En hilsen er lest når den åpnes.
    if(item.revision>item.seenRevision) void greetings.read(calendarId,[item]).then(()=>setError("")).catch(error=>setError(authMessage(error)));
  }
  return <section className="greeting-inbox" id="hilsener">
    <div className={`greeting-inbox-row${onEnabledChange ? " has-switch" : ""}`}>
      <button type="button" className="button secondary greeting-inbox-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}><Icon name="message" size={18}/><strong>Hilsener tilbake</strong><span>{unread.length ? `${unread.length} nye` : items.length || ""}</span><Icon name="chevron" size={16}/></button>
      {onEnabledChange && <div className="greeting-inbox-switch" title={enabled ? "Mottakerne kan sende hilsener tilbake" : "Hilsener tilbake er skrudd av"}>
        <span className="greeting-inbox-switch-text">{enabled ? "På" : "Av"}</span>
        <label className="switch-label"><input type="checkbox" aria-label="Tillat hilsener tilbake fra mottakerne" checked={!!enabled} onChange={event=>onEnabledChange(event.target.checked)}/><span className="switch"/></label>
      </div>}
    </div>
    {open && <div className="greeting-inbox-content" data-expand>
      {days.length>0 && <PersonFilters people={days} value={dayFilter} total={items.length} onChange={id=>{setDayFilter(id);setVisibleCount(30);}} label="Velg dato"/>}
      {(error || greetings.error) && <p className="form-error" role="alert">{error || greetings.error}</p>}
      {!items.length ? <p className="field-help">Hilsener fra mottakeren og dine egne prøvehilsener dukker opp her.</p> : !filtered.length ? <p className="field-help">Ingen hilsener denne dagen.</p> : <ul className="greeting-list" data-stagger>{visible.map(item=>{
        const key=greetingKey(item),shown=expanded.has(key),isNew=item.revision>item.seenRevision;
        const name=item.previewMode ? "Prøvehilsen fra deg" : item.name;
        return <li key={key} className={`greeting-row${isNew ? " is-new" : ""}${shown ? " is-open" : ""}`}>
          <button type="button" className="greeting-row-head" aria-expanded={shown} onClick={()=>toggle(item)}>
            <strong>{name}</strong>
            {isNew && <span className="greeting-row-new">Ny</span>}
            <span className="greeting-row-when"><span>{item.day}. des.</span><time dateTime={item.updatedAt} title={`Sendt ${sentAt(item.updatedAt)}`}>{sentTime(item.updatedAt)}</time></span>
            <Icon name="chevron" size={15}/>
          </button>
          {shown && <div className="greeting-row-body" data-expand>
            {item.body && <p>{item.body}</p>}{item.image && <MediaImage src={item.image} alt={`Et bilde fra ${item.name}`} loading="lazy"/>}{item.audio && <AudioPlayer src={item.audio} label={`Lydhilsen fra ${item.name}`}/>}{item.video && youtubeId(item.video) && <VideoBlock url={item.video} title={`Video fra ${item.name}`}/>}
            <small className="greeting-row-sent">Sendt {sentAt(item.updatedAt)}</small>
          </div>}
        </li>;
      })}</ul>}
      {filtered.length>visibleCount && <button type="button" className="button secondary" onClick={()=>setVisibleCount(visibleCount+30)}>Vis flere hilsener</button>}
    </div>}
  </section>;
}
