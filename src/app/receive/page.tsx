"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { decodeCalendar } from "@/lib/share";
import type { AdventCalendar } from "@/lib/model";
import { isReceived } from "@/lib/calendar-library";
import { RecipientView } from "@/components/recipient-view";
import { Icon } from "@/components/icons";
import { BrandLogo } from "@/components/brand";
import { useStore } from "@/components/provider";
import { useAccount } from "@/components/account-provider";
import { inviteToken } from "@/lib/cloud/workspace";
import { clientForUser, authMessage, supabase } from "@/lib/cloud/client";
export default function ReceivePage() {
  const [hash, setHash] = useState<string | null>(null);
  useEffect(() => {
    // Etter Google-innloggingen kommer invitasjonen tilbake i adressen (?invite=…), mens # brukes av innloggingen.
    const read = () => setHash(location.search.includes("invite=") ? "#" + location.search.slice(1) : location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  if (hash === null)
    return (
      <main className="loading-screen">
        <p>Åpner lenken …</p>
      </main>
    );
  const token = inviteToken(hash);
  const collaborator = new URLSearchParams(hash.replace(/^#/, "")).get("role") === "collaborator";
  return token ? <LinkedReceive token={token} collaborator={collaborator} /> : <LegacyReceive />;
}
function LinkedReceive({ token, collaborator }: { token: string; collaborator: boolean }) {
  const account = useAccount(),
    store = useStore(),
    router = useRouter();
  const [error, setError] = useState(""),[switching,setSwitching]=useState(false),[retry,setRetry]=useState(0),[rebinding,setRebinding]=useState(false);
  const mismatch=!collaborator && /annen e-postadresse/i.test(error);
  async function rebind() {
    if(!account.user || rebinding) return;
    setRebinding(true);
    try {
      const scoped = await clientForUser(account.user.id, true);
      const { data, error } = await scoped.rpc("rebind_luke_invite", { p_token: token });
      if (error) throw error;
      try { localStorage.removeItem("luke:pending-invite"); } catch {}
      await store.refresh(true);
      router.replace(`/calendar/${data}/preview`);
    } catch (error) { setError(authMessage(error)); setRebinding(false); }
  }
  // Ny bruker: rett til Google-innloggingen, og tilbake hit med invitasjonen. Avatarredigeringen åpnes når kalenderen er lagt til.
  async function loginWithGoogle() {
    setSwitching(true); setError("");
    try {
      try { localStorage.setItem("luke:pending-invite", token + (collaborator ? "&role=collaborator" : "")); sessionStorage.setItem("luke:join-avatar", "1"); } catch {}
      const back = `${location.origin}/receive?invite=${token}${collaborator ? "&role=collaborator" : ""}`;
      const { data, error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: back, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } } });
      if (error) throw error;
      if (!data.url) throw new Error("Kunne ikke åpne Google. Prøv igjen.");
      location.assign(data.url);
    } catch (error) { setError(authMessage(error)); setSwitching(false); }
  }
  async function chooseAccount() {
    setSwitching(true);
    try {
      await Promise.race([store.syncNow().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 5000))]);
      try {localStorage.setItem("luke:pending-invite",token + (collaborator ? "&role=collaborator" : ""));} catch {}
      const {data,error}=await supabase().auth.signInWithOAuth({provider:"google",options:{redirectTo:`${location.origin}/settings`,skipBrowserRedirect:true,queryParams:{prompt:"select_account"}}});
      if(error) throw error;
      if(!data.url) throw new Error("Kunne ikke åpne Google. Prøv igjen.");
      location.assign(data.url);
    } catch(error) {setError(authMessage(error));setSwitching(false);}
  }
  useEffect(() => {
    try {
      localStorage.setItem("luke:pending-invite", token + (collaborator ? "&role=collaborator" : ""));
    } catch {}
  }, [token, collaborator]);
  useEffect(() => {
    if (!account.user) return;
    setError("");
    let active = true;
    void (async () => {
      const scoped = await clientForUser(account.user!.id, true);
      // Lagre egne endringer først, men la aldri det stoppe koblingen (eksisterende brukere kan ha utkast som må avklares).
      await Promise.race([store.syncNow().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 5000))]);
      if (!active) return;
      const { data, error } = await scoped.rpc(
        collaborator ? "accept_luke_collaborator_invite" : "accept_luke_invite",
        {
          p_token: token,
        },
      );
      if (error) throw error;
      if (!active) return;
      try {
        localStorage.removeItem("luke:pending-invite");
      } catch {}
      await Promise.race([store.refresh(true).catch(() => {}), new Promise((resolve) => setTimeout(resolve, 8000))]);
      if (active) router.replace(`/calendar/${data}${collaborator ? "" : "/preview"}`);
    })().catch((error) => {
      if (active) {
        setError(authMessage(error));
        try {
          localStorage.removeItem("luke:pending-invite");
        } catch {}
      }
    });
    return () => {
      active = false;
    };
  }, [account.user?.id, token, collaborator, router, store.refresh, store.syncNow, retry]);
  return (
    <main className="receive-invitation">
      <div className="settings-card invitation-card">
        <Link href="/calendars" className="brand invitation-brand" aria-label="Luke, til forsiden">
          <BrandLogo />
        </Link>
        <h1>
          {error
            ? "Kalenderen kunne ikke åpnes"
            : account.user || !account.ready
              ? "Henter kalenderen …"
              : "En kalender venter på deg"}
        </h1>
        <p>
          {error ||
            (account.user
              ? collaborator ? "Vi legger den til under Laget av meg." : "Vi legger den til under Delt med meg."
              : collaborator
                ? "Logg inn med Google for å redigere kalenderen sammen med den som inviterte deg."
                : "Logg inn med Google for å åpne kalenderen. Nye endringer fra avsender følger med automatisk.")}
        </p>
        {!account.user && !error && (
          <button type="button" className="button primary full" disabled={switching || !account.ready} onClick={() => void loginWithGoogle()}>
            {switching ? "Åpner Google …" : "Fortsett med Google"}
            <Icon name="user" size={18} />
          </button>
        )}
        {account.user && <p className="field-help">Innlogget som {account.user.email}</p>}
        {mismatch && account.user && <button type="button" className="button primary full" disabled={switching || rebinding} onClick={()=>void rebind()}><Icon name="check" size={17}/>{rebinding ? "Kobler til …" : "Koble invitasjonen til denne Google-kontoen"}</button>}
        {mismatch && account.user && <p className="field-help invitation-rebind-help">Invitasjonen ble sendt til en annen e-postadresse. Kobler du den til denne kontoen, er det denne kontoen som får kalenderen.</p>}
        {error && account.user && !mismatch && <button type="button" className="button primary full" disabled={switching} onClick={()=>setRetry(value=>value+1)}>Prøv igjen med denne kontoen</button>}
        {error && account.user && <button type="button" className="button secondary full" disabled={switching || rebinding} onClick={()=>void chooseAccount()}><Icon name="user" size={17}/>{switching ? "Åpner Google …" : "Velg en annen Google-konto"}</button>}
        {error && !account.user && <button type="button" className="button primary full" disabled={switching} onClick={() => void loginWithGoogle()}>Logg inn med Google</button>}
        <Link href="/calendars" className="button secondary full">
          Til Mine kalendere
        </Link>
      </div>
    </main>
  );
}
function LegacyReceive() {
  const store = useStore();
  const [calendar, setCalendar] = useState<AdventCalendar | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    const read = () => {
      try {
        setCalendar(decodeCalendar(location.hash.slice(1)));
        setError("");
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Kalenderen kunne ikke åpnes.",
        );
        setCalendar(null);
      }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  if (error)
    return (
      <main className="recovery">
        <Icon name="gift" size={36} />
        <h1>Vi mangler litt av lenken</h1>
        <p>{error}</p>
        <Link href="/calendars" className="button primary">
          Til Mine kalendere
          <Icon name="arrow" size={17} />
        </Link>
      </main>
    );
  if (!calendar)
    return (
      <main className="loading-screen">
        <Icon name="sparkles" size={28} />
        <p>Åpner kalenderen …</p>
      </main>
    );
  const existing = store.data.calendars.find(
    (item) =>
      isReceived(item) &&
      item.receivedSourceId === (calendar.receivedSourceId ?? calendar.id),
  );
  return (
    <>
      <div className="legacy-share-note" role="note">
        Dette er en eldre prøvelenke med en kopi av kalenderen. Be avsenderen om
        en ny delingslenke for automatiske oppdateringer.
      </div>
      <RecipientView
        key={calendar.id + calendar.updatedAt}
        calendar={calendar}
        saved={!!existing}
      />
    </>
  );
}
