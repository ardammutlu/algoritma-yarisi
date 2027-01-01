// Sıralama algoritmaları. Her biri diziyi yerinde sıralayan bir üreteçtir ve
// attığı her adımı bildirir:
//   ["compare", i, j, satır]   i ve j konumları karşılaştırıldı
//   ["swap", i, j, satır]      i ve j konumları yer değiştirdi
//   ["set", i, değer, satır]   i konumuna değer yazıldı
//   ["read", i, i, satır]      i konumu yalnızca okundu (karşılaştırma sayılmaz)
// "satır", ekranda vurgulanan sözde kod satırının sırasıdır.

function* swap(a, i, j, line) {
  [a[i], a[j]] = [a[j], a[i]];
  yield ["swap", i, j, line];
}

function* bubble(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      yield ["compare", i, i + 1, 2];
      if (a[i] > a[i + 1]) {
        yield* swap(a, i, i + 1, 3);
        swapped = true;
      }
    }
    if (!swapped) return;
  }
}

function* selection(a) {
  for (let i = 0; i < a.length - 1; i++) {
    let min = i;
    for (let j = i + 1; j < a.length; j++) {
      yield ["compare", min, j, 3];
      if (a[j] < a[min]) min = j;
    }
    if (min !== i) yield* swap(a, i, min, 4);
  }
}

function* insertion(a) {
  for (let i = 1; i < a.length; i++) {
    for (let j = i; j > 0; j--) {
      yield ["compare", j - 1, j, 2];
      if (a[j - 1] <= a[j]) break;
      yield* swap(a, j - 1, j, 3);
    }
  }
}

// Eklemelinin, yeri ikili aramayla bulan hali. Karşılaştırma n·log n'e iner ama
// elemanlar yine birer birer kaydırıldığı için yazma sayısı n² kalır.
function* binaryInsertion(a) {
  yield* insertBySearch(a, 0, 1, a.length, 3, 5);
}

// a[first..from) sıralıyken a[from..end) elemanlarını ikili aramayla araya sokar.
function* insertBySearch(a, first, from, end, compareLine, swapLine) {
  for (let i = from; i < end; i++) {
    let lo = first, hi = i;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      yield ["compare", mid, i, compareLine];
      if (a[mid] <= a[i]) lo = mid + 1; // eşitlerin sağına girer, sıraları bozulmaz
      else hi = mid;
    }
    for (let j = i; j > lo; j--) yield* swap(a, j - 1, j, swapLine);
  }
}

function* merge(a, lo = 0, hi = a.length) {
  if (hi - lo < 2) return;
  const mid = (lo + hi) >> 1;
  yield* merge(a, lo, mid);
  yield* merge(a, mid, hi);
  yield* mergeHalves(a, lo, mid, hi);
}

// Her biri sıralı [lo, mid) ve [mid, hi) parçalarını birleştirir (sözde kodun 4. ve 5. satırı).
function* mergeHalves(a, lo, mid, hi) {
  const merged = [];
  let i = lo, j = mid;
  while (i < mid && j < hi) {
    yield ["compare", i, j, 4];
    merged.push(a[i] <= a[j] ? a[i++] : a[j++]);
  }
  while (i < mid) merged.push(a[i++]);
  while (j < hi) merged.push(a[j++]);
  for (let k = 0; k < merged.length; k++) {
    a[lo + k] = merged[k];
    yield ["set", lo + k, merged[k], 5];
  }
}

// lo'dan başlayan sıralı parçayı bulur, bittiği yeri döndürür. Kesin azalan parça ters
// çevrilir; eşit değer içermediği için kararlılık bozulmaz.
function* findRun(a, lo, compareLine, reverseLine) {
  let hi = lo + 1;
  if (hi === a.length) return hi;
  yield ["compare", lo, hi, compareLine];
  const falling = a[lo] > a[hi++];
  while (hi < a.length) {
    yield ["compare", hi - 1, hi, compareLine];
    if (a[hi - 1] > a[hi] !== falling) break;
    hi++;
  }
  if (falling) for (let i = lo, j = hi - 1; i < j; i++, j--) yield* swap(a, i, j, reverseLine);
  return hi;
}

