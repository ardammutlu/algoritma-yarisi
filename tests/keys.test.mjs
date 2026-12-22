import assert from "node:assert/strict";
import { test } from "node:test";
import { shortcut } from "../site/keys.js";

// `tag` öğesindeyken basılan tuş; closest yalnızca öğenin kendisine bakar.
const press = (key, tag = "body", extra = {}) =>
  shortcut({ key, target: { closest: (selector) => selector.split(", ").includes(tag) || null }, ...extra });

test("boşluk oynatır, oklar adım adım gezdirir", () => {
  assert.equal(press(" "), "toggle");
  assert.equal(press("ArrowRight"), "next");
  assert.equal(press("ArrowLeft"), "previous");
  assert.equal(press("a"), null);
});

test("bir düğmeye tıkladıktan sonra oklar çalışmaya devam eder", () => {
  assert.equal(press("ArrowRight", "button"), "next");
  assert.equal(press("ArrowLeft", "button"), "previous");
  assert.equal(press(" ", "button"), null); // boşluk odaktaki düğmenin kendisine basar
});

test("seçim kutusu ve kaydırıcının tuşlarına karışılmaz", () => {
  for (const tag of ["input", "select"]) {
    for (const key of [" ", "ArrowRight", "ArrowLeft"]) assert.equal(press(key, tag), null);
  }
});

test("tarayıcı kısayollarına karışılmaz", () => {
  for (const modifier of ["ctrlKey", "metaKey", "altKey"]) {
    assert.equal(press("ArrowLeft", "body", { [modifier]: true }), null);
  }
});
