"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { GettingStarted } from "@/components/getting-started";
import { PersonFilters } from "@/components/person-filters";
import { AddShowcase, type AddItem } from "@/components/add-picker";
import { blockIcons } from "@/components/block-icons";
import { blockNames, type RepeatableBlockKind } from "@/lib/model";
import { ideaCategories, ideas, plans } from "@/lib/inspiration";
import { startNew } from "@/components/new-calendar";

/** Det som kan ligge bak en luke (samme rekkefølge som i «Legg til»). */
const CONTENT: RepeatableBlockKind[] = ["giftcard", "image", "audio", "video", "link", "map", "activity", "scratch"];
const COMPETITIONS: RepeatableBlockKind[] = ["number", "challenge", "memory", "puzzle", "collect", "reaction", "whack", "spot", "luck", "shell", "tower", "punch", "ring", "rhythm", "steal", "rps", "either", "bid", "middle", "connect", "stack", "sleigh", "higher", "dice", "snowball", "duel", "store", "load"];
const item = (kind: RepeatableBlockKind): AddItem => ({ kind, name: blockNames[kind], icon: blockIcons[kind], disabled: false });
const contentItems = CONTENT.map(item);
const competitionItems: AddItem[] = [{ kind: "quiz", name: "Quiz", icon: "quiz", disabled: false }, { kind: "sentence", name: "Setningsgåte", icon: "words", disabled: false }, ...COMPETITIONS.map(item)];

/**
 * Inspirasjon (10. des. 2026): ideer til lukene (med valgbokser), tre eksempelkalendere, alt som kan legges i en luke
 * med levende forhåndsvisning, og til slutt hvordan man kommer i gang.
 */
export default function InspirationPage() {
  const [category, setCategory] = useState("all");
  const shown = ideas.filter((idea) => category === "all" || idea.category === category);
  return (
    <div className="page-enter inspiration-page">
      <div className="page-heading inspiration-heading">
        <div>
          <h1>Inspirasjon</h1>
          <p>Ideer, eksempler og alt du kan legge bak en luke.</p>
        </div>
        <button type="button" className="button primary" onClick={() => startNew()}><Icon name="plus" size={18} />Ny kalender</button>
      </div>

      <section className="inspiration-section" aria-labelledby="ideas-title">
        <h2 id="ideas-title">Ideer til lukene</h2>
        <PersonFilters label="Velg type idé" value={category} onChange={setCategory} total={ideas.length}
          people={ideaCategories.map((entry) => ({ id: entry.id, name: entry.name, count: ideas.filter((idea) => idea.category === entry.id).length }))} />
        <div className="ideas-grid">
          {shown.map((idea, index) => (
            <article className="idea-card uniform-idea-card" key={idea.title}>
              <div className="idea-copy">
                <span className={`idea-icon tone-${index % 4}`}><Icon name={idea.icon} size={24} /></span>
                <span className="idea-category">{ideaCategories.find((entry) => entry.id === idea.category)?.name}</span>
                <h3>{idea.title}</h3>
                <p>{idea.body}</p>
                <span className="idea-uses"><Icon name="plus" size={13} />{idea.uses}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="inspiration-section" aria-labelledby="plans-title">
        <h2 id="plans-title">Eksempler på en hel kalender</h2>
        <p className="inspiration-lead">Noen dager fra tre kalendere, så du ser hvordan ting og konkurranser kan blandes gjennom desember.</p>
        <div className="plan-grid">
          {plans.map((plan) => (
            <article className="plan-card" key={plan.title}>
              <header><span className="soft-icon"><Icon name={plan.icon} size={22} /></span><div><h3>{plan.title}</h3><p>{plan.who}</p></div></header>
              <ol>{plan.days.map((day) => <li key={day.day}><span className="plan-day">{day.day}</span><span>{day.text}</span></li>)}</ol>
            </article>
          ))}
        </div>
      </section>

      <section className="inspiration-section" aria-labelledby="showcase-title">
        <h2 id="showcase-title">Alt du kan legge i en luke</h2>
        <p className="inspiration-lead">Slik ser det ut for mottakeren. Spillene kan prøves her – ingenting blir lagret.</p>
        <AddShowcase content={contentItems} competitions={competitionItems} />
      </section>

      <GettingStarted />
    </div>
  );
}
