"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { type AdventCalendar, completedCount } from "@/lib/model";
import { downloadJson } from "@/lib/storage";
import { authMessage, rpcForUser, supabase } from "@/lib/cloud/client";
import { type CalendarInvitation } from "@/lib/personal-sharing";
import { SHARE_PLANS, type ShareOrder } from "@/lib/billing";
import { billingRequest } from "@/lib/billing-client";
import { emailInvitation, recipientEmail } from "@/lib/personal-sharing";
import { SharePurchaseFlow } from "./share-purchase";
import { useShareOrders } from "./share-orders";
import { useAccount } from "./account-provider";
import { useStore } from "./provider";
import { Dialog } from "./dialog";
import { Icon } from "./icons";
import { CollaboratorComposer, CollaboratorList } from "./collaborator-share";
import { shortName } from "./calendar-participants";
import type { Participant, Participants } from "@/lib/participants";
import { askConfirm } from "@/lib/confirm";

function useInvitations(calendarId: string, enabled: boolean) {
  const {user} = useAccount();
  const identity = `${user?.id ?? ''}:${calendarId}`;
  const [state,setState] = useState<{identity:string;items?:CalendarInvitation[];error:string}>({identity,error:''});
  const refresh = useRef<()=>Promise<void>>(async()=>{});
  useEffect(()=>{
    if (!user || !enabled) return;
    let alive=true, running=false, again=false;
    const load=async()=>{
      if (running) {again=true;return;}
      running=true;
      try {
        const {data,error}=await rpcForUser(user.id,'get_luke_invitations',{p_calendar_id:calendarId});
        if (error) throw error;
        if (alive) setState({identity,items:data as CalendarInvitation[],error:''});
      } catch(error) {
        if (alive) setState(previous=>({...(previous.identity===identity ? previous : {identity}),error:authMessage(error)}));
      } finally {running=false;if (again && alive) {again=false;void load();}}
    };
    refresh.current=load;void load();
    const resume=()=>{if (document.visibilityState==='visible') void load();};
    const channel=supabase().channel(`invitations:${identity}`).on('postgres_changes',{event:'*',schema:'public',table:'luke_updates',filter:`calendar_id=eq.${calendarId}`},()=>void load()).subscribe();
    const timer=setInterval(resume,45000);
    window.addEventListener('focus',resume);window.addEventListener('online',resume);document.addEventListener('visibilitychange',resume);
    return ()=>{alive=false;clearInterval(timer);void supabase().removeChannel(channel);window.removeEventListener('focus',resume);window.removeEventListener('online',resume);document.removeEventListener('visibilitychange',resume);};
  },[identity,enabled]);
  return {...(state.identity===identity ? state : {items:undefined,error:''}),refresh:()=>refresh.current()};
}

