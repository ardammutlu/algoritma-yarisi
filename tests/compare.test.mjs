import assert from "node:assert/strict";
import { test } from "node:test";
import { COLUMNS, GROWTH_SIZES, best, compareAll, growth } from "../site/compare.js";
import { PATHS, WALL, emptyGrid, makeTerrain, neighbors } from "../site/pathfinding.js";
import { seededRandom } from "../site/share.js";
import { SORTS, makeArray } from "../site/sorting.js";

test("sıralamalar aynı dizide karşılaştırılır, en az adım atan başta gelir", () => {
  const input = makeArray("sorted", 20), rows = compareAll(SORTS, "sort", input);
  assert.deepEqual(input, makeArray("sorted", 20)); // girdi değişmez
  assert.deepEqual(rows.map((r) => r.id).sort(), Object.keys(SORTS).sort());
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].steps <= rows[i].steps);
  const row = (id) => rows.find((r) => r.id === id);
  assert.deepEqual(row("bubble"), { id: "bubble", name: "Kabarcık", comparisons: 19, writes: 0, steps: 19 });
  assert.equal(row("quick").comparisons, 190);
  assert.equal(best(rows, "comparisons"), 0); // sayarak ve basamak
  for (const [field] of COLUMNS.sort) assert.ok(rows.every((r) => Number.isInteger(r[field])), field);
});

test("yol bulmada en ucuz yolu Dijkstra ve A* bulur", () => {
  const rows = compareAll(PATHS, "path", makeTerrain(17, 31, seededRandom("k3x9")));
  const row = (id) => rows.find((r) => r.id === id);
  assert.notEqual(best(rows, "cost"), null);
  assert.equal(row("dijkstra").cost, best(rows, "cost"));
  assert.equal(row("astar").cost, best(rows, "cost"));
  assert.equal(row("bfs").length, best(rows, "length"));
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].visited <= rows[i].visited);
});

test("yol yoksa uzunluk ve maliyet boş kalır", () => {
  const grid = emptyGrid(5, 7);
  for (const n of neighbors(grid, grid.goal)) grid.cells[n] = WALL;
  const rows = compareAll(PATHS, "path", grid);
  assert.ok(rows.every((r) => r.length === null && r.cost === null && r.visited > 0));
  assert.equal(best(rows, "cost"), null);
});

test("dizi iki katına çıkınca adımlar karmaşıklığa uygun artar", () => {
  const randoms = Array.from({ length: 10 }, (_, k) => (n) => seededRandom(`t-${n}-${k}`));
  const table = (kind) => Object.fromEntries(growth(SORTS, kind, randoms).map((r) => [r.id, r]));
  const near = (row, expected, tolerance) =>
    assert.ok(Math.abs(row.ratio - expected) < tolerance, `${row.id}: ${row.ratio}`);
  const random = table("random");
  for (const id of ["bubble", "selection", "insertion"]) near(random[id], 4, 0.4); // O(n²)
  for (const id of ["merge", "heap", "quickMedian"]) near(random[id], 2.3, 0.3);  // O(n log n)
  near(random.counting, 2, 0.1);
  near(random.radix, 2, 0.1);
  near(table("sorted").insertion, 2, 0.1); // sıralı dizide tek geçiş
  near(table("sorted").quick, 4, 0.1);     // en kötü durum
  assert.equal(table("sorted").insertion.steps.length, GROWTH_SIZES.length);
  const rows = growth(SORTS, "random", randoms);
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].steps.at(-1) <= rows[i].steps.at(-1));
});
