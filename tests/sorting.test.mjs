import assert from "node:assert/strict";
import { test } from "node:test";
import { INPUTS, SORTS, makeArray, parseValues, replaySort, stabilityText } from "../site/sorting.js";
import { seededRandom } from "../site/share.js";

const ascending = (a) => [...a].sort((x, y) => x - y);

for (const [id, sort] of Object.entries(SORTS)) {
  test(`${sort.name}: her girdi türünü sıralar ve adımlar aynı sonucu üretir`, () => {
    const inputs = [[], [1], [2, 1], [3, 3, 3]];
    for (const kind of Object.keys(INPUTS)) for (const n of [5, 16, 61]) inputs.push(makeArray(kind, n));
    for (const input of inputs) {
      const array = [...input], steps = [...sort.run(array)];
      assert.deepEqual(array, ascending(input), id);
      assert.deepEqual(replaySort(input, steps, steps.length).array, array);
      for (const step of steps) assert.ok(step.at(-1) < sort.code.length);
    }
  });
}

test("girdi üretici istenen uzunlukta ve pozitif değer verir", () => {
  for (const kind of Object.keys(INPUTS)) {
    const a = makeArray(kind, 40);
    assert.equal(a.length, 40);
    assert.ok(a.every((v) => v >= 1 && v <= 40));
  }
});

test("elle yazılan dizi okunur, yanlış olanın nedeni söylenir", () => {
  assert.deepEqual(parseValues(" 5, 3;8  1\n0 "), { values: [5, 3, 8, 1, 0] });
  assert.deepEqual(parseValues("7,7"), { values: [7, 7] });
  assert.equal(parseValues(Array(80).fill(999).join(" ")).values.length, 80);
  for (const [text, part] of [["", "şu an 0"], ["5", "şu an 1"], ["5, -3", '"-3"'], ["5 2.5", '"2.5"'],
    ["elma 3", '"elma"'], ["1 1000", '"1000"'], [Array(81).fill(1).join(" "), "şu an 81"]]) {
    const { values, error } = parseValues(text);
    assert.equal(values, undefined, text);
    assert.ok(error.includes(part), error);
  }
});

test("elle yazılabilecek uç diziler de sıralanır", () => {
  for (const input of [[0, 0], [999, 0], [0, 999, 0, 500, 999], Array(80).fill(0)]) {
    for (const [id, sort] of Object.entries(SORTS)) {
      const array = [...input];
      for (const _ of sort.run(array));
      assert.deepEqual(array, ascending(input), id);
    }
  }
});

test("sıralı dizi en iyi durumu gösterir: uyum sağlayanlar tek turda bitirir, hiçbiri değer bozmaz", () => {
  const input = makeArray("sorted", 40);
  assert.deepEqual(input, ascending(input));
  const run = (id) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length);
  };
  for (const id of ["bubble", "cocktail", "insertion"]) {
    assert.equal(run(id).comparisons, 39, id);
    assert.equal(run(id).writes, 0, id);
  }
  assert.equal(run("selection").comparisons, 40 * 39 / 2); // sıralı olduğunu fark etmez
  assert.equal(run("quick").comparisons, 40 * 39 / 2); // uçtaki pivot için en kötü hal
});

test("bilinen karşılaştırma sayıları", () => {
  const count = (id, input) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length).comparisons;
  };
  const sorted = Array.from({ length: 20 }, (_, i) => i + 1);
  assert.equal(count("bubble", sorted), 19);
  assert.equal(count("insertion", sorted), 19);
  assert.equal(count("selection", sorted), 190);
  assert.equal(count("quick", sorted), 190); // sıralı girdi hızlı sıralamanın en kötü hali
  assert.equal(count("shell", sorted), 7 + 16 + 19); // aralık 13, 4 ve 1 turları, hiç değişim yok
});

