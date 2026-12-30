// Bütün algoritmaları aynı girdide çalıştırıp sayılarını karşılaştırır. DOM'a dokunmaz.

import { replayPath } from "./pathfinding.js";
import { makeArray, replaySort } from "./sorting.js";

// Tablodaki sütunlar: [satırdaki alan, başlık]
export const COLUMNS = {
  sort: [["comparisons", "Karşılaştırma"], ["writes", "Yazma"], ["steps", "Adım"]],
  path: [["visited", "İncelenen hücre"], ["length", "Yol uzunluğu"], ["cost", "Yol maliyeti"]],
};

// Her algoritma için bir satır; en az adım atan (yol bulmada en az hücre inceleyen) başta.
// Yol yoksa uzunluk ve maliyet null olur.
export function compareAll(catalog, mode, input) {
  const rows = Object.entries(catalog).map(([id, { name, run }]) => {
    if (mode === "sort") {
      const steps = [...run([...input])];
      const { comparisons, writes } = replaySort(input, steps, steps.length);
      return { id, name, comparisons, writes, steps: steps.length };
    }
    const steps = [...run(input)], { visited, path, cost } = replayPath(input, steps, steps.length);
    return { id, name, visited: visited.size, length: path.length ? path.length - 1 : null, cost: path.length ? cost : null };
  });
  const key = mode === "sort" ? "steps" : "visited";
  return rows.sort((a, b) => a[key] - b[key]);
}

// Sütundaki en küçük değer; tabloda kalın yazılır. Hiç değer yoksa null.
export function best(rows, field) {
  const values = rows.map((row) => row[field]).filter((v) => v !== null);
  return values.length ? Math.min(...values) : null;
}

// Dizi iki katına çıkınca adım sayısı kaç katına çıkıyor? O(n)'de yaklaşık 2, O(n log n)'de
// 2'den biraz fazla, O(n²)'de 4. Tek bir şanslı dizi yanıltmasın diye birkaç dizinin ortalaması alınır.
// 80'de durulur: 100'ü geçen sayılar üç haneli olur, basamak sıralamasının artışını şişirirdi.
export const GROWTH_SIZES = [10, 20, 40, 80];
export function growth(catalog, kind, randoms) {
  const rows = Object.entries(catalog).map(([id, { name, run }]) => {
    const steps = GROWTH_SIZES.map((n) => {
      let total = 0;
      for (const random of randoms) for (const _ of run(makeArray(kind, n, random(n)))) total++;
      return Math.round(total / randoms.length);
    });
    return { id, name, steps, ratio: steps.at(-1) / steps.at(-2) };
  });
  return rows.sort((a, b) => a.steps.at(-1) - b.steps.at(-1));
}