// Birleştirmelinin, dizide zaten var olan sıralı parçalardan başlayan hali (Timsort'un temel fikri).
function* naturalMerge(a) {
  const starts = [];
  for (let lo = 0; lo < a.length;) {
    starts.push(lo);
    lo = yield* findRun(a, lo, 1, 2);
  }
  while (starts.length > 1) {
    for (let k = 0; k + 1 < starts.length; k++) { // her turda ikişer ikişer; birleşenin sınırı silinir
      yield* mergeHalves(a, starts[k], starts[k + 1], starts[k + 2] ?? a.length);
      starts.splice(k + 1, 1);
    }
  }
}

// Python'un sıralaması. Hazır sıralı parçaları bulur, kısa olanları ikili eklemeyle en az
// `minRun` elemana tamamlar, boyları birbirine yakın kalacak biçimde birleştirir. Asıl Timsort
// 64'ten kısa diziyi hiç bölmez ve uzun farklarda atlayarak birleştirir ("galloping"); buradaki
// diziler küçük olduğu için sınır 8'e indirildi, atlama yapılmadı.
const RUN_LIMIT = 8;
function* tim(a) {
  let minRun = a.length, odd = 0;
  while (minRun >= RUN_LIMIT) { odd |= minRun & 1; minRun >>= 1; }
  minRun += odd; // n / minRun ikinin kuvvetine yakın çıkar, birleştirmeler dengeli olur
  const starts = [];
  let end = 0;
  const size = (k) => (starts[k + 1] ?? end) - starts[k];
  function* mergeAt(k) {
    yield* mergeHalves(a, starts[k], starts[k + 1], starts[k + 2] ?? end);
    starts.splice(k + 1, 1);
  }
  while (end < a.length) {
    const lo = end, natural = yield* findRun(a, lo, 1, 1);
    const runEnd = Math.max(natural, Math.min(lo + minRun, a.length));
    yield* insertBySearch(a, lo, natural, runEnd, 2, 2);
    starts.push(lo);
    end = runEnd;
    // Her parça, sağındaki iki parçanın toplamından uzun kalmalı.
    for (let k = starts.length - 2; k >= 0; k = starts.length - 2) {
      const tooShort = (i) => i > 0 && size(i - 1) <= size(i) + size(i + 1);
      if (tooShort(k) || tooShort(k - 1)) yield* mergeAt(size(k - 1) < size(k + 1) ? k - 1 : k);
      else if (size(k) <= size(k + 1)) yield* mergeAt(k);
      else break;
    }
  }
  while (starts.length > 1) {
    const k = starts.length - 2;
    yield* mergeAt(k > 0 && size(k - 1) < size(k + 1) ? k - 1 : k);
  }
}

// a[hi]'yi pivot alıp küçükleri sola toplar, pivotun son yerini döndürür.
// `line`, sözde koddaki "karşılaştır" satırıdır; ardından gelenler ona göre sayılır.
function* partition(a, lo, hi, line) {
  let border = lo;
  for (let i = lo; i < hi; i++) {
    yield ["compare", i, hi, line];
    if (a[i] < a[hi]) {
      if (i !== border) yield* swap(a, i, border, line + 1);
      border++;
    }
  }
  if (border !== hi) yield* swap(a, border, hi, line + 2);
  return border;
}

function* quick(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return;
  const border = yield* partition(a, lo, hi, 3);
  yield* quick(a, lo, border - 1);
  yield* quick(a, border + 1, hi);
}

// Pivotu uçtan değil, baştaki, ortadaki ve sondaki elemanın ortancasından seçer.
// Sıralı ve ters sıralı dizide pivot tam ortaya düşer; hızlı sıralamanın en kötü hali kaybolur.
function* quickMedian(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return;
  if (hi - lo > 1) { // iki elemanda ortanca aranmaz
    const mid = (lo + hi) >> 1;
    for (const [i, j] of [[lo, mid], [lo, hi], [hi, mid]]) { // sonunda a[lo] ≤ a[hi] ≤ a[mid]
      yield ["compare", i, j, 1];
      if (a[i] > a[j]) yield* swap(a, i, j, 2);
    }
  }
  const border = yield* partition(a, lo, hi, 4);
  yield* quickMedian(a, lo, border - 1);
  yield* quickMedian(a, border + 1, hi);
}

