"use client";
import { useState } from "react";
import { ENTRY_BLOCKS, isQuestionComplete, questionsForDoor, type AdventCalendar, type Door, type EntryBlock, type QuizQuestion, type QuizResponse } from "@/lib/model";
import { authMessage, rpcForUser } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
import { AudioPlayer, MediaImage } from "./media";
import { ChallengeBlock, MemoryBlock, NumberBlock, PuzzleBlock, entryNames, type EntryState } from "./competition-blocks";
import { questionKey, type QuizProgress, type quizSummary } from "@/lib/quiz-progress";
import { awards, awardsFor, delayText, leaderboard, participantPoints, type Participant, type ParticipantEntry } from "@/lib/participants";
import { Dialog } from "./dialog";
import { Icon } from "./icons";
import { AvatarFigure } from "./avatar";
import { DoorQuizPlayer, competitionKinds, competitionNames, localTimedTimes, stopwatch, timedSeconds } from "./door-quiz-player";

type Summary = ReturnType<typeof quizSummary>;
type Mode = "single" | "group";
type AnswerHandler = (index: number, question: QuizQuestion, response: QuizResponse) => void | Promise<void>;
const noAnswer: AnswerHandler = () => {};

/** Morgenfugl: liten, flat fugl i dempet blågrått, tegnet for Luke (ingen emoji). */
export function BirdMark({ size = 18 }: { size?: number }) {
  return (
    <svg className="bird-mark" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3.5 15.5c2.6.4 4.8-.2 6.3-1.9" stroke="#7d97ad" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <ellipse cx="11.5" cy="14" rx="7.2" ry="5.4" fill="#8aa6bd" />
      <path d="M8.5 15.8c1.8 1.9 5.2 2.2 7.5.6-2.6.1-5-.3-7.5-.6Z" fill="#c9d8e3" />
      <circle cx="16.4" cy="9.2" r="3.9" fill="#8aa6bd" />
      <path d="m20 8.6 2.6 1-2.6 1Z" fill="#e3a24f" />
      <circle cx="17.4" cy="8.6" r=".95" fill="#3a3340" />
      <path d="M9.2 12.6c1.2-1.6 3.1-2.4 5-2.1-1.3 1.4-3 2.2-5 2.1Z" fill="#7290a8" />
    </svg>
  );
}
function AwardIcon({ award, size = 15 }: { award: string; size?: number }) {
  return award === "Morgenfugl" ? <BirdMark size={size + 2} /> : <Icon name="flame" size={size} />;
}

/** Dager med konkurranser (foreløpig quiz), med antall spørsmål. */
function competitionDays(calendar: AdventCalendar) {
  return calendar.doors
    .slice()
    .sort((a, b) => a.day - b.day)
    .map((door) => {
      const questions = questionsForDoor(door, calendar).filter(isQuestionComplete);
      const blocks = entryBlocksOf(door);
      const names = [...competitionKinds(questions).map((kind) => competitionNames[kind]), ...blocks.map((block) => entryNames[block])];
      // Flere konkurranser samme dag: «Flere» (poengene er dagens sum).
      return { day: door.day, door, count: questions.length + blocks.length, questions: questions.length, blocks, label: names.length > 1 ? "Flere" : names[0] ?? "" };
    })
    .filter((item) => item.count > 0);
}

