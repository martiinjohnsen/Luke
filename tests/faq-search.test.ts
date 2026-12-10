import test from "node:test";
import assert from "node:assert/strict";

test("faq search forgives inflections, typos and related words", async () => {
  const { faq } = await import("../src/lib/faq.ts");
  const { searchFaq, distance, stem } = await import("../src/lib/faq-search.ts");
  const first = (query: string) => searchFaq(faq, query, 4)[0]?.question;
  assert.equal(stem("kalenderen"), "kalender");
  assert.equal(distance("kalnder", "kalender"), 1);
  assert.equal(first("dele kalender"), "Hvordan deler jeg kalenderen?");
  assert.equal(first("hvordan deler man"), "Hvordan deler jeg kalenderen?");
  assert.equal(first("pris"), "Hva koster det?");
  assert.equal(first("betale"), "Hva koster det?");
  assert.equal(first("mørk modus"), "Kan jeg bruke mørk modus?");
  assert.equal(first("dark mode"), "Kan jeg bruke mørk modus?");
  assert.equal(first("varslinger"), "Hvordan får jeg varsler?");
  assert.equal(first("samarbeide"), "Hvordan kan andre redigere en kalender sammen med meg?");
  assert.equal(first("slette kalnder"), "Hvordan sletter jeg en kalender?");
  assert.equal(first("søppelpost"), "Mottakeren finner ikke invitasjonen. Hva gjør jeg?");
  assert.equal(first("installere app"), "Hvordan legger jeg Luke på hjemskjermen?");
  assert.deepEqual(searchFaq(faq, ""), []);
  // Bare småord: søket leses bokstavelig mens man skriver («hvor» → «Hvordan …», «Hvorfor …»).
  const hvor = searchFaq(faq, "hvor", 4);
  assert.equal(hvor.length, 4);
  assert.ok(hvor.every((item) => /^hvor/i.test(item.question)), hvor.map((item) => item.question).join(" | "));
  assert.ok(searchFaq(faq, "hvordan").length >= 4);
  assert.ok(searchFaq(faq, "kan jeg").every((item) => /\bkan\b/i.test(item.question + " " + item.answer)));
  assert.deepEqual(searchFaq(faq, "xqzv blørk"), []);
  assert.ok(searchFaq(faq, "kalender", 4).length <= 4);
});
