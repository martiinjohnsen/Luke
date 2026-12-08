import test from "node:test";
import assert from "node:assert/strict";
import { addDoorBlock, createCalendar, defaultMemoryCards, doorBlockOrder, emptyDoor, hasCompetitions, isCalendar, isDoorComplete, memoryPairs } from "../src/lib/model.ts";
import { validateDoor } from "../src/lib/door-validation.ts";

test("number, challenge, memory and puzzle are valid one-per-door competitions", () => {
  const calendar = createCalendar({ title: "T", recipient: "", sender: "", year: 2026, theme: "advent" } as never);
  let door = emptyDoor(1);
  door = addDoorBlock(door, "number", { number: { prompt: "Skriv et tall!" } })!.door;
  door = addDoorBlock(door, "challenge", { challenge: { title: "Bygg en snømann", body: "" } })!.door;
  door = addDoorBlock(door, "memory", { memory: { size: 4, cards: defaultMemoryCards(4), timeLimit: 90 } })!.door;
  door = addDoorBlock(door, "puzzle", { puzzle: { image: "data:image/png;base64,AAAA", size: 3, timeLimit: 120 } })!.door;
  assert.equal(addDoorBlock(door, "memory", {}), null);
  assert.deepEqual(doorBlockOrder(door), ["number", "challenge", "memory", "puzzle"]);
  calendar.doors[0] = door;
  assert.equal(isCalendar(calendar), true);
  assert.equal(isDoorComplete(door), true);
  assert.deepEqual(validateDoor(door), {});
  assert.equal(hasCompetitions(calendar), true);
  assert.equal(memoryPairs(6), 18);
  assert.equal(defaultMemoryCards(6).length, 18);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...door, memory: { size: 4, cards: ["sym:nope"], timeLimit: 90 } }, ...calendar.doors.slice(1)] }), false);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...door, puzzle: { image: "", size: 7, timeLimit: 90 } }, ...calendar.doors.slice(1)] }), false);
  assert.ok(validateDoor({ ...door, challenge: { title: " ", body: "" } }).challenge);
  assert.ok(validateDoor({ ...door, puzzle: { image: "", size: 3, timeLimit: 120 } }).puzzle);
});

test("number, challenge, memory and puzzle accept a comment with text, image and audio", () => {
  const calendar = createCalendar({ title: "T", recipient: "", sender: "", year: 2026, theme: "advent" } as never);
  calendar.doors[0] = { ...emptyDoor(1), number: { prompt: "Velg", explanation: "Godt valgt!", explanationImage: "data:image/png;base64,AAAA" } };
  assert.equal(isCalendar(calendar), true);
  calendar.doors[0] = { ...emptyDoor(1), memory: { size: 4, cards: defaultMemoryCards(4), timeLimit: 90, explanation: "x".repeat(1001) } };
  assert.equal(isCalendar(calendar), false);
});

test("memory can be 4 × 2, 4 × 3 or 4 × 4", () => {
  assert.equal(memoryPairs(4, 2), 4);
  assert.equal(memoryPairs(4, 3), 6);
  assert.equal(memoryPairs(4), 8);
  const calendar = createCalendar({ title: "T", recipient: "", sender: "", year: 2026, theme: "advent" } as never);
  calendar.doors[0] = { ...emptyDoor(1), memory: { size: 4, rows: 3, cards: defaultMemoryCards(4, 3), timeLimit: 60 } };
  assert.equal(isCalendar(calendar), true);
  assert.equal(isDoorComplete(addDoorBlock(emptyDoor(1), "memory", { memory: { size: 4, rows: 3, cards: defaultMemoryCards(4, 3), timeLimit: 60 } })!.door), true);
  calendar.doors[0] = { ...emptyDoor(1), memory: { size: 4, rows: 3, cards: defaultMemoryCards(4), timeLimit: 60 } };
  assert.equal(isCalendar(calendar), false);
});

