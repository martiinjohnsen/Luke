"use client";
import { useEffect, useState } from "react";
import { Dialog } from "./dialog";
import { setStartConfirmHandler } from "@/lib/center-competition";

/** Bekreftelsen før en konkurranse startes, i samme stil som de andre dialogene (f.eks. «Slette kalenderen?»). */
export function StartConfirmHost() {
  const [pending, setPending] = useState<((ok: boolean) => void) | null>(null);
  useEffect(() => setStartConfirmHandler(() => new Promise<boolean>((resolve) => setPending(() => resolve))), []);
  if (!pending) return null;
  return <StartConfirm onDone={(ok) => { pending(ok); setPending(null); }} />;
}

function StartConfirm({ onDone }: { onDone: (ok: boolean) => void }) {
  // Vinduet åpnes og lukkes som en vanlig dialog (ikke ut av og inn i startknappen), 10. des. 2026.
  return (
    <Dialog title="Start oppgaven?" onClose={() => onDone(false)} origin={null}>
      <div className="dialog-content">
        <p>Er du sikker på at du har lest instruksene nøye og vil starte?</p>
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={() => onDone(false)}>Gå tilbake</button>
          <button type="button" className="button primary" onClick={() => onDone(true)}>Start</button>
        </div>
      </div>
    </Dialog>
  );
}
