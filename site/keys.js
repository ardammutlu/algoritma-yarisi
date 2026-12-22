// Klavye kısayolları. Olayın karşılığını verir: "toggle", "next", "previous" ya da null.

export function shortcut({ key, target, ctrlKey, metaKey, altKey }) {
  if (ctrlKey || metaKey || altKey) return null;
  // Seçim kutusu, kaydırıcı ve çizim seçenekleri ok tuşlarını ve boşluğu kendisi kullanır.
  if (target.closest("input, select")) return null;
  if (key === "ArrowRight") return "next";
  if (key === "ArrowLeft") return "previous";
  // Odaktaki düğmeye boşlukla basılır; oynatmayı da değiştirirsek iki iş birden olur.
  if (key === " " && !target.closest("button")) return "toggle";
  return null;
}