test("Shell sıralaması ters dizide eklemeliden çok daha az karşılaştırır", () => {
  const input = makeArray("reversed", 80);
  const count = (id) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length).comparisons;
  };
  assert.ok(count("shell") * 4 < count("insertion"));
});

test("taraklı sıralama ters dizide kabarcıktan çok daha az karşılaştırır", () => {
  const input = makeArray("reversed", 80);
  const count = (id) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length).comparisons;
  };
  assert.ok(count("comb") * 3 < count("bubble"));
  const sorted = Array.from({ length: 20 }, (_, i) => i + 1);
  const steps = [...SORTS.comb.run([...sorted])];
  assert.equal(steps.filter(([type]) => type === "swap").length, 0); // sıralı dizide değişim yok
});

test("doğal birleştirmeli hazır sıralı parçalardan yararlanır", () => {
  const run = (id, input) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length);
  };
  const sorted = run("naturalMerge", makeArray("sorted", 80));
  assert.deepEqual([sorted.comparisons, sorted.writes], [79, 0]); // tek tarama, hiç yazma yok
  const reversed = run("naturalMerge", makeArray("reversed", 80));
  assert.deepEqual([reversed.comparisons, reversed.writes], [79, 80]); // tek azalan parça ters çevrilir
  const halves = [...Array.from({ length: 40 }, (_, i) => 2 * i + 1), ...Array.from({ length: 40 }, (_, i) => 2 * i + 2)];
  assert.equal(run("naturalMerge", halves).writes, 80); // iki parça tek birleştirme ister
  for (let k = 0; k < 20; k++) {
    const input = makeArray("nearly", 80, seededRandom(`dogal${k}`));
    assert.ok(run("naturalMerge", input).writes < run("merge", input).writes);
  }
});

test("Timsort hazır parçaları kullanır, rastgele dizide doğal birleştirmeliden az karşılaştırır", () => {
  const run = (id, input) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length);
  };
  for (const [kind, writes] of [["sorted", 0], ["reversed", 80]]) {
    const { comparisons, writes: written } = run("tim", makeArray(kind, 80));
    assert.deepEqual([comparisons, written], [79, writes], kind);
  }
  let tim = 0, natural = 0;
  for (let k = 0; k < 50; k++) {
    for (let n = 2; n <= 80; n += 13) { // her boyda sıralar
      const input = makeArray("random", n, seededRandom(`tim${k}-${n}`));
      assert.deepEqual(run("tim", input).array, ascending(input));
    }
    const input = makeArray("random", 80, seededRandom(`tim${k}`));
    tim += run("tim", input).comparisons;
    natural += run("naturalMerge", input).comparisons;
    assert.ok(run("tim", input).comparisons <= 80 * Math.ceil(Math.log2(80)));
  }
  assert.ok(tim < natural, `${tim} ${natural}`);
});

test("ortanca pivot hızlı sıralamayı sıralı ve ters dizide O(n²)'den kurtarır", () => {
  const count = (id, input) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length).comparisons;
  };
  const reversed = makeArray("reversed", 80), sorted = [...reversed].reverse();
  for (const input of [sorted, reversed]) {
    assert.equal(count("quick", input), 80 * 79 / 2);
    assert.ok(count("quickMedian", input) < 80 * 10, String(count("quickMedian", input)));
  }
  const few = Array(80).fill(3); // eşit değerlerde pivot seçimi fark ettirmez
  assert.ok(count("quickMedian", few) > 80 * 20);
});

test("üç yollu hızlı sıralama tekrarlı dizide ötekilerden çok daha az karşılaştırır", () => {
  const count = (id, input) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length).comparisons;
  };
  assert.equal(count("quickThreeWay", Array(80).fill(3)), 79); // hepsi eşitse tek tur yeter
  for (let k = 0; k < 20; k++) {
    const input = makeArray("few", 80, seededRandom(`tekrar${k}`)), distinct = new Set(input).size;
    const threeWay = count("quickThreeWay", input);
    assert.ok(threeWay <= 79 * distinct, String(threeWay)); // her tur bir değeri bitirir
    assert.ok(threeWay * 2 < count("quick", input));
    assert.ok(threeWay * 2 < count("quickMedian", input));
  }
});

