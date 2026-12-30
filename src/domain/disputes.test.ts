import assert from "node:assert/strict";
import test from "node:test";
import {
  applyEvidenceToLetter,
  evidenceMention,
  evidencePack,
  filingGuide,
  hasLetterBlanks,
  stampSignature,
  stripSignature,
  usableSupportEmail,
} from "./disputes";

const first = `Hello DoorDash Merchant Support,

The POS ticket T-1887 was completed.

Thank you,
Alex
GM
Good Burger
239-555-0000
alex@old.example`;

test("stampSignature replaces an already filled sign-off", () => {
  const next = stampSignature(first, {
    name: "Jordan Blake",
    title: "Owner",
    phone: "239-555-0140",
    email: "jordan@goodburger.example",
  }, "Good Burger");

  assert.equal(stripSignature(next).includes("T-1887"), true);
  assert.equal(next.includes("Alex"), false);
  assert.equal(next.includes("Jordan Blake"), true);
  assert.equal(next.includes("jordan@goodburger.example"), true);
  assert.equal(hasLetterBlanks(next), false);
});

test("stampSignature keeps [brackets] when a field is empty", () => {
  const next = stampSignature(first, {
    name: "Jordan Blake",
    title: "",
    phone: "",
    email: "jordan@goodburger.example",
  }, "Good Burger");
  assert.equal(next.includes("[Your title]"), true);
  assert.equal(next.includes("[Phone]"), true);
  assert.equal(hasLetterBlanks(next), true);
});

test("placeholder support inboxes are not mailto targets", () => {
  assert.equal(usableSupportEmail("restaurants@uber.example"), "");
  assert.equal(usableSupportEmail("help@ubereats.com"), "help@ubereats.com");
});

test("Uber filing guide tells the restaurant to submit it themselves", () => {
  const guide = filingGuide("uber_eats");
  assert.match(guide.headline, /uber/i);
  assert.match(guide.steps.join(" "), /third party/i);
});

test("DoorDash filing guide says send from the restaurant email", () => {
  assert.match(filingGuide("doordash").steps.join(" "), /restaurant email/i);
});

test("evidence pack lists files and a note for the letter", () => {
  const pack = evidencePack({
    evidenceNotes: "Bag photo of the sealed order",
    evidence: [{ name: "bag.jpg" }, { name: "pos.png" }],
  });
  assert.match(pack, /bag\.jpg/);
  assert.match(pack, /Bag photo/);
});

test("photo evidence adds a human line above the signature", () => {
  const next = applyEvidenceToLetter(first, [
    { name: "bag.jpg", mime: "image/jpeg" },
  ]);
  assert.match(next, /photo|picture|image/i);
  assert.match(next, /Thank you,/);
  assert.equal(next.includes("Alex"), true);
});

test("file evidence mentions the attachment as a reference", () => {
  const line = evidenceMention([{ name: "payout.pdf", mime: "application/pdf" }]);
  assert.match(line, /file/i);
});
