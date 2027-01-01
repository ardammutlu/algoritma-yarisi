// Yol bulma algoritmaları. Izgara: { rows, cols, cells, start, goal }.
// cells[i] hücreye girme maliyetidir; 0 duvar demektir.
// Adımlar:
//   ["open", hücre, satır]    hücre sıraya eklendi
//   ["visit", hücre, satır]   hücre incelendi
//   ["path", hücre, satır]    hücre bulunan yolun parçası

export const WALL = 0, ROAD = 1, MUD = 5;

export function neighbors({ rows, cols, cells }, cell) {
  const r = Math.floor(cell / cols), c = cell % cols, out = [];
  if (r > 0) out.push(cell - cols);
  if (c < cols - 1) out.push(cell + 1);
  if (r < rows - 1) out.push(cell + cols);
  if (c > 0) out.push(cell - 1);
  return out.filter((n) => cells[n] !== WALL);
}

// Hücrenin ekran okuyucuya söylenen hali: "5. satır, 3. sütun: duvar".
export function cellText({ cols, cells, start, goal }, cell) {
  const kind = cell === start ? "başlangıç" : cell === goal ? "hedef"
    : { [WALL]: "duvar", [MUD]: "çamur" }[cells[cell]] ?? "yol";
  return `${Math.floor(cell / cols) + 1}. satır, ${cell % cols + 1}. sütun: ${kind}`;
}

export function manhattan({ cols }, a, b) {
  return Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) + Math.abs(a % cols - b % cols);
}

// Küçükten büyüğe öncelik kuyruğu; anahtarlar sırayla karşılaştırılan dizilerdir.
export class PriorityQueue {
  #items = [];
  get size() { return this.#items.length; }
  get first() { return this.#items[0]; } // { value, key }; kuyruk boşsa undefined
  #less(i, j) {
    const a = this.#items[i].key, b = this.#items[j].key;
    for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] < b[k];
    return false;
  }
  #swap(i, j) { [this.#items[i], this.#items[j]] = [this.#items[j], this.#items[i]]; }
  push(value, key) {
    let i = this.#items.push({ value, key }) - 1;
    while (i > 0 && this.#less(i, (i - 1) >> 1)) { this.#swap(i, (i - 1) >> 1); i = (i - 1) >> 1; }
  }
  pop() {
    this.#swap(0, this.#items.length - 1);
    const { value } = this.#items.pop();
    for (let i = 0; ;) {
      let m = i;
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < this.#items.length && this.#less(c, m)) m = c;
      if (m === i) return value;
      this.#swap(i, m);
      i = m;
    }
  }
}

function* tracePath(from, { start, goal }, line) {
  const path = [goal];
  while (path.at(-1) !== start) path.push(from.get(path.at(-1)));
  for (const cell of path.reverse()) yield ["path", cell, line];
}

function* bfs(grid) {
  const from = new Map([[grid.start, null]]), queue = [grid.start];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    yield ["visit", cell, 2];
    if (cell === grid.goal) return yield* tracePath(from, grid, 3);
    for (const next of neighbors(grid, cell)) {
      if (from.has(next)) continue;
      from.set(next, cell);
      queue.push(next);
      yield ["open", next, 4];
    }
  }
}

// Başlangıçtan ve hedeften aynı anda yayılır, sırayla birer katman ilerler.
// Her tur bir katmanın tamamını kapsadığı için ilk buluşma en az adımlı yolu verir.
function* bidirectional(grid) {
  const sides = [grid.start, grid.goal].map((cell) => ({ from: new Map([[cell, null]]), layer: [cell] }));
  for (let turn = 0; sides[0].layer.length && sides[1].layer.length; turn = 1 - turn) {
    const side = sides[turn], other = sides[1 - turn], layer = side.layer;
    side.layer = [];
    for (const cell of layer) {
      yield ["visit", cell, 2];
      for (const next of neighbors(grid, cell)) {
        if (other.from.has(next)) {
          const path = [];
          const [left, right] = turn ? [next, cell] : [cell, next];
          for (let c = left; c !== null; c = sides[0].from.get(c)) path.unshift(c);
          for (let c = right; c !== null; c = sides[1].from.get(c)) path.push(c);
          for (const c of path) yield ["path", c, 3];
          return;
        }
        if (side.from.has(next)) continue;
        side.from.set(next, cell);
        side.layer.push(next);
        yield ["open", next, 4];
      }
    }
  }
}

