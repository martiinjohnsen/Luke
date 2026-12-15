"use client";
import {useEffect,useRef,useState} from 'react';
import type {AdventCalendar} from '@/lib/model';
import {authMessage,rpcForUser,supabase} from '@/lib/cloud/client';
import {prefetch,storeWarm,warmData} from '@/lib/cloud/warm';
import {competitionRunning} from '@/lib/center-competition';
import {type Participants,type Participant} from '@/lib/participants';
import {useAccount} from './account-provider';
import {useStore} from './provider';
import {Icon} from './icons';
import {AvatarFigure} from './avatar';
import {PersonFilters} from './person-filters';
import {useGreetings} from './greetings-provider';
import {ListTools,matchesSearch,useRememberedSort,type ListSort} from './list-tools';
import {askConfirm} from '@/lib/confirm';
import {greetingsForCalendar} from '@/lib/greetings';
import {MediaImage,AudioPlayer} from './media';
import {VideoBlock} from './door-content';
import {youtubeId} from '@/lib/model';
export function useParticipants(calendarId:string,enabled=true) {
  const {user}=useAccount();
  const identity=`${user?.id ?? ''}:${calendarId}`;
  const [state,setState]=useState<{identity:string;data?:Participants;error:string}>(()=>({identity,data:user ? warmData('get_luke_participants',user.id,calendarId) as Participants|undefined : undefined,error:''}));
  const refresh=useRef<()=>Promise<void>>(async()=>{});
  useEffect(()=>{
    if(!user || !enabled) return;
    let alive=true,running=false,again=false,last=0,first=true;
    const load=async()=>{
      if(running){again=true;return;}
      running=true;last=Date.now();
      try {
        // Første henting gjenbruker forhåndslastingen (ferdig eller underveis).
        const early=first ? await prefetch('get_luke_participants',user.id,calendarId) as Participants|null : null;first=false;
        if(early){if(alive) setState({identity,data:early,error:''});return;}
        const {data,error}=await rpcForUser(user.id,'get_luke_participants',{p_calendar_id:calendarId});if(error) throw error;
        storeWarm('get_luke_participants',user.id,calendarId,data);
        if(alive) setState({identity,data:data as Participants,error:''});
      } catch(error) {if(alive) setState(previous=>previous.identity===identity ? {...previous,error:authMessage(error)} : {identity,error:authMessage(error)});}
      finally{running=false;if(again && alive){again=false;void load();}}
    };
    refresh.current=load;void load();
    // Sjeldnere og spredt: fokus henter bare hvis det er over 20 s siden sist, endringsvarsler samles med litt tilfeldig forsinkelse.
    const resume=()=>{if(document.visibilityState==='visible' && Date.now()-last>20000) void load();};
    const poll=setInterval(()=>{if(document.visibilityState==='visible') void load();},75000+Math.random()*30000);
    window.addEventListener('focus',resume);window.addEventListener('online',resume);
    document.addEventListener('visibilitychange',resume);
    return ()=>{alive=false;clearInterval(poll);window.removeEventListener('focus',resume);window.removeEventListener('online',resume);document.removeEventListener('visibilitychange',resume);};
  },[identity,enabled]);
  return {...(state.identity===identity ? state : {error:'',data:undefined}),refresh:()=>refresh.current()};
}
/** Når hilsenen ble sendt (sist endret): «2. des. kl. 09.42». */
function sentAt(value:string) {
  const date=new Date(value);
  return `${date.toLocaleDateString("nb-NO",{day:"numeric",month:"short"})} kl. ${date.toLocaleTimeString("nb-NO",{hour:"2-digit",minute:"2-digit"}).replace(":",".")}`;
}
const PREVIEW_ID="__preview";
/** Fornavn og forbokstavene i resten av navnet: «Signe Norevik Solberg» blir «Signe N. S.». */
export function shortName(name:string) {
  const [first,...rest]=name.trim().split(/\s+/);
  return [first,...rest.map(part=>`${part.charAt(0).toUpperCase()}.`)].join(" ");
}
/** Personer med kalenderen og hilsenene deres: små kort (seks i bredden på PC), «Se hilsen» åpner hilsenen under kortet. */
export function OwnerParticipants({calendar,source,greetingsEnabled,onGreetingsChange}:{calendar:AdventCalendar;onOpenDoor?:(day:number)=>void;source:ReturnType<typeof useParticipants>;greetingsEnabled?:boolean;onGreetingsChange?:(on:boolean)=>void}) {
  const {data,error,refresh}=source,{user}=useAccount(),store=useStore(),greetings=useGreetings();
  const [filter,setFilter]=useState("all"),[dayFilter,setDayFilter]=useState("all");
  const [expanded,setExpanded]=useState(false),[removing,setRemoving]=useState<string|null>(null),[failure,setFailure]=useState('');
  const [open,setOpen]=useState<Set<string>>(new Set());
  // Hilsener som var nye da de ble åpnet: beholder markeringen mens de vises.
  const [fresh,setFresh]=useState<Set<string>>(new Set());
  const greetingKey=(item:{userId?:string|null;day:number;previewMode?:string|null;temporary?:boolean})=>`${item.userId ?? ""}:${item.day}:${item.previewMode ?? ""}:${item.temporary ?? false}`;
  const [search,setSearch]=useState(""),[sort,setSort]=useRememberedSort<ListSort>("people","recent",["recent","name"]);
  // Varselet (forsiden eller «N nye»): åpner personene og går til kortet med den nye hilsenen, uten å åpne hilsenen.
  const [focus,setFocus]=useState<string|null>(null);
  function jump(id:string) { setExpanded(true);setFilter("all");setDayFilter("all");setSearch("");setFocus(id); }
  useEffect(()=>{const hash=()=>{
    if(location.hash==="#hilsener") setExpanded(true);
    else if(location.hash.startsWith("#hilsen-")) { jump(decodeURIComponent(location.hash.slice(8)));history.replaceState(null,"",location.pathname+location.search); }
  };hash();window.addEventListener("hashchange",hash);return ()=>window.removeEventListener("hashchange",hash);},[]);
  useEffect(()=>{
    if(!focus || !expanded) return;
    const find=setTimeout(()=>!competitionRunning() && document.querySelector(`[data-person="${CSS.escape(focus)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}),150);
    const clear=setTimeout(()=>setFocus(null),3000);
    return ()=>{clearTimeout(find);clearTimeout(clear);};
  },[focus,expanded,!!data]);
  const people=data?.participants ?? [];
  const items=greetingsForCalendar(greetings.items,calendar.id);
  const ofDay=dayFilter==="all" ? items : items.filter(item=>`d${item.day}`===dayFilter);
  const greetingsOf=(id:string)=>ofDay.filter(item=>(item.previewMode ? PREVIEW_ID : item.userId)===id).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
  const days=[...new Set(items.map(item=>item.day))].sort((a,b)=>a-b).map(day=>({id:`d${day}`,name:`${day}. des.`,count:items.filter(item=>item.day===day).length}));
  const collaboratorCount=people.filter(p=>p.role==="collaborator").length;
  const recipientCount=people.length-collaboratorCount;
  const activeFilter=filter==="collaborators" || filter==="recipients" || people.some(p=>p.id===filter) ? filter : "all";
  // Egne prøvehilsener vises som et eget kort.
  const previewPerson=items.some(item=>item.previewMode) ? [{id:PREVIEW_ID,name:"Mine prøvehilsener",avatar:null,role:"recipient" as const}] : [];
  const latest=(id:string)=>Math.max(0,...greetingsOf(id).map(item=>Date.parse(item.updatedAt)));
  // De som sist sendte en hilsen står først (øverst til venstre), deretter alfabetisk. Med en dato valgt: bare de som sendte den dagen.
  const visiblePeople=[...people,...(activeFilter==="all" ? previewPerson : [])].filter(p=>activeFilter==="all" || p.id===activeFilter ||
    (activeFilter==="collaborators" && p.role==="collaborator") ||
    (activeFilter==="recipients" && p.role!=="collaborator"))
    .filter(p=>dayFilter==="all" || greetingsOf(p.id).length>0)
    .filter(p=>matchesSearch(search,p.name,"email" in p ? p.email : null))
    .sort((a,b)=>(sort==="recent" ? latest(b.id)-latest(a.id) : 0) || a.name.localeCompare(b.name,"nb"));
  const unreadItems=items.filter(item=>item.revision>item.seenRevision).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
  const unreadTotal=unreadItems.length;
  function toggle(id:string) {
    const next=new Set(open);
    // Lukkes: markeringen «ny» forsvinner, så den ikke vises igjen neste gang hilsenen åpnes.
    if(next.has(id)) { next.delete(id);const keys=new Set(greetingsOf(id).map(greetingKey));setFresh(previous=>new Set([...previous].filter(key=>!keys.has(key)))); } else {
      next.add(id);
      const unread=greetingsOf(id).filter(item=>item.revision>item.seenRevision);
      if(unread.length) { setFresh(previous=>new Set([...previous,...unread.map(greetingKey)])); void greetings.read(calendar.id,unread).catch(error=>setFailure(authMessage(error))); }
    }
    setOpen(next);
  }
  async function remove(p:Participant) {
    if(!user || removing || !(await askConfirm(p.role==="collaborator"
      ? {title:`Fjerne ${p.name}?`,message:'Personen mister redigeringstilgangen som samarbeidspartner. En eventuell egen mottakerinvitasjon beholdes.',confirm:'Fjern',danger:true}
      : {title:`Fjerne ${p.name}?`,message:'Personen mister tilgangen og blir blokkert. Du kan slippe personen inn igjen under «Del» og «Blokkerte kontoer». Fremdrift og quizforsøk beholdes.',confirm:'Fjern',danger:true}))) return;
    setRemoving(p.id);setFailure('');
    try {
      if(!p.email) throw new Error('E-postadressen til personen mangler. Prøv å oppdatere siden.');
      const {error}=await rpcForUser(user.id,p.role==="collaborator" ? 'revoke_luke_collaborator' : 'revoke_luke_invitation',
        {p_calendar_id:calendar.id,p_email:p.email});if(error) throw error;
      await refresh();store.toast(`Tilgangen til ${p.name} er fjernet.`);
    } catch(error){setFailure(authMessage(error));}finally{setRemoving(null);}
  }
  return <section className="calendar-participants" id="hilsener">
    <div className={`participants-row${onGreetingsChange ? " has-switch" : ""}`}>
      <button type="button" className="button secondary participants-toggle" aria-expanded={expanded} onClick={event=>{if(unreadItems.length && (event.target as Element).closest(".participants-new")) jump(unreadItems[0].previewMode ? PREVIEW_ID : unreadItems[0].userId ?? "");else setExpanded(!expanded);}}><Icon name="user" size={18}/><strong>Personer</strong><span>{people.length}</span>{unreadTotal>0 && <span className="participants-new" aria-label={`${unreadTotal} ${unreadTotal===1 ? "ny hilsen" : "nye hilsener"}`}>{unreadTotal} {unreadTotal===1 ? "ny" : "nye"}</span>}<Icon name="chevron" size={16}/></button>
      {onGreetingsChange && <div className="greeting-inbox-switch" title={greetingsEnabled ? "Mottakerne kan sende hilsener tilbake" : "Hilsener tilbake er skrudd av"}>
        <span className="greeting-inbox-switch-text">Tillat hilsener</span>
        <label className="switch-label"><input type="checkbox" aria-label="Tillat hilsener tilbake fra mottakerne" checked={!!greetingsEnabled} onChange={event=>onGreetingsChange(event.target.checked)}/><span className="switch"/></label>
      </div>}
    </div>
    {expanded && <div className="participants-content" data-expand>
      {(failure || error || greetings.error) && <p className="form-error" role="alert">{failure || error || greetings.error}<button className="text-link" type="button" onClick={()=>{void refresh();void greetings.refresh();}}>Prøv igjen</button></p>}
      {!data && !error ? <p role="status">Henter personer …</p> : !people.length && !previewPerson.length ? <p className="field-help">Samarbeidspartnere og mottakere vises her når de har lagt kalenderen til på kontoen sin.</p> : <>
        <PersonFilters people={[{id:'collaborators',name:'Samarbeidspartnere',count:collaboratorCount},{id:'recipients',name:'Mottakere',count:recipientCount},...people]} value={activeFilter} onChange={setFilter} label="Velg personer med kalenderen" total={people.length}/>
        {days.length>0 && <PersonFilters people={days} value={dayFilter} total={items.length} onChange={setDayFilter} label="Velg dato for hilsenene"/>}
        <ListTools search={search} onSearch={setSearch} sort={sort} onSort={setSort} label="Søk etter personer" first="recent"/>
        {!visiblePeople.length && <p className="field-help">{search.trim() ? 'Ingen treff.' : dayFilter!=="all" ? 'Ingen hilsener denne dagen.' : activeFilter==="collaborators" ? 'Ingen samarbeidspartnere ennå.' : 'Ingen mottakere ennå.'}</p>}
        <ul className="participant-list participant-grid" data-stagger>
          {visiblePeople.flatMap(p=>{
            const list=greetingsOf(p.id),isNew=list.some(item=>item.revision>item.seenRevision),shown=open.has(p.id) && list.length>0;
            const card=<li key={p.id} data-person={p.id} className={`participant-card${isNew ? " has-new" : ""}${shown ? " is-open" : ""}${focus===p.id ? " is-focus" : ""}`}>
              <header className="participant-card-heading">
                {p.id===PREVIEW_ID ? <span className="participant-avatar participant-avatar-self"><Icon name="message" size={16}/></span> : <AvatarFigure className="participant-avatar" value={p.avatar} seed={p.name}/>}
                <div><strong title={p.name}>{p.id===PREVIEW_ID ? p.name : shortName(p.name)}</strong>{"email" in p && p.email && <span className="participant-email" title={p.email}>{p.email}</span>}{p.role==="collaborator" && <span className="participant-email">Samarbeidspartner</span>}</div>
                {p.id!==PREVIEW_ID && calendar.access !== "collaborator" && <button className="icon-button participant-remove" aria-label={`Fjern tilgangen til ${p.name}`} title="Fjern tilgang" disabled={removing!==null} type="button" onClick={()=>void remove(p as Participant)}><Icon name="trash" size={14}/></button>}
              </header>
              {list.length>0 ? <button type="button" className={`participant-greeting${isNew ? " is-new" : ""}`} aria-expanded={shown} onClick={()=>toggle(p.id)}>
                <Icon name="message" size={13}/><span><strong>{isNew ? "Ny hilsen" : "Se hilsen"}{list.length>1 ? ` (${list.length})` : ""}</strong><small>{sentAt(list[0].updatedAt)}</small></span><Icon name="chevron" size={13}/>
              </button> : <span className="participant-greeting is-empty">Ingen hilsen</span>}
            </li>;
            if(!shown) return [card];
            // Hilsenen(e) vises under kortet, over hele bredden.
            return [card,<li key={`${p.id}:greetings`} className="participant-greetings" data-expand>
              {list.map(item=><article key={`${item.day}:${item.previewMode ?? ""}:${item.temporary ?? false}`} className={`participant-greeting-body${fresh.has(greetingKey(item)) ? " is-new" : ""}`}>
                <header><strong>{p.name}</strong><span>{item.day}. desember</span><time dateTime={item.updatedAt}>Sendt {sentAt(item.updatedAt)}</time></header>
                {item.body && <p>{item.body}</p>}{item.image && <MediaImage src={item.image} alt={`Et bilde fra ${p.name}`} loading="lazy"/>}{item.audio && <AudioPlayer src={item.audio} label={`Lydhilsen fra ${p.name}`}/>}{item.video && youtubeId(item.video) && <VideoBlock url={item.video} title={`Video fra ${p.name}`}/>}
              </article>)}
            </li>];
          })}
        </ul>
      </>}
    </div>}
  </section>;
}
