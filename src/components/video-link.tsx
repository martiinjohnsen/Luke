"use client";
import { useState } from "react";
import { youtubeId } from "@/lib/model";
import { Icon } from "./icons";

/** Knappen «Video» ved siden av «Bilde» og «Spill inn»: åpner feltet for en YouTube-lenke. */
export function VideoLinkButton({ value, open, onOpen, disabled = false }: { value?: string; open: boolean; onOpen: () => void; disabled?: boolean }) {
  if (value || open) return null;
  return <button type="button" className="button secondary small-button" disabled={disabled} onClick={onOpen}><Icon name="video" size={15} />Video</button>;
}

/** Feltet for videolenken (YouTube), som videoen i luka. Mottakeren ser videoen og kan spille den av. */
export function VideoLinkField({ value, open, onChange, onClose, disabled = false }: { value?: string; open: boolean; onChange: (value: string | undefined) => void; onClose: () => void; disabled?: boolean }) {
  const [draft, setDraft] = useState(value ?? "");
  if (!value && !open) return null;
  const text = value ?? draft;
  const bad = !!text.trim() && !youtubeId(text.trim());
  return (
    <div className="video-link-field">
      <label>Videolenke<span className="optional">YouTube</span>
        <input type="url" inputMode="url" maxLength={300} placeholder="https://youtu.be/…" value={text} disabled={disabled} autoFocus={!value}
          onChange={(event) => { const next = event.target.value; setDraft(next); onChange(youtubeId(next.trim()) ? next.trim() : undefined); }} />
      </label>
      {bad && <p className="field-help field-error-text">Lim inn en lenke til en video på YouTube.</p>}
      <button type="button" className="button secondary small-button" disabled={disabled} onClick={() => { setDraft(""); onChange(undefined); onClose(); }}>Fjern video</button>
    </div>
  );
}

/** Hook for å holde feltet åpent mens man skriver (før lenken er gyldig). */
export function useVideoField() {
  const [open, setOpen] = useState(false);
  return { open, show: () => setOpen(true), hide: () => setOpen(false) };
}