test("collect and reaction competitions are valid door blocks", () => {
  const calendar = createCalendar({ title: "T", recipient: "", sender: "", year: 2026, theme: "advent" } as never);
  let door = addDoorBlock(emptyDoor(1), "collect", { collect: { maxScore: 80 } })!.door;
  door = addDoorBlock(door, "reaction", { reaction: { target: "sym:star", count: 9, minusScore: 10 } })!.door;
  calendar.doors[0] = door;
  assert.equal(isCalendar(calendar), true);
  assert.equal(isDoorComplete(door), true);
  assert.equal(hasCompetitions(calendar), true);
  calendar.doors[0] = { ...door, reaction: { target: "sym:nope", count: 9 } };
  assert.equal(isCalendar(calendar), false);
  calendar.doors[0] = { ...door, reaction: { target: "sym:star", count: 3 as never } };
  assert.equal(isCalendar(calendar), false);
});

test("collect box values are spread evenly from 100", async () => {
  const { collectValues } = await import("../src/lib/model.ts");
  assert.deepEqual(collectValues(2), [100, 50]);
  assert.deepEqual(collectValues(3), [100, 70, 30]);
  assert.deepEqual(collectValues(5), [100, 80, 60, 40, 20]);
  assert.deepEqual(collectValues(), [100, 90, 80, 70, 60, 50, 40, 30, 20, 10]);
  for (let n = 2; n <= 10; n++) assert.equal(new Set(collectValues(n)).size, n);
});

test("steal and team battle are valid door blocks", async () => {
  const { stealPoints } = await import("../src/lib/scoring.ts");
  assert.equal(stealPoints(100, "share", "share"), 50);
  assert.equal(stealPoints(100, "steal", "share"), 100);
  assert.equal(stealPoints(100, "share", "steal"), 0);
  assert.equal(stealPoints(100, "steal", "steal"), 0);
  const calendar = createCalendar({ title: "T", recipient: "", sender: "", year: 2026, theme: "advent" } as never);
  let door = addDoorBlock(emptyDoor(1), "steal", { steal: { maxScore: 60 } })!.door;
  door = addDoorBlock(door, "teams", { teams: { count: 4, prizes: [30, 10, 0, 0] } })!.door;
  calendar.doors[0] = door;
  assert.equal(isCalendar(calendar), true);
  assert.equal(isDoorComplete(door), true);
  calendar.doors[0] = { ...door, teams: { count: 4, prizes: [30, 10] } };
  assert.equal(isCalendar(calendar), false);
});

test("either/or: fewest wins, tie halves", async () => {
  const { eitherPoints } = await import("../src/lib/scoring.ts");
  assert.equal(eitherPoints(100, { a: 1, b: 3 }, "a"), 100);
  assert.equal(eitherPoints(100, { a: 1, b: 3 }, "b"), 0);
  assert.equal(eitherPoints(100, { a: 2, b: 2 }, "a"), 50);
});

