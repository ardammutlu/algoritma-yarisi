import assert from "node:assert/strict";
import { test } from "node:test";
import { makeArray } from "../site/sorting.js";
import { MUD, ROAD, WALL, emptyGrid, makeTerrain } from "../site/pathfinding.js";
import { applyEdits, newSeed, readShare, seededRandom, writeEdits, writeShare } from "../site/share.js";

const defaults = {
  mode: "sort", sorts: ["bubble", "quick"], paths: ["bfs", "astar"],
  kind: "random", size: 40, arraySeed: "abc", map: "terrain", mapSeed: "xyz",
};
const options = {
  sorts: ["bubble", "quick", "shell"], paths: ["bfs", "astar", "dijkstra"],
  kinds: ["random", "nearly"], sizes: [10, 20, 40, 80],
};

test("aynı tohum aynı diziyi verir", () => {
  const a = makeArray("random", 40, seededRandom("k3x9"));
  assert.deepEqual(makeArray("random", 40, seededRandom("k3x9")), a);
  assert.notDeepEqual(makeArray("random", 40, seededRandom("k3xa")), a);
  const r = seededRandom("t");
  for (let i = 0; i < 1000; i++) {
    const v = r();
    assert.ok(v >= 0 && v < 1);
  }
});

test("tohum bağlantıya uygun biçimde", () => {
  for (let i = 0; i < 100; i++) assert.match(newSeed(), /^[0-9a-z]{1,6}$/);
});

test("sıralama yarışı bağlantıya yazılır ve geri okunur", () => {
  const state = { ...defaults, sorts: ["shell", "quick"], kind: "nearly", size: 80, arraySeed: "q1w2" };
  const query = writeShare(state);
  assert.equal(query, "?mod=siralama&a=shell&b=quick&dizi=nearly&n=80&tohum=q1w2");
  assert.deepEqual(readShare(query, defaults, options), state);
});

test("elle yazılan dizi bağlantıya yazılır ve geri okunur", () => {
  const query = writeShare({ ...defaults, kind: "custom", values: [5, 30, 0, 5] });
  assert.equal(query, "?mod=siralama&a=bubble&b=quick&dizi=custom&degerler=5-30-0-5");
  assert.deepEqual(readShare(query, defaults, options), { ...defaults, kind: "custom", values: [5, 30, 0, 5] });
  for (const broken of ["", "&degerler=", "&degerler=5", "&degerler=5-x", "&degerler=5-1000"]) {
    assert.deepEqual(readShare(`?mod=siralama&dizi=custom${broken}`, defaults, options), defaults, broken);
  }
});

test("yol bulma yarışı bağlantıya yazılır ve geri okunur", () => {
  const state = { ...defaults, mode: "path", paths: ["dijkstra", "astar"], map: "maze", mapSeed: "m4z3" };
  const query = writeShare(state);
  assert.equal(query, "?mod=yol&a=dijkstra&b=astar&harita=labirent&tohum=m4z3");
  assert.deepEqual(readShare(query, defaults, options), state);
  assert.equal(writeShare({ ...state, map: "empty" }), "?mod=yol&a=dijkstra&b=astar&harita=bos");
});

test("elle çizilen harita bağlantıya yazılır ve geri okunur", () => {
  const base = () => makeTerrain(17, 31, seededRandom("m4z3"));
  const grid = base();
  grid.cells[0] = grid.cells[0] === WALL ? MUD : WALL;
  grid.cells[526] = grid.cells[526] === MUD ? ROAD : MUD;
  [grid.start, grid.goal] = [40, 500];
  grid.cells[40] = grid.cells[500] = ROAD;
  const edits = writeEdits(base(), grid);
  const query = writeShare({ ...defaults, mode: "path", mapSeed: "m4z3", edits });
  const read = readShare(query, defaults, options);
  assert.equal(read.edits, edits);
  assert.deepEqual(applyEdits(base(), read.edits), grid);
});

test("çizilmemiş harita bağlantıyı uzatmaz", () => {
  assert.equal(writeEdits(emptyGrid(17, 31), emptyGrid(17, 31)), "");
  assert.ok(!writeShare({ ...defaults, mode: "path", edits: "" }).includes("cizim"));
});

test("bozuk çizim haritayı bozmaz", () => {
  const grid = emptyGrid(17, 31);
  assert.equal(readShare("?mod=yol&cizim=<script>", defaults, options).edits, undefined);
  for (const text of ["", "0", "000x", "009", "zz0", "05b05h"]) assert.deepEqual(applyEdits(grid, text), grid, text);
  const buried = applyEdits(grid, "050" + "05b"); // başlangıç duvarın içine konamaz
  assert.equal(buried.start, 5);
  assert.equal(buried.cells[5], ROAD);
});

test("yarışın durduğu adım bağlantıya yazılır, baştaysa yazılmaz", () => {
  for (const mode of ["sort", "path"]) {
    const query = writeShare({ ...defaults, mode, step: 120 });
    assert.ok(query.endsWith("&adim=120"), query);
    assert.deepEqual(readShare(query, defaults, options), { ...defaults, mode, step: 120 });
    assert.ok(!writeShare({ ...defaults, mode, step: 0 }).includes("adim"));
  }
  for (const broken of ["0", "-3", "1.5", "abc", "", "1e3", "99999999"]) {
    assert.equal(readShare(`?mod=yol&adim=${broken}`, defaults, options).step, undefined, broken);
  }
});

test("bozuk bağlantı varsayılanlara döner", () => {
  assert.deepEqual(readShare("", defaults, options), defaults);
  assert.deepEqual(readShare("?mod=uzay", defaults, options), defaults);
  const s = readShare("?mod=siralama&a=bogo&b=quick&dizi=x&n=7&tohum=<script>", defaults, options);
  assert.deepEqual(s, { ...defaults, mode: "sort" });
});
