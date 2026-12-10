"use client";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "./dialog";
import { setStartConfirmHandler } from "@/lib/center-competition";
import { recentTrigger } from "@/lib/motion";

/** Bekreftelsen før en konkurranse startes, i samme stil som de andre dialogene (f.eks. «Slette kalenderen?»). */
export function StartConfirmHost() {
  const [pending, setPending] = useState<((ok: boolean) => void) | null>(null);
  useEffect(() => setStartConfirmHandler(() => new Promise<boolean>((resolve) => setPending(() => resolve))), []);
  if (!pending) return null;
  return <StartConfirm onDone={(ok) => { pending(ok); setPending(null); }} />;
}

function StartConfirm({ onDone }: { onDone: (ok: boolean) => void }) {
  // Vinduet kommer ut av startknappen. «Gå tilbake»: det går inn i knappen igjen. «Start»: knappen blir til spillet
  // (rammen vokser), så vinduet tones bare bort. Før krympet en mørk plate inn i rammen mens den vokste (10. des. 2026).
  const [trigger] = useState(() => recentTrigger());
  const started = useRef(false);
  const done = (ok: boolean) => { started.current = ok; onDone(ok); };
  return (
    <Dialog title="Start oppgaven?" onClose={() => done(false)} origin={() => (started.current ? null : trigger)}>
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