// Diziyi ikiye değil üçe böler: pivottan küçükler, pivota eşitler, büyükler. Eşitler tek
// turda yerine oturur ve bir daha ele alınmaz. a[lt] tur boyunca hep pivottur; her eleman
// pivotla bir kez karşılaştırılır, sonuç küçük, eşit ya da büyük olabilir.
function* quickThreeWay(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return;
  let lt = lo, gt = hi, i = lo + 1;
  while (i <= gt) {
    yield ["compare", i, lt, 3];
    if (a[i] < a[lt]) yield* swap(a, i++, lt++, 4);
    else if (a[i] > a[lt]) {
      if (i !== gt) yield* swap(a, i, gt, 5);
      gt--;
    } else i++;
  }
  yield* quickThreeWay(a, lo, lt - 1);
  yield* quickThreeWay(a, gt + 1, hi);
}

// Java'nın sayılar için kullandığı yöntem: uçlardaki iki eleman pivot olur, tek turda üç parça çıkar
// (soldakinden küçükler, aradakiler, sağdakinden büyükler). a[lo..lt) soldaki pivot ile küçükler,
// a(gt..hi] büyükler ile sağdaki pivottur.
function* quickDual(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return;
  yield ["compare", lo, hi, 1];
  if (a[lo] > a[hi]) yield* swap(a, lo, hi, 1);
  let lt = lo + 1, gt = hi - 1;
  for (let i = lt; i <= gt; i++) {
    yield ["compare", i, lo, 3];
    if (a[i] >= a[lo]) {
      yield ["compare", i, hi, 4];
      if (a[i] <= a[hi]) continue;
      while (i < gt) { // sağdan, yeri değişmesi gereken ilk elemanı bul
        yield ["compare", gt, hi, 4];
        if (a[gt] <= a[hi]) break;
        gt--;
      }
      if (i === gt) { gt--; break; }
      yield* swap(a, i, gt--, 4);
      yield ["compare", i, lo, 3]; // sağdan gelen, soldaki pivottan da küçük olabilir
      if (a[i] >= a[lo]) continue;
    }
    if (i !== lt) yield* swap(a, i, lt, 3);
    lt++;
  }
  if (--lt !== lo) yield* swap(a, lo, lt, 5);
  if (++gt !== hi) yield* swap(a, hi, gt, 5);
  yield* quickDual(a, lo, lt - 1);
  if (a[lt] < a[gt]) yield* quickDual(a, lt + 1, gt - 1); // pivotlar eşitse aradakiler de eşittir
  yield* quickDual(a, gt + 1, hi);
}

// `sort`u yalnızca a[lo..hi] üzerinde çalıştırır; bütün adımları sözde kodun `line` satırını gösterir.
// Yalnızca karşılaştıran ve yer değiştiren sıralamalar için.
function* onRange(sort, a, lo, hi, line) {
  for (const [type, i, j] of sort(a.slice(lo, hi + 1))) {
    if (type === "swap") yield* swap(a, lo + i, lo + j, line);
    else yield [type, lo + i, lo + j, line];
  }
}

// C++'taki std::sort'un yöntemi: hızlı sıralamayla başlar, bölmeler dengesiz gidip derinlik
// 2·log₂n'yi aşınca o parçayı yığın sıralamasına bırakır, küçük parçaları eklemeliyle bitirir.
// Pivot bilerek uçtan seçilir ki kötü girdide yığına geçiş görülebilsin.
const SMALL = 8;
function* intro(a, lo = 0, hi = a.length - 1, depth = 2 * Math.floor(Math.log2(a.length || 1))) {
  if (hi - lo < SMALL) return yield* onRange(insertion, a, lo, hi, 1);
  if (depth === 0) return yield* onRange(heap, a, lo, hi, 2);
  const border = yield* partition(a, lo, hi, 3);
  yield* intro(a, lo, border - 1, depth - 1);
  yield* intro(a, border + 1, hi, depth - 1);
}

// Aralıklı eklemeli sıralama; aralıklar Knuth dizisi: ... 40, 13, 4, 1
function* shell(a) {
  let gap = 1;
  while (gap < a.length / 3) gap = 3 * gap + 1;
  for (; gap >= 1; gap = (gap - 1) / 3) {
    for (let i = gap; i < a.length; i++) {
      for (let j = i; j >= gap; j -= gap) {
        yield ["compare", j - gap, j, 3];
        if (a[j - gap] <= a[j]) break;
        yield* swap(a, j - gap, j, 4);
      }
    }
  }
}

