"use client";
import { useEffect, useState } from "react";
import { Dialog } from "./dialog";
import { setStartConfirmHandler } from "@/lib/center-competition";

/** Bekreftelsen før en konkurranse startes, i samme stil som de andre dialogene (f.eks. «Slette kalenderen?»). */
export function StartConfirmHost() {
  const [pending, setPending] = useState<((ok: boolean) => void) | null>(null);
  useEffect(() => setStartConfirmHandler(() => new Promise<boolean>((resolve) => setPending(() => resolve))), []);
  if (!pending) return null;
  const done = (ok: boolean) => { pending(ok); setPending(null); };
  return (
    <Dialog title="Start oppgaven?" onClose={() => done(false)}>
      <div className="dialog-content">
        <p>Er du sikker på at du har lest instruksene nøye og vil starte?</p>
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={() => done(false)}>Gå tilbake</button>
          <button type="button" className="button primary" onClick={() => done(true)}>Start</button>
        </div>
      </div>
    </Dialog>
  );
}
