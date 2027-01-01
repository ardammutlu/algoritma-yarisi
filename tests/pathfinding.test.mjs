import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MUD, PATHS, PriorityQueue, ROAD, WALL, WEIGHT, cellText, emptyGrid, makeMaze, makeTerrain, neighbors, replayPath,
} from "../site/pathfinding.js";
import { seededRandom } from "../site/share.js";

const solve = (id, grid) => {
  const steps = [...PATHS[id].run(grid)];
  for (const step of steps) assert.ok(step.at(-1) < PATHS[id].code.length);
  return replayPath(grid, steps, steps.length);
};

// Karşılaştırma için bağımsız çözüm: Bellman-Ford.
function cheapest(grid) {
  const cost = grid.cells.map(() => Infinity);
  cost[grid.start] = 0;
  for (let changed = true; changed;) {
    changed = false;
    grid.cells.forEach((_, cell) => {
      for (const next of neighbors(grid, cell)) {
        if (cost[cell] + grid.cells[next] < cost[next]) { cost[next] = cost[cell] + grid.cells[next]; changed = true; }
      }
    });
  }
  return cost[grid.goal];
}

test("bulunan yollar geçerli, Dijkstra ve A* en ucuzu bulur", () => {
  for (let k = 0; k < 60; k++) {
    const grid = k % 2 ? makeTerrain(17, 31) : makeMaze(17, 31);
    const best = cheapest(grid);
    for (const id of Object.keys(PATHS)) {
      const { path, cost } = solve(id, grid);
      if (best === Infinity) { assert.equal(path.length, 0); continue; }
      assert.equal(path[0], grid.start);
      assert.equal(path.at(-1), grid.goal);
      for (let i = 1; i < path.length; i++) assert.ok(neighbors(grid, path[i - 1]).includes(path[i]));
      if (id === "weightedAstar") assert.ok(cost >= best && cost <= WEIGHT * best);
      else if (PATHS[id].weighted) assert.equal(cost, best, id);
      else assert.ok(cost >= best);
    }
  }
});

test("BFS en az adımı bulur ama çamuru umursamaz", () => {
  const grid = emptyGrid(5, 7);
  const row = Math.floor(grid.start / 7);
  for (let c = 2; c < 5; c++) grid.cells[row * 7 + c] = MUD;
  const bfs = solve("bfs", grid), dijkstra = solve("dijkstra", grid);
  assert.equal(bfs.path.length, 5);
  assert.ok(dijkstra.path.length > bfs.path.length);
  assert.ok(dijkstra.cost < bfs.cost);
});

test("iki yönlü BFS de en az adımı bulur, boş haritada daha az hücre inceler", () => {
  for (let k = 0; k < 200; k++) {
    const grid = k % 2 ? makeTerrain(17, 31) : makeMaze(17, 31);
    const both = solve("bidirectional", grid).path;
    assert.equal(both.length, solve("bfs", grid).path.length);
    assert.equal(new Set(both).size, both.length); // buluşma hücresi iki kez yazılmaz
  }
  const grid = emptyGrid(17, 31);
  assert.ok(solve("bidirectional", grid).visited.size < solve("bfs", grid).visited.size);
  const next = { ...emptyGrid(5, 7), start: 8, goal: 9 }; // yan yana
  assert.deepEqual(solve("bidirectional", next).path, [8, 9]);
});

test("iki yönlü Dijkstra en ucuz yolu daha az hücre inceleyerek bulur", () => {
  let both = 0, single = 0;
  for (let k = 0; k < 400; k++) {
    const random = seededRandom(`iki${k}`), grid = (k % 2 ? makeTerrain : makeMaze)(17, 31, random);
    grid.cells = grid.cells.map((kind) => (kind === ROAD && random() < 0.3 ? MUD : kind)); // yönler farklı maliyetli olsun
    const { path, cost, visits } = solve("bidirectionalDijkstra", grid), dijkstra = solve("dijkstra", grid);
    assert.equal(path.length > 0, dijkstra.path.length > 0);
    assert.equal(cost, dijkstra.cost);
    assert.equal(new Set(path).size, path.length);
    both += visits;
    single += dijkstra.visits;
  }
  assert.ok(both < single);
  const next = { ...emptyGrid(5, 7), start: 8, goal: 9 }; // yan yana
  assert.deepEqual(solve("bidirectionalDijkstra", next).path, [8, 9]);
});