/** Konkurranser med innsending i en luke (tall, utfordring, memory, puslespill). */
function entryBlocksOf(door: Door): EntryBlock[] {
  return ENTRY_BLOCKS.filter((block) => block === "puzzle" ? !!door.puzzle?.image : !!door[block]);
}
/** Egne innsendinger for en dag: fra deltakerdata, ellers fra forhåndsvisningen på denne enheten. */
function entryStateFor(calendar: AdventCalendar, day: number, entries?: readonly ParticipantEntry[]): EntryState {
  if (entries) return { entries: Object.fromEntries(entries.filter((entry) => entry.day === day).map((entry) => [entry.block, { value: entry.value ?? {}, seconds: entry.seconds, rank: entry.rank, points: entry.points }])) };
  try { return JSON.parse(localStorage.getItem(`luke:entries:${calendar.id}:${day}`) ?? "null") ?? { entries: {} }; } catch { return { entries: {} }; }
}
function entryPoints(state: EntryState) {
  return Object.values(state.entries).reduce((sum, entry) => sum + (entry?.points ?? 0), 0);
}
/** Status for én dag: alle quizspørsmål besvart og alle innsendinger gjort. */
function dayStatus(item: { day: number; questions: number; blocks: EntryBlock[] }, summary: Summary, state: EntryState) {
  const result = summary.days.find((entry) => entry.day === item.day);
  const quizDone = item.questions === 0 || (!!result && result.answered >= result.total && result.total > 0);
  const sent = item.blocks.filter((block) => state.entries[block]).length;
  const points = Math.round(((result?.points ?? result?.correct ?? 0) + entryPoints(state)) * 100) / 100;
  return { done: quizDone && sent === item.blocks.length, started: !!result?.answered || sent > 0, points };
}
function EntryBlocksView({ door, calendar, blocks, state }: { door: Door; calendar: AdventCalendar; blocks: EntryBlock[]; state: EntryState }) {
  return <>{blocks.map((block) => {
    const props = { key: block, door, calendar, readOnly: true, given: state };
    return block === "number" ? <NumberBlock {...props} /> : block === "challenge" ? <ChallengeBlock {...props} /> : block === "memory" ? <MemoryBlock {...props} /> : <PuzzleBlock {...props} />;
  })}</>;
}

/** Raskeste fullførte tidsquiz (sekunder), eller null. */
function fastestTimed(calendar: AdventCalendar, answers: QuizProgress): number | null {
  let best: number | null = null;
  for (const door of calendar.doors) {
    const groups = new Map<string, { index: number; question: QuizQuestion }[]>();
    questionsForDoor(door, calendar).filter(isQuestionComplete).forEach((question, index) => {
      if (!question.timeLimit) return;
      const group = question.timedGroup ?? "quiz";
      groups.set(group, [...(groups.get(group) ?? []), { index, question }]);
    });
    for (const items of groups.values()) {
      const local = localTimedTimes(calendar.id, door.day, items[0].question.timedGroup ?? "quiz");
      const localValues = items.map(({ index }) => local[index]);
      const used = timedSeconds(items, answers, door.day) ?? (localValues.every((value) => typeof value === "number") && items.every(({ index, question }) => { const attempt = answers[questionKey(door.day, index, question)]; return !!attempt && !attempt.result; }) ? Math.max(...(localValues as number[])) : null);
      if (used !== null && (best === null || used < best)) best = used;
    }
  }
  return best;
}

/** Svar fra tjeneren er lagret med tjenerens nøkler; finn dem på dag og nummer, og vis rekkefølgesvar i eierens rekkefølge. */
function ownerAnswers(calendar: AdventCalendar, person: Participant): QuizProgress {
  const stored = Object.entries(person.answers ?? {});
  const result: QuizProgress = {};
  for (const { day, door } of competitionDays(calendar)) {
    questionsForDoor(door, calendar).filter(isQuestionComplete).forEach((question, index) => {
      const found = stored.find(([key]) => key.startsWith(`${day}-${index}-`))?.[1];
      if (!found) return;
      result[questionKey(day, index, question)] = question.type === "order" && found.result?.answerOrder ? { ...found, order: found.result.answerOrder } : found;
    });
  }
  return result;
}

