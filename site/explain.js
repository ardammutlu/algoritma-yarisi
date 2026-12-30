// Yarış durduğunda ekrandaki adımı cümleyle anlatır. DOM'a dokunmaz.

import { cellText } from "./pathfinding.js";

// `array`, adım uygulandıktan sonraki dizidir. Sıralar kullanıcıya 1'den başlayarak yazılır.
export function sortStepText(array, [type, i, x]) {
  if (type === "set") return `${i + 1}. sıraya ${x} yazıldı.`;
  if (type === "read") return `${i + 1}. sıradaki ${array[i]} okundu.`;
  if (type === "swap") return `${i + 1}. ve ${x + 1}. sıradakiler yer değiştirdi: şimdi ${array[i]} ve ${array[x]}.`;
  const a = array[i], b = array[x];
  return `${i + 1}. sıradaki ${a}, ${x + 1}. sıradaki ${b} ile karşılaştırıldı: ` +
    (a === b ? "eşitler." : `${a > b ? "ilki" : "ikincisi"} büyük.`);
}

const PATH_TEXT = {
  open: "sırada bekleyenlere eklendi",
  visit: "incelendi",
  path: "bulunan yola eklendi",
};
export function pathStepText(grid, [type, cell]) {
  return `${cellText(grid, cell)}; ${PATH_TEXT[type]}.`;
}