// Kabarcığın iki yönlü hali: bir tur sağa büyüğü, bir tur sola küçüğü taşır.
// Sona düşmüş küçük bir değer, kabarcıkta n tur sürerken burada tek turda başa gelir.
function* cocktail(a) {
  let lo = 0, hi = a.length - 1;
  while (lo < hi) {
    let last = lo;
    for (let i = lo; i < hi; i++) {
      yield ["compare", i, i + 1, 2];
      if (a[i] > a[i + 1]) { yield* swap(a, i, i + 1, 3); last = i; }
    }
    hi = last;
    if (lo >= hi) return;
    last = hi;
    for (let i = hi; i > lo; i--) {
      yield ["compare", i - 1, i, 5];
      if (a[i - 1] > a[i]) { yield* swap(a, i - 1, i, 6); last = i; }
    }
    lo = last;
  }
}

// Kabarcığın uzak elemanları karşılaştıran hali: aralık her turda 1,3'e bölünür,
// 1'e inince değişim kalmayana kadar kabarcık turları yapılır. Dizinin sonundaki
// küçük değerler ("kaplumbağalar") tek tek değil, büyük atlamalarla öne gelir.
function* comb(a) {
  let gap = a.length, sorted = false;
  while (!sorted) {
    gap = Math.max(1, Math.floor(gap / 1.3));
    sorted = gap === 1;
    for (let i = 0; i + gap < a.length; i++) {
      yield ["compare", i, i + gap, 3];
      if (a[i] > a[i + gap]) {
        yield* swap(a, i, i + gap, 4);
        sorted = false;
      }
    }
  }
}

// Her elemanı, kendisinden küçükleri sayarak doğrudan son yerine yazar; oradan çıkanı
// eline alıp aynı şeyi yapar, döngü başladığı yere dönünce kapanır. Hiçbir konuma bir
// kereden çok yazmaz. Eldeki değer, ekranda döngünün başladığı konumla gösterilir.
function* cycle(a) {
  for (let start = 0; start < a.length - 1; start++) {
    let held = a[start], position;
    do {
      position = start;
      for (let i = start + 1; i < a.length; i++) {
        yield ["compare", start, i, 3];
        if (a[i] < held) position++;
      }
      if (position === start && held === a[start]) break; // zaten yerinde
      while (position !== start) { // aynı değer oradaysa yanına yazılır
        yield ["compare", start, position, 4];
        if (a[position] < held || a[position] > held) break;
        position++;
      }
      [a[position], held] = [held, a[position]];
      yield ["set", position, a[position], 5];
    } while (position !== start);
  }
}

// Değerleri karşılaştırmadan sayar; değerler negatif olmayan tam sayı olmalı.
function* counting(a) {
  const counts = [];
  for (let i = 0; i < a.length; i++) {
    yield ["read", i, i, 1];
    counts[a[i]] = (counts[a[i]] ?? 0) + 1;
  }
  let k = 0;
  for (let value = 0; value < counts.length; value++) {
    for (let c = counts[value] ?? 0; c > 0; c--) {
      a[k] = value;
      yield ["set", k++, value, 3];
    }
  }
}

// Karşılaştırmak yerine rakamlara bakar: önce birler, sonra onlar basamağına göre 0-9
// kovalarına dağıtıp sırayla geri yazar. Değerler negatif olmayan tam sayı olmalı.
function* radix(a) {
  for (let place = 1, more = true; more; place *= 10) {
    const buckets = Array.from({ length: 10 }, () => []);
    more = false;
    for (let i = 0; i < a.length; i++) {
      yield ["read", i, i, 2];
      buckets[Math.floor(a[i] / place) % 10].push(a[i]);
      if (a[i] >= place * 10) more = true;
    }
    let k = 0;
    for (const value of buckets.flat()) {
      a[k] = value;
      yield ["set", k++, value, 3];
    }
  }
}

function* siftDown(a, root, size) {
  for (;;) {
    let child = 2 * root + 1;
    if (child >= size) return;
    if (child + 1 < size) {
      yield ["compare", child, child + 1, 4];
      if (a[child + 1] > a[child]) child++;
    }
    yield ["compare", root, child, 4];
    if (a[root] >= a[child]) return;
    yield* swap(a, root, child, 5);
    root = child;
  }
}

function* heap(a) {
  for (let i = (a.length >> 1) - 1; i >= 0; i--) yield* siftDown(a, i, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    yield* swap(a, 0, end, 2);
    yield* siftDown(a, 0, end);
  }
}

