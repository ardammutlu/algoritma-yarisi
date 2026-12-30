import assert from "node:assert/strict";
import { test } from "node:test";
import { pathStepText, sortStepText } from "../site/explain.js";
import { MUD, PATHS, emptyGrid, makeTerrain } from "../site/pathfinding.js";
import { seededRandom } from "../site/share.js";
import { SORTS, makeArray, replaySort } from "../site/sorting.js";

test("sıralama adımları cümleyle anlatılır", () => {
  assert.equal(sortStepText([7, 3], ["compare", 0, 1, 2]), "1. sıradaki 7, 2. sıradaki 3 ile karşılaştırıldı: ilki büyük.");
  assert.equal(sortStepText([3, 7], ["compare", 0, 1, 2]), "1. sıradaki 3, 2. sıradaki 7 ile karşılaştırıldı: ikincisi büyük.");
  assert.equal(sortStepText([5, 5], ["compare", 0, 1, 2]), "1. sıradaki 5, 2. sıradaki 5 ile karşılaştırıldı: eşitler.");
  assert.equal(sortStepText([3, 7], ["swap", 0, 1, 3]), "1. ve 2. sıradakiler yer değiştirdi: şimdi 3 ve 7.");
  assert.equal(sortStepText([3, 7], ["set", 1, 7, 5]), "2. sıraya 7 yazıldı.");
  assert.equal(sortStepText([3, 7], ["read", 0, 0, 1]), "1. sıradaki 3 okundu.");
});

test("yol bulma adımları hücrenin yerini ve zeminini söyler", () => {
  const grid = emptyGrid(5, 7);
  grid.cells[8] = MUD;
  assert.equal(pathStepText(grid, ["open", 8, 4]), "2. satır, 2. sütun: çamur; sırada bekleyenlere eklendi.");
  assert.match(pathStepText(grid, ["visit", grid.start, 2]), /başlangıç; incelendi\.$/);
  assert.match(pathStepText(grid, ["path", grid.goal, 3]), /hedef; bulunan yola eklendi\.$/);
});

test("her algoritmanın her adımı anlatılabilir", () => {
  const input = makeArray("few", 20, seededRandom("a1"));
  for (const [id, { run }] of Object.entries(SORTS)) {
    const steps = [...run([...input])];
    steps.forEach((step, k) => {
      const text = sortStepText(replaySort(input, steps, k + 1).array, step);
      assert.doesNotMatch(text, /undefined|NaN/, `${id}, ${k + 1}. adım`);
    });
  }
  const grid = makeTerrain(17, 31, seededRandom("k3x9"));
  for (const [id, { run }] of Object.entries(PATHS)) {
    for (const step of run(grid)) assert.doesNotMatch(pathStepText(grid, step), /undefined|NaN/, id);
  }
});
