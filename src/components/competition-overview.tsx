"use client";
import { useState } from "react";
import { isQuestionComplete, questionsForDoor, type AdventCalendar, type QuizQuestion, type QuizResponse } from "@/lib/model";
import type { QuizProgress, quizSummary } from "@/lib/quiz-progress";
import { awards, awardsFor, delayText, leaderboard, participantPoints, type Participant } from "@/lib/participants";
import { Dialog } from "./dialog";
import { Icon } from "./icons";
import { AvatarFigure } from "./avatar";
import { DoorQuizPlayer } from "./door-quiz-player";
import { GroupQuizOverview } from "./group-quiz-overview";

type Summary = ReturnType<typeof quizSummary>;

/** Pall og rangert liste, felles for eier og mottakere. */
function Leaderboard({ people }: { people: readonly Participant[] }) {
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
        const badges = awardsFor(person, people);
        return (
          <li key={person.id} className={person.self ? "is-self" : ""}>
            <span className="leaderboard-rank">{rank}</span>
            <AvatarFigure className="leaderboard-avatar" value={person.avatar} seed={person.name} />
            <span className="leaderboard-name">{person.name}{person.self && <small>Du</small>}{badges.map((badge) => <small key={badge} className="award-badge">{badge === "Morgenfugl" ? "🐦" : "🔥"} {badge}</small>)}</span>
            <strong>{participantPoints(person)}<span> poeng</span></strong>
          </li>
        );
      })}</ol>
    </section>
  );
}

function SharedProgress({ people, available, todayCompetition }: { people: readonly Participant[]; available: number; todayCompetition?: boolean }) {
  const percent = Math.round((available / 24) * 100);
  const done = people.filter((person) => person.todayDone).length;
  return (
    <div className="group-quiz-progress">
      <div>
        <strong>Felles fremdrift</strong>
        <span>{available === 0 ? "Kalenderen har ikke startet ennå" : todayCompetition && people.length ? `Dag ${available} av 24 · ${done} av ${people.length} deltakere har fullført dagens konkurranse` : `Dag ${available} av 24`}</span>
      </div>
      <strong>{percent} %</strong>
      <progress max={24} value={available} aria-label={`Dag ${available} av 24`} />
    </div>
  );
}

function AwardBoxes({ people }: { people: readonly Participant[] }) {
  const { morningBird, streak } = awards(people);
  return (
    <div className="quiz-key-numbers competition-awards">
      <div><small>Lengst quizstreak</small><strong><Icon name="flame" size={19} />{streak ? `${streak.name} · ${streak.bestStreak}` : "Ingen ennå"}</strong></div>
      <div><small>Morgenfugl</small><strong><span aria-hidden="true">🐦</span>{morningBird ? morningBird.name : "Ingen ennå"}</strong>{morningBird && <span className="award-detail">I snitt {delayText(morningBird.openDelay!)}</span>}</div>
    </div>
  );
}

/** Mottakerens egne resultater, dag for dag. */
function OwnResults({ calendar, summary, answers, onAnswer, badges }: {
  calendar: AdventCalendar;
  summary: Summary;
  answers: QuizProgress;
  onAnswer: (index: number, question: QuizQuestion, response: QuizResponse) => void | Promise<void>;
  badges: string[];
}) {
  const [open, setOpen] = useState<number | null>(null);
  const wrong = summary.answered - summary.correct;
  const days = summary.days.filter((day) => !day.locked && day.answered > 0);
  return (
    <section className="own-results" aria-label="Dine resultater">
      <h3>Dine resultater</h3>
      <dl className="own-results-stats">
        <div><dt>Besvart</dt><dd>{summary.answered}</dd></div>
        <div><dt>Poeng</dt><dd>{summary.points ?? summary.correct}</dd></div>
        <div><dt>Riktige</dt><dd>{summary.correct}</dd></div>
        <div><dt>Feil</dt><dd>{wrong}</dd></div>
        <div className="own-results-awards"><dt>Utmerkelser</dt><dd>{badges.length ? badges.join(", ") : "Ingen ennå"}</dd></div>
      </dl>
      {days.length ? (
        <div className="own-results-days">
          {days.map((day) => {
            const door = calendar.doors.find((item) => item.day === day.day);
            const count = door ? questionsForDoor(door, calendar).filter(isQuestionComplete).length : day.total;
            const expanded = open === day.day;
            return (
              <section key={day.day} className={`own-results-day${expanded ? " is-open" : ""}`}>
                <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : day.day)}>
                  <span className="quiz-day-number">{day.day}</span>
                  <span><strong>{day.day}. desember</strong><small>{count} {count === 1 ? "spørsmål" : "spørsmål"} · {day.points ?? day.correct} poeng</small></span>
                  <Icon name="chevron" size={16} />
                </button>
                {expanded && door && <div className="own-results-detail"><DoorQuizPlayer door={door} calendar={calendar} answers={answers} onAnswer={onAnswer} /></div>}
              </section>
            );
          })}
        </div>
      ) : (
        <p className="field-help">Når du har svart på en konkurranse, ser du resultatene dine her, dag for dag.</p>
      )}
    </section>
  );
}

export function CompetitionOverview({ calendar, people, available, todayCompetition, owner = false, summary, answers, onAnswer, onClose }: {
  calendar: AdventCalendar;
  people: readonly Participant[];
  available: number;
  todayCompetition?: boolean;
  owner?: boolean;
  summary?: Summary;
  answers?: QuizProgress;
  onAnswer?: (index: number, question: QuizQuestion, response: QuizResponse) => void | Promise<void>;
  onClose: () => void;
}) {
  const self = people.find((person) => person.self);
  return (
    <Dialog title="Konkurranseoversikt" onClose={onClose} wide>
      <div className="calendar-overview competition-overview">
        {people.length > 1 && <Leaderboard people={people} />}
        {owner && people.length > 0 && <AwardBoxes people={people} />}
        <SharedProgress people={people} available={available} todayCompetition={todayCompetition} />
        {owner ? (
          people.some((person) => person.summary.total > 0)
            ? <GroupQuizOverview calendar={calendar} people={people} available={available} />
            : <div className="overview-empty"><Icon name="quiz" size={28} /><h3>Ingen konkurranser ennå</h3><p>Legg til en quiz under «Konkurranse» i en luke, så ser du svarene her.</p></div>
        ) : summary && answers && onAnswer ? (
          <OwnResults calendar={calendar} summary={summary} answers={answers} onAnswer={onAnswer} badges={awardsFor(self, people)} />
        ) : null}
      </div>
    </Dialog>
  );
}
