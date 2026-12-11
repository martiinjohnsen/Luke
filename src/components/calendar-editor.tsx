"use client";
import { swapNext } from "@/lib/motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { askConfirm } from "@/lib/confirm";
import { useStore } from "./provider";
import { Icon, type IconName } from "./icons";
import { Artwork } from "./artwork";
import { DoorEditor } from "./door-editor";
import { ShareDialog } from "./share-dialog";
import { CalendarDeleteDialog } from "./calendar-delete-dialog";
import { Dialog } from "./dialog";
import { AvatarFigure } from "./avatar";
import { sendReminder } from "./push-prompt";
import { useAccount } from "./account-provider";
import { AutoTextarea } from "./auto-textarea";
import { AppearancePicker } from "./appearance-picker";
import { OwnerParticipants, useParticipants } from "./calendar-participants";
import { CompetitionOverview, latestUnseenChallenge, unseenChallenges, type EntryFocus } from "./competition-overview";
import { parseEntryHash } from "./entry-notices";
import {
  completedCount,
  calendarContentSummary,
  hasDoorContent,
  isDoorComplete,
  sceneFor,
  kindInfo,
  doorBlockOrder,
  blockNames,
  blockKind,
  questionsForDoor,
  hasCompetitions,
  isQuestionComplete,
  availableDay,
  type AdventCalendar,
  type Door,
  type DoorBlockKind,
} from "@/lib/model";
import { isReceived, ownerCopy } from "@/lib/calendar-library";

