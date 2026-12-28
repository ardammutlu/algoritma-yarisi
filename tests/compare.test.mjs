import assert from "node:assert/strict";
import { test } from "node:test";
import { COLUMNS, best, compareAll } from "../site/compare.js";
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
