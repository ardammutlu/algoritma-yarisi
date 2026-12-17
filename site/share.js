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
    q.set("n", s.size);
    q.set("tohum", s.arraySeed);
  } else {
    q.set("harita", invert(MAPS)[s.map]);
    if (s.map !== "empty") q.set("tohum", s.mapSeed);
  }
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
  const seed = q.get("tohum");
  const validSeed = seed && /^[0-9a-z]{1,12}$/.test(seed);
  if (mode === "sort") {
    if (options.kinds.includes(q.get("dizi"))) s.kind = q.get("dizi");
    if (options.sizes.includes(Number(q.get("n")))) s.size = Number(q.get("n"));
    if (validSeed) s.arraySeed = seed;
  } else {
    const map = MAPS[q.get("harita")];
    if (map) s.map = map;
    if (validSeed) s.mapSeed = seed;
  }
  return s;
}