test("çift pivotlu hızlı sıralama rastgele dizide tek pivotludan az karşılaştırır, eşitlerde tek turda biter", () => {
  const total = (id, inputs) => inputs.reduce((sum, input) => {
    const steps = [...SORTS[id].run([...input])];
    return sum + replaySort(input, steps, steps.length).comparisons;
  }, 0);
  const random = Array.from({ length: 200 }, (_, k) => makeArray("random", 80, seededRandom(`cift${k}`)));
  assert.ok(total("quickDual", random) < total("quick", random));
  const same = [Array(40).fill(7)];
  assert.ok(total("quickDual", same) < 3 * 40);
  assert.equal(total("quick", same), 40 * 39 / 2);
  assert.ok(total("quickDual", [makeArray("sorted", 40)]) > 40 * 39 / 4); // uçtaki pivotların kötü hali
});

test("bütün kısa diziler sıralanır", () => {
  for (let n = 1; n <= 6; n++) for (let code = 0; code < 4 ** n; code++) {
    const input = Array.from({ length: n }, (_, i) => Math.floor(code / 4 ** i) % 4);
    for (const id of ["quick", "quickMedian", "quickThreeWay", "quickDual"]) {
      const array = [...input];
      for (const _ of SORTS[id].run(array));
      assert.deepEqual(array, ascending(input), `${id}: ${input}`);
    }
  }
});

test("kokteyl sıralama sona düşmüş küçük değeri tek turda başa getirir", () => {
  const input = [...Array.from({ length: 30 }, (_, i) => i + 2), 1]; // 2, 3, ... 31, 1
  const count = (id) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length).comparisons;
  };
  assert.equal(count("cocktail"), 30 + 29 + 28); // ileri tur, geri tur, değişimsiz doğrulama turu
  assert.equal(count("bubble"), 30 * 31 / 2); // küçük değer her turda bir adım ilerler
  const sorted = Array.from({ length: 20 }, (_, i) => i + 1);
  const steps = [...SORTS.cocktail.run([...sorted])];
  assert.equal(steps.length, 19); // sıralı dizide tek ileri tur yeter
});

test("ikili eklemeli sıralama az karşılaştırır ama eklemeli kadar yazar", () => {
  const run = (id, input) => {
    const steps = [...SORTS[id].run([...input])];
    return replaySort(input, steps, steps.length);
  };
  for (const kind of Object.keys(INPUTS)) {
    const input = makeArray(kind, 80);
    const binary = run("binaryInsertion", input), linear = run("insertion", input);
    assert.equal(binary.writes, linear.writes, kind);
    assert.ok(binary.comparisons <= 79 * 7, kind); // her ekleme en çok ⌈log₂ 80⌉ = 7 karşılaştırma
  }
  const reversed = makeArray("reversed", 80);
  assert.ok(run("binaryInsertion", reversed).comparisons * 6 < run("insertion", reversed).comparisons);
  const sorted = Array.from({ length: 80 }, (_, i) => i + 1); // sıralı dizide düz eklemeli kazanır
  assert.ok(run("insertion", sorted).comparisons < run("binaryInsertion", sorted).comparisons);
});

test("döngü sıralaması yalnızca yerinde olmayan elemanları, birer kez yazar", () => {
  const run = (id, input) => {
    const steps = [...SORTS[id].run([...input])];
    return { steps, ...replaySort(input, steps, steps.length) };
  };
  for (let k = 0; k < 50; k++) {
    for (const kind of Object.keys(INPUTS)) {
      const input = makeArray(kind, 40, seededRandom(`dongu${k}`));
      const { steps, writes, array } = run("cycle", input);
      assert.deepEqual(array, ascending(input));
      const written = steps.filter(([type]) => type === "set").map(([, i]) => i);
      assert.equal(new Set(written).size, written.length, kind); // hiçbir konuma iki kez yazılmaz
      assert.ok(writes <= run("selection", input).writes, kind);
      if (kind === "random") assert.equal(writes, input.filter((v, i) => v !== i + 1).length);
    }
  }
  const sorted = Array.from({ length: 20 }, (_, i) => i + 1);
  assert.equal(run("cycle", sorted).writes, 0);
});

