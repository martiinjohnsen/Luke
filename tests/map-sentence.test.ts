import test from "node:test";
import assert from "node:assert/strict";
import { mapQueryFrom, isShortMapLink, mapEmbedUrl } from "../src/lib/maps.ts";
import { orderHits, sentenceWords, isQuizResponseCorrect, type QuizQuestion } from "../src/lib/model.ts";

test("map links and addresses become a map search", () => {
  assert.equal(mapQueryFrom("Holmenkollen, Oslo"), "Holmenkollen, Oslo");
  assert.equal(mapQueryFrom("https://www.google.com/maps/place/Holmenkollbakken/@59.96,10.66,15z"), "Holmenkollbakken");
  assert.equal(mapQueryFrom("https://www.google.com/maps/@59.9139,10.7522,14z"), "59.9139,10.7522");
  assert.equal(mapQueryFrom("https://www.google.com/maps/search/?api=1&query=Nidarosdomen"), "Nidarosdomen");
  assert.equal(mapQueryFrom("https://maps.apple.com/?q=Bryggen&ll=60.397,5.324"), "Bryggen");
  assert.equal(mapQueryFrom("https://www.openstreetmap.org/#map=15/59.9139/10.7522"), "59.9139,10.7522");
  assert.equal(mapQueryFrom("https://example.com/"), "");
  assert.equal(isShortMapLink("https://maps.app.goo.gl/AbCd"), true);
  assert.equal(isShortMapLink("https://evil.example/maps"), false);
  assert.match(mapEmbedUrl("Bryggen, Bergen"), /^https:\/\/maps\.google\.com\/maps\?q=Bryggen%2C%20Bergen&/);
});

test("sentence puzzles split words and accept identical words in either place", () => {
  assert.deepEqual(sentenceWords("  Det er det  som teller "), ["Det", "er", "det", "som", "teller"]);
  const question: QuizQuestion = { type: "order", sentence: true, exactOrder: true, title: "Ordtak", options: ["det", "er", "det", "som", "teller"], answerIndex: 0, explanation: "" };
  assert.equal(orderHits(question, { order: [2, 1, 0, 3, 4] }), 5);
  assert.equal(isQuizResponseCorrect(question, { order: [2, 1, 0, 3, 4] }), true);
  assert.equal(isQuizResponseCorrect(question, { order: [1, 0, 2, 3, 4] }), false);
});
