"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAccount } from "./account-provider";
import { useStore } from "./provider";
import { AvatarPicker } from "./avatar-picker";
import { authMessage } from "@/lib/cloud/client";
import type { Avatar } from "@/lib/avatar";

/** Etter innlogging via en delingslenke: når kalenderen er åpnet, kommer avatarredigeringen opp med en gang. */
export function JoinAvatarHost() {
  const account = useAccount(), store = useStore(), pathname = usePathname();
  const [draft, setDraft] = useState<Avatar | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => {
    if (!account.user || !account.avatar || !pathname?.startsWith("/calendar/")) return;
    let fresh = false;
    try { fresh = sessionStorage.getItem("luke:join-avatar") === "1"; if (fresh) sessionStorage.removeItem("luke:join-avatar"); } catch {}
    if (fresh) setDraft(account.avatar);
  }, [account.user?.id, account.avatar !== null, pathname]);
  if (!draft) return null;
  return <AvatarPicker value={draft} onChange={setDraft} busy={busy} error={error} onClose={() => setDraft(null)} onSave={() => {
    setBusy(true); setError("");
    void account.saveAvatar({ ...draft, hatColor: draft.color }).then(() => { setDraft(null); store.toast("Avataren din er lagret."); })
      .catch((failure) => setError(authMessage(failure))).finally(() => setBusy(false));
  }} />;
}
