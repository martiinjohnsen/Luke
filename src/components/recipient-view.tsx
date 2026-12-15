"use client";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  availableDay,
  isDoorComplete,
  isQuestionComplete,
  doorBlockOrder,
  blockKind,blockDoor,blockQuestionOffset,
  validQuizResponse,
  type QuizResponse,
  questionsForDoor,
  hasCompetitions,
  youtubeId,
  safeLink,
  type AdventCalendar,
  type Door,
  type QuizQuestion,
} from "@/lib/model";
import {
  questionKey,
  quizSummary,
  type QuizProgress,
} from "@/lib/quiz-progress";
import { readLocalProgress, writeLocalProgress } from "@/lib/local-progress";
import { shuffledDoors } from "@/lib/door-layout";
import { Artwork } from "./artwork";
import { Icon } from "./icons";
import { BrandLogo } from "./brand";
import { useStore } from "./provider";
import { useAccount } from "./account-provider";
import { authMessage } from "@/lib/cloud/client";
import { Dialog } from "./dialog";
import { DoorQuizPlayer } from "./door-quiz-player";
import { useParticipants } from "./calendar-participants";
import { CompetitionOverview, YesterdayResults, hasCompetition } from "./competition-overview";
import { CalendarOverview } from "./calendar-overview";
import { BidBlock, MiddleBlock, PunchBlock, RhythmBlock, RingBlock, TowerBlock } from "./arcade-games";
import { ConnectBlock, DiceBlock, HigherBlock, SleighBlock, StackBlock } from "./more-games";
import { DuelBlock, LoadBlock, SnowballBlock, StoreBlock } from "./duel-games";
import { PrizeDialog, PrizeTransition, markPrizeSeen, unseenPrizes, usePrizes, type WonPrize } from "./prize-reveal";
import { usePreviewProgress } from "./use-preview-progress";
import { GiftCardView, MapBlock, VideoBlock } from "./door-content";
import { ChallengeBlock, CollectBlock, MemoryBlock, NumberBlock, PuzzleBlock, ReactionBlock, StealBlock, EitherBlock, WhackBlock, SpotBlock, LuckBlock, ShellBlock, RpsBlock, clearLocalCompetitions } from "./competition-blocks";
import { MediaImage, AudioPlayer } from "./media";
import { ScratchCard } from "./scratch-card";
import { GreetingComposer } from "./greetings";
import { useGreetings, type PreviewGreeting } from "./greetings-provider";
import {
  playDoorOpening,
  Celebration,
} from "./door-transition";
import { reducedMotion } from "@/lib/motion";
export function RecipientView({
  calendar,
  owner = false,
  onSaveShared,
  saved = false,
}: {
  calendar: AdventCalendar;
  owner?: boolean;
  onSaveShared?: () => void;
  saved?: boolean;
}) {
  const store = useStore();
  const { toast } = store;
  const account = useAccount();
  const greetings = useGreetings();
  const participants=useParticipants(calendar.id);
  const [greetingDay,setGreetingDay] = useState<number|null>(null);
  const greetingContext=useRef<PreviewGreeting|undefined>(undefined);
  const firstVisit = useRef(false), openingRequest = useRef<Promise<void>|null>(null), interaction = useRef(0), alive = useRef(true);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;interaction.current++;};},[]);
  const remote = !!calendar.remote && !owner;
  const [testMode, setTestMode] = useState(owner),
    [previewDate, setPreviewDate] = useState<number | null>(null),
    [day, setDay] = useState<number | null>(null),
    [now, setNow] = useState(() => new Date()),
    [overviewOpen, setOverviewOpen] = useState(false),
    [competitionOpen, setCompetitionOpen] = useState(false),
    [transitionDay, setTransitionDay] = useState<number | null>(null),
    [lockedAttempt, setLockedAttempt] = useState<{
      day: number;
      nonce: number;
    } | null>(null);
  const storageKey = `luke:progress:${account.user ? account.user.id + ":" : ""}${calendar.receivedSourceId ?? calendar.id}:${calendar.year}:${owner ? (testMode ? "test" : "owner-date") : "recipient"}`;
  const preview = usePreviewProgress(owner ? account.user?.id ?? null : null, calendar.id, calendar.year);
  const savePreviewProgress = owner && preview.data.enabled;
  const greetingPreview=owner ? {mode:testMode ? "test" as const : "date" as const,save:savePreviewProgress} : undefined;
  const savedPreview = savePreviewProgress ? preview.data[testMode ? "test" : "date"] : null;
  const rememberProgress = !owner;
  const progressKey = `${storageKey}:${savePreviewProgress ? "account" : rememberProgress ? "saved" : "temporary"}`;
  useEffect(()=>{
    interaction.current++;firstVisit.current=false;
    if(owner) greetings.clearPreview(calendar.id);
  },[owner,calendar.id,progressKey]);
  useEffect(()=>{if(owner && preview.ready) void greetings.refresh();},[owner,calendar.id,savePreviewProgress,preview.ready]);
  const [state, setState] = useState<{
    key: string;
    opened: number[];
    answers: QuizProgress;
  }>({ key: "", opened: [], answers: {} });
  useEffect(() => {
    if (remote) return;
    let progress = { opened: [] as number[], answers: {} as QuizProgress };
    try {
      progress = readLocalProgress(localStorage, storageKey, rememberProgress);
    } catch {
      /* Continue in memory when browser storage is unavailable. */
    }
    setState({ key: progressKey, ...progress });
  }, [storageKey, progressKey, remote, rememberProgress]);
  useEffect(() => {
    if (remote || owner || !rememberProgress || state.key !== progressKey) return;
    try {
      writeLocalProgress(localStorage, storageKey, state, rememberProgress);
    } catch {
      toast(
        "Fremdriften kunne ikke lagres på enheten. Den beholdes mens siden er åpen.",
      );
    }
  }, [state, storageKey, progressKey, toast, remote, owner, rememberProgress]);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!lockedAttempt) return;
    const timer = setTimeout(() => setLockedAttempt(null), 1700);
    return () => clearTimeout(timer);
  }, [lockedAttempt]);
  // Luka som åpnes (knappen i kalenderen): overgangen starter fra den, og vinduet lukkes tilbake inn i den.
  const doorSource = useRef<HTMLElement | null>(null), doorCopy = useRef<HTMLElement | null>(null);
  // Luka som åpnes for første gang vises uåpnet til den er tilbake på plassen (held), og får så en liten animasjon (fresh).
  const [held, setHeld] = useState<number | null>(null), [fresh, setFresh] = useState<number | null>(null);
  const heldRef = useRef<number | null>(null);
  const shownOpen = (value: number) => opened.includes(value) && value !== held;
  // Lukeovergangen spilles direkte på siden (ikke som React-komponent) og fjerner seg selv når den er ferdig.
  // Startes før skjermen tegnes, så luka aldri er borte fra kalenderen uten at kopien er der.
  useLayoutEffect(() => {
    if (transitionDay === null) return;
    const opening = transitionDay;
    const stop = playDoorOpening({
      day: opening,
      theme: calendar.theme,
      source: doorSource.current,
      copy: doorCopy.current,
      onReveal: () => setDay((current) => current ?? opening),
      onDone: () => { setDay((current) => current ?? opening); setTransitionDay((current) => current === opening ? null : current); },
    });
    return stop;
  }, [transitionDay]);
  const limit =
    owner && testMode
      ? 24
      : owner && previewDate !== null
        ? previewDate
      : remote
        ? (calendar.serverAvailableDay ?? 0)
        : availableDay(calendar.year, now);
  // Gårsdagens resultater: første gang kalenderen åpnes på en ny dag (mottakere, når flere deltar).
  // Eieren ser dem (med tenkte deltakere) når en dato velges i forhåndsvisningen.
  const [yesterday, setYesterday] = useState<number | null>(null);
  const yesterdayChecked = useRef(false);
  const competitors = (participants.data?.participants ?? []).filter((person) => person.role !== "collaborator");
  // Eieren ser ekte tall når mottakere faktisk har spilt den dagen; ellers tenkte eksempeldeltakere.
  const yesterdayExample = owner && !competitors.some((person) => !person.self && (person.scores ?? []).some((score) => score.day === yesterday && score.done));
  useEffect(() => {
    if (yesterdayChecked.current) return;
    if (owner) { yesterdayChecked.current = true; return; }
    if (!participants.data || limit < 2) return;
    yesterdayChecked.current = true;
    const day = limit - 1, key = `luke:yesterday:${calendar.id}`;
    if (competitors.length < 2 || !hasCompetition(calendar, day)) return;
    try { if (localStorage.getItem(key) === String(limit)) return; localStorage.setItem(key, String(limit)); } catch { return; }
    setYesterday(day);
  }, [owner, participants.data, limit, calendar.id]);
  // Premier: vises før gårsdagens resultater første gang kalenderen åpnes etter at du har vunnet.
  // Eieren ser premien fra dagen før når en dato velges i forhåndsvisningen, som om eieren vant.
  const prizeData = usePrizes(calendar.id, remote);
  const [prizeQueue, setPrizeQueue] = useState<WonPrize[]>([]);
  const [prizeOpening, setPrizeOpening] = useState(true);
  // Premievinduet kommer fram mens man fortsatt zoomes inn i gaven (ingen pause mellom).
  const [prizeShown, setPrizeShown] = useState(false);
  const [prizesReady, setPrizesReady] = useState(false);
  useEffect(() => {
    if (prizesReady) return;
    if (owner || !remote) { setPrizesReady(true); return; }
    if (!prizeData.ready || !account.user) return;
    setPrizeQueue(unseenPrizes(account.user.id, calendar.id, prizeData.prizes));
    setPrizesReady(true);
  }, [prizesReady, owner, remote, prizeData.ready, account.user?.id]);
  const prizeRevealed = useCallback(() => setPrizeShown(true), []);
  const prizeOpened = useCallback(() => setPrizeOpening(false), []);
  /** Forhåndsvisningen: «all» åpner alle luker; ellers ser eieren kalenderen som den dagen (null = i dag), med premien og resultatene fra dagen før. */
  function choosePreviewDate(value: string) {
    if (value === "all") { setTestMode(true); return; }
    const date = value === "today" ? null : Number(value);
    setTestMode(false);
    setPreviewDate(date);
    const before = (date ?? availableDay(calendar.year)) - 1;
    if (before < 1 || before > 24) return;
    const prize = calendar.doors.find((door) => door.day === before)?.prize;
    setPrizeOpening(true);
    setPrizeShown(false);
    setPrizeQueue(prize ? [{ day: before, rank: 1, places: prize.places, basis: prize.basis, door: prize.door }] : []);
    setYesterday(hasCompetition(calendar, before) ? before : null);
  }
  function closePrize() {
    const current = prizeQueue[0];
    if (current && !owner && account.user) markPrizeSeen(account.user.id, calendar.id, current.day);
    setPrizeQueue((queue) => queue.slice(1));
    setPrizeOpening(true);
    setPrizeShown(false);
  }
  const opened = remote
    ? (store.progress[calendar.id]?.opened ?? [])
    : savedPreview
      ? savedPreview.opened
      : state.key === progressKey
      ? state.opened
      : [];
  const answers = remote
    ? (store.progress[calendar.id]?.answers ?? {})
    : savedPreview
      ? savedPreview.answers
      : state.key === progressKey
      ? state.answers
      : {};
  const summary = quizSummary(calendar, answers, limit);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const doorBusy = day !== null || transitionDay !== null;
  /** «Start på nytt»: nullstiller åpnede luker, svar og konkurranser (også lagret fremdrift). */
  function restartPreview() {
    greetings.clearPreview(calendar.id);
    clearLocalCompetitions(calendar.id);
    setState({ key: progressKey, opened: [], answers: {} });
    if (savePreviewProgress) void preview.reset();
  }
  function open(door: Door, element?: HTMLElement) {
    if (
      transitionDay !== null ||
      day !== null ||
      (!remote && !savedPreview && state.key !== progressKey)
    )
      return;
    if (door.day > limit) {
      setLockedAttempt({ day: door.day, nonce: Date.now() });
      toast(
        `Luke ${door.day} åpner ${door.day}. desember ${calendar.year}. Litt mer å glede seg til!`,
      );
      return;
    }
    interaction.current++;
    firstVisit.current = (remote || (owner && isDoorComplete(door))) && !opened.includes(door.day);
    if (!opened.includes(door.day) && !reducedMotion()) { heldRef.current = door.day; setHeld(door.day); }
    openingRequest.current=null;
    if (!reducedMotion()) {
      doorSource.current = element ?? doorButton(door.day);
      doorCopy.current = (doorSource.current?.cloneNode(true) as HTMLElement | undefined) ?? null;
      setTransitionDay(door.day);
    } else setDay(door.day);
    if (remote) {
      const request=store.openDoor(calendar.id,door.day);
      openingRequest.current=request;
      void request.catch(error=>toast(authMessage(error)));
    }
    else if (savedPreview && isDoorComplete(door)) {
      const request=preview.merge(testMode ? "test" : "date", { opened: [door.day], answers: {} });
      openingRequest.current=request;
      void request.catch(error => toast(authMessage(error)));
    }
    else if (isDoorComplete(door))
      setState((previous) => ({
        ...previous,
        opened: previous.opened.includes(door.day)
          ? previous.opened
          : [...previous.opened, door.day],
      }));
  }
  function closeDoor() {
    const closedDay=day;
    firstVisit.current=false;
    interaction.current++;
    setDay(null);
    // Første gang: luka glir tilbake uåpnet, og etter et øyeblikk skifter den farge, og haken og «Gi hilsen» spretter fram.
    // Hilsenvinduet åpnes ikke av seg selv; man trykker «Gi hilsen» når man vil.
    if(closedDay===null || heldRef.current!==closedDay) return;
    void wait(REVEAL_DELAY).then(()=>{
      if(!alive.current) return;
      heldRef.current=null;setHeld(null);setFresh(closedDay);
      setTimeout(()=>{if(alive.current) setFresh(current=>current===closedDay ? null : current);},1600);
    });
  }

  async function answerQuestion(
    index: number,
    question: QuizQuestion,
    response: QuizResponse,
  ) {
    if (day === null || day > limit || !validQuizResponse(question, response))
      return;
    if (remote) {
      await store.answer(calendar.id, day, index, response);
      return;
    }
    const key = questionKey(day, index, question);
    if (savedPreview) {
      await preview.merge(testMode ? "test" : "date", { opened: [day], answers: { [key]: response } });
      return;
    }
    setState((previous) =>
      previous.answers[key]
        ? previous
        : { ...previous, answers: { ...previous.answers, [key]: response } },
    );
  }
  return (
    <div
      className={`recipient-view calendar-palette theme-${calendar.theme} with-snow`}
    >
      <header className="recipient-topbar">
        <Link href="/calendars" className="recipient-brand">
          <BrandLogo />
        </Link>
        <div className="recipient-topbar-actions">
          {owner ? (
            <Link
              className="button secondary recipient-back"
              href={`/calendar/${calendar.id}`}
            >
              <Icon name="back" size={16} />
              <span>Til redigering</span>
            </Link>
          ) : onSaveShared ? (
            <button
              className="button secondary small-button"
              onClick={onSaveShared}
            >
              <Icon name={saved ? "check" : "plus"} size={16} />
              {saved ? "Lagret i Mine kalendere" : "Lagre kalender"}
            </button>
          ) : (
            <Link href="/calendars" className="button secondary small-button">
              Mine kalendere
            </Link>
          )}
        </div>
      </header>
      {owner && (
        <div className="preview-controls">
          <span>
            <Icon name="eye" size={16} />
            Forhåndsvisning
          </span>
          <div className="preview-options">
            <label className="preview-date">
              <span>Dato</span>
              <span className="preview-date-select">
                <select value={testMode ? "all" : previewDate ?? "today"} onChange={(event) => choosePreviewDate(event.target.value)}>
                  <option value="all">Alle luker åpne</option>
                  <option value="today">I dag</option>
                  {Array.from({ length: 24 }, (_, index) => index + 1).map((date) => <option key={date} value={date}>{date}. desember</option>)}
                </select>
                <Icon name="chevron" size={14} />
              </span>
            </label>
            <label className="switch-label" title="Lagrer dine egne prøvesvar, åpnede luker og prøvehilsener på kontoen.">
              <input
                type="checkbox"
                checked={savePreviewProgress}
                disabled={!preview.ready || preview.pending}
                onChange={(event) => void preview.setSaving(event.target.checked)}
              />
              <span className="switch" />
              Lagre fremdrift
            </label>
            <button
              className="button secondary small-button preview-reset"
              title="Nullstiller åpnede luker, svar og konkurranser i forhåndsvisningen"
              onClick={() => { if (savePreviewProgress) setConfirmRestart(true); else restartPreview(); }}
            >Start på nytt</button>
          </div>
          <p className="preview-note">Valgene gjelder bare det du ser her i forhåndsvisningen. Velger du en dato, ser du premien og gårsdagens resultater slik de vises den dagen. Mottakerne ser aldri dette – for dem er hver luke låst til datoen den åpner, uansett hva du velger her.</p>
        </div>
      )}
      {confirmRestart && (
        <Dialog title="Starte forhåndsvisningen på nytt?" onClose={() => setConfirmRestart(false)}>
          <div className="dialog-content">
            <p>All fremdriften du har lagret mens du har testet kalenderen i forhåndsvisningen blir slettet: åpnede luker, svar, konkurranser og poeng. Kalenderen og det mottakerne har gjort påvirkes ikke.</p>
            <div className="dialog-actions">
              <button type="button" className="button secondary" onClick={() => setConfirmRestart(false)}>Behold fremdriften</button>
              <button type="button" className="button danger" onClick={() => { setConfirmRestart(false); restartPreview(); }}>Start på nytt</button>
            </div>
          </div>
        </Dialog>
      )}
      {owner && preview.error && <p className="preview-sync-error" role="alert">Prøvefremdriften kunne ikke synkroniseres. {preview.error}</p>}
      <section className="recipient-content" aria-label="Kalenderen">
        <div className="recipient-title">
          <h1>{calendar.title}</h1>
          {calendar.description && <p>{calendar.description}</p>}
          {calendar.recipient && (
            <span className="recipient-to">
              Til {calendar.recipient}
              <Icon name="heart" size={13} />
            </span>
          )}
        </div>
        <div className="recipient-illustration">
          <Artwork theme={calendar.theme} scene={calendar.scene} />
        </div>
        {(summary.total > 0 || hasCompetitions(calendar)) && (
          <button
            className="recipient-quiz-card recipient-overview-card"
            onClick={() => setCompetitionOpen(true)}
          >
            <span className="quiz-card-icon">
              <Icon name="quiz" size={24} />
            </span>
            <span>
              <strong>Konkurranseoversikt</strong>
              <span>Ledertavle, utmerkelser og resultatene dine.</span>
            </span>
            <Icon name="arrow" size={18} />
          </button>
        )}
        <button
          className="recipient-quiz-card recipient-overview-card"
          onClick={() => setOverviewOpen(true)}
        >
          <span className="quiz-card-icon">
            <Icon name="calendar" size={24} />
          </span>
          <span>
            <strong>Kalenderoversikt</strong>
            <span>Alt du har fått i kalenderen, samlet på ett sted.</span>
          </span>
          <Icon name="arrow" size={18} />
        </button>
        <div className="recipient-grid-intro">
          <span>
            {owner && testMode
              ? "Alle lukene er åpne i prøvemodus"
              : limit === 0
                ? "Første luke åpner 1. desember"
                : limit === 24
                  ? "Alle lukene er åpne"
                  : `Du kan åpne luke 1 til ${limit}`}
          </span>
          <span>
            {opened.filter((value) => value <= limit).length} av 24 åpnet
          </span>
        </div>
        <div className="recipient-door-grid">
          {shuffledDoors(calendar.doors,calendar.id)
            .map((door) => (
              <div className={`recipient-door-cell${fresh === door.day ? " just-opened" : ""}${!reducedMotion() && (day === door.day || transitionDay === door.day) ? " is-out" : ""}`} key={door.day}>
              <button
                aria-label={`${door.day}. desember${door.day > limit ? ", låst" : shownOpen(door.day) ? ", allerede åpnet" : ", åpne luke"}`}
                data-day={door.day}
                data-no-bump={held === door.day ? "" : undefined}
                className={`recipient-door ${shownOpen(door.day) && door.day <= limit ? "opened" : ""} ${door.day > limit ? "locked" : ""} ${lockedAttempt?.day === door.day ? "lock-attempt" : ""}`}
                onClick={(event) => open(door, event.currentTarget)}
              >
                <strong>{door.day}</strong>
                <span className="door-status">
                  {shownOpen(door.day) && door.day <= limit ? (
                    <Icon name="check" size={15} />
                  ) : door.day > limit ? (
                    <Icon name="lock" size={14} />
                  ) : null}
                </span>
                {lockedAttempt?.day === door.day && (
                  <span
                    key={lockedAttempt.nonce}
                    className="door-chain"
                    aria-hidden="true"
                  >
                    <DoorChain />
                  </span>
                )}
              </button>
              {(remote || owner) && calendar.greetings!==false && shownOpen(door.day) && door.day<=limit && <button type="button" data-greeting-day={door.day} className="door-greeting-shortcut button secondary" aria-label={`Gi eller rediger en hilsen til luke ${door.day}`} onClick={()=>{interaction.current++;greetingContext.current=greetingPreview;setGreetingDay(door.day);}}><Icon name="message" size={11}/><span>{greetings.items.some(item=>item.calendarId===calendar.id && item.day===door.day && item.revision>0 && (owner ? item.previewMode===greetingPreview?.mode && !!item.temporary===!savePreviewProgress : !item.owner)) ? "Din hilsen" : "Gi hilsen"}</span></button>}
              </div>
            ))}
        </div>
        {calendar.sender && (
          <p className="recipient-signature">
            Fra {calendar.sender}
            <Icon name="heart" size={16} />
          </p>
        )}
        {!owner && (
          <p className="shared-note">
            {remote
              ? "Delt med deg. Nye endringer fra avsender vises automatisk."
              : "Dette er en eldre kalenderkopi. Be avsenderen om en ny invitasjon for å få oppdateringer."}
          </p>
        )}
      </section>
      <footer className="recipient-footer">
        <Link href="/calendars">
          Lag din egen kalender
          <Icon name="arrow" size={14} />
        </Link>
        <BrandLogo />
      </footer>
{" "}
      {overviewOpen && (
        <CalendarOverview
          contentOnly
          calendar={calendar}
          opened={opened}
          available={limit}
          summary={summary}
          prizes={remote ? prizeData.prizes : []}
          onOpenPrize={(prize) => { setOverviewOpen(false); setPrizeOpening(false); setPrizeQueue([prize]); }}
          onClose={() => setOverviewOpen(false)}
          onOpenDoor={(value) => {
            setOverviewOpen(false);
            open(calendar.doors.find(door=>door.day===value)!);
          }}
        />
      )}
      {/* Premier og gårsdagens resultater dukker aldri opp mens en luke er åpen (f.eks. midt i en quiz); de venter til luka lukkes. */}
      {prizeQueue.length > 0 && prizeOpening && !doorBusy && <PrizeTransition key={`gift-${prizeQueue[0].day}`} theme={calendar.theme} onReveal={prizeRevealed} onComplete={prizeOpened} />}
      {prizeQueue.length > 0 && (prizeShown || !prizeOpening) && !doorBusy && <PrizeDialog key={prizeQueue[0].day} prize={prizeQueue[0]} calendar={calendar} preview={owner} zoom={prizeOpening} onClose={closePrize} />}
      {yesterday !== null && prizesReady && prizeQueue.length === 0 && !doorBusy && (
        <YesterdayResults calendar={calendar} day={yesterday} preview={yesterdayExample} people={yesterdayExample ? [] : competitors} onClose={() => setYesterday(null)} />
      )}
      {competitionOpen && (
        <CompetitionOverview
          preview={owner}
          calendar={calendar}
          // Forhåndsvisningen viser alltid eksempeldeltakerne, også når kalenderen er delt med ekte mottakere.
          people={owner ? [] : (participants.data?.participants ?? []).filter((person) => person.role !== "collaborator")}
          available={limit}
          todayCompetition={participants.data?.todayCompetition}
          summary={summary}
          answers={answers}
          onAnswer={answerQuestion}
          onClose={() => setCompetitionOpen(false)}
        />
      )}
      {day !== null && day <= limit && (
        <DoorViewer
          key={day}
          door={calendar.doors.find((door) => door.day === day)!}
          calendar={calendar}
          answers={answers}
          onAnswer={answerQuestion}
          onClose={closeDoor}
        />
      )}
      {greetingDay!==null && (remote || owner) && calendar.greetings!==false && <GreetingComposer calendarId={calendar.id} day={greetingDay} preview={greetingContext.current} onClose={()=>setGreetingDay(null)}/>}
    </div>
  );
}
/** Hvor lenge luka står uåpnet på plassen før den skifter farge første gang (etter at vinduet er lukket). */
const REVEAL_DELAY = 650;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
/** Luka (knappen) for en dag i kalenderen. */
function doorButton(day: number): HTMLElement | null {
  return document.querySelector<HTMLElement>(`.recipient-door[data-day="${day}"]`);
}
function DoorChain() {
  return (
    <svg
      className="door-chain-graphic"
      viewBox="0 0 220 110"
      fill="none"
      aria-hidden="true"
    >
      <g className="chain-links">
        {Array.from({ length: 17 }, (_, index) => {
          const x = -10 + index * 15;
          const t = Math.max(0, Math.min(1, x / 220));
          const y = 22 + Math.sin(t * Math.PI) * 27;
          const angle = Math.cos(t * Math.PI) * 20;
          return (
            <g key={index} transform={`translate(${x} ${y}) rotate(${angle})`}>
              <ellipse
                rx="11"
                ry={index % 2 ? 4 : 6.5}
                stroke="var(--chain-metal)"
                strokeWidth="4"
              />
              <path
                d={index % 2 ? "M-8-1q8-4 16 0" : "M-8-2q5-6 13-2"}
                stroke="var(--chain-shine)"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </g>
          );
        })}
      </g>
      <g className="chain-padlock">
        <path
          d="M101 65V53a9 9 0 0 1 18 0v12"
          stroke="var(--chain-metal)"
          strokeWidth="5"
        />
        <path
          d="M102 56v-3a8 8 0 0 1 6-8"
          stroke="var(--chain-shine)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect
          x="94"
          y="60"
          width="32"
          height="28"
          rx="6"
          fill="var(--chain-metal)"
        />
        <path
          d="M98 67v-1q0-3 4-3h17"
          stroke="var(--chain-shine)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="110" cy="72" r="2.5" fill="var(--theme-pale)" />
        <path
          d="M110 73v6"
          stroke="var(--theme-pale)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
function DoorViewer({
  door,
  calendar,
  answers,
  onAnswer,
  onClose,
}: {
  door: Door;
  calendar: AdventCalendar;
  answers: QuizProgress;
  onAnswer: (
    index: number,
    question: QuizQuestion,
    response: QuizResponse,
  ) => void | Promise<void>;
  onClose: () => void;
}) {
  return (
    <Dialog
      title={`${door.day}. desember`}
      onClose={onClose}
      origin={() => doorButton(door.day)}
      enter="zoom"
      className="recipient-door-dialog"
      overlay={<Celebration key={door.day} effect={door.effect} />}
    >
      <DoorReveal door={door} calendar={calendar} answers={answers} onAnswer={onAnswer}>
          <div className="reveal-navigation">
            <button className="button secondary" onClick={onClose}>
              Tilbake til kalenderen
            </button>
          </div>
      </DoorReveal>
    </Dialog>
  );
}
/** Innholdet i en åpnet luke slik mottakeren ser det. Brukes også i forhåndsvisningen i lukeredigeringen. */
export function DoorReveal({
  door,
  calendar,
  answers,
  onAnswer,
  children,
  heading,
  intro,
}: {
  door: Door;
  calendar: AdventCalendar;
  answers: QuizProgress;
  onAnswer: (index: number, question: QuizQuestion, response: QuizResponse) => void | Promise<void>;
  children?: ReactNode;
  /** Overskrift i stedet for datoen (premien). */
  heading?: string;
  intro?: ReactNode;
}) {
  return (
      <div className="door-reveal ordered-door-reveal">
        <h2 className="reveal-date">{heading ?? `${door.day}. desember`}</h2>
        {intro}
        {!isDoorComplete(door) && (
          <p className="empty-door-message">Her kommer det mer innhold.</p>
        )}
        {door.body && <p className="reveal-body">{door.body}</p>}
        <div className="revealed-blocks">
          {doorBlockOrder(door).map((block) => {
            const payload={...blockDoor(door,block),extra:undefined};
            switch (blockKind(block)) {
              case "image":
                return payload.image ? (
                  <figure className="reveal-figure" key={block}>
                    <MediaImage
                      className="reveal-image"
                      src={payload.image}
                      alt={payload.imageAlt || payload.title || "Et bilde i kalenderen"}
                    />
                    {payload.imageAlt && <figcaption>{payload.imageAlt}</figcaption>}
                  </figure>
                ) : null;
              case "giftcard":
                return payload.giftCard ? (
                  <GiftCardView key={block} gift={payload.giftCard} />
                ) : null;
              case "audio":
                return payload.audio ? <AudioPlayer key={block} src={payload.audio}/> : null;
              case "video":
                return youtubeId(payload.videoUrl ?? "") ? (
                  <VideoBlock
                    key={block}
                    url={payload.videoUrl!}
                    title={payload.title}
                  />
                ) : null;
              case "link":
                return payload.link && safeLink(payload.link.url) ? (
                  <a
                    key={block}
                    className="button secondary reveal-link"
                    href={safeLink(payload.link.url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {payload.link.label || "Åpne lenken"}
                    <Icon name="external" size={16} />
                  </a>
                ) : null;
              case "number":
                return payload.number ? <NumberBlock key={block} door={payload} calendar={calendar} /> : null;
              case "challenge":
                return payload.challenge ? <ChallengeBlock key={block} door={payload} calendar={calendar} /> : null;
              case "memory":
                return payload.memory ? <MemoryBlock key={block} door={payload} calendar={calendar} /> : null;
              case "puzzle":
                return payload.puzzle?.image ? <PuzzleBlock key={block} door={payload} calendar={calendar} /> : null;
              case "collect":
                return payload.collect ? <CollectBlock key={block} door={payload} calendar={calendar} /> : null;
              case "reaction":
                return payload.reaction ? <ReactionBlock key={block} door={payload} calendar={calendar} /> : null;
              case "steal":
                return payload.steal ? <StealBlock key={block} door={payload} calendar={calendar} /> : null;
              case "either":
                return payload.either ? <EitherBlock key={block} door={payload} calendar={calendar} /> : null;
              case "whack":
                return payload.whack ? <WhackBlock key={block} door={payload} calendar={calendar} /> : null;
              case "spot":
                return payload.spot?.part ? <SpotBlock key={block} door={payload} calendar={calendar} /> : null;
              case "luck":
                return payload.luck ? <LuckBlock key={block} door={payload} calendar={calendar} /> : null;
              case "shell":
                return payload.shell ? <ShellBlock key={block} door={payload} calendar={calendar} /> : null;
              case "rps":
                return payload.rps ? <RpsBlock key={block} door={payload} calendar={calendar} /> : null;
              case "tower":
                return payload.tower ? <TowerBlock key={block} door={payload} calendar={calendar} /> : null;
              case "punch":
                return payload.punch ? <PunchBlock key={block} door={payload} calendar={calendar} /> : null;
              case "ring":
                return payload.ring ? <RingBlock key={block} door={payload} calendar={calendar} /> : null;
              case "rhythm":
                return payload.rhythm ? <RhythmBlock key={block} door={payload} calendar={calendar} /> : null;
              case "bid":
                return payload.bid ? <BidBlock key={block} door={payload} calendar={calendar} /> : null;
              case "middle":
                return payload.middle ? <MiddleBlock key={block} door={payload} calendar={calendar} /> : null;
              case "connect":
                return payload.connect ? <ConnectBlock key={block} door={payload} calendar={calendar} /> : null;
              case "stack":
                return payload.stack ? <StackBlock key={block} door={payload} calendar={calendar} /> : null;
              case "sleigh":
                return payload.sleigh ? <SleighBlock key={block} door={payload} calendar={calendar} /> : null;
              case "higher":
                return payload.higher ? <HigherBlock key={block} door={payload} calendar={calendar} /> : null;
              case "dice":
                return payload.dice ? <DiceBlock key={block} door={payload} calendar={calendar} /> : null;
              case "snowball":
                return payload.snowball ? <SnowballBlock key={block} door={payload} calendar={calendar} /> : null;
              case "duel":
                return payload.duel ? <DuelBlock key={block} door={payload} calendar={calendar} /> : null;
              case "store":
                return payload.store ? <StoreBlock key={block} door={payload} calendar={calendar} /> : null;
              case "load":
                return payload.load ? <LoadBlock key={block} door={payload} calendar={calendar} /> : null;
              case "teams":
                // Lagkampen vises i konkurranseoversikten, ikke i luka.
                return null;
              case "map":
                return payload.map?.query.trim() ? <MapBlock key={block} map={payload.map}/> : null;
              case "quiz":
                return (
                  <DoorQuizPlayer
                    key={block}
                    door={payload}
                    offset={blockQuestionOffset(door,block,calendar)}
                    blockId={block}
                    calendar={calendar}
                    answers={answers}
                    onAnswer={onAnswer}
                  />
                );
              case "activity":
                return payload.activity ? (
                  <section key={block} className="activity-reveal">
                    <h3>{payload.activity.title}</h3>
                    <p>{payload.activity.body}</p>
                  </section>
                ) : null;
              case "scratch":
                return payload.scratch ? <ScratchCard key={block} text={payload.scratch.text} image={payload.scratch.image}/> : null;
              default:
                return null;
            }
          })}
        </div>
        {calendar.sender && (
          <p className="reveal-sender">
            Fra {calendar.sender}
            <Icon name="heart" size={12} />
          </p>
        )}
        {children}
      </div>
  );
}
