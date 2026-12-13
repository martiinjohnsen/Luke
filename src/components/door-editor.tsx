"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  DOOR_BLOCKS,
  blockKind,blockDoor,patchDoorBlock,addDoorBlock,remainingBlocks,blockLimit,
  blockNames,
  doorBlockOrder,
  removeDoorBlock,
  isDoorComplete,
  questionsForDoor,
  blockTimeLimit,
  quizBlockType,
  defaultMemoryCards,
  memoryPairs,
  memoryRows,
  type MemoryRows,
  type MemorySize,
  MEMORY_SYMBOLS,
  collectValues,
  defaultTeamPrizes,
  TEAM_COUNTS,
  type TeamCount,
  type MemorySymbol,
  WHACK_GRIDS,
  WHACK_LIMITS,
  PUNCH_LIMITS,
  RING_LIMITS,
  RHYTHM_LIMITS,
  type TowerSpeed,
  SPOT_CHARACTERS,
  SPOT_VARIANTS,
  type WhackGrid,
  type ReactionCount,
  sentenceWords,
  SENTENCE_MAX_WORDS,
  type QuizQuestion,
  withTimeLimit,
  syncTimedQuestions,
  type Door,
  type DoorBlockKind,
  type DoorBlockId,
  type RepeatableBlockKind,
  type AdventCalendar,
  type GiftCard,
  type DoorEffect,
  PRIZE_BLOCKS,
  PRIZE_PLACES,
  emptyDoor,
} from "@/lib/model";
import { CONNECT_MIN_PAIRS, CONNECT_SIZES, HIGHER_ROUNDS, SLEIGH_SIZE, SLEIGH_SIZES, STACK_COUNTS, connectDefaultPairs, connectMaxPairs, stackHeight } from "@/lib/more-games";
import { DUEL_CARD_COUNTS, LOAD_COUNTS, SNOWBALL_SIZES, snowballCount } from "@/lib/duels";
import { validateDoor,issuesForBlock,prizeIssues,ISSUE_SCOPE } from "@/lib/door-validation";
import { FieldError, validationAttributes } from "./field-validation";
import { compressImage } from "@/lib/storage";
import { uploadMedia } from "@/lib/cloud/media";
import { useAccount } from "./account-provider";
import { useStore } from "./provider";
import { AudioInput } from "./audio-input";
import { MediaImage } from "./media";
import { Icon, type IconName } from "./icons";
import { Dialog } from "./dialog";
import { AutoTextarea } from "./auto-textarea";
import { CommentEditor, DoorQuestionsEditor, ScoreFields, ScoreInput, ShuffleEditor, blankQuestion, type AudioInputRender } from "./door-questions";
import { entryScoring, quizScoring, withScoring } from "@/lib/scoring";
import { ContentStack } from "./content-stack";
import { OpeningEffectPicker } from "./opening-effect-picker";
import { Celebration } from "./door-transition";
import { DoorReveal } from "./recipient-view";
import { clearLocalCompetitions } from "./competition-blocks";
import { AddPicker, type AddItem } from "./add-picker";
import { blockIcons } from "./block-icons";
/** Forhåndsvisning av én luke i redigeringen har sitt eget, midlertidige lager (ikke kalenderens forhåndsvisning). */
const doorPreviewId = (calendarId: string) => `${calendarId}~luke-preview`;
import { questionKey, type QuizProgress } from "@/lib/quiz-progress";
import { isShortMapLink, mapEmbedUrl, mapQueryFrom } from "@/lib/maps";
import { MemorySymbolArt, memorySymbolNames } from "./memory-symbols";
import { SpotFigure, spotPartAt, spotPartNames } from "./spot-figure";
import { AvatarFigure } from "./avatar";
import { avatarLabels } from "@/lib/avatar";
/** Hvor en innholdsboks ligger: i selve luka eller i premien. */
type Target = "door" | "prize";
const scopeOf = (root: Door, target: Target): Door => target === "prize" ? root.prize?.door ?? emptyDoor(root.day) : root;
const taskKey = (id: DoorBlockId, target: Target) => target === "prize" ? `prize/${id}` : id;
const isWordPuzzle=(door:Door,id:DoorBlockId)=>!!blockDoor(door,id).questions?.some(question=>question.letters);
const competitionBlocks: readonly RepeatableBlockKind[] = ["quiz", "number", "challenge", "memory", "puzzle", "collect", "reaction", "steal", "rps", "teams", "either", "whack", "spot", "luck", "shell", "tower", "punch", "ring", "rhythm", "bid", "middle", "connect", "stack", "sleigh", "higher", "dice", "snowball", "duel", "store", "load"];
const entryKinds = ["number", "challenge", "memory", "puzzle", "collect", "reaction", "whack", "spot", "luck", "shell", "tower", "punch", "ring", "rhythm", "steal", "rps", "either", "bid", "middle", "connect", "stack", "sleigh", "higher", "dice", "snowball", "duel", "store", "load"] as const;
const contentBlocks = DOOR_BLOCKS.filter((block): block is RepeatableBlockKind => block !== "effect" && !(competitionBlocks as readonly string[]).includes(block));
const emptyGift = (): GiftCard => ({
  merchant: "",
  amount: 0,
  currency: "NOK",
  code: "",
  url: "",
  expiresOn: "",
});
function editorDraft(door: Door, calendar: AdventCalendar): Door {
  const draft = structuredClone(door);
  draft.contentOrder = doorBlockOrder(door).filter(
    (block) => block !== "effect",
  );
  draft.questions = questionsForDoor({...door,extra:undefined}, calendar);
  draft.kind = "message";
  delete draft.quiz;
  delete draft.showCalendarQuiz;
  return draft;
}
export function DoorEditor({
  door,
  calendar,
  onSave,
  onClose,
  memberCount,
}: {
  door: Door;
  calendar: AdventCalendar;
  /** Antall deltakere i kalenderen (begrenser gruppestørrelsen i kjøp potten). */
  memberCount?: number;
  onSave: (door: Door, nextDay?: number) => void;
  onClose: () => void;
}) {
  const { user } = useAccount();
  const store = useStore();
  const [rootDraft, setDraft] = useState(() => editorDraft(door, calendar));
  const draft=rootDraft;
  const [revealKey,setRevealKey]=useState(0);
  const [previewing,setPreviewing]=useState(false),[previewAnswers,setPreviewAnswers]=useState<QuizProgress>({});
  useEffect(()=>()=>clearLocalCompetitions(doorPreviewId(calendar.id)),[calendar.id]);
  const audioTasks=useRef(new Set<string>()),uploadingId=useRef<string|null>(null);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const allIssues = validationAttempted ? validateDoor(draft) : {};
  const formRef = useRef<HTMLFormElement>(null);
  const [effectPreview, setEffectPreview] = useState<{
    effect: DoorEffect;
    replay: number;
  } | null>(null);
  const baseline = useRef(JSON.stringify(editorDraft(door, calendar))),
    alive = useRef(true),
    uploadToken = useRef(0),
    stackAnchor = useRef<HTMLDivElement>(null);
  const [errorBlock,setErrorBlock]=useState<string|null>(null);
  const prizeAnchor = useRef<HTMLDivElement>(null);
  const [picker, setPicker] = useState(false);
  const [pickerOrigin, setPickerOrigin] = useState<Element | null>(null);
  /** Lagkamp og premie kan skjules (bare mens luka er åpen i redigeringen). */
  const [folded, setFolded] = useState({ teams: false, prize: false });
  /** Endrer luka eller premien. */
  function update(target: Target, visit: (door: Door) => Door) {
    setDraft((previous) => target === "door" ? visit(previous) : previous.prize ? { ...previous, prize: { ...previous.prize, door: visit(previous.prize.door) } } : previous);
  }
  const [error, setError] = useState(""),
    [uploading, setUploading] = useState(false),
    [audioBusy, setAudioBusy] = useState(false),
    [discard, setDiscard] = useState(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      uploadToken.current++;
    };
  }, []);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (JSON.stringify(draft) !== baseline.current || uploading || audioBusy) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft, uploading, audioBusy]);
  // Lagkamp er en bryter under «Konkurranser», ikke en egen boks.
  const order = doorBlockOrder(draft).filter((block) => block !== "effect" && block !== "teams");
  function change(patch: Partial<Door>) {
    setError("");
    setDraft((previous) => ({ ...previous, ...patch }));
  }
  function previewEffect(effect: DoorEffect) {
    setEffectPreview((previous) => ({
      effect,
      replay: (previous?.replay ?? 0) + 1,
    }));
  }
  function validate() {
    const next = validateDoor(draft);
    setValidationAttempted(true);setRevealKey(value=>value+1);
    if (!Object.keys(next).length) return true;
    // Feil i en skjult lagkamp eller premie: vis dem, så feltet med feilen er synlig.
    setFolded({ teams: false, prize: false });
    requestAnimationFrame(() => {
      const field = formRef.current?.querySelector<HTMLElement>('[data-validation-field][aria-invalid="true"]');
      if (!field) return;
      field.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      const control = field.matches("input:not([type=file]),textarea,select,button")
        ? field : field.querySelector<HTMLElement>("input:not([type=file]),textarea,select,button") ?? field;
      if (control === field && !field.matches("input,textarea,select,button")) field.tabIndex = -1;
      control.focus({ preventScroll: true });
    });
    return false;
  }
  function close() {
    if (JSON.stringify(draft) === baseline.current && !uploading && !audioBusy) { onClose(); return; }
    setDiscard(true);
    if (validate())
      requestAnimationFrame(() => formRef.current?.closest(".dialog-scroll")?.scrollTo({ top: 0, behavior: "smooth" }));
  }
  function add(block:RepeatableBlockKind,target:Target="door") {
    const patch:Partial<Door>={};
    if(block==="giftcard") patch.giftCard=emptyGift();
    if(block==="quiz") patch.questions=[blankQuestion()];
    if(block==="image") patch.image="";
    if(block==="audio") patch.audio="";
    if(block==="video") patch.videoUrl="";
    if(block==="link") patch.link={label:"Åpne lenken",url:""};
    if(block==="map") patch.map={query:"",url:""};
    if(block==="number") patch.number={prompt:"Velg et tall!"};
    if(block==="challenge") patch.challenge={title:"",body:""};
    if(block==="memory") patch.memory={size:4,cards:defaultMemoryCards(4),timeLimit:90};
    if(block==="puzzle") patch.puzzle={image:"",size:3,timeLimit:120};
    if(block==="collect") patch.collect={};
    if(block==="reaction") patch.reaction={target:"sym:star",count:4};
    if(block==="steal") patch.steal={};
    if(block==="luck") patch.luck={};
    if(block==="shell") patch.shell={};
    if(block==="rps") patch.rps={};
    if(block==="tower") patch.tower={speed:"medium"};
    if(block==="punch") patch.punch={timeLimit:10};
    if(block==="ring") patch.ring={timeLimit:30};
    if(block==="rhythm") patch.rhythm={timeLimit:30};
    if(block==="bid") patch.bid={};
    if(block==="middle") patch.middle={};
    if(block==="connect") patch.connect={size:6,pairs:connectDefaultPairs(6),timeLimit:120};
    if(block==="stack") patch.stack={stacks:4,timeLimit:120};
    if(block==="sleigh") patch.sleigh={};
    if(block==="higher") patch.higher={rounds:HIGHER_ROUNDS.standard};
    if(block==="dice") patch.dice={};
    if(block==="snowball") patch.snowball={size:3};
    if(block==="duel") patch.duel={cards:5};
    if(block==="store") patch.store={};
    if(block==="load") patch.load={weights:4};
    if(block==="either") patch.either={question:"",a:"",b:""};
    if(block==="whack") patch.whack={grid:9,timeLimit:30,minusScore:2};
    if(block==="spot") patch.spot={character:"gingerbread",timeLimit:10,minusScore:10};
    if(block==="teams") patch.teams={count:2,prizes:defaultTeamPrizes(2)};
    if(block==="activity") patch.activity={title:"",body:""};
    if(block==="scratch") patch.scratch={text:"",image:""};
    const added=addDoorBlock(scopeOf(draft,target),block,patch);if(!added) return;
    update(target,()=>added.door);setError("");
    requestAnimationFrame(()=>(target==="prize" ? prizeAnchor : stackAnchor).current?.querySelector(`[data-block-id="${added.id}"]`)?.scrollIntoView({block:"nearest",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"}));
  }
  function canAddQuiz(type:"quiz"|"sentence") {
    const quizzes=doorBlockOrder(draft).filter(id=>blockKind(id)==="quiz");
    // Inntil to quizer (med eller uten tid) og én setningsgåte per luke.
    return quizzes.length<3 && (type==="sentence" ? !quizzes.some(id=>quizBlockType(draft,id)==="sentence") : quizzes.filter(id=>quizBlockType(draft,id)!=="sentence").length<2);
  }
  function addQuiz(type:"quiz"|"sentence") {
    const question:QuizQuestion=type==="sentence" ? {type:"order",sentence:true,title:SENTENCE_PROMPT,options:[],answerIndex:0,explanation:"",timeLimit:60,timedGroup:"quiz"}
      : blankQuestion();
    const added=addDoorBlock(draft,"quiz",{questions:[question]});
    if(!added) return;
    setDraft(type!=="quiz" ? syncTimedQuestions(added.door) : added.door);setError("");
    requestAnimationFrame(()=>stackAnchor.current?.querySelector(`[data-block-id="${added.id}"]`)?.scrollIntoView({block:"nearest",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"}));
  }
  function changeBlock(id:DoorBlockId,patch:Partial<Door>,target:Target="door") {setError("");update(target,previous=>patchDoorBlock(previous,id,patch));}
  /** Lydkommentar til besvarelsen (opptak eller fil), samme som lydhilsen. */
  function commentAudio(id:DoorBlockId):AudioInputRender|undefined {
    if(!user) return undefined;
    const task=`${id}-comment` as DoorBlockId;
    return (value,onChange,before)=><AudioInput inline before={before} value={value} context={{userId:user.id,calendarId:calendar.id,day:door.day,scope:"door"}} onChange={source=>onChange(source)} onBusyChange={busy=>blockBusy(task,busy)} disabled={uploading || (audioBusy && !audioTasks.current.has(task))} beforeUpload={store.syncNow} />;
  }
  function blockBusy(id:string,busy:boolean) {if(busy) audioTasks.current.add(id);else audioTasks.current.delete(id);setAudioBusy(audioTasks.current.size>0);}
  function remove(block: DoorBlockId, target: Target = "door") {
    if ((blockKind(block) === "image" || blockKind(block) === "scratch") && uploadingId.current===taskKey(block,target)) {
      uploadToken.current++;
      setUploading(false);
    }
    update(target, (previous) => removeDoorBlock(previous, block));
    setError("");
  }
  /** Laster opp et bilde til en konkurranse (memorykort eller puslespill) og legger det inn med patch. */
  async function uploadCompetitionImage(file:File|undefined,patch:(image:string,previous:Door)=>Partial<Door>,square=false,light=false) {
    if(!file) return;
    const token=++uploadToken.current;setUploading(true);setError("");
    try {
      if(!user) throw new Error("Logg inn før du legger til bilder.");
      let compressed=await compressImage(file,light);
      if(square) compressed=await squareImage(compressed);
      await store.syncNow();
      const image=await uploadMedia(await (await fetch(compressed)).blob(),{userId:user.id,calendarId:calendar.id,day:door.day,scope:"door"});
      if(alive.current && token===uploadToken.current) setDraft(previous=>({...previous,...patch(image,previous)}));
    } catch(error) {if(alive.current && token===uploadToken.current) setError(error instanceof Error ? error.message : "Bildet kunne ikke åpnes.");}
    finally {if(alive.current && token===uploadToken.current) setUploading(false);}
  }
  async function uploadBlock(file:File|undefined,id:DoorBlockId,target:Target="door") {
    if (!file) return;
    const token = ++uploadToken.current;uploadingId.current=taskKey(id,target);setErrorBlock(taskKey(id,target));
    setUploading(true);
    setError("");
    try {
      if (!user) throw new Error("Logg inn før du legger til bilder.");
      const compressed = await compressImage(file);
      await store.syncNow();
      const image = await uploadMedia(await (await fetch(compressed)).blob(), {userId:user.id,calendarId:calendar.id,day:door.day,scope:"door"});
      if (alive.current && uploadToken.current === token)
        update(target, (previous) =>
          doorBlockOrder(previous).includes(id)
            ? patchDoorBlock(previous,id,blockKind(id)==="scratch" ? {scratch:{...blockDoor(previous,id).scratch!,image}} : {image})
            : previous,
        );
    } catch (error) {
      if (alive.current && uploadToken.current === token)
        setError(
          error instanceof Error ? error.message : "Bildet kunne ikke åpnes.",
        );
    } finally {
      if (alive.current && uploadToken.current === token) setUploading(false);
    }
  }
  async function uploadQuestionImage(file:File|undefined,id:DoorBlockId,index:number) {
    if(!file) return;
    const token=++uploadToken.current;setUploading(true);setError("");
    try {
      if(!user) throw new Error("Logg inn før du legger til bilder.");
      const compressed=await compressImage(file,true);
      await store.syncNow();
      const image=await uploadMedia(await (await fetch(compressed)).blob(),{userId:user.id,calendarId:calendar.id,day:door.day,scope:"door"});
      if(alive.current && token===uploadToken.current) setDraft(previous=>patchDoorBlock(previous,id,{questions:(blockDoor(previous,id).questions ?? []).map((question,i)=>i===index ? {...question,explanationImage:image} : question)}));
    } catch(error) {if(alive.current && token===uploadToken.current) setError(error instanceof Error ? error.message : "Bildet kunne ikke åpnes.");}
    finally {if(alive.current && token===uploadToken.current) setUploading(false);}
  }
  function save(nextDay?: number) {
    if (!validate() || uploading || audioBusy) return;
    const prize = draft.prize && { ...draft.prize, door: { ...draft.prize.door, kind: "message" as const, contentOrder: doorBlockOrder(draft.prize.door), videoUrl: draft.prize.door.videoUrl?.trim() } };
    onSave({ ...syncTimedQuestions(draft), contentOrder: order, videoUrl: draft.videoUrl?.trim(), prize }, nextDay);
  }
  function renderBlock(id:DoorBlockId,target:Target="door"):ReactNode {
    const block=blockKind(id),draft={...blockDoor(scopeOf(rootDraft,target),id),extra:undefined};
    const issues:typeof allIssues=target==="prize" ? {...issuesForBlock(prizeIssues(allIssues),id),[ISSUE_SCOPE]:`prize-${id}-`} : issuesForBlock(allIssues,id);
    const task=taskKey(id,target);
    const change=(patch:Partial<Door>)=>changeBlock(id,patch,target);
    const gift=(patch:Partial<GiftCard>)=>change({giftCard:{...(draft.giftCard ?? emptyGift()),...patch}});
    const upload=(file?:File)=>uploadBlock(file,id,target);
    switch (block) {
      case "giftcard": {
        const value = draft.giftCard ?? emptyGift();
        return (
          <>
            <p className="field-help block-intro">
              Legg inn et gavekort du allerede har. Direkte kjøp kommer senere.
            </p>
            <div className="form-row">
              <label>
                Butikk eller tjeneste
                <input
                  {...validationAttributes(issues, "gift-merchant")}
                  maxLength={100}
                  placeholder="For eksempel Foodora"
                  value={value.merchant}
                  onChange={(event) => gift({ merchant: event.target.value })}
                />
                <FieldError issues={issues} field="gift-merchant" />
              </label>
              <label>
                Beløp i kroner
                <input
                  {...validationAttributes(issues, "gift-amount")}
                  type="number"
                  min="0"
                  max="1000000"
                  step="0.01"
                  inputMode="decimal"
                  value={value.amount || ""}
                  onChange={(event) =>
                    gift({ amount: Number(event.target.value) })
                  }
                />
                <FieldError issues={issues} field="gift-amount" />
              </label>
            </div>
            <label>
              Gavekortkode
              <input
                {...validationAttributes(issues, "gift-code")}
                maxLength={500}
                autoComplete="off"
                spellCheck={false}
                value={value.code}
                onChange={(event) => gift({ code: event.target.value })}
              />
              <FieldError issues={issues} field="gift-code" />
            </label>
            <label>
              Innløsningslenke
              <span className="optional">Kode eller lenke må fylles ut</span>
              <input
                {...validationAttributes(issues, "gift-url")}
                type="url"
                maxLength={2000}
                placeholder="https://…"
                value={value.url}
                onChange={(event) => gift({ url: event.target.value })}
              />
              <FieldError issues={issues} field="gift-url" />
            </label>
            <label>
              Gyldig til<span className="optional">Valgfritt</span>
              <input
                {...validationAttributes(issues, "gift-expiry")}
                type="date"
                value={value.expiresOn}
                onChange={(event) => gift({ expiresOn: event.target.value })}
              />
              <FieldError issues={issues} field="gift-expiry" />
            </label>
          </>
        );
      }
      case "image":
        return (
          <div className="image-upload" {...validationAttributes({ ...issues, ...(error && errorBlock===task ? { image: error } : {}) }, "image")}>
            {draft.image ? (
              <>
                <MediaImage src={draft.image} alt={draft.imageAlt || "Valgt bilde"} />
                <label className="button secondary small-button">
                  {uploading ? "Behandler bildet …" : "Bytt bilde"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={(event) => {
                      void upload(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>
                <label>
                  Kommentar til bildet
                  <span className="optional">Valgfritt · vises under bildet</span>
                  <input
                    maxLength={300}
                    value={draft.imageAlt ?? ""}
                    onChange={(event) =>
                      change({ imageAlt: event.target.value })
                    }
                  />
                </label>
              </>
            ) : (
              <label className="upload-drop">
                <Icon name="image" size={26} />
                <strong>
                  {uploading ? "Behandler bildet …" : "Velg bilde"}
                </strong>
                <span>JPG, PNG eller WebP · maks 20 MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={(event) => {
                    void upload(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
            )}
            <FieldError issues={{ ...issues, ...(error && errorBlock===task ? { image: error } : {}) }} field="image" />
          </div>
        );
      case "audio":
        return user ? <div {...validationAttributes(issues,"audio")}><AudioInput value={draft.audio} context={{userId:user.id,calendarId:calendar.id,day:door.day,scope:"door"}} onChange={audio=>change({audio})} onBusyChange={busy=>blockBusy(task,busy)} disabled={uploading || (audioBusy && !audioTasks.current.has(task))} beforeUpload={store.syncNow} /><FieldError issues={issues} field="audio" /></div> : null;
      case "video":
        return (
          <label>
            YouTube-lenke
            <input
              {...validationAttributes(issues, "video")}
              type="url"
              maxLength={500}
              placeholder="https://www.youtube.com/watch?v=…"
              value={draft.videoUrl ?? ""}
              onChange={(event) => change({ videoUrl: event.target.value })}
            />
            <FieldError issues={issues} field="video" />
          </label>
        );
      case "link":
        return (
          <>
            <label>
              Tekst på knappen
              <input
                maxLength={100}
                value={draft.link?.label ?? ""}
                onChange={(event) =>
                  change({
                    link: {
                      url: draft.link?.url ?? "",
                      label: event.target.value,
                    },
                  })
                }
              />
            </label>
            <label>
              Nettadresse
              <input
                {...validationAttributes(issues, "link-url")}
                type="url"
                maxLength={2000}
                placeholder="https://…"
                value={draft.link?.url ?? ""}
                onChange={(event) =>
                  change({
                    link: {
                      label: draft.link?.label ?? "Åpne lenken",
                      url: event.target.value,
                    },
                  })
                }
              />
              <FieldError issues={issues} field="link-url" />
            </label>
          </>
        );
      case "number":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakerne velger et tall fra 1 til 5. Jo flere som velger det samme tallet, jo færre poeng får de – det lønner seg å være alene om tallet sitt. Fordelingen og poengene vises når alle har valgt eller dagen er over.</p>
          <label>Overskrift<input maxLength={300} value={draft.number?.prompt.trim() === "Skriv et tall!" ? "Velg et tall!" : draft.number?.prompt ?? ""} placeholder="Velg et tall!" onChange={event=>change({number:{...draft.number,prompt:event.target.value}})}/></label>
          <ScoreFields withMinus={false} {...entryScoring(draft,"number")} onChange={({max})=>change({number:{prompt:draft.number?.prompt ?? "",maxScore:max}})}/>
          <CommentEditor question={draft.number ?? {}} onChange={patch=>change({number:{...draft.number!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({number:{...previous.number!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("number")}/>
        </div>;
      case "challenge":
        return <div className="competition-editor" {...validationAttributes(issues,"challenge")}>
          <p className="field-help competition-intro">Mottakerne sender inn tekst, bilde og/eller lyd. Du ser innsendingene og rangerer dem i konkurranseoversikten. 1. plass får maks poeng.</p>
          <label>Utfordringen<input maxLength={120} value={draft.challenge?.title ?? ""} placeholder="For eksempel: Bygg den fineste snømannen" onChange={event=>change({challenge:{...draft.challenge,title:event.target.value,body:draft.challenge?.body ?? ""}})}/></label>
          <FieldError issues={issues} field="challenge" />
          <label>Beskrivelse<span className="optional">Valgfritt</span><AutoTextarea rows={3} maxLength={3000} value={draft.challenge?.body ?? ""} placeholder="Forklar reglene, og hva de skal sende inn." onChange={event=>change({challenge:{...draft.challenge,title:draft.challenge?.title ?? "",body:event.target.value}})}/></label>
          <ScoreFields withMinus={false} {...entryScoring(draft,"challenge")} onChange={({max})=>change({challenge:{title:draft.challenge?.title ?? "",body:draft.challenge?.body ?? "",maxScore:max}})}/>
          <CommentEditor question={draft.challenge ?? {}} onChange={patch=>change({challenge:{...draft.challenge!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({challenge:{...previous.challenge!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("challenge")}/>
        </div>;
      case "memory":
        return <>
          <MemoryEditor value={draft.memory!} uploading={uploading} onChange={memory=>change({memory})} onUpload={(file,pair)=>void uploadCompetitionImage(file,(image,previous)=>({memory:{...previous.memory!,cards:previous.memory!.cards.map((card,index)=>index===pair ? image : card)}}),true)}/>
          <CommentEditor question={draft.memory ?? {}} onChange={patch=>change({memory:{...draft.memory!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({memory:{...previous.memory!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("memory")}/>
        </>;
      case "collect":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakerne velger én boks. Tallet er poengene de kan få, men velger to eller flere samme boks, får ingen av dem noe. Det lønner seg altså å velge høyt nok, men en boks ingen andre tar. Fordelingen og poengene vises når alle har valgt eller dagen er over.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall bokser
              <select value={draft.collect?.boxes ?? 10} onChange={event=>change({collect:{...draft.collect,boxes:Number(event.target.value)}})}>
                {Array.from({length:19},(_,index)=>index+2).map(n=><option key={n} value={n}>{n} bokser</option>)}
              </select>
            </label>
            <p className="field-help collect-values">Boksene: {collectValues(draft.collect?.boxes).map(value=>Math.round(entryScoring(draft,"collect").max*value/100)).join(" · ")} p</p>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"collect")} onChange={({max})=>change({collect:{...draft.collect,maxScore:max}})}/>
          <CommentEditor question={draft.collect ?? {}} onChange={patch=>change({collect:{...draft.collect!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({collect:{...previous.collect!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("collect")}/>
        </div>;
      case "either":
        return <div className="competition-editor" {...validationAttributes(issues,"either")}>
          <p className="field-help competition-intro">Mottakerne velger ett av to alternativer. Når alle har valgt eller dagen er over, får de som valgte det færrest valgte, poengene – de andre får ingenting. Blir det helt likt, får alle halvparten. Ingen ser fordelingen før det er avgjort.</p>
          <label>Spørsmål<span className="optional">Valgfritt</span><input maxLength={300} value={draft.either?.question ?? ""} placeholder="For eksempel: Hva velger du?" onChange={event=>change({either:{...draft.either!,question:event.target.value}})}/></label>
          <div className="either-fields">
            <label>Alternativ A<input maxLength={80} value={draft.either?.a ?? ""} placeholder="Gløgg" onChange={event=>change({either:{...draft.either!,a:event.target.value}})}/></label>
            <label>Alternativ B<input maxLength={80} value={draft.either?.b ?? ""} placeholder="Kakao" onChange={event=>change({either:{...draft.either!,b:event.target.value}})}/></label>
          </div>
          <FieldError issues={issues} field="either" />
          <ScoreFields withMinus={false} {...entryScoring(draft,"either")} onChange={({max})=>change({either:{...draft.either!,maxScore:max}})}/>
          <CommentEditor question={draft.either ?? {}} onChange={patch=>change({either:{...draft.either!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({either:{...previous.either!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("either")}/>
        </div>;
      case "steal":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Hver mottaker pares med en tilfeldig annen og velger «Del» eller «Stjel» uten å vite hva den andre velger. Begge deler: de får halvparten hver. Én stjeler og den andre deler: den som stjeler, får alt. Begge stjeler: ingen får noe. «Gjett stjel»: stjeler den andre, får man en tredjedel og den andre ingenting; deler den andre, får den andre halvparten. Resultatet kommer så snart begge i paret har valgt. Er det et oddetall, eller svarer ikke partneren før dagen er over, pares man med en annen som har svart.</p>
          <ScoreFields withMinus={false} {...entryScoring(draft,"steal")} onChange={({max})=>change({steal:{...draft.steal,maxScore:max}})}/>
          <CommentEditor question={draft.steal ?? {}} onChange={patch=>change({steal:{...draft.steal!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({steal:{...previous.steal!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("steal")}/>
        </div>;
      case "rps":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Hver mottaker møter en tilfeldig annen og velger stein, saks eller papir uten å vite hva den andre velger. Vinneren får hele potten, taperen ingenting, og velger begge det samme, får de halvparten hver. Resultatet kommer så snart begge har valgt. Er det et oddetall, eller svarer ikke motstanderen før dagen er over, møter man en annen som har svart.</p>
          <ScoreFields withMinus={false} {...entryScoring(draft,"rps")} onChange={({max})=>change({rps:{...draft.rps,maxScore:max}})}/>
          <CommentEditor question={draft.rps ?? {}} onChange={patch=>change({rps:{...draft.rps!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({rps:{...previous.rps!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("rps")}/>
        </div>;
      case "tower":
        return <div className="competition-editor">
          <p className="field-help competition-intro">En gave glir fram og tilbake over tårnet. Mottakeren trykker for å legge den på; det som stikker utenfor, faller av, og neste gave blir mindre. Jo høyere tårn, jo flere poeng: den som bygger høyest i dag, får maks, og de andre får poeng etter hvor nær de kommer, regnet fra den dårligste (ekstremt dårlige resultater regnes ikke med).</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Fart
              <select value={draft.tower?.speed ?? "medium"} onChange={event=>change({tower:{...draft.tower!,speed:event.target.value as TowerSpeed}})}>
                <option value="low">Lav</option><option value="medium">Middels</option><option value="high">Høy</option>
              </select>
            </label>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"tower")} onChange={({max})=>change({tower:{...draft.tower!,maxScore:max}})}/>
          <CommentEditor question={draft.tower ?? {}} onChange={patch=>change({tower:{...draft.tower!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({tower:{...previous.tower!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("tower")}/>
        </div>;
      case "punch":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Nissen står midt på skjermen. Mottakeren slår (trykker på) han så mange ganger som mulig før tiden er ute, og han blir mer og mer forslått. Den som slår flest ganger i dag, får maks, og de andre får poeng etter hvor nær de kommer, regnet fra den dårligste (ekstremt dårlige resultater regnes ikke med).</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Spilletid
              <select value={draft.punch?.timeLimit ?? 10} onChange={event=>change({punch:{...draft.punch!,timeLimit:Number(event.target.value)}})}>
                {PUNCH_LIMITS.map(limit=><option key={limit} value={limit}>{limit} sekunder</option>)}
              </select>
            </label>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"punch")} onChange={({max})=>change({punch:{...draft.punch!,maxScore:max}})}/>
          <CommentEditor question={draft.punch ?? {}} onChange={patch=>change({punch:{...draft.punch!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({punch:{...previous.punch!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("punch")}/>
        </div>;
      case "ring":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Et juletre går rundt i en ring. Mottakeren trykker når treet er over julekula; da snur treet og en ny kule dukker opp. For tidlig eller for sent gir ingen poeng. Streken går litt fortere for hver gang. Poengene er andelen treff av det som var mulig på tiden.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Spilletid
              <select value={draft.ring?.timeLimit ?? 30} onChange={event=>change({ring:{...draft.ring!,timeLimit:Number(event.target.value)}})}>
                {RING_LIMITS.map(limit=><option key={limit} value={limit}>{limit} sekunder</option>)}
              </select>
            </label>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"ring")} onChange={({max})=>change({ring:{...draft.ring!,maxScore:max}})}/>
          <CommentEditor question={draft.ring ?? {}} onChange={patch=>change({ring:{...draft.ring!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({ring:{...previous.ring!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("ring")}/>
        </div>;
      case "rhythm":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Gaver faller ned i tre baner. Mottakeren trykker på gavene før de forsvinner nederst, og holder inne de lange til hele gaven er spist. Det går fortere og fortere utover spilletiden. Poengene er andelen treff av det som var mulig.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Spilletid
              <select value={draft.rhythm?.timeLimit ?? 30} onChange={event=>change({rhythm:{...draft.rhythm!,timeLimit:Number(event.target.value)}})}>
                {RHYTHM_LIMITS.map(limit=><option key={limit} value={limit}>{limit} sekunder</option>)}
              </select>
            </label>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"rhythm")} onChange={({max})=>change({rhythm:{...draft.rhythm!,maxScore:max}})}/>
          <CommentEditor question={draft.rhythm ?? {}} onChange={patch=>change({rhythm:{...draft.rhythm!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({rhythm:{...previous.rhythm!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("rhythm")}/>
        </div>;
      case "bid": {
        const most=Math.max(2,Math.floor((memberCount ?? 20)/2));
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakerne byr av poengene sine uten å vite hva de andre byr. Alle betaler budet sitt: høyeste bud kjøper potten og får potten minus budet, de andre taper det de bød (likt høyeste bud deler potten). Resultatet kommer når alle i gruppen har budt, ellers når dagen er over. Går ikke antallet opp, blir noen grupper én større.</p>
          <label className="quiz-scoring-check quiz-scoring-toggle bid-all"><span className="switch-label"><input type="checkbox" checked={draft.bid?.groupSize===undefined} onChange={event=>change({bid:{...draft.bid!,groupSize:event.target.checked ? undefined : Math.min(2,most)}})}/><span className="switch"/></span><span>Alle mot alle</span></label>
          {draft.bid?.groupSize!==undefined && <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall per gruppe
              <select value={Math.min(draft.bid.groupSize,most)} onChange={event=>change({bid:{...draft.bid!,groupSize:Number(event.target.value)}})}>
                {Array.from({length:most-1},(_,i)=>i+2).map(size=><option key={size} value={size}>{size}</option>)}
              </select>
            </label>
          </div>}
          <ScoreFields withMinus={false} maxLabel="Potten" {...entryScoring(draft,"bid")} onChange={({max})=>change({bid:{...draft.bid!,maxScore:max}})}/>
          <CommentEditor question={draft.bid ?? {}} onChange={patch=>change({bid:{...draft.bid!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({bid:{...previous.bid!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("bid")}/>
        </div>;
      }
      case "middle": {
        const most=Math.max(3,Math.floor((memberCount ?? 20)/2));
        return <div className="competition-editor">
          <p className="field-help competition-intro">Alle i gruppen velger et tall fra 1 til 100 uten å vite hva de andre velger. Den med lavest og den med høyest tall får 0 poeng, alle imellom får poengene. Resultatet kommer når alle i gruppen har valgt, ellers når dagen er over. Går ikke antallet opp, blir noen grupper én større.</p>
          <label className="quiz-scoring-check quiz-scoring-toggle bid-all"><span className="switch-label"><input type="checkbox" checked={draft.middle?.groupSize===undefined} onChange={event=>change({middle:{...draft.middle!,groupSize:event.target.checked ? undefined : 3}})}/><span className="switch"/></span><span>Alle mot alle</span></label>
          {draft.middle?.groupSize!==undefined && <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall per gruppe
              <select value={Math.min(draft.middle.groupSize,most)} onChange={event=>change({middle:{...draft.middle!,groupSize:Number(event.target.value)}})}>
                {Array.from({length:most-2},(_,i)=>i+3).map(size=><option key={size} value={size}>{size}</option>)}
              </select>
            </label>
          </div>}
          <ScoreFields withMinus={false} {...entryScoring(draft,"middle")} onChange={({max})=>change({middle:{...draft.middle!,maxScore:max}})}/>
          <CommentEditor question={draft.middle ?? {}} onChange={patch=>change({middle:{...draft.middle!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({middle:{...previous.middle!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("middle")}/>
        </div>;
      }
      case "luck":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren starter med 0 poeng og snur ett kort om gangen. Gull gir flere poeng, rødt betyr at alt er tapt. Sjansen blir mindre for hver runde, og man kan stikke av med gevinsten når som helst. Klarer man alle fem rundene, får man maks poeng.</p>
          <ScoreFields withMinus={false} {...entryScoring(draft,"luck")} onChange={({max})=>change({luck:{...draft.luck,maxScore:max}})}/>
          <CommentEditor question={draft.luck ?? {}} onChange={patch=>change({luck:{...draft.luck!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({luck:{...previous.luck!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("luck")}/>
        </div>;
      case "shell":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren starter med 0 poeng. En gullklump gjemmes under en av tre kopper, og koppene bytter plass – fortere for hver runde. Finner man den, øker poengene; bommer man, er alt tapt. Man kan stikke av med gevinsten når som helst, og klarer man alle fem rundene, får man maks poeng.</p>
          <ScoreFields withMinus={false} {...entryScoring(draft,"shell")} onChange={({max})=>change({shell:{...draft.shell,maxScore:max}})}/>
          <CommentEditor question={draft.shell ?? {}} onChange={patch=>change({shell:{...draft.shell!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({shell:{...previous.shell!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("shell")}/>
        </div>;
      case "connect": {
        const connect=draft.connect!, most=connectMaxPairs(connect.size);
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren kobler gavene med samme farge uten at veiene krysser. Alle får samme brett. Jo raskere, jo flere poeng; går tiden ut, gis minuspoengene.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Brett
              <select value={connect.size} onChange={event=>{const size=Number(event.target.value);change({connect:{...connect,size,pairs:Math.min(connectMaxPairs(size),Math.max(CONNECT_MIN_PAIRS,connect.pairs))}});}}>
                {CONNECT_SIZES.map(size=><option key={size} value={size}>{size} × {size}</option>)}
              </select>
            </label>
            <label>Antall par
              <select value={Math.min(most,connect.pairs)} onChange={event=>change({connect:{...connect,pairs:Number(event.target.value)}})}>
                {Array.from({length:most-CONNECT_MIN_PAIRS+1},(_,i)=>i+CONNECT_MIN_PAIRS).map(pairs=><option key={pairs} value={pairs}>{pairs} par</option>)}
              </select>
            </label>
            <label>Tidsfrist<TimeLimitInput value={connect.timeLimit} onChange={timeLimit=>change({connect:{...connect,timeLimit:Math.max(10,timeLimit)}})}/></label>
          </div>
          <ScoreFields minusLabel="Minuspoeng ved tiden ute" {...entryScoring(draft,"connect")} onChange={({max,minus})=>change({connect:{...connect,maxScore:max,minusScore:minus}})}/>
          <CommentEditor question={connect} onChange={patch=>change({connect:{...draft.connect!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({connect:{...previous.connect!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("connect")}/>
        </div>;
      }
      case "stack": {
        const stack=draft.stack!;
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren flytter gavene mellom stablene til hver stabel har én farge. Alle får samme brett. Jo raskere, jo flere poeng; går tiden ut, gis minuspoengene.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall stabler
              <select value={stack.stacks} onChange={event=>change({stack:{...stack,stacks:Number(event.target.value)}})}>
                {STACK_COUNTS.map(count=><option key={count} value={count}>{count} farger ({stackHeight(count)} gaver høye)</option>)}
              </select>
            </label>
            <label>Tidsfrist<TimeLimitInput value={stack.timeLimit} onChange={timeLimit=>change({stack:{...stack,timeLimit:Math.max(10,timeLimit)}})}/></label>
          </div>
          <ScoreFields minusLabel="Minuspoeng ved tiden ute" {...entryScoring(draft,"stack")} onChange={({max,minus})=>change({stack:{...stack,maxScore:max,minusScore:minus}})}/>
          <CommentEditor question={stack} onChange={patch=>change({stack:{...draft.stack!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({stack:{...previous.stack!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("stack")}/>
        </div>;
      }
      case "sleigh":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren styrer sleden og samler gaver. Flest gaver i dag gir maks; de andre får poeng etter hvor nær de kommer.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Brettstørrelse
              <select value={draft.sleigh?.size ?? SLEIGH_SIZE} onChange={event=>change({sleigh:{...draft.sleigh,size:Number(event.target.value)}})}>
                {SLEIGH_SIZES.map(size=><option key={size} value={size}>{size===9?"Lite":size===13?"Middels":"Stort"} ({size} × {size})</option>)}
              </select>
            </label>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"sleigh")} onChange={({max})=>change({sleigh:{...draft.sleigh,maxScore:max}})}/>
          <CommentEditor question={draft.sleigh ?? {}} onChange={patch=>change({sleigh:{...draft.sleigh!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({sleigh:{...previous.sleigh!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("sleigh")}/>
        </div>;
      case "higher": {
        const higher=draft.higher!;
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren gjetter om neste kort er høyere eller lavere (likt teller som feil). Hver riktig gjetning gir poeng, en feil taper alt. Man kan stikke av når som helst.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall runder
              <select value={higher.rounds} onChange={event=>change({higher:{...higher,rounds:Number(event.target.value)}})}>
                {Array.from({length:HIGHER_ROUNDS.max-HIGHER_ROUNDS.min+1},(_,i)=>i+HIGHER_ROUNDS.min).map(rounds=><option key={rounds} value={rounds}>{rounds} runder</option>)}
              </select>
            </label>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"higher")} onChange={({max})=>change({higher:{...higher,maxScore:max}})}/>
          <CommentEditor question={higher} onChange={patch=>change({higher:{...draft.higher!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({higher:{...previous.higher!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("higher")}/>
        </div>;
      }
      case "dice":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren gjetter hva terningen ikke lander på, og det blir vanskeligere for hver runde. En feil taper alt. Man kan stikke av når som helst.</p>
          <ScoreFields withMinus={false} {...entryScoring(draft,"dice")} onChange={({max})=>change({dice:{...draft.dice,maxScore:max}})}/>
          <CommentEditor question={draft.dice ?? {}} onChange={patch=>change({dice:{...draft.dice!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({dice:{...previous.dice!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("dice")}/>
        </div>;
      case "snowball":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren møter en annen deltaker. Begge legger ut skjold på sitt eget felt og kaster snøballer mot den andres. Hver snøball som treffer (ikke stoppes av et skjold), gir en like stor del av potten.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Feltet
              <select value={draft.snowball?.size ?? 3} onChange={event=>change({snowball:{...draft.snowball,size:Number(event.target.value)}})}>
                {SNOWBALL_SIZES.map(value=><option key={value} value={value}>{value} × {value} ({snowballCount(value)} skjold og snøballer)</option>)}
              </select>
            </label>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"snowball")} onChange={({max})=>change({snowball:{...draft.snowball,maxScore:max}})}/>
          <CommentEditor question={draft.snowball ?? {}} onChange={patch=>change({snowball:{...draft.snowball!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({snowball:{...previous.snowball!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("snowball")}/>
        </div>;
      case "duel":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren møter en annen deltaker. Begge får de samme kortene og legger dem i en rekkefølge. Kortene møtes ett og ett, og høyeste kort vinner stikket (likt er tap for begge). Hvert stikk gir en like stor del av potten.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall kort
              <select value={draft.duel?.cards ?? 5} onChange={event=>change({duel:{...draft.duel,cards:Number(event.target.value)}})}>
                {DUEL_CARD_COUNTS.map(value=><option key={value} value={value}>{value} kort</option>)}
              </select>
            </label>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"duel")} onChange={({max})=>change({duel:{...draft.duel,maxScore:max}})}/>
          <CommentEditor question={draft.duel ?? {}} onChange={patch=>change({duel:{...draft.duel!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({duel:{...previous.duel!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("duel")}/>
        </div>;
      case "store":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren møter en annen deltaker, og begge velger hvor stor andel av nissens lager de vil ta. Tar de til sammen 100 % eller mindre, får hver det de tok. Tar de mer, får ingen noe – eller begge får minuspoeng, om du legger inn det.</p>
          <ScoreFields minusLabel="Minuspoeng over 100 %" {...entryScoring(draft,"store")} onChange={({max,minus})=>change({store:{...draft.store,maxScore:max,minusScore:minus}})}/>
          <CommentEditor question={draft.store ?? {}} onChange={patch=>change({store:{...draft.store!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({store:{...previous.store!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("store")}/>
        </div>;
      case "load":
        return <div className="competition-editor">
          <p className="field-help competition-intro">Mottakeren møter en annen deltaker, og begge legger vekter (1–10 kg) i sleden sin. Vekter begge valgte, teller ikke. Tyngst slede vinner hele potten, og like tunge deler den.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall vekter
              <select value={draft.load?.weights ?? 4} onChange={event=>change({load:{...draft.load,weights:Number(event.target.value)}})}>
                {LOAD_COUNTS.map(value=><option key={value} value={value}>{value} vekter</option>)}
              </select>
            </label>
          </div>
          <ScoreFields withMinus={false} {...entryScoring(draft,"load")} onChange={({max})=>change({load:{...draft.load,maxScore:max}})}/>
          <CommentEditor question={draft.load ?? {}} onChange={patch=>change({load:{...draft.load!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({load:{...previous.load!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("load")}/>
        </div>;
      case "reaction":
        return <div className="competition-editor reaction-editor">
          <p className="field-help competition-intro">Mottakeren ser figuren (eller bildet ditt) og trykker «Start». Feltet blir blankt, og et sted mellom 3 og 5 sekunder senere dukker figurene opp. Den som trykker raskest på riktig figur, får flest poeng. Tiden måles fra figurene vises til man trykker. Tjuvstart eller feil figur gir minuspoengene.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall figurer
              <select value={draft.reaction?.count ?? 4} onChange={event=>change({reaction:{...draft.reaction!,count:Number(event.target.value) as ReactionCount}})}>
                <option value={1}>1</option><option value={2}>2</option><option value={4}>4 (2 × 2)</option><option value={9}>9 (3 × 3)</option><option value={16}>16 (4 × 4)</option>
              </select>
            </label>
          </div>
          <ScoreFields {...entryScoring(draft,"reaction")} onChange={({max,minus})=>change({reaction:{...draft.reaction!,maxScore:max,minusScore:minus}})}/>
          <p className="field-label-text">Figuren de skal trykke på</p>
          <div className="memory-palette reaction-palette" aria-label="Figuren de skal trykke på">
            {MEMORY_SYMBOLS.map((symbol) => (
              <button key={symbol} type="button" className={`memory-symbol${draft.reaction?.target === `sym:${symbol}` ? " is-selected" : ""}`} title={memorySymbolNames[symbol]} aria-label={memorySymbolNames[symbol]} aria-pressed={draft.reaction?.target === `sym:${symbol}`} onClick={() => change({reaction:{...draft.reaction!,target:`sym:${symbol}`}})}>
                <MemorySymbolArt symbol={symbol} size={26} />
              </button>
            ))}
            <label className={`memory-symbol memory-upload${draft.reaction && !draft.reaction.target.startsWith("sym:") ? " is-selected" : ""}`} title="Eget bilde" aria-label="Last opp eget bilde">
              {draft.reaction && !draft.reaction.target.startsWith("sym:") ? <MediaImage src={draft.reaction.target} alt="Eget bilde" /> : <Icon name="image" size={18} />}
              {uploading && <span className="sr-only">Laster opp …</span>}
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => { void uploadCompetitionImage(event.target.files?.[0],(image,previous)=>({reaction:{...previous.reaction!,target:image}}),true); event.target.value = ""; }} />
            </label>
          </div>
          <CommentEditor question={draft.reaction ?? {}} onChange={patch=>change({reaction:{...draft.reaction!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({reaction:{...previous.reaction!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("reaction")}/>
        </div>;
      case "whack":
        return <div className="competition-editor whack-editor">
          <p className="field-help competition-intro">Nisser og alver titter opp av gavene og forsvinner ned igjen. Jo flere nisser mottakeren treffer, jo flere poeng. Hver gang de treffer en alv (grønn lue), får de minuspoengene du setter under.</p>
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall gaver
              <select value={draft.whack?.grid ?? 9} onChange={event=>change({whack:{...draft.whack!,grid:Number(event.target.value) as WhackGrid}})}>
                {WHACK_GRIDS.map(grid=><option key={grid} value={grid}>{grid} ({Math.sqrt(grid)} × {Math.sqrt(grid)})</option>)}
              </select>
            </label>
            <label>Spilletid
              <select value={draft.whack?.timeLimit ?? 30} onChange={event=>change({whack:{...draft.whack!,timeLimit:Number(event.target.value)}})}>
                {WHACK_LIMITS.map(limit=><option key={limit} value={limit}>{limit} sekunder</option>)}
              </select>
            </label>
          </div>
          <ScoreFields {...entryScoring(draft,"whack")} minusLabel="Minuspoeng per alv" minusMax={10} onChange={({max,minus})=>change({whack:{...draft.whack!,maxScore:max,minusScore:minus}})}/>
          <CommentEditor question={draft.whack ?? {}} onChange={patch=>change({whack:{...draft.whack!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({whack:{...previous.whack!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("whack")}/>
        </div>;
      case "spot":
        return <div className="competition-editor spot-editor" {...validationAttributes(issues,"spot")}>
          <p className="field-help competition-intro">Mottakeren ser originalen til venstre og bedrageren til høyre, og skal trykke på feilen ved bedrageren. Jo raskere, jo flere poeng – hvert feil trykk tar 1 sekund av tiden. Går tiden ut, gis minuspoengene.</p>
          <SpotEditor value={draft.spot!} onChange={spot=>change({spot})}/>
          <FieldError issues={issues} field="spot" />
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Tidsfrist<TimeLimitInput value={draft.spot?.timeLimit ?? 10} onChange={timeLimit=>change({spot:{...draft.spot!,timeLimit:Math.min(600,timeLimit)}})}/></label>
          </div>
          <ScoreFields minusLabel="Minuspoeng ved tiden ute" {...entryScoring(draft,"spot")} onChange={({max,minus})=>change({spot:{...draft.spot!,maxScore:max,minusScore:minus}})}/>
          <CommentEditor question={draft.spot ?? {}} onChange={patch=>change({spot:{...draft.spot!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({spot:{...previous.spot!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("spot")}/>
        </div>;
      case "puzzle":
        return <div className="competition-editor" {...validationAttributes(issues,"puzzle")}>
          <p className="field-help competition-intro">Mottakeren bytter plass på bitene til bildet er helt. Jo raskere, jo flere poeng. Går tiden ut, gis minuspoengene.</p>
          {draft.puzzle?.image && <MediaImage className="puzzle-editor-image" src={draft.puzzle.image} alt="Bildet i puslespillet"/>}
          <label className="button secondary small-button">{uploading ? "Laster opp …" : draft.puzzle?.image ? "Bytt bilde" : "Velg bilde"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={event=>{void uploadCompetitionImage(event.target.files?.[0],(image,previous)=>({puzzle:{...previous.puzzle!,image}}),true);event.target.value="";}}/></label>
          <FieldError issues={issues} field="puzzle" />
          <div className="quiz-scoring-fields timed-limit-fields">
            <label>Antall biter
              <select value={draft.puzzle?.size ?? 3} onChange={event=>change({puzzle:{...draft.puzzle!,size:Number(event.target.value) as 3|4|5}})}>
                <option value={3}>3 × 3 (9 biter)</option><option value={4}>4 × 4 (16 biter)</option>{draft.puzzle?.size === 5 && <option value={5}>5 × 5 (25 biter)</option>}
              </select>
            </label>
            <label>Tidsfrist<TimeLimitInput value={draft.puzzle?.timeLimit ?? 120} onChange={timeLimit=>change({puzzle:{...draft.puzzle!,timeLimit:Math.max(10,timeLimit)}})}/></label>
          </div>
          <ScoreFields minusLabel="Minuspoeng ved tiden ute" {...entryScoring(draft,"puzzle")} onChange={({max,minus})=>change({puzzle:{...draft.puzzle!,maxScore:max,minusScore:minus}})}/>
          <CommentEditor question={draft.puzzle ?? {}} onChange={patch=>change({puzzle:{...draft.puzzle!,...patch}})} onImage={file=>void uploadCompetitionImage(file,(image,previous)=>({puzzle:{...previous.puzzle!,explanationImage:image}}),false,true)} uploading={uploading} audioInput={commentAudio("puzzle")}/>
        </div>;
      case "map":
        return <MapEditor value={draft.map ?? {query:"",url:""}} issues={issues} onChange={map=>change({map})}/>;
      case "quiz":
        if (quizBlockType(rootDraft,id) === "sentence")
          return (
            <div {...validationAttributes(issues, "quiz")}>
              <FieldError issues={issues} field="quiz" />
              <SentenceEditor
                question={draft.questions?.[0]}
                onChange={(question) => change({ questions: withScoring(withTimeLimit([question], question.timeLimit ?? 60, id), {}) })}
                onImage={(file) => void uploadQuestionImage(file,id,0)}
                uploading={uploading}
                audioInput={commentAudio(id)}
              />
            </div>
          );
        return (
          <div {...validationAttributes(issues, "quiz")}>
            <FieldError issues={issues} field="quiz" />
            <p className="field-help competition-intro">{blockTimeLimit(rootDraft,id) !== undefined ? "Mottakeren ser spørsmålene først når de trykker «Start». Jo raskere riktige svar, jo flere poeng. Poengene deles likt på spørsmålene, og svarer man feil eller tiden går ut, gis minuspoengene for de spørsmålene." : "Poengene deles likt på spørsmålene, og hvert svar må være helt riktig. Feil svar gir minuspoeng for det spørsmålet."}</p>
            <div className="quiz-timed-row">
              <label className="quiz-scoring-check quiz-scoring-toggle">
                <span className="switch-label"><input type="checkbox" checked={blockTimeLimit(rootDraft,id) !== undefined} onChange={(event) => change({ questions: withScoring(withTimeLimit(draft.questions ?? [], event.target.checked ? 30 : undefined, id), quizScoring(draft.questions ?? [])) })} /><span className="switch" /></span>
                <span>På tid</span>
              </label>
              {blockTimeLimit(rootDraft,id) !== undefined && (
                <label className="quiz-timed-limit">Tidsfrist for hele quizen
                  <TimeLimitInput value={blockTimeLimit(rootDraft,id) ?? 30} onChange={(seconds) => change({ questions: withTimeLimit(draft.questions ?? [], seconds, id) })} />
                </label>
              )}
            </div>
            <ScoreFields {...quizScoring(draft.questions ?? [])} onChange={(scoring) => change({ questions: withScoring(draft.questions ?? [], scoring) })} />
            <DoorQuestionsEditor
              issues={issues}
              value={draft.questions ?? []}
              onChange={(questions) => change({ questions: withScoring(withTimeLimit(questions, blockTimeLimit(rootDraft,id), id), quizScoring(draft.questions ?? [])) })}
              onImage={(index,file) => void uploadQuestionImage(file,id,index)}
              uploading={uploading}
              audioInput={commentAudio(id)}
            />
          </div>
        );
      case "activity":
        return (
          <>
            <label>
              Navn på opplevelsen
              <input
                {...validationAttributes(issues, "activity-title")}
                maxLength={120}
                placeholder="For eksempel: Kakao og en vintertur"
                value={draft.activity?.title ?? ""}
                onChange={(event) =>
                  change({
                    activity: {
                      title: event.target.value,
                      body: draft.activity?.body ?? "",
                    },
                  })
                }
              />
              <FieldError issues={issues} field="activity-title" />
            </label>
            <label>
              Beskrivelse
              <AutoTextarea
                {...validationAttributes(issues, "activity-body")}
                rows={3}
                maxLength={3000}
                placeholder="Hva skal dere gjøre?"
                value={draft.activity?.body ?? ""}
                onChange={(event) =>
                  change({
                    activity: {
                      title: draft.activity?.title ?? "",
                      body: event.target.value,
                    },
                  })
                }
              />
              <FieldError issues={issues} field="activity-body" />
            </label>
          </>
        );
      case "scratch":
        return <div className="scratch-editor">
          <p className="field-help">Mottakeren skraper fram teksten eller bildet med finger eller mus.</p>
          <label>Skjult tekst<span className="optional">Tekst eller bilde</span><textarea rows={3} maxLength={3000} value={draft.scratch?.text ?? ""} onChange={event=>change({scratch:{text:event.target.value,image:draft.scratch?.image ?? ""}})}/></label>
          {draft.scratch?.image && <MediaImage src={draft.scratch.image} alt="Bilde bak skrapeloddet"/>}
          <label className="button secondary small-button">{draft.scratch?.image ? "Bytt bilde" : "Legg til bilde"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={event=>{void upload(event.target.files?.[0]);event.target.value="";}}/></label>
          {draft.scratch?.image && <button type="button" className="button secondary small-button" onClick={()=>change({scratch:{text:draft.scratch?.text ?? "",image:""}})}>Fjern bilde</button>}
          <FieldError issues={issues} field="scratch" />
        </div>;
      case "effect":
        return null;
    }
  }
  const contentItems: AddItem[] = contentBlocks.map((block) => ({ kind: block, name: blockNames[block], icon: blockIcons[block], disabled: remainingBlocks(draft, block) === 0, left: blockLimit(block) > 1 ? remainingBlocks(draft, block) : undefined }));
  const competitionItems: AddItem[] = [
    { kind: "quiz", name: "Quiz", icon: "quiz", disabled: !canAddQuiz("quiz") },
    { kind: "sentence", name: "Setningsgåte", icon: "words", disabled: !canAddQuiz("sentence") },
    ...entryKinds.map((block): AddItem => ({ kind: block, name: blockNames[block], icon: blockIcons[block], disabled: remainingBlocks(draft, block) === 0 })),
  ];
  /** Lagkamp og premie (brytere under konkurransene). */
  const extras = (
    <>
              <div className={`teams-toggle${draft.teams ? " is-on" : ""}`}>
                <label className="quiz-scoring-check quiz-scoring-toggle"><span className="switch-label"><input type="checkbox" checked={!!draft.teams} onChange={event=>{if(event.target.checked) change({teams:{count:2,prizes:defaultTeamPrizes(2)}});else remove("teams");}}/><span className="switch"/></span><span><Icon name="flag" size={15}/>Lagkamp</span></label>
                {draft.teams && <button type="button" className="icon-button block-collapse section-collapse" aria-expanded={!folded.teams} aria-label={folded.teams ? "Vis lagkampen" : "Skjul lagkampen"} onClick={()=>setFolded(previous=>({...previous,teams:!previous.teams}))}><Icon name="chevron" size={16} style={{rotate:folded.teams ? "0deg" : "90deg"}}/></button>}
                {draft.teams && !folded.teams && (()=>{const teams=draft.teams;return <div className="teams-toggle-body" data-expand>
                  <p className="field-help">Mottakerne deles tilfeldig i lag denne dagen, og alt de får av poeng teller for laget. Laget med flest poeng får premien – hver på laget. Lagene vises under ledertavla.</p>
                  <div className="quiz-scoring-fields score-fields teams-settings">
                    <label className="score-field"><span className="score-field-label">Antall lag</span>
                      <select value={teams.count} onChange={event=>{const count=Number(event.target.value) as TeamCount;change({teams:{count,prizes:defaultTeamPrizes(count).map((value,index)=>teams.prizes[index] ?? value)}});}}>
                        {TEAM_COUNTS.map(count=><option key={count} value={count}>{count}</option>)}
                      </select>
                    </label>
                    {teams.prizes.map((value,index)=>(
                      <label key={index} className="score-field"><span className="score-field-label">{index+1}. plass</span>
                        <ScoreInput label={`${index+1}. plass`} value={value} onChange={next=>change({teams:{...teams,prizes:teams.prizes.map((item,i)=>i===index ? next : item)}})}/>
                      </label>
                    ))}
                  </div>
                </div>;})()}
              </div>
              <div className={`teams-toggle prize-toggle${draft.prize ? " is-on" : ""}`} {...validationAttributes(allIssues,"prize")}>
                <label className="quiz-scoring-check quiz-scoring-toggle"><span className="switch-label"><input type="checkbox" checked={!!draft.prize} onChange={event=>{if(event.target.checked) change({prize:{places:1,door:emptyDoor(draft.day)}});else setDraft(previous=>{const next={...previous};delete next.prize;return next;});}}/><span className="switch"/></span><span><Icon name="gift" size={15}/>Premie</span></label>
                {draft.prize && <button type="button" className="icon-button block-collapse section-collapse" aria-expanded={!folded.prize} aria-label={folded.prize ? "Vis premien" : "Skjul premien"} onClick={()=>setFolded(previous=>({...previous,prize:!previous.prize}))}><Icon name="chevron" size={16} style={{rotate:folded.prize ? "0deg" : "90deg"}}/></button>}
                {draft.prize && !folded.prize && (()=>{const prize=draft.prize,prizeDoor=prize.door,issues=prizeIssues(allIssues);return <div className="teams-toggle-body" data-expand>
                  <p className="field-help">{prize.basis==="total" ? "Premien går til dem som leder sammenlagt når dagen er over." : "Premien går til dem som får flest poeng i luka denne dagen, slik som i «Gårsdagens resultater»."} Vinnerne får den neste gang de åpner kalenderen etter at dagen er over.</p>
                  <FieldError issues={allIssues} field="prize" />
                  <div className="quiz-scoring-fields score-fields teams-settings">
                    <label className="score-field"><span className="score-field-label">Hvem får premien</span>
                      <select className="prize-places" value={prize.places} onChange={event=>change({prize:{...prize,places:Number(event.target.value)}})}>
                        {PRIZE_PLACES.map(places=><option key={places} value={places}>{places===1 ? "1. plass" : `Topp ${places}`}</option>)}
                      </select>
                    </label>
                    <label className="score-field"><span className="score-field-label">Etter</span>
                      <select className="prize-basis" value={prize.basis ?? "day"} onChange={event=>change({prize:{...prize,basis:event.target.value==="total" ? "total" : "day"}})}>
                        <option value="day">Dagens beste</option>
                        <option value="total">Sammenlagt beste</option>
                      </select>
                    </label>
                  </div>
                  <label className="prize-text">Tekst<span className="optional">Valgfritt</span>
                    <AutoTextarea {...validationAttributes({...issues,[ISSUE_SCOPE]:"prize-"},"body")} rows={2} maxLength={6000} placeholder="Gratulerer! …" value={prizeDoor.body} onChange={event=>change({prize:{...prize,door:{...prize.door,body:event.target.value}}})}/>
                    <FieldError issues={{...issues,[ISSUE_SCOPE]:"prize-"}} field="body" />
                  </label>
                  <div ref={prizeAnchor}>
                    <ContentStack
                      revealKey={revealKey}
                      order={doorBlockOrder(prizeDoor)}
                      onOrderChange={(contentOrder)=>update("prize",previous=>({...previous,contentOrder}))}
                      onRemove={(block)=>remove(block,"prize")}
                      renderBlock={(block)=>renderBlock(block,"prize")}
                      iconFor={(block)=>blockIcons[blockKind(block)]}
                      labelFor={(block)=>blockNames[blockKind(block)]}
                    />
                  </div>
                  <div className="prize-add">
                    {PRIZE_BLOCKS.map(block=>(
                      <button key={block} type="button" className="button secondary small-button" disabled={remainingBlocks(prizeDoor,block)===0} onClick={()=>add(block,"prize")}><Icon name={blockIcons[block]} size={16}/>{blockNames[block]} {blockLimit(block)>1 && <span className="add-block-count">{remainingBlocks(prizeDoor,block)}</span>}</button>
                    ))}
                  </div>
                </div>;})()}
              </div>
    </>
  );
  return (
    <Dialog
      title={`Luke ${door.day} · ${door.day}. desember`}
      onClose={close}
      // Kommer ut av og lukkes inn i luka som redigeres (også etter neste/forrige).
      origin={() => document.querySelector(`.editor-door[data-day="${door.day}"]`)}
      wide
      className={previewing ? "door-editor-previewing" : ""}
      actions={
        <button
          type="button"
          className="button secondary small-button door-preview-toggle"
          aria-pressed={previewing}
          aria-label={previewing ? "Tilbake til redigering" : "Forhåndsvis luka"}
          disabled={uploading || audioBusy}
          onClick={() => {
            // Luka starter alltid på nytt: ingenting fra forrige gang (eller fra kalenderens forhåndsvisning) blir med.
            clearLocalCompetitions(doorPreviewId(calendar.id));
            if (previewing) { setPreviewing(false); return; }
            setPreviewAnswers({});
            setPreviewing(true);
            if ((draft.effect ?? "none") !== "none") previewEffect(draft.effect ?? "none");
          }}
        >
          <Icon name={previewing ? "edit" : "eye"} size={16} />
          <span>{previewing ? "Rediger" : "Forhåndsvis"}</span>
        </button>
      }
      footer={
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={close}>
            Avbryt
          </button>
          <div className="door-navigation" aria-label="Bytt luke">
            <button type="button" className="button secondary small-button" aria-label="Forrige luke" disabled={door.day <= 1 || uploading || audioBusy} onClick={() => save(door.day - 1)}><Icon name="back" size={15}/><span>Forrige</span></button>
            <button type="button" className="button secondary small-button" aria-label="Neste luke" disabled={door.day >= 24 || uploading || audioBusy} onClick={() => save(door.day + 1)}><span>Neste</span><Icon name="arrow" size={15}/></button>
          </div>
          <button
            type="button"
            onClick={() => save()}
            className="button primary"
            disabled={uploading || audioBusy}
          >
            Lagre luke
            <Icon name="check" size={17} />
          </button>
        </div>
      }
      overlay={effectPreview && (
        <Celebration key={effectPreview.replay} effect={effectPreview.effect} />
      )}
    >
      {previewing && (() => {
        const shown: Door = { ...draft, contentOrder: order, videoUrl: draft.videoUrl?.trim() };
        const previewCalendar: AdventCalendar = { ...calendar, id: doorPreviewId(calendar.id), quiz: undefined, doors: calendar.doors.map((item) => item.day === shown.day ? shown : item) };
        return (
          <div className="door-editor-preview">
            <p className="door-editor-preview-note"><Icon name="eye" size={14} />Slik ser mottakeren luka. Ingenting lagres, og luka starter på nytt hver gang du forhåndsviser.</p>
            <DoorReveal
              door={shown}
              calendar={previewCalendar}
              answers={previewAnswers}
              onAnswer={(index, question, response) => setPreviewAnswers((previous) => ({ ...previous, [questionKey(shown.day, index, question)]: response }))}
            >
              <div className="reveal-navigation">
                <button type="button" className="button secondary" onClick={() => { clearLocalCompetitions(doorPreviewId(calendar.id)); setPreviewing(false); }}>
                  <Icon name="edit" size={16} />Tilbake til redigering
                </button>
              </div>
            </DoorReveal>
          </div>
        );
      })()}
      <div className="door-editor block-door-editor" hidden={previewing}>
        <div className="door-editor-status"><span className="pill">{isDoorComplete(draft) ? "Klar" : "Under arbeid"}</span></div>
        {discard && (
          <div className="discard-notice" role="alert">
            <strong>{Object.keys(allIssues).length
              ? "Fullfør de markerte feltene, eller forkast endringene."
              : "Du har endringer som ikke er lagret."}</strong>
            <div>
              <button
                type="button"
                className="button secondary small-button"
                onClick={() => setDiscard(false)}
              >
                Fortsett å redigere
              </button>
              <button type="button" className="button danger small-button" onClick={onClose}>
                Forkast endringer
              </button>
            </div>
          </div>
        )}
        <form ref={formRef} noValidate
          onSubmit={(event) => {
            // Enter/Done in a quiz field must never save or validate the door.
            event.preventDefault();
          }}
        >
          <div className="door-fixed-fields">
            <label>
              Tekst<span className="optional">Valgfritt</span>
              <AutoTextarea
                {...validationAttributes(allIssues, "body")}
                rows={4}
                maxLength={6000}
                placeholder="En hilsen, en forklaring eller en liten overraskelse …"
                value={draft.body}
                onChange={(event) => change({ body: event.target.value })}
              />
              <FieldError issues={allIssues} field="body" />
            </label>
          </div>
          <div ref={stackAnchor}>
            <ContentStack
              revealKey={revealKey}
              order={order}
              onOrderChange={(contentOrder) => change({ contentOrder })}
              onRemove={remove}
              renderBlock={renderBlock}
              iconFor={(block) => blockKind(block)==="quiz" && quizBlockType(rootDraft,block)==="sentence" ? (isWordPuzzle(rootDraft,block) ? "letters" : "words") : blockIcons[blockKind(block)]}
              labelFor={(block) => blockKind(block)==="number" ? "Velg et tall" : blockKind(block)==="quiz" ? (isWordPuzzle(rootDraft,block) ? "Ordgåte" : {quiz:"Quiz",timed:"Quiz",sentence:"Setningsgåte"}[quizBlockType(rootDraft,block)]) : blockNames[blockKind(block)]}
            />
          </div>
          <div className="add-content-menu add-actions">
            <button type="button" className="button primary add-action" onClick={(event) => { setPickerOrigin(event.currentTarget); setPicker(true); }}><Icon name="plus" size={18} />Legg til</button>
            <div className="add-actions-extras">{extras}</div>
          </div>
          <OpeningEffectPicker
            value={draft.effect ?? "none"}
            onChange={(effect) => {
              change({ effect });
              previewEffect(effect);
            }}
          />
        </form>
        {/* Utenfor skjemaet: quizen i forhåndsvisningen har sitt eget skjema (skjema i skjema sendte inn hele siden). */}
        {picker && (
          <AddPicker
            content={contentItems}
            competitions={competitionItems}
            calendar={calendar}
            day={draft.day}
            origin={pickerOrigin}
            onClose={() => setPicker(false)}
            onAdd={(kind) => kind === "sentence" ? addQuiz("sentence") : kind === "quiz" ? addQuiz("quiz") : add(kind)}
          />
        )}
      </div>
    </Dialog>
  );
}

/** Tidsfrist i sekunder: feltet kan tømmes mens man skriver; gyldig verdi (5–3600) lagres. */
function TimeLimitInput({ value, onChange }: { value: number; onChange: (seconds: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { setText((current) => (Number(current) === value ? current : String(value))); }, [value]);
  return (
    <span className="timed-limit-input">
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={4}
        aria-label="Tidsfrist i sekunder"
        value={text}
        onChange={(event) => {
          const next = event.target.value.replace(/[^0-9]/g, "");
          setText(next);
          const seconds = Number(next);
          if (next && seconds >= 5 && seconds <= 3600) onChange(seconds);
        }}
        onBlur={() => {
          const seconds = Math.min(3600, Math.max(5, Number(text) || value));
          setText(String(seconds));
          onChange(seconds);
        }}
      />
      <span>sekunder</span>
    </span>
  );
}

/** Kart: adresse eller lenke fra Google Maps, Apple Maps o.l. Korte Google-lenker slås opp automatisk. */
function MapEditor({ value, issues, onChange }: { value: { query: string; url: string }; issues: Record<string, string>; onChange: (map: { query: string; url: string }) => void }) {
  const [text, setText] = useState(value.url || value.query);
  const [status, setStatus] = useState<"" | "busy" | "error">("");
  const latest = useRef(text);
  function update(next: string) {
    setText(next);
    latest.current = next;
    const trimmed = next.trim();
    const isLink = /^https?:\/\//i.test(trimmed);
    if (isLink && isShortMapLink(trimmed)) {
      onChange({ query: "", url: trimmed });
      setStatus("busy");
      void fetch(`/api/maps/resolve?url=${encodeURIComponent(trimmed)}`)
        .then((response) => response.json() as Promise<{ url?: string }>)
        .then((data) => {
          if (latest.current !== next) return;
          const query = data.url ? mapQueryFrom(data.url) : "";
          setStatus(query ? "" : "error");
          onChange({ query, url: trimmed });
        })
        .catch(() => { if (latest.current === next) setStatus("error"); });
      return;
    }
    const query = mapQueryFrom(trimmed);
    setStatus(isLink && !query ? "error" : "");
    onChange({ query, url: isLink ? trimmed.slice(0, 2000) : "" });
  }
  return (
    <div className="map-editor">
      <label>
        Adresse eller kartlenke
        <input
          {...validationAttributes(issues, "map")}
          maxLength={2000}
          placeholder="For eksempel: Holmenkollen, Oslo – eller en lenke fra Google Maps"
          value={text}
          onChange={(event) => update(event.target.value)}
        />
        <FieldError issues={issues} field="map" />
      </label>
      {status === "busy" && <p className="field-help">Finner stedet …</p>}
      {status === "error" && <p className="field-help">Vi fant ikke stedet i lenken. Prøv å lime inn adressen i stedet.</p>}
      {value.query && (
        <div className="map-frame">
          <iframe title="Kart" src={mapEmbedUrl(value.query)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      )}
    </div>
  );
}

/** Setningsgåte: eieren skriver en beskrivelse og en setning. Mottakeren får ordene stokket.
 *  Med «Ett ord» (ordgåte) er det bokstavene i ett ord som stokkes. */
const SENTENCE_PROMPT = "Sett ordene i riktig rekkefølge!";
const WORD_PROMPT = "Finn ordet!";
const WORD_MAX_LETTERS = 14;
const wordLetters = (text: string) => [...text.replace(/\s+/g, "").toLocaleUpperCase("nb-NO")].slice(0, WORD_MAX_LETTERS);
function SentenceEditor({ question, onChange, onImage, uploading, audioInput }: { question?: QuizQuestion; onChange: (question: QuizQuestion) => void; onImage: (file?: File) => void; uploading: boolean; audioInput?: AudioInputRender }) {
  const base: QuizQuestion = question ?? { type: "order", sentence: true, title: SENTENCE_PROMPT, options: [], answerIndex: 0, explanation: "", timeLimit: 60, timedGroup: "quiz" };
  const letters = !!base.letters;
  const [sentence, setSentence] = useState(base.options.join(letters ? "" : " "));
  const words = letters ? wordLetters(sentence) : sentenceWords(sentence);
  function setMode(word: boolean) {
    const title = !base.title.trim() || base.title === (word ? SENTENCE_PROMPT : WORD_PROMPT) ? (word ? WORD_PROMPT : SENTENCE_PROMPT) : base.title;
    setSentence("");
    const next: QuizQuestion = { ...base, title, options: [], shuffle: undefined };
    if (word) next.letters = true; else delete next.letters;
    onChange(next);
  }
  return (
    <div className="sentence-editor">
      <p className="field-help competition-intro">{letters ? "Mottakeren ser bokstavene først når de trykker «Start», og skal sette dem sammen til ordet. Jo raskere riktig ord, jo flere poeng. Minuspoengene gis ved feil ord eller hvis tiden går ut." : "Mottakeren ser ordene først når de trykker «Start». Jo raskere riktig setning, jo flere poeng. Minuspoengene gis ved feil setning eller hvis tiden går ut."}</p>
      <div className="quiz-timed-row">
        <label className="quiz-scoring-check quiz-scoring-toggle">
          <span className="switch-label"><input type="checkbox" checked={letters} onChange={(event) => setMode(event.target.checked)} /><span className="switch" /></span>
          <span>Ett ord (ordgåte)</span>
        </label>
      </div>
      <label>
        Overskrift
        <AutoTextarea
          rows={2}
          maxLength={200}
          placeholder={letters ? "For eksempel: Noe vi spiser på julaften. Finn ordet!" : "For eksempel: Et kjent juleordtak. Sett ordene i riktig rekkefølge!"}
          value={base.title}
          onChange={(event) => onChange({ ...base, title: event.target.value })}
        />
      </label>
      <label>
        {letters ? "Ordet" : "Setningen"}<span className="optional">{letters ? `Opptil ${WORD_MAX_LETTERS} bokstaver` : `Opptil ${SENTENCE_MAX_WORDS} ord`}</span>
        <input
          maxLength={letters ? WORD_MAX_LETTERS : 180}
          placeholder={letters ? "Skriv ordet" : "Skriv setningen slik den skal bli"}
          value={sentence}
          onChange={(event) => {
            const next = letters ? event.target.value.replace(/\s+/g, "") : sentenceWords(event.target.value).length > SENTENCE_MAX_WORDS ? sentence : event.target.value;
            setSentence(next);
            const options = letters ? wordLetters(next) : sentenceWords(next).map((word) => word.slice(0, 180));
            // En valgt rekkefølge gjelder bare så lenge antallet ord er det samme.
            onChange({ ...base, options, shuffle: base.shuffle?.length === options.length ? base.shuffle : undefined });
          }}
        />
      </label>
      {words.length > 0 && (
        <div className={`sentence-preview${letters ? " is-letters" : ""}`} aria-label={letters ? "Bokstavene mottakeren skal sortere" : "Ordene mottakeren skal sortere"}>
          {words.map((word, index) => <span key={index}>{word}</span>)}
        </div>
      )}
      {words.length === 1 && <p className="field-help">{letters ? "Skriv minst to bokstaver." : "Skriv minst to ord."}</p>}
      <ShuffleEditor words question={base} onChange={(shuffle) => onChange({ ...base, shuffle })} />
      <div className="quiz-scoring-fields timed-limit-fields">
        <label>Tidsfrist
          <TimeLimitInput value={base.timeLimit ?? 60} onChange={(timeLimit) => onChange({ ...base, timeLimit })} />
        </label>
      </div>
      <ScoreFields {...quizScoring([base])} onChange={(scoring) => onChange(withScoring([base], scoring)[0])} />
      <CommentEditor question={base} onChange={(patch) => onChange({ ...base, ...patch })} onImage={onImage} uploading={uploading} audioInput={audioInput} />
    </div>
  );
}

/** Finn forskjellen: velg figur, og trykk på noe på bedrageren for å endre det (bare én ting). */
function SpotEditor({ value, onChange }: { value: NonNullable<Door["spot"]>; onChange: (spot: NonNullable<Door["spot"]>) => void }) {
  const variant = value.variant ?? 0;
  return (
    <div className="spot-editor-body">
      <p className="field-label-text">Figur</p>
      <div className="spot-characters" role="radiogroup" aria-label="Figur">
        {SPOT_CHARACTERS.map((character) => (
          <button key={character} type="button" role="radio" aria-checked={value.character === character} title={avatarLabels.character[character]}
            className={`spot-character${value.character === character ? " is-selected" : ""}`} onClick={() => onChange({ ...value, character })}>
            <AvatarFigure value={{ character, sweater: "knit", color: "berry", scarf: "none", glasses: "none", hat: "none" }} />
            <span className="sr-only">{avatarLabels.character[character]}</span>
          </button>
        ))}
      </div>
      <div className="spot-pair is-editor">
        <figure className="spot-card"><figcaption>Original</figcaption><SpotFigure character={value.character} label="Originalen" /></figure>
        <figure className="spot-card is-impostor"><figcaption>Bedrager</figcaption>
          <SpotFigure character={value.character} part={value.part} variant={variant} label="Bedrageren – trykk på noe for å endre det"
            onPick={(x, y) => {
              const part = spotPartAt(x, y);
              if (!part) return;
              // Samme ting: neste variant. Ny ting: den forrige endringen tilbakestilles.
              const next = part === value.part ? variant % SPOT_VARIANTS + 1 : 1;
              onChange({ ...value, part, variant: next });
            }} />
        </figure>
      </div>
      <div className="spot-editor-tools">
        <p className="field-help">{value.part ? `${spotPartNames[value.part]} er endret. Trykk igjen for en annen variant.` : "Trykk på lua, halsplagget, knappene, nålen, julekula eller snøfnugget på bedrageren."}</p>
        <button type="button" className="button secondary small-button" disabled={!value.part} onClick={() => { const next = { ...value }; delete next.part; delete next.variant; onChange(next); }}>Tilbakestill</button>
      </div>
    </div>
  );
}

/** Memory: størrelse, tidsfrist og et symbol eller minibilde bak hvert par. */
function MemoryEditor({ value, onChange, onUpload, uploading }: { value: NonNullable<Door["memory"]>; onChange: (memory: NonNullable<Door["memory"]>) => void; onUpload: (file: File | undefined, pair: number) => void; uploading: boolean }) {
  const [selected, setSelected] = useState(0);
  const rows = memoryRows(value.size, value.rows);
  function resize(size: MemorySize, nextRows?: MemoryRows) {
    const pairs = memoryPairs(size, nextRows);
    const used = new Set(value.cards);
    const extra = MEMORY_SYMBOLS.map((symbol) => `sym:${symbol}`).filter((card) => !used.has(card));
    const cards = value.cards.length >= pairs ? value.cards.slice(0, pairs) : [...value.cards, ...extra.slice(0, pairs - value.cards.length)];
    setSelected((current) => Math.min(current, pairs - 1));
    const next = { ...value, size, cards };
    if (size !== 6 && nextRows && nextRows !== 4) next.rows = nextRows; else delete next.rows;
    onChange(next);
  }
  const pairs = memoryPairs(value.size, value.rows);
  // Samme symbol kan bare brukes på ett par: brukes det allerede, bytter parene symbol.
  const pick = (card: string) => {
    const other = value.cards.findIndex((current, index) => current === card && index !== selected);
    onChange({ ...value, cards: value.cards.map((current, index) => index === selected ? card : index === other ? value.cards[selected] : current) });
  };
  return (
    <div className="competition-editor memory-editor">
      <p className="field-help competition-intro">Mottakeren får {value.size} × {rows} kort ({pairs} par) i tilfeldig rekkefølge og skal finne alle parene. Jo raskere, jo flere poeng, og går tiden ut, gis minuspoengene. Trykk på et par under, og velg et symbol eller last opp et lite bilde (bildeknappen sist).</p>
      <div className="quiz-scoring-fields timed-limit-fields">
        <label>Antall kort
          <select value={`${value.size}x${rows}`} onChange={(event) => { const [size, next] = event.target.value.split("x").map(Number); resize(size as MemorySize, size === 6 ? undefined : next as MemoryRows); }}>
            <option value="4x2">4 × 2 (8 kort)</option><option value="4x3">4 × 3 (12 kort)</option><option value="4x4">4 × 4 (16 kort)</option><option value="5x4">5 × 4 (20 kort)</option><option value="5x6">5 × 6 (30 kort)</option>{value.size === 6 && <option value="6x6">6 × 6 (36 kort)</option>}
          </select>
        </label>
        <label>Tidsfrist<TimeLimitInput value={value.timeLimit} onChange={(timeLimit) => onChange({ ...value, timeLimit: Math.max(10, timeLimit) })} /></label>
      </div>
      <ScoreFields minusLabel="Minuspoeng ved tiden ute" max={value.maxScore ?? 100} minus={value.minusScore ?? 0} onChange={({ max, minus }) => onChange({ ...value, maxScore: max, minusScore: minus })} />
      {/* Parene vises kompakt: 4 par på én rad, 6 par som 3 × 2, 8 par som 4 × 2. */}
      <div className="memory-pairs" style={{ gridTemplateColumns: `repeat(${pairs === 6 ? 3 : pairs === 18 ? 6 : pairs === 10 || pairs === 15 ? 5 : 4}, minmax(0, 1fr))` }}>
        {value.cards.map((card, index) => (
          <button key={index} type="button" className={`memory-pair${selected === index ? " is-selected" : ""}`} aria-label={`Par ${index + 1}`} aria-pressed={selected === index} onClick={() => setSelected(index)}>
            {card.startsWith("sym:") ? <MemorySymbolArt symbol={card.slice(4) as MemorySymbol} size={30} /> : <MediaImage src={card} alt={`Bilde til par ${index + 1}`} />}
          </button>
        ))}
      </div>
      <div className="memory-palette" aria-label={`Symbol til par ${selected + 1}`}>
        {MEMORY_SYMBOLS.map((symbol) => (
          <button key={symbol} type="button" className={`memory-symbol${value.cards[selected] === `sym:${symbol}` ? " is-selected" : ""}`} title={memorySymbolNames[symbol]} aria-label={memorySymbolNames[symbol]} onClick={() => pick(`sym:${symbol}`)}>
            <MemorySymbolArt symbol={symbol} size={26} />
          </button>
        ))}
        <label className="memory-symbol memory-upload" title="Eget bilde" aria-label="Last opp eget bilde"><Icon name="image" size={18} />{uploading && <span className="sr-only">Laster opp …</span>}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => { onUpload(event.target.files?.[0], selected); event.target.value = ""; }} /></label>
      </div>
    </div>
  );
}

/** Beskjærer et bilde til et kvadrat (midten) for puslespill og memorykort. */
async function squareImage(source: string): Promise<string> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const side = Math.min(image.naturalWidth, image.naturalHeight, 1200);
  const crop = Math.min(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = side; canvas.height = side;
  canvas.getContext("2d")!.drawImage(image, (image.naturalWidth - crop) / 2, (image.naturalHeight - crop) / 2, crop, crop, 0, 0, side, side);
  return canvas.toDataURL("image/jpeg", 0.86);
}
