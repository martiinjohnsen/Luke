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