// stable: eşit değerlerin girdideki sırası korunuyor mu. Sayarak sıralama elemanları
// taşımayıp değerleri baştan yazdığı için bu soru onda anlamsızdır (null).
export const SORTS = {
  bubble: {
    name: "Kabarcık", run: bubble, average: "O(n²)", worst: "O(n²)", space: "O(1)", stable: true,
    code: [
      "son = n-1'den 1'e kadar:",
      "  i = 0'dan son-1'e kadar:",
      "    a[i] > a[i+1] ise",
      "      yerlerini değiştir",
      "  hiç değişim olmadıysa bitir",
    ],
  },
  cocktail: {
    name: "Kokteyl", run: cocktail, average: "O(n²)", worst: "O(n²)", space: "O(1)", stable: true,
    code: [
      "sol = 0, sağ = n-1; sol < sağ oldukça:",
      "  i = sol'dan sağ-1'e kadar (ileri):",
      "    a[i] > a[i+1] ise",
      "      yerlerini değiştir; sağ = son değişim yeri",
      "  i = sağ'dan sol+1'e kadar (geri):",
      "    a[i-1] > a[i] ise",
      "      yerlerini değiştir; sol = son değişim yeri",
    ],
  },
  comb: {
    name: "Taraklı", run: comb, average: "O(n log n) civarı", worst: "O(n²)", space: "O(1)", stable: false,
    code: [
      "aralık = n",
      "aralık > 1 ya da son turda değişim olduysa:",
      "  aralık = max(1, ⌊aralık / 1,3⌋)",
      "  i = 0'dan n-aralık-1'e kadar: a[i] > a[i+aralık] ise",
      "    a[i] ile a[i+aralık]'ı değiştir",
    ],
  },
  selection: {
    name: "Seçmeli", run: selection, average: "O(n²)", worst: "O(n²)", space: "O(1)", stable: false,
    code: [
      "i = 0'dan n-2'ye kadar:",
      "  enKüçük = i",
      "  j = i+1'den n-1'e kadar:",
      "    a[j] < a[enKüçük] ise enKüçük = j",
      "  a[i] ile a[enKüçük]'ü değiştir",
    ],
  },
  cycle: {
    name: "Döngü", run: cycle, average: "O(n²)", worst: "O(n²)", space: "O(1)", stable: false,
    code: [
      "baş = 0'dan n-2'ye kadar:",
      "  eldeki = a[baş]",
      "  döngü başa dönene kadar:",
      "    yer = baş + (baştan sonraki, eldekinden küçüklerin sayısı)",
      "    a[yer] eldekine eşit oldukça yer++",
      "    eldekini a[yer]'e yaz, oradakini ele al",
    ],
  },
  insertion: {
    name: "Eklemeli", run: insertion, average: "O(n²)", worst: "O(n²)", space: "O(1)", stable: true,
    code: [
      "i = 1'den n-1'e kadar:",
      "  j = i'den 1'e kadar geri:",
      "    a[j-1] ≤ a[j] ise dur",
      "    a[j-1] ile a[j]'yi değiştir",
    ],
  },
  binaryInsertion: {
    name: "İkili eklemeli", run: binaryInsertion, average: "O(n²)", worst: "O(n²)", space: "O(1)", stable: true,
    code: [
      "i = 1'den n-1'e kadar:",
      "  sol = 0, sağ = i",
      "  sol < sağ oldukça: orta = ⌊(sol + sağ) / 2⌋",
      "    a[orta] ≤ a[i] ise sol = orta + 1, değilse sağ = orta",
      "  j = i'den sol+1'e kadar geri:",
      "    a[j-1] ile a[j]'yi değiştir",
    ],
  },
  merge: {
    name: "Birleştirmeli", run: merge, average: "O(n log n)", worst: "O(n log n)", space: "O(n)", stable: true,
    code: [
      "sırala(sol, sağ):",
      "  tek eleman kaldıysa dön",
      "  sol yarıyı sırala",
      "  sağ yarıyı sırala",
      "  iki yarının başlarını karşılaştır, küçüğü al",
      "  birleşen sonucu diziye yaz",
    ],
  },
  naturalMerge: {
    name: "Doğal birleştirmeli", run: naturalMerge, average: "O(n log n)", worst: "O(n log n)", space: "O(n)", stable: true,
    code: [
      "diziyi baştan tara, artan ya da azalan parçalara böl:",
      "  komşuları karşılaştır; yön bozulunca yeni parça başlat",
      "  azalan parçayı ters çevir",
      "tek parça kalana kadar yan yana parçaları ikişer ikişer:",
      "  iki parçanın başlarını karşılaştır, küçüğü al",
      "  birleşen sonucu diziye yaz",
    ],
  },
  tim: {
    name: "Timsort", run: tim, average: "O(n log n)", worst: "O(n log n)", space: "O(n)", stable: true,
    code: [
      `diziyi baştan tara, parçalara böl:  (enAz: ${RUN_LIMIT / 2}–${RUN_LIMIT}, n'ye göre)`,
      "  artan ya da azalan parçayı bul; azalansa ters çevir",
      "  enAz'dan kısaysa ikili eklemeyle enAz elemana tamamla",
      "  bir parça, sağındaki ikisinin toplamından uzun değilse birleştir:",
      "    iki parçanın başlarını karşılaştır, küçüğü al",
      "    birleşen sonucu diziye yaz",
      "sonda kalan parçaları da sağdan sola birleştir",
    ],
  },
  quick: {
    name: "Hızlı", run: quick, average: "O(n log n)", worst: "O(n²)", space: "O(log n)", stable: false,
    code: [
      "sırala(sol, sağ):",
      "  pivot = a[sağ], sınır = sol",
      "  i = sol'dan sağ-1'e kadar:",
      "    a[i] < pivot ise",
      "      a[i] ile a[sınır]'ı değiştir, sınır++",
      "  pivotu sınıra koy",
      "  sınırın iki yanını ayrı ayrı sırala",
    ],
  },
  quickMedian: {
    name: "Hızlı (ortanca pivot)", run: quickMedian, average: "O(n log n)", worst: "O(n²)", space: "O(log n)", stable: false,
    code: [
      "sırala(sol, sağ):",
      "  a[sol], a[orta], a[sağ]'ı kendi aralarında karşılaştır",
      "  ortancaları a[sağ]'a gelecek şekilde değiştir",
      "  pivot = a[sağ], sınır = sol; i = sol'dan sağ-1'e kadar:",
      "    a[i] < pivot ise",
      "      a[i] ile a[sınır]'ı değiştir, sınır++",
      "  pivotu sınıra koy",
      "  sınırın iki yanını ayrı ayrı sırala",
    ],
  },
  quickThreeWay: {
    name: "Hızlı (üç yollu)", run: quickThreeWay, average: "O(n log n)", worst: "O(n²)", space: "O(log n)", stable: false,
    code: [
      "sırala(sol, sağ):",
      "  pivot = a[sol], k = sol, b = sağ",
      "  i = sol+1; i ≤ b oldukça:",
      "    a[i]'yi pivotla karşılaştır; eşitse i++",
      "    küçükse a[i] ile a[k]'yı değiştir, i++, k++",
      "    büyükse a[i] ile a[b]'yi değiştir, b--",
      "  pivota eşitler yerinde; soldakileri ve sağdakileri ayrı ayrı sırala",
    ],
  },
  quickDual: {
    name: "Hızlı (çift pivot)", run: quickDual, average: "O(n log n)", worst: "O(n²)", space: "O(log n)", stable: false,
    code: [
      "sırala(sol, sağ):  (sol ≥ sağ ise bitir)",
      "  a[sol] > a[sağ] ise değiştir; p = a[sol], q = a[sağ] iki pivottur",
      "  aradaki her elemanı pivotlarla karşılaştır:",
      "    p'den küçükse sol parçaya al",
      "    q'dan büyükse sağ parçaya al",
      "  pivotları parçaların sınırlarına koy",
      "  üç parçayı ayrı ayrı sırala (p = q ise ortadaki hazırdır)",
    ],
  },
  intro: {
    name: "Introsort", run: intro, average: "O(n log n)", worst: "O(n log n)", space: "O(log n)", stable: false,
    code: [
      "sırala(sol, sağ, derinlik):  (derinlik 2·⌊log₂n⌋'den başlar)",
      `  en çok ${SMALL} eleman kaldıysa eklemeli sıralamayla bitir`,
      "  derinlik 0'a indiyse yığın sıralamasıyla bitir",
      "  i = sol'dan sağ-1'e kadar: a[i]'yi pivotla (a[sağ]) karşılaştır",
      "    küçükse a[i] ile a[sınır]'ı değiştir, sınır++",
      "  pivotu sınıra koy",
      "  sınırın iki yanını derinlik-1 ile ayrı ayrı sırala",
    ],
  },
  shell: {
    name: "Shell", run: shell, average: "O(n^1,25) civarı", worst: "O(n^1,5)", space: "O(1)", stable: false,
    code: [
      "aralık = 1; aralık < n/3 oldukça aralık = 3·aralık + 1",
      "aralık ≥ 1 oldukça, her turda aralığı küçült:",
      "  i = aralık'tan n-1'e kadar, j = i'den aralık'ar geri:",
      "    a[j-aralık] ≤ a[j] ise dur",
      "    a[j-aralık] ile a[j]'yi değiştir",
    ],
  },
  counting: {
    name: "Sayarak", run: counting, average: "O(n + k)", worst: "O(n + k)", space: "O(k)", stable: null,
    code: [
      "her değer için sayaç = 0  (k: en büyük değer)",
      "her a[i] için sayaç[a[i]]++",
      "k = 0; değer = 0'dan en büyüğe kadar:",
      "  sayaç[değer] kez: a[k++] = değer",
    ],
  },
  radix: {
    name: "Basamak", run: radix, average: "O(d·n)", worst: "O(d·n)", space: "O(n)", stable: true,
    code: [
      "basamak = birler, onlar, ...  (d: en uzun sayının basamak sayısı)",
      "  0'dan 9'a kadar on boş kova aç",
      "  her a[i]'yi bu basamaktaki rakamının kovasına koy",
      "  kovaları sırayla diziye geri yaz",
    ],
  },
  heap: {
    name: "Yığın", run: heap, average: "O(n log n)", worst: "O(n log n)", space: "O(1)", stable: false,
    code: [
      "diziden en büyüğü tepede bir yığın kur",
      "son = n-1'den 1'e kadar:",
      "  tepeyi a[son] ile değiştir",
      "  yeni tepeyi aşağı it:",
      "    düğümü büyük çocuğuyla karşılaştır",
      "    çocuk büyükse yerlerini değiştir",
    ],
  },
};

