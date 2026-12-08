"use client";
import { useState } from "react";
import type { AdventCalendar } from "@/lib/model";
import type { WonPrize } from "./prize-reveal";
import {
  calendarCollection,
  type CollectedItem,
} from "@/lib/calendar-collection";
import { Dialog } from "./dialog";
import { leaveQuietly } from "@/lib/motion";
import { GiftCardView } from "./door-content";
import { MediaImage, AudioPlayer } from "./media";
import { Icon } from "./icons";

type Keepsake = Exclude<CollectedItem, { kind: "message" | "activity" }>;
type KeepsakeFilter = "all" | "giftcard" | "image" | "audio" | "link";
const contentLabels = {
  giftcard: { label: "Gavekort", icon: "gift" },
  image: { label: "Bilder", icon: "image" },
  audio: { label: "Lydhilsener", icon: "mic" },
  link: { label: "Lenker", icon: "external" },
} as const;
const category = (item: Keepsake) => item.kind === "video" ? "link" : item.kind;

export function CalendarOverview({
  calendar, opened, available, onClose, onOpenDoor, prizes = [], onOpenPrize,
}: {
  prizes?: readonly WonPrize[];
  onOpenPrize?: (prize: WonPrize) => void;
  contentOnly?: boolean;
  calendar: AdventCalendar;
  opened: readonly number[];
  available: number;
  summary?: unknown;
  onClose: () => void;
  onOpenDoor: (day: number) => void;
}) {
  const [filter, setFilter] = useState<KeepsakeFilter>("all");
  const items = calendarCollection(calendar, opened, available, prizes).filter(
    (item): item is Keepsake => item.kind !== "message" && item.kind !== "activity",
  );
  const kinds = Object.keys(contentLabels) as Exclude<KeepsakeFilter, "all">[];
  return (
    <Dialog title="Kalenderoversikt" onClose={onClose} wide>
      <div className="calendar-overview">
        <p className="overview-intro">Gavekort, bilder, lydhilsener og lenker fra lukene du har åpnet{prizes.length ? " og premiene du har vunnet" : ""}, samlet på ett sted.</p>
          <section aria-label="Innhold fra åpnede luker">
            {items.length > 0 ? (
              <>
                <div className="collection-filters" role="group" aria-label="Vis innholdstype">
                  <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>Alt</button>
                  {kinds.filter((kind) => items.some((item) => category(item) === kind)).map((kind) => (
                    <button key={kind} type="button" aria-pressed={filter === kind} onClick={() => setFilter(kind)}>{contentLabels[kind].label}</button>
                  ))}
                </div>
                <div className="collection-grid">
                  {items.filter((item) => filter === "all" || category(item) === filter).map((item) => (
                    <article className={`collection-item collection-${item.kind}`} key={item.id}>
                      <header>
                        <span title={contentLabels[category(item)].label}><Icon name={contentLabels[category(item)].icon} size={15} /></span>
                        {item.prize
                          ? <button type="button" onClick={() => { const prize = prizes.find((value) => value.day === item.day); if (prize) { leaveQuietly(); onOpenPrize?.(prize); } }} aria-label={`Åpne premien fra ${item.day}. desember`}><Icon name="trophy" size={13} />Premie {item.day}. desember<Icon name="arrow" size={13} /></button>
                          : <button type="button" onClick={() => { leaveQuietly(); onOpenDoor(item.day); }} aria-label={`Åpne luka fra ${item.day}. desember`}>{item.day}. desember<Icon name="arrow" size={13} /></button>}
                      </header>
                      <CollectedContent item={item} />
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="overview-empty"><Icon name="gift" size={30} /><h3>Overraskelsene dine samles her</h3><p>Når du åpner luker med gavekort, bilder eller lenker, finner du dem igjen her.</p></div>
            )}
          </section>
      </div>
    </Dialog>
  );
}

function CollectedContent({ item }: { item: Keepsake }) {
  switch (item.kind) {
    case "giftcard":
      return <GiftCardView gift={item.gift} compact />;
    case "video":
      return <a className="button secondary collection-link" href={item.url} target="_blank" rel="noopener noreferrer"><Icon name="video" size={18} /><span>{item.title || "Se video"}</span><Icon name="external" size={15} /></a>;
    case "image":
      return <MediaImage className="collection-image" src={item.src} alt={item.alt} loading="lazy" />;
    case "audio":
      return <AudioPlayer src={item.src}/>;
    case "link":
      return <a className="button secondary collection-link" href={item.url} target="_blank" rel="noopener noreferrer"><span>{item.label}</span><Icon name="external" size={17} /></a>;
  }
}
