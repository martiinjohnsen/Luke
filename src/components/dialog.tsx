"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";
import { installDialogLayout } from "@/lib/dialog-layout";
import { closeDialog, openDialog, recentTrigger, usedPointer, type DialogEnter } from "@/lib/motion";
export function Dialog({
  title,
  onClose,
  children,
  wide = false,
  className = "",
  overlay,
  footer,
  actions,
  origin,
  enter = "origin",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  className?: string;
  overlay?: ReactNode;
  footer?: ReactNode;
  actions?: ReactNode;
  /** Knappen vinduet kommer ut av og lukkes inn i. Uten: knappen som nettopp ble trykket. null: ingen. */
  origin?: Element | null | (() => Element | null);
  /** «zoom»: vinduet kommer fram fra midten (etter at en luke eller gave er åpnet). */
  enter?: DialogEnter;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Knappen huskes når vinduet åpnes (en funksjon slår opp på nytt når vinduet lukkes).
  const [source] = useState(() => {
    if (typeof origin === "function") return { current: origin };
    const fixed = origin === undefined ? recentTrigger() : origin;
    return { current: () => fixed };
  });
  // Lukkes: en kopi krymper tilbake inn i knappen (mens vinduet fortsatt er på siden).
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => { if (dialog) closeDialog(dialog, () => source.current()); };
  }, []);
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement;
    const dialog = ref.current;
    if (!dialog) return;
    // Measure before showModal can focus a field and open the keyboard.
    const stopLayout = installDialogLayout(dialog);
    dialog.showModal();
    openDialog(dialog, source.current(), enter);
    // Ikke vis fokusring på første knapp når vinduet åpnes; skrivefelt med autofokus beholder fokus.
    const first = document.activeElement;
    if (first instanceof HTMLElement && dialog.contains(first) && !first.matches("input, textarea, select, [contenteditable]")) {
      dialog.focus({ preventScroll: true });
    }
    const resizeEffects = () => dialog.style.setProperty("--dialog-effect-height", `${dialog.clientHeight}px`);
    resizeEffects();
    const observer = new ResizeObserver(resizeEffects);
    observer.observe(dialog);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      stopLayout();
      observer.disconnect();
      document.body.style.overflow = previousOverflow;
      // Tilbake til knappen som åpnet vinduet; med mus eller finger uten fokusring (den lilla ringen rundt knappen).
      returnFocus.current?.focus({ preventScroll: true, ...(usedPointer() ? { focusVisible: false } : {}) } as FocusOptions);
    };
  }, []);
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      className={`dialog ${wide ? "dialog-wide" : ""} ${className}`}
      aria-label={title}
      onCancel={(event) => {
        if(event.target!==event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          event.clientX !== 0 &&
          event.clientY !== 0
        ) {
          const box = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          )
            onClose();
        }
      }}
    >
      <div className="dialog-header">
        <h2>{title}</h2>
        {actions && <div className="dialog-header-actions">{actions}</div>}
        <button
          type="button"
          className="icon-button"
          aria-label="Lukk dialog"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="dialog-scroll" tabIndex={0}>
        {children}
      </div>
      {footer && <div className="dialog-footer">{footer}</div>}
      {overlay && <div className="dialog-effects">{overlay}</div>}
    </dialog>
  );
}