test("whack, spot and word puzzles are valid door blocks", async () => {
  const { whackPoints } = await import("../src/lib/scoring.ts");
  const { whackSchedule } = await import("../src/lib/whack.ts");
  const { whackCounts } = await import("../src/lib/model.ts");
  assert.deepEqual(whackCounts(30), { santas: 64, elves: 32 });
  assert.deepEqual(whackCounts(10), { santas: 21, elves: 11 });
  assert.equal(whackPoints({ max: 100, minus: 2 }, 32, 3, 30), 44);
  assert.equal(whackPoints({ max: 100, minus: 2 }, 64, 0, 30), 100);
  assert.equal(whackPoints({ max: 100, minus: 2 }, 0, 32, 30), -64);
  assert.equal(whackPoints({ max: 100, minus: 20 }, 32, 1, 30), 40, "Minus per elf is at most 10");
  for (const [slots, limit] of [[4, 10], [9, 20], [25, 30], [4, 30]]) {
    const pops = whackSchedule(123, slots, limit);
    const counts = whackCounts(limit);
    assert.equal(pops.length, counts.santas + counts.elves);
    assert.equal(pops.filter((pop) => pop.elf).length, counts.elves);
    assert.ok(pops.slice(0, 3).every((pop) => !pop.elf));
    assert.ok(pops.every((pop) => pop.at >= 0 && pop.at + pop.dur <= limit && pop.slot >= 0 && pop.slot < slots));
    // Aldri to figurer i samme gave samtidig.
    for (const a of pops) for (const b of pops) if (a !== b && a.slot === b.slot) assert.ok(a.at + a.dur <= b.at || b.at + b.dur <= a.at);
    assert.deepEqual(whackSchedule(123, slots, limit), pops);
  }
  const calendar = createCalendar({ title: "T", recipient: "", sender: "", year: 2026, theme: "advent" } as never);
  let door = addDoorBlock(emptyDoor(1), "whack", { whack: { grid: 9, timeLimit: 15, minusScore: 2 } })!.door;
  door = addDoorBlock(door, "spot", { spot: { character: "gingerbread", timeLimit: 30 } })!.door;
  assert.deepEqual(doorBlockOrder(door), ["whack", "spot"]);
  assert.ok(validateDoor(door).spot);
  assert.equal(isDoorComplete(door), false);
  door = { ...door, spot: { ...door.spot!, part: "buttons", variant: 2 } };
  assert.deepEqual(validateDoor(door), {});
  calendar.doors[0] = door;
  assert.equal(isCalendar(calendar), true);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...door, whack: { grid: 7, timeLimit: 45 } }, ...calendar.doors.slice(1)] }), false);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...door, spot: { ...door.spot!, variant: 4 } }, ...calendar.doors.slice(1)] }), false);
  calendar.doors[1] = { ...emptyDoor(2), contentOrder: ["quiz"], questions: [{ type: "order", sentence: true, letters: true, title: "Finn ordet!", options: ["N", "I", "S", "S", "E"], answerIndex: 0, explanation: "", timeLimit: 60, timedGroup: "quiz" }] };
  assert.equal(isCalendar(calendar), true);
  calendar.doors[1] = { ...calendar.doors[1], questions: [{ ...calendar.doors[1].questions![0], sentence: undefined }] };
  assert.equal(isCalendar(calendar), false);
});

test("timed quizzes give reading time before speed counts", async () => {
  const { quizTimedPerformance, timedPerformance } = await import("../src/lib/scoring.ts");
  // Lesetid: høyst 3 s og høyst 15 % av fristen er gratis.
  assert.equal(quizTimedPerformance(1.5, 10), 1);
  assert.ok(quizTimedPerformance(4, 30) > 0.97);
  assert.ok(quizTimedPerformance(4, 10) > 0.8);
  // Poengene faller rett med tiden.
  assert.ok(Math.abs((quizTimedPerformance(5, 10) - quizTimedPerformance(6, 10)) - (quizTimedPerformance(7, 10) - quizTimedPerformance(8, 10))) < 1e-9);
  // Halve tiden på en kort frist gir ikke nesten fullt (før: 5,5 av 10 s ga 96).
  const half = quizTimedPerformance(5.5, 10);
  assert.ok(half > 0.75 && half < 0.95, String(half));
  assert.ok(quizTimedPerformance(6, 10) > timedPerformance(6, 10));
  // Riktig svar gir alltid minst halvparten.
  assert.ok(Math.abs(quizTimedPerformance(10, 10) - 0.5) < 1e-9);
});

test("whack gifts get random colours without equal neighbours", async () => {
  const { giftColors } = await import("../src/lib/whack.ts");
  const colors = giftColors(42, 25, 5);
  for (let slot = 0; slot < 25; slot++) {
    if (slot % 5) assert.notEqual(colors[slot], colors[slot - 1]);
    if (slot >= 5) assert.notEqual(colors[slot], colors[slot - 5]);
  }
  assert.notDeepEqual(giftColors(1, 25, 5), giftColors(2, 25, 5));
});

