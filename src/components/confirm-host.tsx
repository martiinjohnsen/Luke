"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "./dialog";
import { setConfirmHandler, type ConfirmOptions } from "@/lib/confirm";

/** Viser bekreftelser (askConfirm) i samme stil som de andre dialogene i Luke. */
export function ConfirmHost() {
  const [pending, setPending] = useState<{ options: ConfirmOptions; resolve: (ok: boolean) => void; palette: Element | null } | null>(null);
  useEffect(() => {
    // Spurt fra en kalender: vinduet legges inni kalenderen, så det får kalenderens farger (ikke appens lilla).
    setConfirmHandler((options) => new Promise<boolean>((resolve) => {
      const palette = document.activeElement?.closest(".calendar-palette") ?? document.querySelector(".calendar-palette");
      setPending({ options, resolve, palette });
    }));
    return () => setConfirmHandler(null);
  }, []);
  if (!pending) return null;
  const { options } = pending;
  const done = (ok: boolean) => { pending.resolve(ok); setPending(null); };
  const dialog = (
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
  return pending.palette?.isConnected ? createPortal(dialog, pending.palette) : dialog;
}