function doorContentLabel(door: Door): string {
  const counts = new Map<DoorBlockKind, number>();
  for (const id of doorBlockOrder(door)) {
    const kind = blockKind(id);
    if (kind !== "effect") counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  const labels = [...counts].map(([kind, count]) =>
    `${blockNames[kind]}${count > 1 ? ` × ${count}` : ""}`,
  );
  if (door.body.trim()) labels.unshift("Tekst");
  return labels.join(" · ") || kindInfo[door.kind].name;
}

export function CalendarEditor({ id }: { id: string }) {
  const store = useStore(),
    router = useRouter();
  const calendar = store.data.calendars.find((c) => c.id === id);
  const [settings, setSettings] = useState(false),
    [settingsDirty, setSettingsDirty] = useState(false),
    [filter, setFilter] = useState("all"),
    [editing, setEditing] = useState<number | null>(null),
    [confirmDelete, setConfirmDelete] = useState(false),
    [share, setShare] = useState(false),
    [competition, setCompetition] = useState(false),
    [missingOpen, setMissingOpen] = useState(false),
    [reminding, setReminding] = useState(false);
  const [shareOrder, setShareOrder] = useState<string>();
  useEffect(() => {
    const query = new URL(location.href).searchParams;
    if (query.get("share") === "1") {
      setShareOrder(query.get("order") ?? undefined);
      setShare(true);
    }
  }, [id]);
  const account = useAccount();
  const participants=useParticipants(id,store.cloud && !!calendar && !isReceived(calendar));
  // Nye innsendinger til dagens utfordring som eieren ikke har sett (vises på «Konkurranseoversikt»).
  // Hvem mangler i dag: deltakere som ikke har fullført dagens konkurranse.
  const missing=participants.data?.todayCompetition ? (participants.data.participants ?? []).filter((person) => person.role !== "collaborator" && !person.todayDone) : [];
  async function remind() {
    if (!account.user) return;
    setReminding(true);
    try {
      const result = await sendReminder(account.user.id, id, missing.map((person) => person.id));
      const parts = [result.sent ? `Påminnelse sendt til ${result.sent} ${result.sent === 1 ? "person" : "personer"}.` : "Ingen påminnelser ble sendt."];
      if (result.waiting) parts.push(`${result.waiting} fikk en påminnelse for under to timer siden.`);
      if (result.missing) parts.push(`${result.missing} har ikke slått på varsler.`);
      store.toast(parts.join(" "));
      if (result.sent) setMissingOpen(false);
    } catch (error) { store.toast(error instanceof Error ? error.message : "Påminnelsen kunne ikke sendes."); }
    finally { setReminding(false); }
  }
  const newEntries=unseenChallenges((participants.data?.participants ?? []).filter((person) => person.role !== "collaborator"));
  // Varselet på forsiden (#utfordring-dag-person) eller «N nye»: åpner oversikten på innsendingen når deltakerne er hentet.
  const [focus, setFocus] = useState<EntryFocus | null>(null);
  const [pendingFocus, setPendingFocus] = useState<EntryFocus | null>(null);
  useEffect(() => {
    const read = () => { const target = parseEntryHash(location.hash); if (!target) return; history.replaceState(null, "", location.pathname + location.search); setPendingFocus(target); };
    read(); window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [id]);
  useEffect(() => {
    if (!pendingFocus || !participants.data) return;
    setFocus(pendingFocus); setPendingFocus(null); setCompetition(true);
  }, [pendingFocus, !!participants.data]);
  if (!store.cloud)
    return (
      <div className="empty-state">
        <Icon name="user" size={32} />
        <h1>Logg inn for å redigere</h1>
        <p>Kalenderne dine er knyttet til kontoen din.</p>
        <Link href="/settings" className="button primary">
          Fortsett med Google
        </Link>
      </div>
    );
  if (!calendar)
    return (
      <div className="empty-state">
        <h1>Kalenderen finnes ikke her</h1>
        <p>
          Sjekk at du er logget inn med riktig Google-konto, eller åpne
          invitasjonen fra avsenderen.
        </p>
        <Link href="/calendars" className="button primary">
          Mine kalendere
        </Link>
      </div>
    );
  if (isReceived(calendar))
    return (
      <div className="empty-state">
        <Icon name="share" size={32} />
        <h1>{calendar.title}</h1>
        <p>Denne kalenderen er delt med deg.</p>
        <Link href={`/calendar/${id}/preview`} className="button primary">
          Åpne kalender
        </Link>
        {!calendar.remote && (
          <button
            className="button secondary"
            onClick={() => {
              const copy = ownerCopy(calendar);
              if (store.add(copy)) router.push(`/calendar/${copy.id}`);
            }}
          >
            Lag en redigerbar kopi
          </button>
        )}
      </div>
    );
  const count = completedCount(calendar);
  const content = calendarContentSummary(calendar);
  const contentLabels: {
    kind: keyof typeof content.counts;
    icon: IconName;
    one: string;
    many: string;
  }[] = [
    { kind: "message", icon: "message", one: "tekst", many: "tekster" },
    { kind: "giftcard", icon: "gift", one: "gavekort", many: "gavekort" },
    { kind: "image", icon: "image", one: "bilde", many: "bilder" },
    { kind: "audio", icon: "mic", one: "lydhilsen", many: "lydhilsener" },
    { kind: "video", icon: "video", one: "video", many: "videoer" },
    { kind: "link", icon: "external", one: "lenke", many: "lenker" },
    { kind: "quiz", icon: "quiz", one: "quiz", many: "quizer" },
    { kind: "activity", icon: "heart", one: "opplevelse", many: "opplevelser" },
    { kind: "scratch", icon: "scratch", one: "skrapelodd", many: "skrapelodd" },
  ];
  const doors = calendar.doors.filter(
    (door) =>
      filter === "all" ||
      (filter === "filled" && isDoorComplete(door)) ||
      (filter === "empty" && !isDoorComplete(door)),
  );
  async function closeSettings() {
    if (
      settingsDirty &&
      !(await askConfirm({ title: "Forkaste endringene?", message: "Endringene i innstillingene er ikke lagret.", confirm: "Forkast", danger: true }))
    )
      return;
    setSettings(false);
    setSettingsDirty(false);
  }
  async function saveDoor(door: Door, nextDay?: number) {
    const before = calendar!.doors.find((d) => d.day === door.day);
    const played = (participants.data?.participants ?? []).filter((person) => person.role !== "collaborator" && (person.scores ?? []).some((score) => score.day === door.day && score.block !== "teams")).length;
    if (played > 0 && before && competitionSignature(before) !== competitionSignature(door) && !(await askConfirm({
      title: "Er du sikker?",
      message: `${played} ${played === 1 ? "person har" : "personer har"} allerede svart på konkurransene i luke ${door.day}. Poengene deres regnes ut på nytt etter endringen.`,
      confirm: "Lagre",
    }))) return;
    if (
      !store.update(id, {
        doors: calendar!.doors.map((d) => (d.day === door.day ? door : d)),
      })
    )
      return;
    // Neste/forrige luke: vinduet bytter innhold uten å lukke og åpne seg.
    if (nextDay) swapNext();
    setEditing(nextDay ?? null);
    store.toast(`Luke ${door.day} er lagret.`);
  }
  return (
    <div className="page-enter editor-page">
      <Link href="/calendars" className="button secondary back-link">
        <Icon name="back" size={15} />
        Mine kalendere
      </Link>
      <div className="page-heading editor-heading">
        <div>
          <h1>{calendar.title}</h1>
          {(calendar.recipient || calendar.sender) && (
            <p>
              {calendar.recipient && `Til ${calendar.recipient}`}
              {calendar.recipient && calendar.sender && " · "}
              {calendar.sender && `Fra ${calendar.sender}`}
            </p>
          )}
        </div>
        <div className="heading-actions">
          <Link
            className="button secondary"
            href={`/calendar/${id}/preview`}
            onClick={(event) => {
              if (!settingsDirty) return;
              event.preventDefault();
              void askConfirm({ title: "Gå videre?", message: "Du har ulagrede innstillinger.", confirm: "Gå videre" }).then((ok) => { if (ok) router.push(`/calendar/${id}/preview`); });
            }}
          >
            <Icon name="eye" size={17} />
            Forhåndsvis
          </Link>
          <button className="button primary" onClick={() => setShare(true)}>
            <Icon name="share" size={17} />
            Del
          </button>
          <button
            className="icon-button calendar-settings-button"
            aria-label={
              settings ? "Tilbake til lukene" : "Kalenderinnstillinger"
            }
            aria-pressed={settings}
            onClick={() => (settings ? closeSettings() : setSettings(true))}
          >
            <Icon name={settings ? "back" : "settings"} size={19} />
          </button>
        </div>
      </div>
      {calendar.access !== "collaborator" && hasCompetitions(calendar) && (
        <section className={`competition-entry participants-row${missing.length ? " has-switch" : ""}`}>
          <button type="button" className="button secondary participants-toggle competition-toggle" onClick={(event) => {
            const latest = (event.target as Element).closest(".participants-new") ? latestUnseenChallenge((participants.data?.participants ?? []).filter((person) => person.role !== "collaborator")) : null;
            setFocus(latest); setCompetition(true);
          }}>
            <Icon name="quiz" size={18} /><strong>Konkurranseoversikt</strong>{newEntries > 0 && <span className="participants-new" aria-label={`${newEntries} ${newEntries === 1 ? "ny innsending" : "nye innsendinger"}`}>{newEntries} {newEntries === 1 ? "ny" : "nye"}</span>}<Icon name="arrow" size={16} />
          </button>
          {missing.length > 0 && <button type="button" className="button secondary small-button missing-today" aria-label={`${missing.length} mangler i dag`} onClick={() => setMissingOpen(true)}><em className="missing-long">Mangler i dag</em><em className="missing-short">Mangler</em><span>{missing.length}</span></button>}
        </section>
      )}
      {missingOpen && (
        <Dialog title="Mangler i dag" onClose={() => setMissingOpen(false)}>
          <div className="dialog-content missing-today-dialog">
            <p className="field-help">{missing.length ? `${missing.length} av ${(participants.data?.participants ?? []).filter((person) => person.role !== "collaborator").length} har ikke fullført dagens konkurranse.` : "Alle har fullført dagens konkurranse."} Påminnelsen kommer som et varsel hos dem som har slått på varsler.</p>
            {missing.length > 0 && <ul className="missing-today-list">{missing.map((person) => <li key={person.id}><AvatarFigure className="leaderboard-avatar" value={person.avatar} seed={person.name} /><span>{person.name}</span></li>)}</ul>}
            <div className="dialog-actions">
              <button type="button" className="button secondary" onClick={() => setMissingOpen(false)}>Lukk</button>
              <button type="button" className="button primary" disabled={!missing.length || reminding} onClick={() => void remind()}>{reminding ? "Sender …" : "Send påminnelse"}</button>
            </div>
          </div>
        </Dialog>
      )}
      {competition && (
        <CompetitionOverview
          owner
          calendar={calendar}
          people={(participants.data?.participants ?? []).filter((person) => person.role !== "collaborator")}
          available={participants.data?.available ?? availableDay(calendar.year)}
          todayCompetition={participants.data?.todayCompetition}
          focus={focus ?? undefined}
          onClose={() => { setCompetition(false); setFocus(null); void participants.refresh(); }}
          onChanged={() => void participants.refresh()}
        />
      )}
      <OwnerParticipants
        calendar={calendar}
        source={participants}
        greetingsEnabled={calendar.greetings !== false}
        onGreetingsChange={(on) => {
          if (store.update(id, { greetings: on }))
            store.toast(on ? "Mottakerne kan sende hilsener tilbake." : "Hilsener tilbake er skrudd av.");
        }}
      />
      {calendar.demo && (
        <div className="example-notice">
          <span>Eksempelkalender</span>
          <button
            className="text-link"
            onClick={() => {
              const copy = ownerCopy(calendar);
              if (store.add(copy)) router.push(`/calendar/${copy.id}`);
            }}
          >
            Lag min egen kopi
            <Icon name="copy" size={14} />
          </button>
        </div>
      )}
      {settings ? (
        <CalendarSettings
          key={calendar.id}
          calendar={calendar}
          onDirty={setSettingsDirty}
          onDelete={() => setConfirmDelete(true)}
          onDone={() => {
            setSettings(false);
            setSettingsDirty(false);
          }}
        />
      ) : (
        <div className="editor-layout">
          <section className="doors-workspace">
            <div className="section-heading">
              <div>
                <h2>Lukene dine</h2>
                <p>Velg en luke for å legge til eller endre innhold.</p>
              </div>
              <span className="progress-pill">{count} av 24 klare</span>
            </div>
            <div
              className="filter-tabs compact-tabs"
              aria-label="Filtrer luker"
            >
              {[
                ["all", "Alle"],
                ["filled", "Klare"],
                ["empty", "Under arbeid"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={filter === value ? "active" : ""}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="door-grid">
              {doors.map((door) => {
                const complete = isDoorComplete(door),
                  partial = hasDoorContent(door);
                return (
                  <button
                    key={door.day}
                    data-day={door.day}
                    className={`editor-door ${complete ? "filled" : partial ? "partial" : ""}`}
                    onClick={() => setEditing(door.day)}
                    aria-label={`Luke ${door.day}, ${complete ? "klar" : partial ? "under arbeid" : "tom"}${door.title ? `: ${door.title}` : ""}`}
                  >
                    <span className="door-top">
                      DESEMBER{complete && <Icon name="check" size={13} />}
                    </span>
                    <strong>{door.day}</strong>
                    <span className="door-type">
                      <span>
                        {partial ? doorContentLabel(door) : "Legg til"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {doors.length === 0 && (
              <div className="empty-state compact-empty">
                <p>
                  {filter === "empty"
                    ? "Alle lukene er klare."
                    : "Ingen luker i dette utvalget."}
                </p>
              </div>
            )}
          </section>
          <aside className="editor-summary">
            <div className="summary-preview">
              <Artwork theme={calendar.theme} scene={calendar.scene} fit="cover" />
            </div>
            <div className="summary-content">
              <h3>{count} av 24 luker klare</h3>
              <progress
                max={24}
                value={count}
                aria-label="Kalenderens fremdrift"
              />
              <div
                className="calendar-content-counts summary-content-grid"
                aria-label="Innhold i kalenderen"
              >
                {contentLabels.map(({ kind, icon, one, many }) => {
                  const amount = content.counts[kind] ?? 0;
                  return amount ? (
                    <div className="summary-stat" key={kind}>
                      <Icon name={icon} size={16} />
                      <strong>{kind === "quiz"
                        ? `${content.questionCount} spørsmål`
                        : `${amount} ${amount === 1 ? one : many}`}</strong>
                    </div>
                  ) : null;
                })}
              </div>
              {count < 24 ? (
                <button
                  className="button secondary full"
                  onClick={() =>
                    setEditing(
                      calendar.doors.find((door) => !isDoorComplete(door))!.day,
                    )
                  }
                >
                  Neste uferdige luke
                  <Icon name="arrow" size={16} />
                </button>
              ) : (
                <Link
                  href={`/calendar/${id}/preview`}
                  className="button primary full"
                >
                  Forhåndsvis
                  <Icon name="eye" size={16} />
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
      {editing !== null && (
        <DoorEditor
          key={editing}
          calendar={calendar}
          door={calendar.doors.find((door) => door.day === editing)!}
          onSave={saveDoor}
          memberCount={participants.data ? participants.data.participants.filter((person) => person.role !== "collaborator").length : undefined}
          onClose={() => setEditing(null)}
        />
      )}{" "}
      {share && (
        <ShareDialog calendar={calendar} initialOrderId={shareOrder} onClose={() => {
          setShare(false); setShareOrder(undefined);
          if (new URL(location.href).searchParams.has("share")) router.replace(`/calendar/${id}`);
        }} />
      )}
      {confirmDelete && (
        <CalendarDeleteDialog calendar={calendar} onClose={() => setConfirmDelete(false)} onDeleted={() => router.push("/calendars")} />
      )}
    </div>
  );
}
function CalendarSettings({
  calendar,
  onDirty,
  onDone,
  onDelete,
}: {
  calendar: AdventCalendar;
  onDirty: (dirty: boolean) => void;
  onDone: () => void;
  onDelete: () => void;
}) {
  const { update, toast } = useStore();
  const [draft, setDraft] = useState(() => ({
    title: calendar.title,
    description: calendar.description,
    recipient: calendar.recipient,
    sender: calendar.sender,
    year: calendar.year,
    theme: calendar.theme,
    scene: sceneFor(calendar),
  }));
  const [legacyDay, setLegacyDay] = useState(1);
  const original = JSON.stringify({
    title: calendar.title,
    description: calendar.description,
    recipient: calendar.recipient,
    sender: calendar.sender,
    year: calendar.year,
    theme: calendar.theme,
    scene: sceneFor(calendar),
  });
  const dirty = JSON.stringify(draft) !== original;
  useEffect(() => {
    onDirty(dirty);
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onDirty]);
  return (
    <form
      className="calendar-settings-panel"
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.title.trim()) return;
        if (update(calendar.id, { ...draft, title: draft.title.trim() })) {
          toast("Innstillingene er lagret.");
          onDone();
        }
      }}
    >
      <div className="section-heading">
        <h2>Kalenderinnstillinger</h2>
      </div>
      <div className="calendar-settings-grid">
        <section className="settings-card">
          <h3>Om kalenderen</h3>
          <label>
            Navn
            <input
              required
              maxLength={100}
              value={draft.title}
              onChange={(event) =>
                setDraft({ ...draft, title: event.target.value })
              }
            />
          </label>
          <label>
            Introduksjon
            <AutoTextarea
              rows={3}
              maxLength={1000}
              value={draft.description}
              onChange={(event) =>
                setDraft({ ...draft, description: event.target.value })
              }
            />
          </label>
          <div className="form-row">
            <label>
              Til
              <input
                maxLength={100}
                value={draft.recipient}
                onChange={(event) =>
                  setDraft({ ...draft, recipient: event.target.value })
                }
              />
            </label>
            <label>
              Fra
              <input
                maxLength={100}
                value={draft.sender}
                onChange={(event) =>
                  setDraft({ ...draft, sender: event.target.value })
                }
              />
            </label>
          </div>
          <label>
            År
            <span className="year-select">
            <select
              value={draft.year}
              onChange={(event) =>
                setDraft({ ...draft, year: Number(event.target.value) })
              }
            >
              {Array.from(
                new Set([
                  calendar.year,
                  ...Array.from(
                    { length: 6 },
                    (_, i) => new Date().getFullYear() + i,
                  ),
                ]),
              )
                .sort()
                .map((year) => (
                  <option key={year}>{year}</option>
                ))}
            </select>
              <Icon name="chevron" size={17} />
            </span>
          </label>
          <p className="field-help">
            Lukene åpnes fra 1. til 24. desember etter norsk tid.
          </p>
          {calendar.quiz && (
            <details className="legacy-quiz">
              <summary>
                Quiz fra førsteversjonen ({calendar.quiz.questions.length}{" "}
                spørsmål)
              </summary>
              <p className="field-help">
                Velg en luke for å plassere de tidligere spørsmålene i
                kalenderen.
              </p>
              <label>
                Luke
                <select
                  value={legacyDay}
                  onChange={(event) => setLegacyDay(Number(event.target.value))}
                >
                  {calendar.doors.map((door) => (
                    <option key={door.day} value={door.day}>
                      {door.day}. desember
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="button secondary small-button"
                onClick={() => {
                  const doors = calendar.doors.map((door) =>
                    door.day !== legacyDay
                      ? door
                      : {
                          ...door,
                          questions: [
                            ...questionsForDoor(door),
                            ...structuredClone(calendar.quiz!.questions),
                          ],
                          showCalendarQuiz: false,
                          quiz: undefined,
                          title: door.title || "Julequiz",
                        },
                  );
                  if (update(calendar.id, { doors })) {
                    toast(`Spørsmålene er lagt i luke ${legacyDay}.`);
                    onDone();
                  }
                }}
              >
                Legg i denne luka
              </button>
            </details>
          )}
        </section>
        <section className="settings-card">
          <h3>Utseende</h3>
          <AppearancePicker
            title={draft.title}
            value={{ theme: draft.theme, scene: draft.scene }}
            onChange={(value) => setDraft({ ...draft, ...value })}
          />
        </section>
      </div>
      <div className="dialog-actions">
        <button type="button" className="button danger calendar-delete-button" aria-label="Slett kalender" title="Slett kalender" onClick={onDelete}>
          <Icon name="trash" size={17} />
          <span>Slett kalender</span>
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            if (!dirty) { onDone(); return; }
            void askConfirm({ title: "Forkaste endringene?", message: "Endringene er ikke lagret.", confirm: "Forkast", danger: true }).then((ok) => { if (ok) onDone(); });
          }}
        >
          Avbryt
        </button>
        <button
          className="button primary"
          type="submit"
          disabled={!draft.title.trim()}
        >
          Lagre innstillinger
          <Icon name="check" size={17} />
        </button>
      </div>
    </form>
  );
}

/** Det i luka som avgjør poengene (konkurransene, uten forklaringer). Brukes til å varsle før en besvart luke endres. */
const SCORED = ["questions", "showCalendarQuiz", "quiz", "number", "challenge", "memory", "puzzle", "collect", "reaction", "steal", "rps", "teams", "either", "whack", "spot", "luck", "shell", "tower", "punch", "ring", "rhythm", "bid", "middle", "connect", "stack", "sleigh", "higher", "dice", "snowball", "duel", "store", "load"] as const;
const NOTES = new Set(["explanation", "explanationImage", "explanationAudio", "explanationVideo"]);
function competitionSignature(door: Door): string {
  const strip = (value: unknown): unknown => Array.isArray(value) ? value.map(strip)
    : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !NOTES.has(key)).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, strip(item)]))
    : value;
  const pick = (d: Door) => SCORED.map((key) => strip(d[key] ?? null));
  return JSON.stringify([pick(door), Object.entries(door.extra ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([key, extra]) => [key, extra ? pick(extra) : null])]);
}
