"use client";
import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { MEDIA_BUCKET, mediaPath } from "@/lib/media-reference";
import { clientForUser, authMessage } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
import { AudioControls } from "./audio-controls";
/** Delte, signerte adresser (gyldige i 5 min): samme bilde hentes én gang og vises med en gang overalt. */
const signed = new Map<string, { url: string; at: number }>();
const pending = new Map<string, Promise<string>>();
function cachedUrl(userId: string, path: string) {
  const hit = signed.get(`${userId}:${path}`);
  return hit && Date.now() - hit.at < 200000 ? hit.url : "";
}
async function signedUrl(userId: string, path: string): Promise<string> {
  const key = `${userId}:${path}`;
  const hit = cachedUrl(userId, path);
  if (hit) return hit;
  if (!pending.has(key)) pending.set(key, (async () => {
    try {
      const client = await clientForUser(userId);
      const { data, error } = await client.storage.from(MEDIA_BUCKET).createSignedUrl(path, 300);
      if (error) throw error;
      signed.set(key, { url: data.signedUrl, at: Date.now() });
      return data.signedUrl;
    } finally { pending.delete(key); }
  })());
  return pending.get(key)!;
}
/** Henter og laster bildene på forhånd (f.eks. memorykort før spillet starter). */
export function usePreloadedImages(sources: readonly string[]) {
  const { user } = useAccount();
  useEffect(() => {
    if (!user) return;
    for (const source of sources) {
      const path = mediaPath(source);
      if (!path) { if (source) new Image().src = source; continue; }
      void signedUrl(user.id, path).then((url) => { const image = new Image(); image.src = url; void image.decode?.().catch(() => {}); }).catch(() => {});
    }
  }, [user?.id, sources.join("|")]);
}
export function useMedia(source: string) {
  const { user } = useAccount();
  const path=mediaPath(source);
  const [state,setState] = useState(() => ({ source, userId:user?.id ?? "", url: path && user ? cachedUrl(user.id, path) : "", error:"" }));
  useEffect(() => {
    if (!path || !user) return;
    let active=true;
    const userId=user.id;
    async function refresh() {
      try {
        const url=await signedUrl(userId,path!);
        if(active) setState((previous) => previous.url===url && previous.source===source ? previous : {source,userId,url,error:""});
      } catch(error) { if(active) setState({source,userId,url:"",error:authMessage(error)}); }
    }
    void refresh();
    const timer=setInterval(() => { if(document.visibilityState === "visible") void refresh(); },240000);
    const resume=() => { if(document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange",resume);
    window.addEventListener("online",resume);
    return () => { active=false; clearInterval(timer); document.removeEventListener("visibilitychange",resume); window.removeEventListener("online",resume); };
  },[path,source,user?.id]);
  if(!path) return {url:source,error:""};
  return state.source === source && state.userId === user?.id ? state : {url:"",error:""};
}
export function MediaImage({src,alt,...props}: Omit<ImgHTMLAttributes<HTMLImageElement>,"src"> & {src:string;alt:string}) {
  const media=useMedia(src);
  return media.url ? <img {...props} src={media.url} alt={alt} /> : <p className="media-placeholder" role="status">{media.error || "Henter bildet …"}</p>;
}
export function AudioPlayer({src,label="Lydhilsen",compact=false}:{src:string;label?:string;compact?:boolean}) {
  const media=useMedia(src);
  return <div className={`audio-player${compact ? " is-compact" : ""}`}>{!compact && <span>{label}</span>}{media.url ? <AudioControls key={media.url} url={media.url} label={label}/> : <p className="media-placeholder" role="status">{media.error || "Henter lydhilsenen …"}</p>}</div>;
}
