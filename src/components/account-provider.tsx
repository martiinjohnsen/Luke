"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { cloudConfigured, supabase, authMessage, clientForUser, rpcForUser } from "@/lib/cloud/client";
import { defaultAvatar, isAvatar, type Avatar } from "@/lib/avatar";
type Account = {
  user: User | null;
  avatar: Avatar | null;
  saveAvatar: (avatar:Avatar)=>Promise<void>;
  ready: boolean;
  configured: boolean;
  recovery: boolean;
  error: string;
  finishRecovery: () => void;
};
const AccountContext = createContext<Account | null>(null);
export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("Kontotjenesten mangler.");
  return value;
}
export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [avatar,setAvatar]=useState<Avatar|null>(null);
  const [ready, setReady] = useState(!cloudConfigured);
  const [error, setError] = useState("");
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    if(!user) {setAvatar(null);return;}
    let alive=true;
    void clientForUser(user.id).then(client=>client.from("luke_profiles").select("avatar").eq("user_id",user.id).maybeSingle())
      .then(async ({data,error})=>{
        if(!alive || error) return;
        if(isAvatar(data?.avatar)) {setAvatar(data.avatar);return;}
        const first=defaultAvatar(user.id);
        const saved=await rpcForUser(user.id,"set_luke_avatar",{p_avatar:first});
        if(alive && !saved.error) setAvatar(first);
      })
      .catch(()=>{});
    return ()=>{alive=false;};
  },[user?.id]);
  async function saveAvatar(value:Avatar) {
    if(!user || !isAvatar(value)) throw new Error("Ugyldig avatar.");
    const {error}=await rpcForUser(user.id,"set_luke_avatar",{p_avatar:value});
    if(error) throw error;
    setAvatar(value);
  }
  useEffect(() => {
    if (!cloudConfigured) return;
    let active = true;
    const {
      data: { subscription },
    } = supabase().auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setReady(true);
      setError("");
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_OUT") setRecovery(false);
    });
    void supabase()
      .auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError(authMessage(error));
        setUser(data.session?.user ?? null);
        setReady(true);
      })
      .catch((error) => {
        if (active) {
          setError(authMessage(error));
          setReady(true);
        }
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  return (
    <AccountContext.Provider
      value={{
        user,
        avatar,
        saveAvatar,
        ready,
        configured: cloudConfigured,
        recovery,
        error,
        finishRecovery: () => setRecovery(false),
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}
