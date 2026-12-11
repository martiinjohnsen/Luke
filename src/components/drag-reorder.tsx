"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Drag = { index: number; over: number; x: number; y: number; dx: number; dy: number; width: number; height: number; moved: boolean };

/**
 * Dra for å endre rekkefølge. Elementet som dras løftes og følger pekeren
 * (en kopi i et eget lag), mens plassen det vil havne på står åpen som en
 * stiplet luke i listen helt til man slipper.
 */
export function useDragReorder({ onMove, onDrop, onTap, disabled = false }: {
  /** Flytt mens man drar (lister). */
  onMove?: (from: number, to: number) => void;
  /** Bytt plass når man slipper (puslespill): `over` viser hvor den havner imens. */
  onDrop?: (from: number, to: number) => void;
  onTap?: (index: number) => void;
  disabled?: boolean;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const container = useRef<HTMLElement | null>(null);
  const current = useRef<Drag | null>(null);
  useEffect(() => {
    if (!drag) return;
    document.documentElement.classList.add("is-drag-reordering");
    return () => document.documentElement.classList.remove("is-drag-reordering");
  }, [drag !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  function start(event: React.PointerEvent<HTMLElement>, index: number, item?: HTMLElement | null) {
    if (disabled || (event.pointerType === "mouse" && event.button !== 0)) return;
    const element = item ?? (event.currentTarget.closest("[data-drag-box]") as HTMLElement | null) ?? (event.currentTarget.closest("[data-drag-item]") as HTMLElement | null) ?? event.currentTarget;
    const box = element.getBoundingClientRect();
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    // Ingen tekstmarkering mens man drar (iOS markerer ellers teksten fingeren glir over).
    document.documentElement.classList.add("is-drag-reordering");
    window.getSelection()?.removeAllRanges();
    current.current = { index, over: index, x: event.clientX, y: event.clientY, dx: event.clientX - box.left, dy: event.clientY - box.top, width: box.width, height: box.height, moved: false };
    setDrag(current.current);
    // Følg pekeren i hele vinduet: når ordene bytter plass, flyttes elementet i DOM-en og kan
    // miste pekerfangsten, og da kom slippet aldri fram (man måtte klikke igjen på PC).
    const pointer = event.pointerId;
    const onMove = (next: PointerEvent) => { if (next.pointerId !== pointer) return; if (next.pointerType === "mouse" && next.buttons === 0) { finish(); return; } moveRef.current(next); };
    const onUp = (next: PointerEvent) => { if (next.pointerId === pointer) finish(); };
    const onCancel = (next: PointerEvent) => { if (next.pointerId === pointer) finish(true); };
    const onBlur = () => finish(true);
    const noSelect = (next: Event) => next.preventDefault();
    function finish(cancel = false) {
      document.removeEventListener("selectstart", noSelect, true);
      window.getSelection()?.removeAllRanges();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
      window.removeEventListener("blur", onBlur);
      if (cancel) { current.current = null; setDrag(null); } else endRef.current();
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onCancel, true);
    window.addEventListener("blur", onBlur);
    document.addEventListener("selectstart", noSelect, true);
  }
  function move(event: { clientX: number; clientY: number }) {
    const state = current.current;
    if (!state || !container.current) return;
    const moved = state.moved || Math.hypot(event.clientX - (state.x), event.clientY - (state.y)) > 4;
    const items = [...container.current.querySelectorAll<HTMLElement>(":scope > [data-drag-item]")];
    let target = state.index, best = Infinity;
    if (moved) items.forEach((item, position) => {
      const box = item.getBoundingClientRect();
      const distance = Math.hypot(event.clientX - (box.left + box.width / 2), (event.clientY - (box.top + box.height / 2)) * 1.6);
      if (distance < best) { best = distance; target = position; }
    });
    if (onDrop) {
      current.current = { ...state, over: target, x: event.clientX, y: event.clientY, moved };
      setDrag(current.current);
      return;
    }
    if (target !== state.index) onMove?.(state.index, target);
    current.current = { ...state, index: target, over: target, x: event.clientX, y: event.clientY, moved };
    setDrag(current.current);
  }
  function end() {
    const state = current.current;
    current.current = null;
    setDrag(null);
    if (state && !state.moved) onTap?.(state.index);
    else if (state && onDrop && state.over !== state.index) onDrop(state.index, state.over);
  }
  const moveRef = useRef(move), endRef = useRef(end);
  moveRef.current = move; endRef.current = end;
  const handlers = (index: number) => ({
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => start(event, index),
  });
  const lifted = drag?.moved ? drag.index : null;
  const over = drag?.moved ? drag.over : null;
  function ghost(content: ReactNode, className = "") {
    if (!drag?.moved || typeof document === "undefined") return null;
    // Inne i en modal <dialog> (topplaget) må kopien ligge i dialogen, ellers havner den bak.
    const host = (container.current?.closest("dialog") as HTMLElement | null) ?? document.body;
    let offsetX = 0, offsetY = 0;
    if (host !== document.body) {
      const computed = getComputedStyle(host);
      // transform/filter gjør dialogen til referanse for position: fixed.
      if (computed.transform !== "none" || computed.filter !== "none" || computed.backdropFilter !== "none" || computed.willChange.includes("transform") || computed.contain.includes("paint")) {
        const box = host.getBoundingClientRect();
        offsetX = box.left + host.clientLeft; offsetY = box.top + host.clientTop;
      }
    }
    const style: CSSProperties = { left: drag.x - drag.dx - offsetX, top: drag.y - drag.dy - offsetY, width: drag.width, height: drag.height };
    return createPortal(<div className={`drag-ghost ${className}`} style={style} aria-hidden="true">{content}</div>, host);
  }
  return { container, handlers, lifted, over, dragging: drag !== null, ghost };
}
