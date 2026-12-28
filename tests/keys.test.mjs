import assert from "node:assert/strict";
import { test } from "node:test";
import { moveCursor, shortcut } from "../site/keys.js";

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
  assert.equal(press(" ", "summary"), null); // karşılaştırma tablosunun başlığını açar
});

test("seçim kutusu, kaydırıcı ve haritanın tuşlarına karışılmaz", () => {
  for (const tag of ["input", "select", "canvas"]) {
    for (const key of [" ", "ArrowRight", "ArrowLeft"]) assert.equal(press(key, tag), null);
  }
});

test("tarayıcı kısayollarına karışılmaz", () => {
  for (const modifier of ["ctrlKey", "metaKey", "altKey"]) {
    assert.equal(press("ArrowLeft", "body", { [modifier]: true }), null);
  }
});

test("harita imleci oklarla gezer, kenardan taşmaz ve satır atlamaz", () => {
  const grid = { rows: 3, cols: 4 }; // 0-3, 4-7, 8-11
  const go = (cell) => ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].map((key) => moveCursor(key, cell, grid));
  assert.deepEqual(go(5), [1, 6, 9, 4]);
  assert.deepEqual(go(0), [0, 1, 4, 0]);
  assert.deepEqual(go(3), [3, 3, 7, 2]); // sağ kenardan alt satırın başına geçmez
  assert.deepEqual(go(8), [4, 9, 8, 8]);
  assert.deepEqual(go(11), [7, 11, 11, 10]);
  for (const key of [" ", "Enter", "a", "constructor"]) assert.equal(moveCursor(key, 5, grid), null);
});
