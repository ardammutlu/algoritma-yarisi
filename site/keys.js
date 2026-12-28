// Klavye kısayolları. Olayın karşılığını verir: "toggle", "next", "previous" ya da null.

export function shortcut({ key, target, ctrlKey, metaKey, altKey }) {
  if (ctrlKey || metaKey || altKey) return null;
  // Seçim kutusu, kaydırıcı, çizim seçenekleri ve harita ok tuşlarını ve boşluğu kendisi kullanır.
  if (target.closest("input, select, canvas")) return null;
  if (key === "ArrowRight") return "next";
  if (key === "ArrowLeft") return "previous";
  // Odaktaki düğmeye ve açılır başlığa boşlukla basılır; oynatmayı da değiştirirsek iki iş birden olur.
  if (key === " " && !target.closest("button, summary")) return "toggle";
  return null;
}

const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

// Haritadaki imlecin ok tuşuyla geleceği hücre; kenarda yerinde kalır. Ok tuşu değilse null.
export function moveCursor(key, cell, { rows, cols }) {
  if (!Object.hasOwn(ARROWS, key)) return null;
  const [dr, dc] = ARROWS[key];
  const r = Math.floor(cell / cols) + dr, c = cell % cols + dc;
  return r >= 0 && r < rows && c >= 0 && c < cols ? r * cols + c : cell;
}