export function PaidShareDialog({calendar,onClose,initialOrderId}:{calendar:AdventCalendar;onClose:()=>void;initialOrderId?:string}) {
  const store=useStore(),{user}=useAccount();
  const invitations=useInvitations(calendar.id,store.cloud);
  const purchases=useShareOrders(calendar.id,store.cloud);
  const [changing,setChanging]=useState<string|null>(null),[newEmail,setNewEmail]=useState(''),[removing,setRemoving]=useState<ShareOrder|null>(null);
  const [composing,setComposing]=useState(!!initialOrderId),[collaborating,setCollaborating]=useState(false),[purchaseId,setPurchaseId]=useState(initialOrderId),[error,setError]=useState(''),[busy,setBusy]=useState(false),[confirmStop,setConfirmStop]=useState(false);
  const busyRef=useRef(false);
  async function revoke(email:string) {
    if (busyRef.current || !(await askConfirm({title:"Trekke tilbake invitasjonen?",message:`${email} mister tilgangen og blir blokkert. Du kan angre under «Blokkerte kontoer». Fremdrift og quizforsøk beholdes.`,confirm:"Trekk tilbake",danger:true}))) return;
    busyRef.current=true;setBusy(true);setError('');
    try {
      const {error}=await rpcForUser(user?.id ?? null,'revoke_luke_invitation',{p_calendar_id:calendar.id,p_email:email});
      if (error) throw error;
      await invitations.refresh();store.toast('Invitasjonen er trukket tilbake.');
    } catch(error) {setError(authMessage(error));}
    finally {busyRef.current=false;setBusy(false);}
  }
  const [openLink,setOpenLink]=useState<string|null>(null);
  async function removeMember(name:string,email:string,refresh:()=>Promise<void>) {
    if (busyRef.current || !(await askConfirm({title:`Fjerne ${name}?`,message:`${email} mister tilgangen og blir blokkert. Du kan angre under «Blokkerte kontoer». Fremdrift og quizforsøk beholdes.`,confirm:"Fjern",danger:true}))) return;
    busyRef.current=true;setBusy(true);setError('');
    try {
      const {error}=await rpcForUser(user?.id ?? null,'revoke_luke_invitation',{p_calendar_id:calendar.id,p_email:email});
      if (error) throw error;
      await Promise.all([refresh(),invitations.refresh()]);store.toast(`${name} er fjernet.`);
    } catch(error) {setError(authMessage(error));}
    finally {busyRef.current=false;setBusy(false);}
  }
  async function revokeLink(orderId:string,count:number) {
    if (busyRef.current || !(await askConfirm({title:"Fjerne lenken?",message:`${count ? `${count} ${count===1 ? "person" : "personer"} som har koblet seg til via lenken, mister tilgangen.` : "Ingen har koblet seg til ennå."} Kjøpet blir ledig, så du kan dele på nytt.`,confirm:"Fjern lenken",danger:true}))) return;
    busyRef.current=true;setBusy(true);setError('');
    try {
      const {error}=await rpcForUser(user?.id ?? null,'revoke_luke_share_link',{p_order_id:orderId});
      if (error) throw error;
      await Promise.all([invitations.refresh(),purchases.refresh().catch(()=>{})]);store.toast('Lenken er fjernet.');
    } catch(error) {setError(authMessage(error));}
    finally {busyRef.current=false;setBusy(false);}
  }
  async function setLinkActive(order:ShareOrder,active:boolean) {
    if (busyRef.current) return;
    busyRef.current=true;setBusy(true);setError('');
    try {
      const {error}=await rpcForUser(user?.id ?? null,'set_luke_share_link_active',{p_order_id:order.id,p_active:active});
      if (error) throw error;
      await Promise.all([invitations.refresh(),purchases.refresh().catch(()=>{})]);
      store.toast(active ? 'Lenken er aktiv igjen.' : 'Lenken er slått av. De som allerede er med, beholder tilgangen.');
    } catch(error) {setError(authMessage(error));}
    finally {busyRef.current=false;setBusy(false);}
  }
  async function removeOrder(order:ShareOrder) {
    if (busyRef.current) return;
    busyRef.current=true;setBusy(true);setError('');
    try {
      const {error}=await rpcForUser(user?.id ?? null,'remove_luke_share_order',{p_order_id:order.id});
      if (error) throw error;
      setRemoving(null);
      await purchases.refresh().catch(()=>{});
      store.toast('Kjøpet er fjernet.');
    } catch(error) {setError(authMessage(error));setRemoving(null);}
    finally {busyRef.current=false;setBusy(false);}
  }
  async function copyLink(order:ShareOrder) {
    if (busyRef.current) return;
    if (order.linkToken) {
      try {await navigator.clipboard.writeText(`${location.origin}/receive#invite=${order.linkToken}`);store.toast(order.kind==='person' ? 'Engangslenken er kopiert.' : 'Lenken er kopiert.');}
      catch {setError('Kunne ikke kopiere lenken. Prøv igjen.');}
      return;
    }
    busyRef.current=true;setBusy(true);setError('');
    try {
      await store.syncNow();
      const {data,error}=await rpcForUser(user?.id ?? null,'create_luke_share_link',{p_order_id:order.id});
      if (error) throw error;
      if (!data?.linkToken || !/^[a-f0-9]{64}$/.test(data.linkToken)) throw new Error('Lenken kunne ikke lages. Prøv igjen.');
      try {await navigator.clipboard.writeText(`${location.origin}/receive#invite=${data.linkToken}`);store.toast(order.kind==='person' ? 'Engangslenken er kopiert.' : 'Lenken er kopiert.');}
      catch {store.toast('Lenken er laget. Trykk «Kopier lenke» en gang til.');}
      await Promise.all([purchases.refresh().catch(()=>{}),invitations.refresh()]);
    } catch(error) {setError(authMessage(error));}
    finally {busyRef.current=false;setBusy(false);}
  }
  async function unblock(email:string,name?:string) {
    if (busyRef.current) return;
    busyRef.current=true;setBusy(true);setError('');
    try {
      const {error}=await rpcForUser(user?.id ?? null,'unblock_luke_account',{p_calendar_id:calendar.id,p_email:email});
      if (error) throw error;
      await invitations.refresh();store.toast(`${name || email} kan koble seg til igjen med lenke eller invitasjon.`);
    } catch(error) {setError(authMessage(error));}
    finally {busyRef.current=false;setBusy(false);}
  }
  async function stop() {
    if (busyRef.current) return;
    busyRef.current=true;setBusy(true);setError('');
    try {
      const {error}=await rpcForUser(user?.id ?? null,'stop_luke_sharing',{p_calendar_id:calendar.id});
      if (error) throw error;
      await invitations.refresh();setConfirmStop(false);store.toast('Delingen er avsluttet.');
    } catch(error) {setError(authMessage(error));}
    finally {busyRef.current=false;setBusy(false);}
  }
  async function changeEmail(order:ShareOrder) {
    if (busyRef.current) return;
    const address=recipientEmail(newEmail);
    if (!address) {setError('Skriv én gyldig e-postadresse.');return;}
    if (!(await askConfirm({title:`Sende til ${address}?`,message:`${order.emails?.[0] ?? 'Den gamle adressen'} mister tilgangen, og den gamle lenken slutter å virke.`,confirm:"Send"}))) return;
    busyRef.current=true;setBusy(true);setError('');
    try {
      await store.syncNow();
      if (purchases.data?.emailConfigured) {
        if (!user) throw new Error('Logg inn før du sender invitasjonen.');
        const result=await billingRequest<{sent:number;failed:string[]}>(user.id,'send-invitation',{orderId:order.id,calendarId:calendar.id,emails:address,message:order.message,replace:true});
        if (result.failed.length) throw new Error(`Adressen er endret, men e-posten til ${address} kunne ikke sendes. Prøv «Send e-post på nytt».`);
        store.toast(`Delingen er flyttet til ${address}, og e-posten er sendt.`);
      } else {
        const {data,error}=await rpcForUser(user?.id ?? null,'change_luke_share_email',{p_order_id:order.id,p_email:address});
        if (error) throw error;
        location.assign(emailInvitation({email:address,title:calendar.title,message:order.message,sender:calendar.sender || store.data.preferences.name,link:`${location.origin}/receive#invite=${data.token}`}).href);
      }
      setChanging(null);setNewEmail('');
      await Promise.all([invitations.refresh(),purchases.refresh().catch(()=>{})]);
    } catch(error) {setError(authMessage(error));}
    finally {busyRef.current=false;setBusy(false);}
  }
  if (collaborating) return <CollaboratorComposer calendar={calendar} onBack={()=>setCollaborating(false)} onDone={()=>setCollaborating(false)}/>;
  if (composing) return <SharePurchaseFlow calendar={calendar} source={purchases} initialOrderId={purchaseId} onBack={()=>{setComposing(false);setPurchaseId(undefined);}} onDone={()=>{setComposing(false);setPurchaseId(undefined);void invitations.refresh();}}/>;
  if (removing) return <Dialog title="Fjerne kjøpet?" onClose={()=>{if(!busy) setRemoving(null);}}>
    <div className="dialog-content">
      <p>{SHARE_PLANS[removing.kind].name} · {removing.discountAmount === removing.amount ? 'gratis med rabattkode' : SHARE_PLANS[removing.kind].price} blir fjernet fra «{calendar.title}». Kjøpet går tapt og kan ikke gjenopprettes{removing.discountAmount === removing.amount ? '' : ', og du får ikke pengene tilbake'}. Vil du dele senere, må du kjøpe en ny deling eller bruke en ny rabattkode.</p>
      <div className="dialog-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={()=>setRemoving(null)}>Behold kjøpet</button>
        <button type="button" className="button danger" disabled={busy} onClick={()=>void removeOrder(removing)}>{busy ? 'Fjerner …' : 'Fjern kjøpet'}</button>
      </div>
    </div>
  </Dialog>;
  return <Dialog key="sharing" title="Del kalenderen" onClose={()=>{if(!busy) onClose();}}>
    <div className="share-content">
      <h3>{calendar.title}</h3>
      <p className="muted">{completedCount(calendar)} av 24 luker er fylt.</p>
      {store.cloud ? <>
        <button type="button" className="button primary full" disabled={busy} onClick={()=>{setError('');setPurchaseId(undefined);setComposing(true);}}><Icon name="share" size={17}/>Del med mottaker</button>
        <button type="button" className="button secondary full" disabled={busy} onClick={()=>{setError('');setCollaborating(true);}}><Icon name="user" size={17}/>Inviter samarbeidspartner</button>
        <p className="share-edit-note"><strong>OBS!</strong> Du kan fortsatt redigere kalenderen etter at den er delt. Endringene oppdateres automatisk hos mottakerne. Husk å be mottakerne sjekke søppelposten hvis invitasjonen ikke dukker opp.</p>
        <CollaboratorList calendarId={calendar.id}/>
        {(()=>{
          const orders=(purchases.data?.orders ?? []).filter(o=>o.status==='pending' || (o.status==='paid' && !o.used));
          if (!orders.length) return null;
          return <section className="share-purchases" aria-label="Dine kjøp"><h4>Dine kjøp</h4>{orders.map(order=>{
          const price=order.discountAmount === order.amount ? 'Gratis med rabattkode' : SHARE_PLANS[order.kind].price;
          const person=order.kind==='person', editing=changing===order.id, count=order.linkCount ?? 0;
          if (order.status==='pending') return <div key={order.id} className="share-order">
            <div><strong>{SHARE_PLANS[order.kind].name} · {price}</strong><span>Betaling ikke fullført</span></div>
            <div className="share-order-actions">
              <button type="button" className="button secondary small-button" disabled={busy} onClick={()=>{setPurchaseId(order.id);setComposing(true);}}>Fortsett</button>
              <button type="button" className="button danger small-button" disabled={busy} onClick={()=>{setError('');setRemoving(order);}}>Fjern kjøpet</button>
            </div>
          </div>;
          const detail=person
            ? order.emails ? `Sendt til ${order.emails[0]} · ikke åpnet ennå` : 'Ikke brukt ennå'
            : `${count} har koblet seg til${order.emails ? ` · ${order.emails.length} invitert på e-post` : ''}${order.linkToken && !order.linkActive ? ' · lenken er slått av' : ''}`;
          return <div key={order.id} className={`share-order share-order-link${editing ? ' is-editing' : ''}`}>
            <div><strong>{person ? 'Engangslenke' : 'Lenke · Gruppe'}</strong><span>{detail}</span></div>
            {editing ? <form className="share-order-change" onSubmit={event=>{event.preventDefault();void changeEmail(order);}}>
              <label>Ny e-postadresse<input type="email" autoComplete="email" inputMode="email" maxLength={254} required placeholder="navn@eksempel.no" value={newEmail} disabled={busy} onChange={event=>setNewEmail(event.target.value)}/></label>
              <div className="share-order-actions"><button type="button" className="button secondary small-button" disabled={busy} onClick={()=>{setChanging(null);setNewEmail('');}}>Avbryt</button><button type="submit" className="button primary small-button" disabled={busy || !newEmail.trim()}>{purchases.data?.emailConfigured ? 'Send til ny adresse' : 'Åpne e-postutkast'}</button></div>
            </form> : <div className="share-order-actions">
              {!person && order.linkToken && <label className="share-link-switch" title={order.linkActive ? 'Slå av lenken' : 'Slå på lenken'}><span>{order.linkActive ? 'Aktiv' : 'Av'}</span><span className="switch-label"><input type="checkbox" aria-label="Lenken er aktiv" checked={!!order.linkActive} disabled={busy} onChange={event=>void setLinkActive(order,event.target.checked)}/><span className="switch"/></span></label>}
              <button type="button" className="button secondary small-button" disabled={busy || (!!order.linkToken && !order.linkActive)} onClick={()=>void copyLink(order)}><Icon name="copy" size={15}/>Kopier lenke</button>
              {person && !!order.emails ? <button type="button" className="button secondary small-button" disabled={busy} onClick={()=>{setError('');setNewEmail('');setChanging(order.id);}}><Icon name="edit" size={14}/>Endre e-post</button> : null}
              <button type="button" className="button secondary small-button" disabled={busy} onClick={()=>{setPurchaseId(order.id);setComposing(true);}}><Icon name="message" size={15}/>{order.emails ? purchases.data?.emailConfigured ? 'Send e-post på nytt' : 'Åpne e-postutkast' : 'Send e-post'}</button>
              {!order.emails && !count && <button type="button" className="icon-button invitation-remove" aria-label="Fjern kjøpet" title="Fjern kjøpet" disabled={busy} onClick={()=>{setError('');setRemoving(order);}}><Icon name="trash" size={15}/></button>}
            </div>}
          </div>;
        })}</section>;
        })()}
        {purchases.error && <p className="form-error" role="alert">{purchases.error}<button type="button" className="text-link" onClick={()=>void purchases.refresh().catch(()=>{})}>Prøv igjen</button></p>}
        {(()=>{
          const items=invitations.items?.filter(item=>!item.blocked), blocked=invitations.items?.filter(item=>item.blocked) ?? [];
          return <>
          <section className="invitation-list-section" aria-label="Invitasjoner">
          <h4>Invitasjoner <span>{items?.length ?? ''}</span></h4>
          {invitations.error ? <p className="form-error" role="alert">{invitations.error}<button className="text-link" type="button" onClick={()=>void invitations.refresh()}>Prøv igjen</button></p> : !items ? <p className="field-help" role="status">Henter invitasjoner …</p> : !items.length ? <p className="field-help">Ingen invitasjoner ennå.</p> : <ul className="invitation-list">{items.map(item=>item.link ? <li key={`link-${item.orderId}`}>
            <div><strong>Lenke</strong><span>Gruppe · {item.count ?? 0} har koblet seg til{item.active ? '' : ' · slått av'}</span></div>
            {(item.count ?? 0)>0 && <button className="button secondary small-button" type="button" aria-expanded={openLink===item.orderId} onClick={()=>setOpenLink(openLink===item.orderId ? null : item.orderId!)}>{openLink===item.orderId ? 'Skjul' : 'Vis alle'}</button>}
            <button className="icon-button invitation-remove" type="button" aria-label="Fjern lenken og alle som kom inn via den" title="Fjern lenken" disabled={busy} onClick={()=>void revokeLink(item.orderId!,item.count ?? 0)}><Icon name="trash" size={16}/></button>
            {openLink===item.orderId && <MemberList calendarId={calendar.id} ids={item.members ?? []} busy={busy} onRemove={removeMember}/>}
          </li> : <li key={item.email}>
            <div><strong>{item.email}</strong><span>{item.kinds.includes('group') ? 'Gruppe' : 'Enkeltperson'} · {item.hasAccess ? 'Har kalenderen' : item.accepted ? 'Kan legges til igjen' : 'Ikke åpnet'}</span></div>
            <button className="icon-button invitation-remove" type="button" aria-label={`Trekk tilbake invitasjonen til ${item.email}`} title="Trekk tilbake invitasjonen" disabled={busy} onClick={()=>void revoke(item.email)}><Icon name="trash" size={16}/></button>
          </li>)}</ul>}
          </section>
          {!!blocked.length && <section className="invitation-list-section blocked-list-section" aria-label="Blokkerte kontoer">
            <h4>Blokkerte kontoer <span>{blocked.length}</span></h4>
            <p className="field-help">Disse kan ikke koble seg til med lenke eller invitasjon. Angre for å slippe dem inn igjen.</p>
            <ul className="member-list blocked-list">{blocked.map(item=><li key={`blocked-${item.email}`}>
              <strong title={item.name || item.email}>{item.name ? shortName(item.name) : '–'}</strong>
              <span title={item.email}>{item.email}</span>
              <button className="button secondary small-button" type="button" disabled={busy} onClick={()=>void unblock(item.email,item.name)}>Angre</button>
            </li>)}</ul>
          </section>}
          </>;
        })()}
        <div className="share-section-rule" aria-hidden="true"/>
        {!confirmStop ? <button className="button secondary full" type="button" disabled={busy} onClick={()=>setConfirmStop(true)}>Stopp deling</button> : <div className="info-box"><p>Dette avslutter alle invitasjoner og fjerner mottakernes og samarbeidspartnernes tilgang. Fremdrift og quizforsøk beholdes.</p><div className="account-action-row"><button className="button secondary" type="button" disabled={busy} onClick={()=>setConfirmStop(false)}>Avbryt</button><button className="button danger" type="button" disabled={busy} onClick={()=>void stop()}>Stopp delingen</button></div></div>}
      </> : <div className="info-box"><strong>Logg inn for å dele</strong><p>Legg kalenderen på en konto først. Da følger nye endringer med hos mottakeren.</p><Link className="button primary full" href="/settings" onClick={onClose}>Til konto<Icon name="user" size={17}/></Link></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button secondary full" type="button" disabled={busy} onClick={async()=>{
        if(busyRef.current) return;
        busyRef.current=true;setBusy(true);setError('');
        try {await downloadJson({version:1,calendars:[calendar],preferences:store.data.preferences},`luke-kalender-${calendar.year}.json`);store.toast('Kalenderfilen er lastet ned.');}
        catch(error){setError(authMessage(error));}finally{busyRef.current=false;setBusy(false);}
      }}><Icon name="download" size={17}/>Last ned sikkerhetskopi</button>
      <p className="field-help">Kun til eget bruk. Sikkerhetskopien inneholder også luker som ennå ikke har åpnet.</p>
    </div>
  </Dialog>;
}