export function stabilityText({ stable }) {
  if (stable === null) return "Elemanları taşımaz, değerleri yeniden yazar.";
  return stable ? "Kararlı: eşit değerlerin sırası korunur." : "Kararlı değil: eşit değerlerin sırası değişebilir.";
}

export const INPUTS = {
  random: "Rastgele",
  nearly: "Neredeyse sıralı",
  sorted: "Sıralı",
  reversed: "Ters sıralı",
  few: "Çok tekrarlı",
};

export function makeArray(kind, n, random = Math.random) {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  const pick = () => Math.floor(random() * n);
  if (kind === "sorted") return a;
  if (kind === "reversed") return a.reverse();
  if (kind === "few") return a.map(() => Math.ceil((pick() + 1) / n * 5) * Math.ceil(n / 5));
  if (kind === "nearly") {
    for (let k = 0; k < Math.ceil(n / 12); k++) {
      const i = Math.floor(random() * (n - 1));
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
    }
    return a;
  }
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Kullanıcının yazdığı dizi: "5, 3 8" -> { values: [5, 3, 8] }; okunamazsa { error }.
// Üst sınır, sayarak sıralamanın ve sütun çiziminin makul kalması içindir.
export const VALUES = { min: 2, max: 80, largest: 999 };
export function parseValues(text) {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const wrong = parts.find((p) => !/^\d+$/.test(p) || +p > VALUES.largest);
  if (wrong !== undefined) return { error: `"${wrong}" olmaz; 0 ile ${VALUES.largest} arasında tam sayılar yazın.` };
  if (parts.length < VALUES.min || parts.length > VALUES.max) {
    return { error: `${VALUES.min} ile ${VALUES.max} arasında sayı yazın (şu an ${parts.length}).` };
  }
  return { values: parts.map(Number) };
}

// İlk `count` adımı uygulayıp o andaki görüntüyü verir; geri sarma da bununla yapılır.
export function replaySort(input, steps, count) {
  const state = { array: [...input], comparisons: 0, writes: 0, active: null };
  for (let k = 0; k < count; k++) {
    const [type, i, x] = steps[k];
    if (type === "read") continue;
    if (type === "compare") state.comparisons++;
    else if (type === "set") { state.array[i] = x; state.writes++; }
    else {
      [state.array[i], state.array[x]] = [state.array[x], state.array[i]];
      state.writes += 2;
    }
  }
  if (count > 0 && count < steps.length) state.active = steps[count - 1];
  return state;
}
