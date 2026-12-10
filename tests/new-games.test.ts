import test from "node:test";
import assert from "node:assert/strict";
import { createCalendar, isCalendar, ringPossible, rhythmPossible } from "../src/lib/model.ts";
import { relativePoints } from "../src/lib/scoring.ts";

test("possible counts in Trykk and Rytme match the server", () => {
  // Same values as luke_ring_possible / luke_rhythm_possible in 202612050011_new_games.sql.
  assert.deepEqual([20, 30, 45, 60].map(ringPossible), [34, 52, 79, 105]);
  assert.deepEqual([20, 30, 45, 60].map(rhythmPossible), [85, 132, 201, 270]);
  assert.equal(relativePoints(100, 15, 30), 50);
  assert.equal(relativePoints(100, 40, 30), 100);
});

test("new games are valid door settings", () => {
  const calendar = createCalendar({ title: "Test", recipient: "", sender: "", year: 2026, theme: "berry" });
  calendar.doors[0] = { ...calendar.doors[0], contentOrder: ["tower", "punch", "ring", "rhythm", "bid"], tower: { speed: "high" }, punch: { timeLimit: 10 }, ring: { timeLimit: 30 }, rhythm: { timeLimit: 45 }, bid: { groupSize: 3, maxScore: 50 } };
  assert.equal(isCalendar(calendar), true);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], tower: { speed: "fast" } }, ...calendar.doors.slice(1)] }), false);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], bid: { groupSize: 1 } }, ...calendar.doors.slice(1)] }), false);
});

test("connect boards always cover the board with one path per gift pair", async () => {
  const { connectPuzzle, connectMaxPairs, connectSolved } = await import("../src/lib/more-games.ts");
  for (const size of [5, 6, 7, 8, 9, 10]) for (const pairs of [3, connectMaxPairs(size)]) for (const seed of [1, 99, 12345]) {
    const puzzle = connectPuzzle(size, pairs, seed);
    assert.equal(puzzle.ends.length, pairs);
    assert.equal(new Set(puzzle.solution.flat()).size, size * size);
    assert.equal(connectSolved(puzzle, puzzle.solution), true);
    // Samme frø gir samme brett (alle får det samme brettet den dagen).
    assert.deepEqual(connectPuzzle(size, pairs, seed).ends, puzzle.ends);
  }
});

test("gift stacks are always solvable and never start sorted", async () => {
  const { stackPuzzle, stackSolvable, stackSolved, stackHeight } = await import("../src/lib/more-games.ts");
  for (const colors of [3, 4, 5, 6]) for (let seed = 1; seed <= 25; seed++) {
    const stacks = stackPuzzle(colors, seed * 7919);
    assert.equal(stacks.flat().length, colors * stackHeight(colors));
    assert.equal(stackSolved(stacks, stackHeight(colors)), false);
    assert.equal(stackSolvable(stacks, stackHeight(colors)), true);
  }
});

test("higher or lower: first round won when possible, ties count as wrong", async () => {
  const { localGamble } = await import("../src/lib/gamble.ts");
  const { higherWins, higherPoints } = await import("../src/lib/more-games.ts");
  assert.equal(higherWins(4, 17, 1), false); // 5 og 5: likt er feil
  assert.equal(higherWins(4, 18, 1), true);
  assert.equal(higherWins(12, 0, 1), false); // konge, så ess
  assert.equal(higherPoints(100, 3, 10), 30);
  for (let i = 0; i < 200; i++) {
    const start = localGamble("higher", null, "start", undefined, Math.random, 4).game;
    const played = localGamble("higher", start, "pick", i % 2, Math.random, 4);
    // Vinner alltid, unntatt «lavere» på ess (rank 0) eller «høyere» på konge (rank 12).
    const rank = (start!.ball ?? 0) % 13;
    assert.equal(played.outcome?.win, i % 2 === 1 ? rank < 12 : rank > 0);
    assert.equal(played.game?.cards?.length, 2);
  }
});

test("dice: the choices narrow from one number to halves", async () => {
  const { diceOptions, diceGroup } = await import("../src/lib/more-games.ts");
  assert.deepEqual([0, 1, 2, 3, 4].map((round) => diceOptions(round).length), [6, 6, 3, 2, 2]);
  assert.deepEqual(diceGroup(2, 1), [3, 4]);
  assert.deepEqual(diceGroup(4, 1), [4, 5, 6]);
});

test("the five newest games are valid door settings", () => {
  const calendar = createCalendar({ title: "Test", recipient: "", sender: "", year: 2026, theme: "berry" });
  calendar.doors[0] = { ...calendar.doors[0], contentOrder: ["connect", "stack", "sleigh", "higher", "dice"], connect: { size: 7, pairs: 6, timeLimit: 120 }, stack: { stacks: 5, timeLimit: 90 }, sleigh: {}, higher: { rounds: 12, maxScore: 50 }, dice: {} };
  assert.equal(isCalendar(calendar), true);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], connect: { size: 5, pairs: 9, timeLimit: 120 } }, ...calendar.doors.slice(1)] }), false);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], higher: { rounds: 21 } }, ...calendar.doors.slice(1)] }), false);
  assert.equal(isCalendar({ ...calendar, doors: [{ ...calendar.doors[0], stack: { stacks: 9, timeLimit: 60 } }, ...calendar.doors.slice(1)] }), false);
});