/** Mottakerne som kom inn via denne lenken: kort navn og full e-post på hver rad, med slett-knapp. */
function MemberList({calendarId,ids,busy,onRemove}:{calendarId:string;ids:string[];busy:boolean;onRemove:(name:string,email:string,refresh:()=>Promise<void>)=>Promise<void>}) {
  // Hentes direkte (ingen egen sanntidskanal: Personer-panelet har allerede en med samme navn).
  const {user}=useAccount();
  const [state,setState]=useState<{people?:Participant[];error:string}>({error:''});
  const load=useRef(async()=>{});
  load.current=async()=>{
    try {const {data,error}=await rpcForUser(user?.id ?? null,'get_luke_participants',{p_calendar_id:calendarId});if(error) throw error;
      setState({people:(data as Participants).participants,error:''});}
    catch(error){setState(previous=>({...previous,error:authMessage(error)}));}
  };
  useEffect(()=>{void load.current();},[calendarId,user?.id]);
  const source={refresh:()=>load.current()};
  const people=(state.people ?? []).filter(person=>person.role!=='collaborator' && person.email && ids.includes(person.id)).sort((a,b)=>a.name.localeCompare(b.name,'nb'));
  if (state.error) return <p className="form-error member-list-status" role="alert">{state.error}</p>;
  if (!state.people) return <p className="field-help member-list-status" role="status">Henter personer …</p>;
  return <ul className="member-list">{people.map(person=><li key={person.id}>
    <strong title={person.name}>{shortName(person.name)}</strong>
    <span title={person.email}>{person.email}</span>
    <button className="icon-button member-remove" type="button" aria-label={`Fjern ${person.name}`} title="Fjern" disabled={busy} onClick={()=>void onRemove(person.name,person.email!,source.refresh)}><Icon name="trash" size={14}/></button>
  </li>)}</ul>;
}
