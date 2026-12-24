import { INPUTS, SORTS, makeArray, replaySort, stabilityText } from "./sorting.js";
import { MUD, PATHS, ROAD, WALL, emptyGrid, makeMaze, makeTerrain, replayPath } from "./pathfinding.js";
import { shortcut } from "./keys.js";
import { applyEdits, newSeed, readShare, seededRandom, writeEdits, writeShare } from "./share.js";

const ROWS = 17, COLS = 31;
const $ = (id) => document.getElementById(id);
const num = new Intl.NumberFormat("tr-TR");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

let mode = "sort", position = 0, playing = false, last = 0, carry = 0, colors = {};
// Dizi ve harita tohumdan üretilir; tohum bağlantıya yazılır.
let arraySeed = newSeed(), mapSeed = newSeed(), mapKind = "terrain", array, grid;
const MAPS = { terrain: makeTerrain, maze: makeMaze, empty: (rows, cols) => emptyGrid(rows, cols) };
const chosen = { sort: ["bubble", "quick"], path: ["bfs", "astar"] };
const catalog = () => (mode === "sort" ? SORTS : PATHS);

const lanes = [0, 1].map((index) => {
  const root = $("lane").content.cloneNode(true).firstElementChild;
  $("lanes").append(root);
  const find = (selector) => root.querySelector(selector);
  const lane = {
    index, root, steps: [], select: find(".algorithm"), canvas: find("canvas"),
    result: find(".result"), stats: find(".stats"), code: find(".code"), facts: find(".facts"),
  };
  lane.select.setAttribute("aria-label", `${index + 1}. algoritma`);
  lane.select.addEventListener("change", () => {
    chosen[mode][index] = lane.select.value;
    saveShare();
    setupLane(lane);
    seek(0);
  });
  return lane;
});
const length = () => Math.max(...lanes.map((lane) => lane.steps.length));

function readColors() {
  const style = getComputedStyle(document.documentElement);
  for (const name of ["surface", "ink", "line", "blue", "orange", "aqua", "visited", "wall", "mud"]) {
    colors[name] = style.getPropertyValue(`--${name}`).trim();
  }
}

// ---- Kurulum ----

function setupLane(lane) {
  const algorithm = catalog()[chosen[mode][lane.index]];
  lane.algorithm = algorithm;
  lane.steps = [...algorithm.run(mode === "sort" ? [...array] : grid)];
  lane.code.replaceChildren(...algorithm.code.map((text) => el("li", { textContent: text })));
  lane.facts.textContent = mode === "sort"
    ? `Ortalama ${algorithm.average}, en kötü ${algorithm.worst}, ek bellek ${algorithm.space}. ${stabilityText(algorithm)}`
    : `Bulduğu yol: ${algorithm.optimal.toLocaleLowerCase("tr")}. ` +
      (algorithm.weighted ? "Çamurun maliyetini hesaba katar." : "Çamurun maliyetini görmez.");
}

function setupMode() {
  for (const button of document.querySelectorAll("[data-mode]")) {
    button.setAttribute("aria-pressed", button.dataset.mode === mode);
  }
  $("sort-setup").hidden = mode !== "sort";
  $("path-setup").hidden = mode !== "path";
  $("lanes").classList.toggle("draw", mode === "path");
  for (const lane of lanes) {
    lane.select.replaceChildren(...Object.entries(catalog()).map(([id, a]) => new Option(a.name, id)));
    lane.select.value = chosen[mode][lane.index];
  }
  const items = mode === "sort"
    ? [["blue", "Eleman"], ["orange", "Karşılaştırılan ya da okunan"], ["aqua", "Yazılan"]]
    : [["visited", "İncelenen"], ["aqua", "Sırada bekleyen"], ["orange", "Bulunan yol"], ["wall", "Duvar"], ["mud", "Çamur"]];
  $("legend").replaceChildren(...items.map(([color, text]) => {
    const swatch = el("i");
    swatch.style.background = `var(--${color})`;
    return el("span", {}, swatch, text);
  }));
  if (mode === "path") $("legend").append("B başlangıç, H hedef; ikisini de sürükleyebilirsiniz.");
  reload();
}

function buildArray() {
  array = makeArray($("input-kind").value, +$("input-size").value, seededRandom(arraySeed));
}

const seededGrid = () => MAPS[mapKind](ROWS, COLS, seededRandom(mapSeed));

function buildGrid(edits = "") {
  grid = applyEdits(seededGrid(), edits);
}

function saveShare() {
  history.replaceState(null, "", writeShare({
    mode, sorts: chosen.sort, paths: chosen.path, kind: $("input-kind").value,
    size: +$("input-size").value, arraySeed, map: mapKind, mapSeed, edits: writeEdits(seededGrid(), grid),
  }));
}

function reload() {
  saveShare();
  lanes.forEach(setupLane);
  seek(0);
}

// ---- Çizim ----

function prepare(canvas, height) {
  const width = canvas.clientWidth, ratio = devicePixelRatio || 1;
  canvas.style.height = `${height}px`;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  return [ctx, width];
}

