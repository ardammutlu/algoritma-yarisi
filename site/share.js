import { parseValues } from "./sorting.js";

// Yarışın ayarları adres çubuğunda tutulur; aynı bağlantıyı açan aynı diziyi ve haritayı görür.
// Rastgele diziler ve haritalar bir tohumdan üretildiği için bağlantıya tohum yazmak yeterli.

// Küçük ve hızlı tohumlu rastgele sayı üreteci (mulberry32).
export function seededRandom(seed) {
  let h = 1779033703;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 3432918353);
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newSeed = (random = Math.random) => Math.floor(random() * 36 ** 6).toString(36);

// Elle çizilen değişiklikler, tohumdan üretilen haritadan farkı olarak yazılır: her
// değişiklik üç karakterdir, iki karakter hücre (36 tabanında) ve bir karakter tür.
// Tür, hücrenin yeni değeri (0 duvar, 1 yol, 5 çamur), "b" başlangıç ya da "h" hedeftir.
const EDITS = /^(?:[0-9a-z]{2}[015bh])+$/;
const cellCode = (cell) => cell.toString(36).padStart(2, "0");

export function writeEdits(base, grid) {
  let text = "";
  grid.cells.forEach((kind, cell) => { if (kind !== base.cells[cell]) text += cellCode(cell) + kind; });
  if (grid.start !== base.start) text += `${cellCode(grid.start)}b`;
  if (grid.goal !== base.goal) text += `${cellCode(grid.goal)}h`;
  return text;
}

// Haritanın değiştirilmiş kopyasını verir; metin bu haritaya uymuyorsa haritayı olduğu gibi bırakır.
export function applyEdits(base, text) {
  if (!text || !EDITS.test(text)) return base;
  const grid = { ...base, cells: [...base.cells] };
  for (const [edit] of text.matchAll(/.{3}/g)) {
    const cell = parseInt(edit.slice(0, 2), 36), kind = edit[2];
    if (cell >= grid.cells.length) return base;
    if (kind === "b") grid.start = cell;
    else if (kind === "h") grid.goal = cell;
    else grid.cells[cell] = +kind;
  }
  if (grid.start === grid.goal) return base;
  for (const end of [grid.start, grid.goal]) if (!grid.cells[end]) grid.cells[end] = 1; // duvarın içinde kalmasın
  return grid;
}

const MODES = { siralama: "sort", yol: "path" };
const MAPS = { arazi: "terrain", labirent: "maze", bos: "empty" };
const invert = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));

export function writeShare(s) {
  const q = new URLSearchParams({ mod: invert(MODES)[s.mode] });
  const [a, b] = s.mode === "sort" ? s.sorts : s.paths;
  q.set("a", a);
  q.set("b", b);
  if (s.mode === "sort") {
    q.set("dizi", s.kind);
    if (s.kind === "custom") q.set("degerler", s.values.join("-")); // virgül adreste %2C olurdu
    else {
      q.set("n", s.size);
      q.set("tohum", s.arraySeed);
    }
  } else {
    q.set("harita", invert(MAPS)[s.map]);
    if (s.map !== "empty") q.set("tohum", s.mapSeed);
    if (s.edits) q.set("cizim", s.edits);
  }
  if (s.step) q.set("adim", s.step); // yarışın durduğu an; baştaysa yazılmaz
  return `?${q}`;
}

// options: geçerli değerler. Eksik ya da tanınmayan her değer `defaults`taki haliyle kalır.
export function readShare(search, defaults, options) {
  const q = new URLSearchParams(search), s = structuredClone(defaults);
  const mode = MODES[q.get("mod")];
  if (!mode) return s;
  s.mode = mode;
  const list = mode === "sort" ? options.sorts : options.paths;
  const pair = [q.get("a"), q.get("b")];
  if (pair.every((id) => list.includes(id))) s[mode === "sort" ? "sorts" : "paths"] = pair;
  if (/^[1-9]\d{0,5}$/.test(q.get("adim") ?? "")) s.step = Number(q.get("adim"));
  const seed = q.get("tohum");
  const validSeed = seed && /^[0-9a-z]{1,12}$/.test(seed);
  if (mode === "sort") {
    if (options.kinds.includes(q.get("dizi"))) s.kind = q.get("dizi");
    if (q.get("dizi") === "custom") {
      const { values } = parseValues((q.get("degerler") ?? "").replaceAll("-", " "));
      if (values) Object.assign(s, { kind: "custom", values });
    }
    if (options.sizes.includes(Number(q.get("n")))) s.size = Number(q.get("n"));
    if (validSeed) s.arraySeed = seed;
  } else {
    const map = MAPS[q.get("harita")];
    if (map) s.map = map;
    if (validSeed) s.mapSeed = seed;
    if (EDITS.test(q.get("cizim") ?? "")) s.edits = q.get("cizim");
  }
  return s;
}