function Leaderboard({ people, salt }: { people: readonly Participant[]; salt: string }) {
  const ranked = leaderboard(people);
  return (
    <section className="quiz-leaderboard" aria-label="Ledertavle">
      <h3>Ledertavle</h3>
      <div className="quiz-podium" aria-label="Lederpall">{[1, 2, 3].map((place) => {
        const entry = ranked[place - 1];
        return (
          <div key={place} className={`quiz-podium-place podium-${place}`}>
            <div className="podium-character">{entry && <AvatarFigure value={entry.person.avatar} seed={entry.person.name} title={`Avatar for ${entry.person.name}`} />}</div>
            <div className="podium-step"><span className="podium-medal">{entry?.rank ?? place}.</span><strong>{entry?.person.name ?? "Ledig plass"}</strong><span>{entry ? `${participantPoints(entry.person)} poeng` : "–"}</span></div>
          </div>
        );
      })}</div>
      <ol>{ranked.map(({ person, rank }) => {
        const badges = awardsFor(person, people, salt);
        return (
          <li key={person.id} className={person.self ? "is-self" : ""}>
            <span className="leaderboard-rank">{rank}</span>
            <AvatarFigure className="leaderboard-avatar" value={person.avatar} seed={person.name} />
            <span className="leaderboard-name">
              <span className="leaderboard-name-line">
                <span>{person.name}</span>
                {person.self && person.name !== "Du" && <small className="leaderboard-you">Du</small>}
                {badges.length > 0 && <span className="award-badges">{badges.map((badge) => <span key={badge} className="award-badge" title={badge} aria-label={badge}><AwardIcon award={badge} size={16} /></span>)}</span>}
              </span>
            </span>
            <strong>{participantPoints(person)}<span> poeng</span></strong>
          </li>
        );
      })}</ol>
    </section>
  );
}

function AwardBoxes({ people, salt }: { people: readonly Participant[]; salt: string }) {
  const { morningBird, streak, bestStreak } = awards(people, salt);
  const names = (list: Participant[]) => list.map((person) => person.name).join(" og ");
  const delay = morningBird.find((person) => typeof person.openDelay === "number")?.openDelay;
  return (
    <section className="competition-awards-section" aria-label="Utmerkelser">
    <h3>Utmerkelser</h3>
    <div className="quiz-key-numbers competition-awards">
      <div><small>Lengst quizstreak</small><strong><Icon name="flame" size={19} />{streak.length ? names(streak) : "Ingen ennå"}</strong><span className="award-detail">{bestStreak ? `${bestStreak} riktige på rad` : "Ingen streak ennå"}</span></div>
      <div><small>Morgenfugl</small><strong><BirdMark size={21} />{morningBird.length ? names(morningBird) : "Ingen ennå"}</strong><span className="award-detail">{typeof delay === "number" ? `I snitt ${delayText(delay)}` : "Ingen åpninger registrert ennå"}</span></div>
    </div>
    </section>
  );
}

function Progress({ mode, people, available, todayCompetition }: { mode: Mode; people: readonly Participant[]; available: number; todayCompetition?: boolean }) {
  const percent = Math.round((available / 24) * 100);
  const done = people.filter((person) => person.todayDone).length;
  const detail = available === 0
    ? "Kalenderen har ikke startet ennå"
    : mode === "group" && todayCompetition && people.length
      ? `Dag ${available} av 24 · ${done} av ${people.length} deltakere har fullført dagens konkurranse`
      : `Dag ${available} av 24`;
  return (
    <div className="group-quiz-progress">
      <div><strong>{mode === "group" ? "Felles fremdrift" : "Fremdrift"}</strong><span>{detail}</span></div>
      <strong>{percent} %</strong>
      <progress max={24} value={available} aria-label={`Dag ${available} av 24`} />
    </div>
  );
}