function drawSort(lane, count) {
  const state = replaySort(array, lane.steps, count);
  const height = 220, [ctx, width] = prepare(lane.canvas, height);
  const n = array.length, slot = width / n, gap = slot > 5 ? 2 : 1, max = Math.max(...array);
  const [type, i, x] = state.active ?? [];
  state.array.forEach((value, k) => {
    const hit = type && (k === i || (type !== "set" && k === x));
    ctx.fillStyle = hit ? (type === "compare" || type === "read" ? colors.orange : colors.aqua) : colors.blue;
    const h = (value / max) * (height - 2);
    ctx.beginPath();
    ctx.roundRect(k * slot + gap / 2, height - h, slot - gap, h, [Math.min(3, slot / 4), Math.min(3, slot / 4), 0, 0]);
    ctx.fill();
  });
  lane.canvas.setAttribute("role", "img");
  lane.canvas.setAttribute("aria-label", `${lane.algorithm.name} sıralama, ${n} eleman`);
  return [["Karşılaştırma", state.comparisons], ["Yazma", state.writes], ["Adım", count]];
}

function drawPath(lane, count) {
  const state = replayPath(grid, lane.steps, count);
  const size = lane.canvas.clientWidth / COLS, [ctx] = prepare(lane.canvas, size * ROWS);
  const center = (cell) => [(cell % COLS + 0.5) * size, (Math.floor(cell / COLS) + 0.5) * size];
  ctx.fillStyle = colors.line;
  ctx.fillRect(0, 0, size * COLS, size * ROWS);
  grid.cells.forEach((kind, cell) => {
    const x = (cell % COLS) * size, y = Math.floor(cell / COLS) * size;
    const rect = (color, inset) => {
      ctx.fillStyle = color;
      ctx.fillRect(x + inset, y + inset, size - 2 * inset, size - 2 * inset);
    };
    if (kind === WALL) return rect(colors.wall, 0);
    const base = kind === MUD ? colors.mud : colors.surface;
    rect(base, 0.5);
    // Çamurun üstünde küçük kare çizilir ki zemin de görünsün.
    const inset = kind === MUD ? size * 0.24 : 0.5;
    if (state.visited.has(cell)) rect(colors.visited, inset);
    else if (state.open.has(cell)) rect(colors.aqua, inset);
  });
  if (state.path.length) {
    ctx.strokeStyle = colors.orange;
    ctx.lineWidth = Math.max(3, size * 0.3);
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.beginPath();
    for (const cell of state.path) ctx.lineTo(...center(cell));
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.max(9, size * 0.62)}px system-ui, sans-serif`;
  for (const [cell, letter] of [[grid.start, "B"], [grid.goal, "H"]]) {
    const [x, y] = center(cell);
    ctx.fillStyle = colors.ink;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.56, 0, 7);
    ctx.fill();
    ctx.fillStyle = colors.surface;
    ctx.fillText(letter, x, y + size * 0.04);
  }
  const done = count === lane.steps.length, found = state.path.length > 0;
  lane.canvas.setAttribute("role", "img");
  lane.canvas.setAttribute("aria-label", `${lane.algorithm.name}, ${ROWS} satır ${COLS} sütun harita`);
  return [
    ["İncelenen hücre", state.visited.size],
    ["Yol uzunluğu", done && found ? state.path.length - 1 : "–"],
    ["Yol maliyeti", done && found ? state.cost : "–"],
  ];
}

function drawLane(lane) {
  const total = lane.steps.length, count = Math.min(position, total), done = count === total;
  const stats = mode === "sort" ? drawSort(lane, count) : drawPath(lane, count);
  lane.stats.replaceChildren(...stats.map(([name, value]) =>
    el("div", {}, el("dt", { textContent: name }),
      el("dd", { textContent: typeof value === "number" ? num.format(value) : value }))));
  const line = !done && count > 0 ? lane.steps[count - 1].at(-1) : -1;
  [...lane.code.children].forEach((li, i) => li.classList.toggle("on", i === line));
  let text = "";
  if (done && mode === "path" && lane.steps.at(-1)?.[0] !== "path") text = "Yol yok";
  else if (done) text = `${num.format(total)} adımda bitti`;
  if (lane.result.textContent !== text) lane.result.textContent = text;
}

function draw() {
  lanes.forEach(drawLane);
  const max = length();
  $("position").max = max;
  $("position").value = position;
  $("step").textContent = `${num.format(position)} / ${num.format(max)}`;
  $("play").textContent = playing ? "Duraklat" : position >= max ? "Tekrar" : position ? "Devam et" : "Başlat";
  $("back").disabled = $("restart").disabled = position === 0;
  $("forward").disabled = position >= max;
}

// ---- Oynatma ----

function seek(value) {
  playing = false;
  position = Math.max(0, Math.min(length(), value));
  draw();
}

function tick(now) {
  if (!playing) return;
  carry += Math.min(now - last, 100) / 1000 * $("speed").value;
  last = now;
  const whole = Math.floor(carry);
  if (whole) {
    carry -= whole;
    position = Math.min(length(), position + whole);
    if (position === length()) playing = false;
    draw();
  }
  if (playing) requestAnimationFrame(tick);
}

function toggle() {
  if (playing) { playing = false; return draw(); }
  if (position >= length()) position = 0;
  playing = true;
  carry = 0;
  last = performance.now();
  draw();
  requestAnimationFrame(tick);
}

// ---- Harita düzenleme ----

function editGrid(change) {
  const finished = position > 0 && position >= length();
  change();
  lanes.forEach(setupLane);
  seek(finished ? length() : 0); // bitmişse yeni sonucu hemen göster
}

for (const { canvas } of lanes) {
  let drag = null, previous = null;
  const cellAt = (event) => {
    const box = canvas.getBoundingClientRect();
    const c = Math.floor((event.clientX - box.left) / box.width * COLS);
    const r = Math.floor((event.clientY - box.top) / box.height * ROWS);
    return r >= 0 && r < ROWS && c >= 0 && c < COLS ? r * COLS + c : null;
  };
  // Hızlı sürüklemede atlanan hücreleri de doldurur.
  const between = (a, b) => {
    const [r1, c1, r2, c2] = [Math.floor(a / COLS), a % COLS, Math.floor(b / COLS), b % COLS];
    const n = Math.max(Math.abs(r2 - r1), Math.abs(c2 - c1), 1);
    return Array.from({ length: n + 1 }, (_, i) =>
      Math.round(r1 + (r2 - r1) * i / n) * COLS + Math.round(c1 + (c2 - c1) * i / n));
  };
  const apply = (cell) => {
    if (cell === null || cell === previous) return;
    const trail = between(previous ?? cell, cell);
    previous = cell;
    editGrid(() => {
      if (drag === "start" || drag === "goal") {
        if (cell !== grid.start && cell !== grid.goal) {
          grid[drag] = cell;
          grid.cells[cell] = ROAD;
        }
        return;
      }
      for (const c of trail) if (c !== grid.start && c !== grid.goal) grid.cells[c] = drag;
    });
  };
  canvas.addEventListener("pointerdown", (event) => {
    if (mode !== "path" || event.button) return;
    const cell = cellAt(event);
    if (cell === null) return;
    canvas.setPointerCapture(event.pointerId);
    previous = null;
    drag = cell === grid.start ? "start" : cell === grid.goal ? "goal"
      : +document.querySelector("[name=brush]:checked").value;
    if (typeof drag === "number") apply(cell);
    else previous = cell;
  });
  canvas.addEventListener("pointermove", (event) => { if (drag !== null) apply(cellAt(event)); });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => {
    if (drag !== null) saveShare(); // her hücrede değil, çizim bitince: tarayıcılar sık adres değişimini engeller
    drag = null;
  });
}

// ---- Olaylar ----

const newArray = () => {
  arraySeed = newSeed();
  buildArray();
  reload();
};
const newGrid = (kind) => {
  mapKind = kind;
  mapSeed = newSeed();
  buildGrid();
  reload();
};
$("input-kind").append(...Object.entries(INPUTS).map(([id, name]) => new Option(name, id)));
$("input-kind").addEventListener("change", newArray);
$("input-size").addEventListener("change", newArray);
$("new-array").addEventListener("click", newArray);
$("new-terrain").addEventListener("click", () => newGrid("terrain"));
$("new-maze").addEventListener("click", () => newGrid("maze"));
$("clear-grid").addEventListener("click", () => newGrid("empty"));
$("share").addEventListener("click", async () => {
  const label = $("share").textContent;
  try {
    await navigator.clipboard.writeText(location.href);
    $("share").textContent = "Kopyalandı";
  } catch {
    $("share").textContent = "Adres çubuğundan kopyalayın";
  }
  setTimeout(() => { $("share").textContent = label; }, 2000);
});
for (const form of document.forms) form.addEventListener("submit", (event) => event.preventDefault());
for (const button of document.querySelectorAll("[data-mode]")) {
  button.addEventListener("click", () => { mode = button.dataset.mode; setupMode(); });
}
$("play").addEventListener("click", toggle);
$("restart").addEventListener("click", () => seek(0));
$("back").addEventListener("click", () => seek(position - 1));
$("forward").addEventListener("click", () => seek(position + 1));
$("position").addEventListener("input", () => seek(+$("position").value));
addEventListener("keydown", (event) => {
  const action = shortcut(event);
  if (action === "toggle") toggle();
  else if (action === "next") seek(position + 1);
  else if (action === "previous") seek(position - 1);
  else return;
  event.preventDefault();
});
addEventListener("resize", draw);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { readColors(); draw(); });

const shared = readShare(location.search, {
  mode, sorts: chosen.sort, paths: chosen.path, kind: "random", size: 40, arraySeed, map: mapKind, mapSeed,
}, {
  sorts: Object.keys(SORTS), paths: Object.keys(PATHS), kinds: Object.keys(INPUTS),
  sizes: [...$("input-size").options].map((option) => +option.value),
});
({ mode, arraySeed, mapSeed } = shared);
mapKind = shared.map;
chosen.sort = shared.sorts;
chosen.path = shared.paths;
$("input-kind").value = shared.kind;
$("input-size").value = shared.size;
buildArray();
buildGrid(shared.edits);
readColors();
setupMode();
