"use client";
import { useEffect, useState } from "react";
import { Dialog } from "./dialog";
import { setConfirmHandler, type ConfirmOptions } from "@/lib/confirm";

/** Viser bekreftelser (askConfirm) i samme stil som de andre dialogene i Luke. */
export function ConfirmHost() {
  const [pending, setPending] = useState<{ options: ConfirmOptions; resolve: (ok: boolean) => void } | null>(null);
  useEffect(() => {
    setConfirmHandler((options) => new Promise<boolean>((resolve) => setPending({ options, resolve })));
    return () => setConfirmHandler(null);
  }, []);
  if (!pending) return null;
  const { options } = pending;
  const done = (ok: boolean) => { pending.resolve(ok); setPending(null); };
  return (
    <Dialog title={options.title} onClose={() => done(false)}>
      <div className="dialog-content">
        <p>{options.message}</p>
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={() => done(false)}>{options.cancel ?? "Avbryt"}</button>
          <button type="button" className={`button ${options.danger ? "danger" : "primary"}`} onClick={() => done(true)}>{options.confirm ?? "OK"}</button>
        </div>
      </div>
    </Dialog>
  );
}