test("iki yönlü Dijkstra ilk buluşmada durmaz", () => {
  // Kısa yol çamurdan geçer ve aramalar önce orada buluşabilir; ucuz yol çevreden dolaşır.
  const rows = ["B~H", ".#.", "..."], map = rows.join("");
  const grid = { rows: 3, cols: 3, cells: [...map].map((c) => ({ "#": WALL, "~": 7 })[c] ?? ROAD), start: 0, goal: 2 };
  const { path, cost } = solve("bidirectionalDijkstra", grid);
  assert.deepEqual([path, cost], [[0, 3, 6, 7, 8, 5, 2], 6]);
});

test("A* Dijkstra'dan fazla hücre incelemez", () => {
  const grid = emptyGrid(17, 31);
  assert.ok(solve("astar", grid).visited.size < solve("dijkstra", grid).visited.size);
});

test("Bellman-Ford çamurun çevresini yeniden inceler, ötekiler her hücreye bir kez bakar", () => {
  let again = 0;
  for (let k = 0; k < 50; k++) {
    const grid = makeTerrain(17, 31, seededRandom(`arazi${k}`));
    for (const id of Object.keys(PATHS)) {
      const { visits, visited } = solve(id, grid);
      if (id !== "bellmanFord") assert.equal(visits, visited.size, id);
      else if (visits > visited.size) again++;
    }
    assert.ok(solve("bellmanFord", grid).visits >= solve("dijkstra", grid).visits);
  }
  assert.ok(again > 25, String(again));
  const empty = solve("bellmanFord", emptyGrid(17, 31)); // her yer aynıysa yeniden inceleme gerekmez
  assert.deepEqual([empty.visits, empty.visited.size], [17 * 31, 17 * 31]);
});

test("ağırlıklı A* daha az hücre inceler, daha pahalı yol bulabilir ama sınırı aşmaz", () => {
  let visited = 0, astarVisited = 0, worse = 0;
  for (let k = 0; k < 300; k++) {
    const grid = makeTerrain(17, 31, seededRandom(`arazi${k}`));
    const weighted = solve("weightedAstar", grid), astar = solve("astar", grid);
    assert.ok(weighted.cost <= WEIGHT * astar.cost);
    visited += weighted.visited.size;
    astarVisited += astar.visited.size;
    if (weighted.cost > astar.cost) worse++;
  }
  assert.ok(visited < astarVisited);
  assert.ok(worse > 0);
});

test("açgözlü arama az hücre inceler ama en kısa yolu kaçırabilir", () => {
  const rows = [
    "B...#....",
    "..#...#..",
    "..####H..",
    ".........",
  ];
  const map = rows.join("");
  const grid = {
    rows: rows.length, cols: rows[0].length, cells: [...map].map((c) => (c === "#" ? WALL : ROAD)),
    start: map.indexOf("B"), goal: map.indexOf("H"),
  };
  const greedy = solve("greedy", grid), astar = solve("astar", grid);
  assert.equal(astar.path.length - 1, 10);
  assert.equal(greedy.path.length - 1, 12);
  assert.ok(greedy.visited.size < astar.visited.size);
});

test("hedef kapalıysa yol yok", () => {
  const grid = emptyGrid(5, 7);
  for (const n of neighbors(grid, grid.goal)) grid.cells[n] = WALL;
  for (const id of Object.keys(PATHS)) assert.equal(solve(id, grid).path.length, 0);
});

test("labirentte başlangıç ve hedef açık", () => {
  const grid = makeMaze(17, 31);
  assert.equal(grid.cells[grid.start], ROAD);
  assert.equal(grid.cells[grid.goal], ROAD);
  assert.equal(grid.cells[0], WALL);
});

test("öncelik kuyruğu sıralı verir", () => {
  const queue = new PriorityQueue(), values = [5, 3, 9, 1, 3, 7];
  for (const v of values) queue.push(v, [v]);
  assert.deepEqual(values.map(() => queue.pop()), [1, 3, 3, 5, 7, 9]);
});

test("hücre ekran okuyucuya yeri ve türüyle söylenir", () => {
  const grid = { rows: 2, cols: 3, cells: [1, 0, 5, 1, 1, 1], start: 0, goal: 5 };
  assert.deepEqual([0, 1, 2, 3, 5].map((cell) => cellText(grid, cell)), [
    "1. satır, 1. sütun: başlangıç", "1. satır, 2. sütun: duvar", "1. satır, 3. sütun: çamur",
    "2. satır, 1. sütun: yol", "2. satır, 3. sütun: hedef"]);
});