function* dfs(grid) {
  const from = new Map(), visited = new Set(), stack = [[grid.start, null]];
  while (stack.length) {
    const [cell, parent] = stack.pop();
    if (visited.has(cell)) continue;
    visited.add(cell);
    from.set(cell, parent);
    yield ["visit", cell, 2];
    if (cell === grid.goal) return yield* tracePath(from, grid, 3);
    for (const next of neighbors(grid, cell).reverse()) {
      if (visited.has(next)) continue;
      stack.push([next, cell]);
      yield ["open", next, 4];
    }
  }
}

// Dijkstra ile A* arasındaki tek fark sezgisel tahmindir.
const bestFirst = (heuristic) => function* (grid) {
  const from = new Map([[grid.start, null]]), cost = new Map([[grid.start, 0]]);
  const done = new Set(), queue = new PriorityQueue();
  let order = 0;
  queue.push(grid.start, [0, 0, order++]);
  while (queue.size) {
    const cell = queue.pop();
    if (done.has(cell)) continue;
    done.add(cell);
    yield ["visit", cell, 2];
    if (cell === grid.goal) return yield* tracePath(from, grid, 3);
    for (const next of neighbors(grid, cell)) {
      const total = cost.get(cell) + grid.cells[next];
      if (total >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, total);
      from.set(next, cell);
      const h = heuristic(grid, next, grid.goal);
      queue.push(next, [total + h, h, order++]);
      yield ["open", next, 5];
    }
  }
};

// İki uçtan birden yayılan Dijkstra. İlk buluşma en ucuz yol olmayabilir: iki kuyruğun başındaki
// maliyetlerin toplamı, bilinen en ucuz yola varınca durulur; daha ucuzu artık çıkamaz.
function* bidirectionalDijkstra(grid) {
  const sides = [grid.start, grid.goal].map((cell) => {
    const queue = new PriorityQueue();
    queue.push(cell, [0, 0]);
    return { from: new Map([[cell, null]]), cost: new Map([[cell, 0]]), queue };
  });
  const done = new Set();
  let best = Infinity, meeting = null, order = 1;
  for (;;) {
    for (const { queue } of sides) while (queue.size && done.has(queue.first.value)) queue.pop();
    if (!sides[0].queue.size || !sides[1].queue.size) break;
    const [a, b] = sides.map(({ queue }) => queue.first.key[0]);
    if (a + b >= best) break;
    const turn = a <= b ? 0 : 1, { from, cost, queue } = sides[turn], other = sides[1 - turn];
    const cell = queue.pop();
    done.add(cell); // öbür aramanın incelediği hücreye bir daha bakılmaz: oradan geçen en ucuz yol zaten biliniyor
    yield ["visit", cell, 2];
    for (const next of neighbors(grid, cell)) {
      // Maliyet hücreye girerken ödenir; hedeften geriye gelirken girilen hücre `cell`dir.
      const total = cost.get(cell) + grid.cells[turn ? cell : next];
      if (total >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, total);
      from.set(next, cell);
      const whole = total + (other.cost.get(next) ?? Infinity);
      if (whole < best) { best = whole; meeting = next; }
      if (done.has(next)) continue;
      queue.push(next, [total, order++]);
      yield ["open", next, whole < Infinity ? 4 : 3];
    }
  }
  if (meeting === null) return;
  const path = [];
  for (let c = meeting; c !== null; c = sides[0].from.get(c)) path.unshift(c);
  for (let c = sides[1].from.get(meeting); c !== null; c = sides[1].from.get(c)) path.push(c);
  for (const c of path) yield ["path", c, 5];
}

// Öncelik kuyruğu yerine düz kuyruk kullanır. Bir hücreye sonradan daha ucuz bir yol bulunursa
// hücre yeniden incelenir; bu yüzden hedefe varınca değil, kuyruk boşalınca biter.
function* bellmanFord(grid) {
  const from = new Map([[grid.start, null]]), cost = new Map([[grid.start, 0]]);
  const queue = [grid.start], waiting = new Set(queue);
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    waiting.delete(cell);
    yield ["visit", cell, 2];
    for (const next of neighbors(grid, cell)) {
      const total = cost.get(cell) + grid.cells[next];
      if (total >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, total);
      from.set(next, cell);
      if (waiting.has(next)) continue;
      waiting.add(next);
      queue.push(next);
      yield ["open", next, 4];
    }
  }
  if (from.has(grid.goal)) yield* tracePath(from, grid, 5);
}

