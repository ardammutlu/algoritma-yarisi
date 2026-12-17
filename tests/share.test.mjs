import assert from "node:assert/strict";
import { test } from "node:test";
import { makeArray } from "../site/sorting.js";
import { newSeed, readShare, seededRandom, writeShare } from "../site/share.js";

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

test("yol bulma yarışı bağlantıya yazılır ve geri okunur", () => {
  const state = { ...defaults, mode: "path", paths: ["dijkstra", "astar"], map: "maze", mapSeed: "m4z3" };
  const query = writeShare(state);
  assert.equal(query, "?mod=yol&a=dijkstra&b=astar&harita=labirent&tohum=m4z3");
  assert.deepEqual(readShare(query, defaults, options), state);
  assert.equal(writeShare({ ...state, map: "empty" }), "?mod=yol&a=dijkstra&b=astar&harita=bos");
});

test("bozuk bağlantı varsayılanlara döner", () => {
  assert.deepEqual(readShare("", defaults, options), defaults);
  assert.deepEqual(readShare("?mod=uzay", defaults, options), defaults);
  const s = readShare("?mod=siralama&a=bogo&b=quick&dizi=x&n=7&tohum=<script>", defaults, options);
  assert.deepEqual(s, { ...defaults, mode: "sort" });
});
