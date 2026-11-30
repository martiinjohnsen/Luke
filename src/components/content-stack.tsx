"use client";
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { blockNames, blockKind, moveDoorBlock, type DoorBlockId } from "@/lib/model";
import { Icon, type IconName } from "./icons";
type Drag = {
  block: DoorBlockId;
  pointer: number;
  y: number;
  target: number;
};
export function ContentStack({
  order,
  onOrderChange,
  onRemove,
  renderBlock,
  revealKey=0,
  labelFor,
  iconFor,
}: {
  revealKey?:number;
  /** Visningsnavn per blokk (f.eks. «Tidsquiz»); standard er blokktypens navn. */
  labelFor?: (block: DoorBlockId) => string;
  /** Ikonet ved siden av overskriften (bare i redigeringen). */
  iconFor?: (block: DoorBlockId) => IconName;
  order: DoorBlockId[];
  onOrderChange: (order: DoorBlockId[]) => void;
  onRemove: (block: DoorBlockId) => void;
  renderBlock: (block: DoorBlockId) => ReactNode;
}) {
  const prefix=useId();
  const label=(block:DoorBlockId)=>labelFor?.(block) ?? blockNames[blockKind(block)];
  // Alt starter minimert når luka åpnes (bedre oversikt); validering viser alt igjen (revealKey).
  const [collapsed,setCollapsed]=useState<Set<DoorBlockId>>(()=>new Set(order));
  const firstReveal=useRef(revealKey);
  useLayoutEffect(()=>{if(revealKey!==firstReveal.current) setCollapsed(new Set());},[revealKey]);
  // Nye blokker (lagt til nå) starter minimert; fjernede glemmes.
  const known=useRef(new Set(order));
  useLayoutEffect(()=>{
    const added=order.filter(id=>!known.current.has(id));known.current=new Set(order);
    setCollapsed(previous=>{const next=new Set([...previous].filter(id=>order.includes(id)));added.forEach(id=>next.add(id));return next.size===previous.size && !added.length ? previous : next;});
  },[order.join("|")]);
  const root = useRef<HTMLDivElement>(null),
    rows = useRef(new Map<DoorBlockId, HTMLElement>()),
    active = useRef<Drag | null>(null),
    orderRef = useRef(order),
    changeRef = useRef(onOrderChange),
    pointerY = useRef(0);
  orderRef.current = order;
  changeRef.current = onOrderChange;
  const [drag, setDrag] = useState<Drag | null>(null),
    [announcement, setAnnouncement] = useState("");
  function updateDrag(value: Drag | null) {
    active.current = value;
    setDrag(value);
  }
  function complete(cancel = false) {
    const current = active.current;
    if (!current) return;
    updateDrag(null);
    if (!cancel) {
      changeRef.current(
        moveDoorBlock(
          orderRef.current,
          orderRef.current.indexOf(current.block),
          current.target,
        ),
      );
      setAnnouncement(
        `${label(current.block)} er flyttet til plass ${current.target + 1}.`,
      );
    }
  }
  function start(event: PointerEvent<HTMLButtonElement>, block: DoorBlockId) {
    if (event.button !== 0 || orderRef.current.length < 2) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerY.current = event.clientY;
    updateDrag({
      block,
      pointer: event.pointerId,
      y: event.clientY,
      target: orderRef.current.indexOf(block),
    });
  }
  function move(event: { pointerId: number; clientY: number }) {
    const current = active.current;
    if (!current || event.pointerId !== current.pointer) return;
    pointerY.current = event.clientY;
    const others = orderRef.current.filter((block) => block !== current.block);
    let target = others.findIndex((block) => {
      const box = rows.current.get(block)?.getBoundingClientRect();
      return box && event.clientY < box.top + box.height / 2;
    });
    if (target < 0) target = others.length;
    updateDrag({ ...current, y: event.clientY, target });
  }
  useEffect(() => {
    const release = (event: globalThis.PointerEvent) => {
      if (active.current?.pointer === event.pointerId) complete();
    };
    const cancel = () => complete(true);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && active.current) {
        event.preventDefault();
        event.stopPropagation();
        complete(true);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
    window.addEventListener("keydown", escape, true);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("keydown", escape, true);
    };
  }, []);
  useEffect(() => {
    if (!drag) return;
    const scroller = root.current?.closest<HTMLElement>(".dialog-scroll");
    let frame: number;
    const scroll = () => {
      if (scroller) {
        const box = scroller.getBoundingClientRect(),
          y = pointerY.current,
          direction = y < box.top + 110 ? -1 : y > box.bottom - 90 ? 1 : 0;
        if (direction) scroller.scrollTop += direction * 7;
      }
      frame = requestAnimationFrame(scroll);
    };
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [Boolean(drag)]);
  const target = drag
    ? order.filter((block) => block !== drag.block)[drag.target]
    : undefined;
  return (
    <div ref={root} className={`content-stack ${drag ? "is-sorting" : ""}`}>
      <span className="sr-only" role="status">
        {announcement}
      </span>
      {order.length>1 && <div className="content-stack-tools"><button type="button" className="button secondary small-button" aria-expanded={collapsed.size!==order.length} onClick={()=>setCollapsed(collapsed.size===order.length ? new Set() : new Set(order))}>{collapsed.size===order.length ? "Vis alle" : "Minimer alle"}<Icon name="chevron" size={14} style={{rotate:collapsed.size===order.length ? "0deg" : "90deg"}}/></button></div>}
      {order.map((block, index) => (
        <Fragment key={block}>
        {drag && target === block && <div className="block-drop-slot" aria-hidden="true" />}
        <section
          key={block}
          ref={(element) => {
            if (element) rows.current.set(block, element);
            else rows.current.delete(block);
          }}
          className={`content-block ${collapsed.has(block) ? "is-collapsed" : ""} ${drag?.block === block ? "drag-source" : ""} ${target === block ? "drop-before" : ""}`}
          data-block={blockKind(block)} data-block-id={block}
        >
          <header className="content-block-header">
            <h3>{iconFor && <Icon name={iconFor(block)} size={20} className="block-head-icon" />}{label(block)}</h3>
            <button type="button" className="icon-button block-collapse" aria-expanded={!collapsed.has(block)} aria-controls={`${prefix}-${block}`} aria-label={`${collapsed.has(block) ? "Vis" : "Minimer"} ${label(block).toLocaleLowerCase("nb")}`} onClick={()=>setCollapsed(previous=>{const next=new Set(previous);if(next.has(block)) next.delete(block);else next.add(block);return next;})}><Icon name="chevron" size={16} style={{rotate:collapsed.has(block) ? "0deg" : "90deg"}}/></button>
            <span className="block-position">{index + 1}</span>
            <button
              type="button"
              className="block-remove"
              aria-label={`Fjern ${label(block).toLocaleLowerCase("nb")}`}
              onClick={() => onRemove(block)}
            >
              <Icon name="trash" size={16} />
              <span>Fjern</span>
            </button>
            <button
              type="button"
              className="block-grip"
              aria-label={`Flytt ${label(block).toLocaleLowerCase("nb")}. Dra eller bruk pil opp og ned.`}
              title="Dra for å endre rekkefølge. Du kan også bruke piltastene."
              disabled={order.length < 2}
              onPointerDown={(event) => start(event, block)}
              onPointerUp={() => complete()}
              onPointerCancel={() => complete(true)}
              onLostPointerCapture={() => complete()}
              onKeyDown={(event) => {
                const next =
                  event.key === "ArrowUp"
                    ? index - 1
                    : event.key === "ArrowDown"
                      ? index + 1
                      : event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? order.length - 1
                          : -1;
                if (next < 0 || next >= order.length) return;
                event.preventDefault();
                onOrderChange(moveDoorBlock(order, index, next));
                setAnnouncement(
                  `${label(block)} er flyttet til plass ${next + 1}.`,
                );
              }}
            >
              <svg
                viewBox="0 0 24 24"
                width="21"
                height="21"
                aria-hidden="true"
                fill="currentColor"
              >
                {[7, 12, 17].flatMap((y) =>
                  [9, 15].map((x) => (
                    <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />
                  )),
                )}
              </svg>
            </button>
          </header>
          <div id={`${prefix}-${block}`} className="content-block-body" hidden={!!drag || collapsed.has(block)}>
            {renderBlock(block)}
          </div>
        </section>
        </Fragment>
      ))}
      {drag && (
        <>
          {target === undefined && <div className="block-drop-slot" aria-hidden="true" />}
          <div
            className="block-drag-ghost"
            style={{
              top:
                drag.y - (root.current?.getBoundingClientRect().top ?? 0) - 25,
              left: 0,
              width: "100%",
            }}
            aria-hidden="true"
          >
            <strong>{label(drag.block)}</strong>
            <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="currentColor">{[7, 12, 17].flatMap((y) => [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />))}</svg>
          </div>
        </>
      )}
    </div>
  );
}