// Ağırlıklı A*: tahmini WEIGHT katı sayar, hedefe daha doğrudan gider. Bulduğu yol
// en ucuz olmayabilir ama maliyeti hiçbir zaman en ucuzun WEIGHT katını aşmaz.
export const WEIGHT = 2;
const weightedManhattan = (grid, a, b) => WEIGHT * manhattan(grid, a, b);

// Yalnızca hedefe uzaklığa bakar; o ana kadarki maliyeti hiç hesaba katmaz.
function* greedy(grid) {
  const from = new Map([[grid.start, null]]), queue = new PriorityQueue();
  let order = 0;
  queue.push(grid.start, [0, order++]);
  while (queue.size) {
    const cell = queue.pop();
    yield ["visit", cell, 2];
    if (cell === grid.goal) return yield* tracePath(from, grid, 3);
    for (const next of neighbors(grid, cell)) {
      if (from.has(next)) continue;
      from.set(next, cell);
      queue.push(next, [manhattan(grid, next, grid.goal), order++]);
      yield ["open", next, 4];
    }
  }
}

const END = ["    hedefse yolu geri izle ve bitir"];
export const PATHS = {
  bfs: {
    name: "BFS", run: bfs, weighted: false, optimal: "En az adım",
    code: [
      "kuyruğa başlangıcı koy",
      "kuyruk boşalana kadar:",
      "    hücre = kuyruğun başındaki",
      ...END,
      "    görülmemiş komşuları kuyruğun sonuna ekle",
    ],
  },
  bidirectional: {
    name: "İki yönlü BFS", run: bidirectional, weighted: false, optimal: "En az adım",
    code: [
      "başlangıca ve hedefe birer kuyruk kur",
      "ikisi de doluyken sırayla birer katman ilerlet:",
      "    hücre = sıradaki kuyruğun başındaki",
      "    komşusunu öbür arama gördüyse yolları birleştir ve bitir",
      "    görülmemiş komşuları kendi kuyruğunun sonuna ekle",
    ],
  },
  dfs: {
    name: "DFS", run: dfs, weighted: false, optimal: "Garanti yok",
    code: [
      "yığına başlangıcı koy",
      "yığın boşalana kadar:",
      "    hücre = yığının tepesindeki",
      ...END,
      "    görülmemiş komşuları yığının tepesine ekle",
    ],
  },
  greedy: {
    name: "Açgözlü (en iyi önce)", run: greedy, weighted: false, optimal: "Garanti yok",
    code: [
      "öncelik kuyruğuna başlangıcı koy",
      "kuyruk boşalana kadar:",
      "    hücre = hedefe uzaklığı en düşük olan",
      ...END,
      "    görülmemiş komşuları uzaklıklarıyla kuyruğa ekle",
    ],
  },
  dijkstra: {
    name: "Dijkstra", run: bestFirst(() => 0), weighted: true, optimal: "En düşük maliyet",
    code: [
      "öncelik kuyruğuna başlangıcı 0 maliyetle koy",
      "kuyruk boşalana kadar:",
      "    hücre = maliyeti en düşük olan",
      ...END,
      "    her komşu için yeni maliyeti hesapla",
      "    daha ucuzsa maliyetiyle kuyruğa ekle",
    ],
  },
  bidirectionalDijkstra: {
    name: "İki yönlü Dijkstra", run: bidirectionalDijkstra, weighted: true, optimal: "En düşük maliyet",
    code: [
      "başlangıca ve hedefe birer öncelik kuyruğu kur",
      "kuyrukların en düşük maliyetleri toplamı, bilinen en ucuz yoldan azken:",
      "    hücre = iki kuyruğun başındakilerden ucuz olanı",
      "    daha ucuza varılan komşuları maliyetleriyle kuyruğa ekle",
      "    komşuya öbür arama da vardıysa toplam maliyeti en ucuz yolla karşılaştır",
      "en ucuz yolun iki yarısını birleştir",
    ],
  },
  bellmanFord: {
    name: "Bellman-Ford (kuyruklu)", run: bellmanFord, weighted: true, optimal: "En düşük maliyet",
    code: [
      "kuyruğa başlangıcı 0 maliyetle koy",
      "kuyruk boşalana kadar:",
      "    hücre = kuyruğun başındaki",
      "    her komşu için yeni maliyeti hesapla",
      "    daha ucuzsa maliyetini yaz, kuyrukta değilse sonuna ekle",
      "hedefe ulaşıldıysa yolu geri izle",
    ],
  },
  astar: {
    name: "A*", run: bestFirst(manhattan), weighted: true, optimal: "En düşük maliyet",
    code: [
      "öncelik kuyruğuna başlangıcı koy",
      "kuyruk boşalana kadar:",
      "    hücre = maliyet + hedefe uzaklığı en düşük olan",
      ...END,
      "    her komşu için yeni maliyeti hesapla",
      "    daha ucuzsa maliyet + uzaklıkla kuyruğa ekle",
    ],
  },
  weightedAstar: {
    name: "Ağırlıklı A*", run: bestFirst(weightedManhattan), weighted: true,
    optimal: `En ucuzun en çok ${WEIGHT} katı`,
    code: [
      "öncelik kuyruğuna başlangıcı koy",
      "kuyruk boşalana kadar:",
      `    hücre = maliyet + ${WEIGHT} · hedefe uzaklığı en düşük olan`,
      ...END,
      "    her komşu için yeni maliyeti hesapla",
      `    daha ucuzsa maliyet + ${WEIGHT} · uzaklıkla kuyruğa ekle`,
    ],
  },
};