test("kararlılık bilgisi doğru: kararlılar eşitlerin sırasını korur, ötekiler bozabilir", () => {
  // Her elemana girdideki sırası eklenir; karşılaştırmalar yalnızca değere (valueOf) bakar.
  const keepsOrder = (sort, input) => {
    const array = input.map((value, index) => ({ value, index, valueOf: () => value }));
    for (const _ of sort.run(array));
    return array.every((e, i) => !i || array[i - 1].value < e.value ||
      (array[i - 1].value === e.value && array[i - 1].index < e.index));
  };
  const inputs = Array.from({ length: 50 }, (_, k) => makeArray("few", 30, seededRandom(`esit${k}`)));
  for (const [id, sort] of Object.entries(SORTS)) {
    assert.ok(stabilityText(sort));
    if (sort.stable === null) continue;
    assert.equal(inputs.every((input) => keepsOrder(sort, input)), sort.stable, id);
  }
});

test("introsort hızlı sıralamanın kötü girdilerinde yığına geçer, rastgelede geçmez", () => {
  const run = (id, input) => {
    const steps = [...SORTS[id].run([...input])];
    return { lines: new Set(steps.map((step) => step.at(-1))), ...replaySort(input, steps, steps.length) };
  };
  for (const kind of ["sorted", "reversed"]) {
    const input = makeArray(kind, 80), intro = run("intro", input);
    assert.ok(intro.lines.has(2), kind);
    assert.ok(intro.comparisons * 1.5 < run("quick", input).comparisons, kind);
  }
  let heaps = 0;
  for (let k = 0; k < 50; k++) {
    const { lines } = run("intro", makeArray("random", 80, seededRandom(`intro${k}`)));
    assert.ok(lines.has(1) && lines.has(3));
    if (lines.has(2)) heaps++;
  }
  assert.ok(heaps < 10);
  assert.deepEqual([...run("intro", makeArray("random", 8)).lines], [1]); // küçük dizi yalnızca eklemeli
});

test("sayarak sıralama hiç karşılaştırma yapmaz", () => {
  const input = makeArray("few", 40), steps = [...SORTS.counting.run([...input])];
  const state = replaySort(input, steps, steps.length);
  assert.equal(state.comparisons, 0);
  assert.equal(state.writes, 40);
  assert.equal(steps.filter(([type]) => type === "read").length, 40);
  assert.deepEqual(replaySort(input, steps, 40).array, input); // okuma diziyi değiştirmez
});

test("basamak sıralaması karşılaştırmaz, diziyi basamak sayısı kadar dolaşır", () => {
  const run = (input) => {
    const array = [...input], steps = [...SORTS.radix.run(array)];
    const { comparisons, writes } = replaySort(input, steps, steps.length);
    return { array, comparisons, writes, reads: steps.filter(([type]) => type === "read").length };
  };
  for (const [largest, passes] of [[9, 1], [10, 2], [99, 2], [100, 3], [1000, 4]]) {
    const input = [largest, 0, 7, 3, 7];
    assert.deepEqual(run(input),
      { array: ascending(input), comparisons: 0, writes: 5 * passes, reads: 5 * passes }, String(largest));
  }
});

test("geri sarma önceki ana döner", () => {
  const input = [3, 1, 2], steps = [...SORTS.bubble.run([...input])];
  assert.deepEqual(replaySort(input, steps, 0).array, input);
  assert.deepEqual(replaySort(input, steps, 2).array, [1, 3, 2]);
});