/** Resultater for én person: nøkkeltall og dag for dag. */
function Results({ title, calendar, summary, answers, onAnswer, readOnly, available, streak, badges, entries, serverPoints = false }: {
  title: string;
  calendar: AdventCalendar;
  summary: Summary;
  answers: QuizProgress;
  onAnswer: AnswerHandler;
  readOnly: boolean;
  available: number;
  streak: number;
  badges?: string[];
  entries?: readonly ParticipantEntry[];
  /** Summen fra tjeneren har allerede med poengene fra innsendinger. */
  serverPoints?: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const states = new Map(competitionDays(calendar).map((item) => [item.day, entryStateFor(calendar, item.day, entries)]));
  const days = competitionDays(calendar);
  const held = days.filter((item) => item.day <= available);
  const fastest = fastestTimed(calendar, answers);
  // Spørsmål man har kunnet svare på hittil (låste dager teller ikke med).
  const possible = summary.days.filter((entry) => !entry.locked).reduce((sum, entry) => sum + entry.total, 0);
  const completed = held.filter((item) => dayStatus(item, summary, states.get(item.day)!).done).length;
  const extraPoints = held.reduce((sum, item) => sum + entryPoints(states.get(item.day)!), 0);
  return (
    <section className="own-results" aria-label={title}>
      <h3>{title}</h3>
      <dl className={`own-results-stats${badges ? " has-awards" : ""}`}>
        <div><dt>Gjennomførte konkurranser</dt><dd>{completed}<span> / {held.length}</span></dd></div>
        <div><dt>Poeng</dt><dd>{Math.round(((summary.points ?? summary.correct) + (serverPoints ? 0 : extraPoints)) * 100) / 100}</dd></div>
        <div><dt>Riktige svar på quiz</dt><dd>{summary.correct}<span> / {possible}</span></dd></div>
        <div><dt>Streak</dt><dd><Icon name="flame" size={15} />{streak}</dd></div>
        <div><dt>Raskeste tidsquiz</dt><dd>{fastest === null ? <span className="own-results-none">Ingen ennå</span> : <><Icon name="hourglass" size={15} />{stopwatch(fastest)}</>}</dd></div>
        {badges && <div className="own-results-awards"><dt>Utmerkelser</dt><dd>{badges.length ? <span className="award-badges">{badges.map((badge) => <span key={badge} className="award-badge" title={badge} aria-label={badge}><AwardIcon award={badge} size={16} /></span>)}</span> : <span className="own-results-none">Ingen ennå</span>}</dd></div>}
      </dl>
      {days.length ? (
        <div className="own-results-days">
          {days.map((item) => {
            const { day, door, label } = item;
            const locked = day > available;
            const state = states.get(day)!;
            const { done, started, points } = dayStatus(item, summary, state);
            // Resultatene for en dag vises først når alt den dagen er gjennomført.
            const expanded = open === day && !locked && done;
            const status = locked ? `Åpner ${day}. desember` : done ? `${label} · ${points} poeng` : started && item.count > 1 ? "Ikke gjennomført alt" : "Ikke gjennomført";
            return (
              <section key={day} className={`own-results-day${expanded ? " is-open" : ""}${locked || !done ? " is-locked" : ""}`}>
                <button type="button" aria-expanded={expanded} disabled={locked || !done} onClick={() => setOpen(expanded ? null : day)}>
                  <span className="quiz-day-number">{day}</span>
                  <span><strong>{day}. desember</strong><small>{status}</small></span>
                  {locked ? <Icon name="lock" size={16} /> : done ? <Icon name="chevron" size={16} /> : null}
                </button>
                {expanded && <div className="own-results-detail"><DoorQuizPlayer door={door} calendar={calendar} answers={answers} onAnswer={onAnswer} readOnly /><EntryBlocksView door={door} calendar={calendar} blocks={item.blocks} state={state} /></div>}
              </section>
            );
          })}
        </div>
      ) : (
        <p className="field-help">Det er ingen konkurranser i kalenderen ennå.</p>
      )}
    </section>
  );
}

/** Eierens dag-for-dag: én boks per person per dato, med svarene når man åpner den. */
function OwnerDays({ calendar, people, available }: { calendar: AdventCalendar; people: readonly Participant[]; available: number }) {
  const [selection, setSelection] = useState<{ day: number; id: string } | null>(null);
  const days = competitionDays(calendar);
  return (
    <section className="owner-days" aria-label="Svar dag for dag">
      <h3>Svar dag for dag</h3>
      <div className="group-quiz-days">{days.map((item) => {
        const { day, door, label } = item;
        const locked = day > available;
        const person = people.find((entry) => entry.id === selection?.id && selection?.day === day);
        return (
          <section key={day} className="group-quiz-day">
            <header>
              <span className="quiz-day-number">{day}</span>
              <div><strong>{day}. desember</strong><small>{locked ? `Åpner ${day}. desember` : `${label} · ${people.filter((p) => dayStatus(item, p.summary, entryStateFor(calendar, day, p.entries ?? [])).done).length} av ${people.length} ferdige`}</small></div>
            </header>
            {people.length > 0 && (
              <div className="owner-day-people">
                {people.map((entry) => {
                  const status = dayStatus(item, entry.summary, entryStateFor(calendar, day, entry.entries ?? []));
                  const pressed = selection?.day === day && selection.id === entry.id;
                  return (
                    <button key={entry.id} type="button" aria-pressed={pressed} disabled={locked} onClick={() => setSelection(pressed ? null : { day, id: entry.id })}>
                      <AvatarFigure className="owner-day-avatar" value={entry.avatar} seed={entry.name} />
                      <span><strong>{entry.name}</strong><small>{locked ? "Ikke åpnet" : status.started ? `${status.points} poeng` : "Ikke besvart"}</small></span>
                    </button>
                  );
                })}
              </div>
            )}
            {person && (
              <div className="owner-day-detail" aria-label={`Svar fra ${person.name} ${day}. desember`}>
                <h4>{person.name} · {day}. desember</h4>
                <DoorQuizPlayer door={door} calendar={calendar} answers={ownerAnswers(calendar, person)} onAnswer={noAnswer} readOnly />
                <EntryBlocksView door={door} calendar={calendar} blocks={item.blocks} state={entryStateFor(calendar, day, person.entries ?? [])} />
              </div>
            )}
            {door.challenge && !locked && <ChallengeRanking calendar={calendar} day={day} people={people} />}
          </section>
        );
      })}</div>
    </section>
  );
}

/** Eksempeldeltakere når eieren vil se hvordan oversikten blir for flere, før den er delt. */
function examplePeople(base: readonly Participant[], self?: Participant): Participant[] {
  const empty: Summary = { total: 0, answered: 0, correct: 0, points: 0, unlocked: 0, days: [] };
  const fill = ["Eksempel A", "Eksempel B", "Eksempel C"].map((name, index) => ({ id: `example-${index}`, name, self: false, joinedAt: "", openedCount: 0, opened: [], avatar: null, streak: 0, bestStreak: 0, openDelay: null, todayDone: false, summary: empty }));
  const people = [...(self ? [self] : []), ...base];
  return people.length >= 2 ? people : [...people, ...fill.slice(0, 3 - people.length)];
}

export function CompetitionOverview({ calendar, people, available, todayCompetition, owner = false, preview = false, summary, answers, onAnswer, streak = 0, onClose }: {
  calendar: AdventCalendar;
  people: readonly Participant[];
  available: number;
  todayCompetition?: boolean;
  /** Eier i kalenderredigeringen: ser alle deltakeres svar. */
  owner?: boolean;
  /** Eieren ser mottakervisningen (forhåndsvisning): kan bytte mellom én person og flere. */
  preview?: boolean;
  summary?: Summary;
  answers?: QuizProgress;
  onAnswer?: AnswerHandler;
  streak?: number;
  onClose: () => void;
}) {
  const canSwitch = owner || preview;
  const [mode, setMode] = useState<Mode>(people.length > 1 ? "group" : "single");
  const salt = calendar.id;
  const self = people.find((person) => person.self);
  const ownSelf: Participant | undefined = preview && summary && !self
    ? { id: "preview-self", name: "Du", self: true, joinedAt: "", openedCount: 0, opened: [], avatar: null, streak, bestStreak: streak, openDelay: null, todayDone: false, summary }
    : undefined;
  const shown = mode === "group" && canSwitch && people.length < 2 ? examplePeople(people, ownSelf) : ownSelf ? [ownSelf, ...people] : people;
  const me = shown.find((person) => person.self);
  const single = owner && mode === "single" ? people[0] : undefined;
  return (
    <Dialog
      title="Oversikt"
      onClose={onClose}
      wide
      actions={canSwitch ? (
        <div className="competition-mode" role="group" aria-label="Vis som">
          <button type="button" aria-pressed={mode === "single"} onClick={() => setMode("single")}>Én person</button>
          <button type="button" aria-pressed={mode === "group"} onClick={() => setMode("group")}>Flere</button>
        </div>
      ) : undefined}
    >
      <div className="calendar-overview competition-overview">
        {canSwitch && mode === "group" && people.length < 2 && <p className="competition-example-note">Slik ser oversikten ut når kalenderen deles med flere. Eksempeldeltakerne vises bare for deg.</p>}
        {mode === "group" && shown.length > 1 && <Leaderboard people={shown} salt={salt} />}
        {mode === "group" && shown.length > 1 && <AwardBoxes people={shown} salt={salt} />}
        <Progress mode={mode} people={shown} available={available} todayCompetition={todayCompetition} />
        {owner ? (
          mode === "group"
            ? <OwnerDays calendar={calendar} people={people.length ? people : shown} available={available} />
            : single
              ? <Results title={`Resultater for ${single.name}`} calendar={calendar} summary={single.summary} answers={ownerAnswers(calendar, single)} onAnswer={noAnswer} readOnly available={available} streak={single.streak ?? 0} entries={single.entries ?? []} serverPoints />
              : <div className="overview-empty"><Icon name="quiz" size={28} /><h3>Ingen mottaker ennå</h3><p>Når kalenderen er delt og mottakeren har svart, ser du resultatene her.</p></div>
        ) : summary && answers ? (
          <Results title="Dine resultater" calendar={calendar} summary={summary} answers={answers} onAnswer={onAnswer ?? noAnswer} readOnly={false} available={available} streak={me?.streak ?? streak} badges={mode === "group" && shown.length > 1 ? awardsFor(me, shown, salt) : undefined} entries={self?.entries} />
        ) : null}
      </div>
    </Dialog>
  );
}

/** Eieren rangerer innsendingene til dagens utfordring. */
function ChallengeRanking({ calendar, day, people }: { calendar: AdventCalendar; day: number; people: readonly Participant[] }) {
  const { user } = useAccount();
  const submitted = people.map((person) => ({ person, entry: person.entries?.find((entry) => entry.day === day && entry.block === "challenge") })).filter((item) => item.entry);
  const [ranks, setRanks] = useState<Record<string, number | null>>({});
  const [error, setError] = useState("");
  if (!submitted.length) return <p className="field-help challenge-none">Ingen har sendt inn til utfordringen ennå.</p>;
  async function rank(id: string, value: number | null) {
    setRanks((previous) => ({ ...previous, [id]: value })); setError("");
    if (!user || id.startsWith("example-")) return;
    const { error } = await rpcForUser(user.id, "rank_luke_entry", { p_calendar_id: calendar.id, p_day: day, p_user: id, p_rank: value });
    if (error) setError(authMessage(error));
  }
  return (
    <div className="challenge-ranking">
      <h4><Icon name="trophy" size={15} />Rangér innsendingene</h4>
      {submitted.map(({ person, entry }) => {
        const value = person.id in ranks ? ranks[person.id] : entry!.rank ?? null;
        return (
          <div key={person.id} className="challenge-submission">
            <header>
              <AvatarFigure className="owner-day-avatar" value={person.avatar} seed={person.name} />
              <strong>{person.name}</strong>
              <select aria-label={`Plassering for ${person.name}`} value={value ?? ""} onChange={(event) => void rank(person.id, event.target.value ? Number(event.target.value) : null)}>
                <option value="">Ingen plass</option>
                {submitted.map((_, index) => <option key={index} value={index + 1}>{index + 1}. plass</option>)}
              </select>
            </header>
            {entry!.value?.text && <p>{entry!.value.text}</p>}
            {entry!.value?.image && <MediaImage className="challenge-image" src={entry!.value.image} alt={`Bilde fra ${person.name}`} />}
            {entry!.value?.audio && <AudioPlayer src={entry!.value.audio} label={`Lyd fra ${person.name}`} compact />}
          </div>
        );
      })}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
