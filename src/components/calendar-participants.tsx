"use client";
import {useEffect,useRef,useState} from 'react';
import type {AdventCalendar} from '@/lib/model';
import {authMessage,rpcForUser,supabase} from '@/lib/cloud/client';
import {leaderboard,participantPoints,type Participants,type Participant} from '@/lib/participants';
import {useAccount} from './account-provider';
import {useStore} from './provider';
import {Icon} from './icons';
import {AvatarFigure} from './avatar';
import {PersonFilters} from './person-filters';
import {CalendarOverview} from './calendar-overview';
export function useParticipants(calendarId:string,enabled=true) {
  const {user}=useAccount();
  const identity=`${user?.id ?? ''}:${calendarId}`;
  const [state,setState]=useState<{identity:string;data?:Participants;error:string}>({identity,error:''});
  const refresh=useRef<()=>Promise<void>>(async()=>{});
  useEffect(()=>{
    if(!user || !enabled) return;
    let alive=true,running=false,again=false;
    const load=async()=>{
      if(running){again=true;return;}
      running=true;
      try {const {data,error}=await rpcForUser(user.id,'get_luke_participants',{p_calendar_id:calendarId});if(error) throw error;
        if(alive) setState({identity,data:data as Participants,error:''});
      } catch(error) {if(alive) setState(previous=>previous.identity===identity ? {...previous,error:authMessage(error)} : {identity,error:authMessage(error)});}
      finally{running=false;if(again && alive){again=false;void load();}}
    };
    refresh.current=load;void load();
    const resume=()=>{if(document.visibilityState==='visible') void load();};
    const channel=supabase().channel(`participants:${identity}`).on('postgres_changes',{event:'*',schema:'public',table:'luke_updates',filter:`calendar_id=eq.${calendarId}`},()=>void load()).subscribe();
    const poll=setInterval(resume,15000);
    window.addEventListener('focus',resume);window.addEventListener('online',resume);
    document.addEventListener('visibilitychange',resume);
    return ()=>{alive=false;clearInterval(poll);void supabase().removeChannel(channel);window.removeEventListener('focus',resume);window.removeEventListener('online',resume);document.removeEventListener('visibilitychange',resume);};
  },[identity,enabled]);
  return {...(state.identity===identity ? state : {error:'',data:undefined}),refresh:()=>refresh.current()};
}
export function QuizLeaderboard({people}:{people:readonly Participant[]}) {
  if(people.length<2 || !people.some(person=>person.summary.total)) return null;
  const ranked=leaderboard(people);
  const longest=ranked.reduce((best,entry)=>(entry.person.bestStreak ?? 0)>(best?.bestStreak ?? 0)?entry.person:best,null as Participant|null);
  const answered=ranked.reduce((sum,{person})=>sum+person.summary.answered,0);
  return <section className="quiz-leaderboard" aria-label="Ledertavle">
    <h3>Ledertavle</h3>
    <div className="quiz-key-numbers"><div><small>Spørsmål i kalenderen</small><strong>{ranked[0]?.person.summary.total ?? 0}</strong></div><div><small>Svar levert</small><strong>{answered}</strong></div><div><small>Lengste rekke med riktige svar</small><strong><Icon name="flame" size={19}/>{longest?.bestStreak ? `${longest.name} · ${longest.bestStreak}` : "Ingen ennå"}</strong></div></div>
    <div className="quiz-podium" aria-label="Lederpall">{[1,2,3].map(place=>{const entry=ranked[place-1];return <div key={place} className={`quiz-podium-place podium-${place}`}>
      <div className="podium-character">{entry && <AvatarFigure value={entry.person.avatar} seed={entry.person.name} title={`Avatar for ${entry.person.name}`}/>}</div>
      <div className="podium-step"><span className="podium-medal">{entry?.rank ?? place}.</span><strong>{entry?.person.name ?? "Ledig plass"}</strong><span>{entry ? `${participantPoints(entry.person)} poeng` : "–"}</span>{!!entry?.person.streak && <small><Icon name="flame" size={14}/>{entry.person.streak} på rad</small>}</div>
    </div>;})}</div>
    <ol>{ranked.map(({person,rank})=><li key={person.id} className={person.self ? 'is-self' : ''}><span className="leaderboard-rank">{rank}</span><AvatarFigure className="leaderboard-avatar" value={person.avatar} seed={person.name}/><span className="leaderboard-name">{person.name}{person.self && <small>Du</small>}<small>{person.summary.answered} av {person.summary.total} besvart</small></span><span className="leaderboard-streak" title={`${person.streak ?? 0} riktige svar på rad`}><Icon name="flame" size={16}/>{person.streak ?? 0}</span><strong>{participantPoints(person)}<span> poeng</span></strong></li>)}</ol>
  </section>;
}
export function OwnerParticipants({calendar,onOpenDoor,source}:{calendar:AdventCalendar;onOpenDoor:(day:number)=>void;source:ReturnType<typeof useParticipants>}) {
  const {data,error,refresh}=source,{user}=useAccount(),store=useStore();
  const [filter,setFilter]=useState("all");
  const [expanded,setExpanded]=useState(false),[selected,setSelected]=useState<string|null>(null),[removing,setRemoving]=useState<string|null>(null),[failure,setFailure]=useState('');
  const [groupOverview,setGroupOverview]=useState(false);
  const people=data?.participants ?? [],person=people.find(p=>p.id===selected);
  const collaboratorCount=people.filter(p=>p.role==="collaborator").length;
  const recipientCount=people.length-collaboratorCount;
  const activeFilter=filter==="collaborators" || filter==="recipients" || people.some(p=>p.id===filter) ? filter : "all";
  const visiblePeople=people.filter(p=>activeFilter==="all" || p.id===activeFilter ||
    (activeFilter==="collaborators" && p.role==="collaborator") ||
    (activeFilter==="recipients" && p.role!=="collaborator"));
  async function remove(p:Participant) {
    if(!user || removing || !window.confirm(p.role==="collaborator"
      ? `Fjerne ${p.name} som samarbeidspartner? Personen mister redigeringstilgangen. En eventuell egen mottakerinvitasjon beholdes.`
      : `Fjerne ${p.name} som mottaker? Invitasjonslenken slutter å fungere. Fremdrift og quizforsøk beholdes.`)) return;
    setRemoving(p.id);setFailure('');
    try {
      if(!p.email) throw new Error('E-postadressen til personen mangler. Prøv å oppdatere siden.');
      const {error}=await rpcForUser(user.id,p.role==="collaborator" ? 'revoke_luke_collaborator' : 'revoke_luke_invitation',
        {p_calendar_id:calendar.id,p_email:p.email});if(error) throw error;
      if(selected===p.id) setSelected(null);await refresh();store.toast(`Tilgangen til ${p.name} er fjernet.`);
    } catch(error){setFailure(authMessage(error));}finally{setRemoving(null);}
  }
  return <section className="calendar-participants">
    <button type="button" className="button secondary participants-toggle" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{people.length ? <AvatarFigure className="participants-preview-avatar" value={people[0].avatar} seed={people[0].name}/> : <Icon name="user" size={18}/>}<strong>Personer med kalenderen</strong><span>{people.length}</span><Icon name="chevron" size={16}/></button>
    {expanded && <div className="participants-content">
      {(failure || error) && <p className="form-error" role="alert">{failure || error}<button className="text-link" type="button" onClick={()=>void refresh()}>Prøv igjen</button></p>}
      {calendar.access!=="collaborator" && recipientCount>1 && <div className="participants-quiz-action"><button className="button secondary participants-quiz-button" type="button" onClick={()=>setGroupOverview(true)}><Icon name="quiz" size={18}/><span>Se felles quizoversikt</span><Icon name="arrow" size={17}/></button></div>}
      {!data && !error ? <p role="status">Henter personer …</p> : !people.length ? <p className="field-help">Samarbeidspartnere og mottakere vises her når de har lagt kalenderen til på kontoen sin.</p> : <>
        <PersonFilters people={[{id:'collaborators',name:'Samarbeidspartnere',count:collaboratorCount},{id:'recipients',name:'Mottakere',count:recipientCount},...people]} value={activeFilter} onChange={setFilter} label="Velg personer med kalenderen" total={people.length}/>
        {!visiblePeople.length && <p className="field-help">{activeFilter==="collaborators" ? 'Ingen samarbeidspartnere ennå.' : 'Ingen mottakere ennå.'}</p>}
        <ul className="participant-list">
          {visiblePeople.map(p=><li key={p.id}>
            <header className="participant-card-heading"><AvatarFigure className="participant-avatar" value={p.avatar} seed={p.name}/><div><strong>{p.name}</strong>{p.email && <span className="participant-email">{p.email}</span>}</div>
              {calendar.access !== "collaborator" && <button className="icon-button" aria-label={`Fjern tilgangen til ${p.name}`} title="Fjern tilgang" disabled={removing!==null} type="button" onClick={()=>void remove(p)}><Icon name="trash" size={16}/></button>}
            </header>
            {p.role==="collaborator" ? <p className="participant-progress">Samarbeidspartner · kan redigere kalenderen</p> : <><p className="participant-progress">{p.openedCount} av 24 luker åpnet</p>
            <button className="button secondary small-button" type="button" onClick={()=>setSelected(p.id)}><Icon name="calendar" size={15}/>Se oversikt</button></>}
          </li>)}
        </ul>
      </>}
    </div>}
    {person && data && <CalendarOverview contentOnly calendar={calendar} opened={person.opened} available={data.available} summary={person.summary} onClose={()=>setSelected(null)} onOpenDoor={day=>{setSelected(null);onOpenDoor(day);}}/>}
    {groupOverview && data && <CalendarOverview calendar={calendar} opened={[]} available={data.available} summary={people.find(p=>p.role!=="collaborator")?.summary ?? {total:0,answered:0,correct:0,unlocked:0,days:[]}} onClose={()=>setGroupOverview(false)} onOpenDoor={day=>{setGroupOverview(false);onOpenDoor(day);}} ownerPeople={people.filter(p=>p.role!=="collaborator")} leaderboard={<QuizLeaderboard people={people.filter(p=>p.role!=="collaborator")}/>}/>}
  </section>;
}