export function emptyGrid(rows, cols) {
  const middle = Math.floor(rows / 2) * cols;
  return {
    rows, cols, cells: new Array(rows * cols).fill(ROAD),
    start: middle + 1 + cols * (Math.floor(rows / 2) % 2 ? 0 : 1),
    goal: middle + cols - 2 + cols * (Math.floor(rows / 2) % 2 ? 0 : 1),
  };
}

// Geri izlemeli labirent; satır ve sütun sayısı tek olmalı. Bazı duvarlar
// açılır ki birden çok yol olsun ve algoritmalar farklı sonuç verebilsin.
export function makeMaze(rows, cols, random = Math.random) {
  const grid = emptyGrid(rows, cols);
  grid.cells.fill(WALL);
  const stack = [cols + 1];
  grid.cells[cols + 1] = ROAD;
  while (stack.length) {
    const cell = stack.at(-1), r = Math.floor(cell / cols), c = cell % cols;
    const options = [[-2, 0], [2, 0], [0, -2], [0, 2]].filter(([dr, dc]) =>
      r + dr > 0 && r + dr < rows - 1 && c + dc > 0 && c + dc < cols - 1 &&
      grid.cells[(r + dr) * cols + c + dc] === WALL);
    if (!options.length) { stack.pop(); continue; }
    const [dr, dc] = options[Math.floor(random() * options.length)];
    grid.cells[(r + dr / 2) * cols + c + dc / 2] = ROAD;
    grid.cells[(r + dr) * cols + c + dc] = ROAD;
    stack.push((r + dr) * cols + c + dc);
  }
  for (let i = 0; i < grid.cells.length; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const inner = r > 0 && r < rows - 1 && c > 0 && c < cols - 1;
    if (inner && grid.cells[i] === WALL && (r + c) % 2 === 1 && random() < 0.08) grid.cells[i] = ROAD;
  }
  return grid;
}

// Dağınık duvarlar ve çamur gölcükleri.
export function makeTerrain(rows, cols, random = Math.random) {
  const grid = emptyGrid(rows, cols);
  for (let k = 0; k < 7; k++) {
    const r0 = random() * rows, c0 = random() * cols, size = 1.5 + random() * 2;
    grid.cells.forEach((_, i) => {
      if (Math.hypot(Math.floor(i / cols) - r0, i % cols - c0) < size) grid.cells[i] = MUD;
    });
  }
  grid.cells.forEach((_, i) => { if (random() < 0.16) grid.cells[i] = WALL; });
  grid.cells[grid.start] = grid.cells[grid.goal] = ROAD;
  return grid;
}

export function replayPath(grid, steps, count) {
  // visits: kaç kez hücre incelendi. Bellman-Ford aynı hücreyi birkaç kez inceleyebilir.
  const state = { open: new Set(), visited: new Set(), visits: 0, path: [], cost: 0 };
  for (let k = 0; k < count; k++) {
    const [type, cell] = steps[k];
    if (type === "open") state.open.add(cell);
    else if (type === "visit") { state.open.delete(cell); state.visited.add(cell); state.visits++; }
    else {
      if (state.path.length) state.cost += grid.cells[cell];
      state.path.push(cell);
    }
  }
  return state;
}