test("luck and shell: ladder from a third to max, valid blocks, server-like local rules", async () => {
  const { gamblePoints, GAMBLE_LADDER } = await import("../src/lib/model.ts");
  const { localGamble, shellEnd } = await import("../src/lib/gamble.ts");
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((round) => gamblePoints(100, round)), [0, 10, 25, 45, 70, 100]);
  assert.equal(gamblePoints(60, 2), 15);
  assert.equal(GAMBLE_LADDER.length, 6);
  const calendar = createCalendar({ title: "T", recipient: "", sender: "", year: 2026, theme: "advent" } as never);
  let door = emptyDoor(1);
  door = addDoorBlock(door, "luck", { luck: { maxScore: 80 } })!.door;
  door = addDoorBlock(door, "shell", { shell: {} })!.door;
  assert.deepEqual(doorBlockOrder(door).filter((id) => id === "luck" || id === "shell"), ["luck", "shell"]);
  const withGames = { ...calendar, doors: calendar.doors.map((item) => item.day === 1 ? door : item) };
  assert.ok(hasCompetitions(withGames));
  assert.ok(isCalendar(withGames));
  assert.ok(!isCalendar({ ...calendar, doors: calendar.doors.map((item) => item.day === 1 ? { ...door, luck: { maxScore: 400 } } : item) }));
  // Bytter flytter gullklumpen mellom plassene.
  assert.equal(shellEnd(0, [[0, 1], [1, 2], [0, 2]]), 0);
  assert.equal(shellEnd(1, [[0, 1]]), 0);
  // Lokale regler: start, stopp, tap og seier.
  let game = localGamble("luck", null, "start").game!;
  assert.equal(localGamble("shell", null, "start", undefined, () => 0.7).game!.ball, 2);
  assert.deepEqual(game, { round: 0, status: "playing", ball: null, swaps: null });
  assert.equal(localGamble("luck", game, "stop").game!.status, "stopped");
  // Første runde gir alltid gull; fra andre runde kan man tape alt.
  assert.equal(localGamble("luck", game, "pick", undefined, () => 0.99).game!.status, "playing");
  assert.equal(localGamble("luck", { ...game, round: 1 }, "pick", undefined, () => 0.99).game!.status, "lost");
  for (let round = 0; round < 5; round++) game = localGamble("luck", game, "pick", undefined, () => 0).game!;
  assert.equal(game.status, "won");
  assert.equal(game.round, 5);
  assert.throws(() => localGamble("luck", game, "pick"));
  let shell = localGamble("shell", null, "start").game!;
  const shown = shell.ball;
  shell = localGamble("shell", shell, "shuffle").game!;
  assert.equal(shell.ball, shown);
  assert.equal(shell.swaps!.length, 6);
  assert.ok(shell.swaps!.every(([a, b]) => a !== b && a >= 0 && a < 3 && b >= 0 && b < 3));
  const right = shellEnd(shell.ball!, shell.swaps!);
  const won = localGamble("shell", shell, "pick", right);
  assert.ok(won.outcome!.win && won.game!.round === 1 && won.game!.swaps === null && won.game!.ball === right);
  assert.equal(localGamble("shell", shell, "pick", (right + 1) % 3).game!.status, "lost");
  // Gull-sjansen: alltid i første runde, deretter 7 av 8, 3 av 4, 2 av 4, 1 av 4.
  const edge = (round: number, value: number) => localGamble("luck", { round, status: "playing", ball: null, swaps: null }, "pick", undefined, () => value).outcome!.win;
  assert.deepEqual([edge(0, 0.87), edge(0, 0.88), edge(1, 0.87), edge(1, 0.88), edge(3, 0.49), edge(3, 0.51), edge(4, 0.24), edge(4, 0.26)], [true, true, true, false, true, false, true, false]);
});

test("collect: 2–20 boxes, distinct values, rounded to 5 above 10 boxes", async () => {
  const { collectValues } = await import("../src/lib/model.ts");
  assert.deepEqual(collectValues(10), [100, 90, 80, 70, 60, 50, 40, 30, 20, 10]);
  assert.equal(collectValues(20).join(","), "100,95,90,85,80,75,70,65,60,55,50,45,40,35,30,25,20,15,10,5");
  for (let n = 2; n <= 20; n++) { const values = collectValues(n); assert.equal(new Set(values).size, n); assert.ok(values.every((value) => value > 0)); }
  assert.equal(collectValues(21).length, 10);
});
