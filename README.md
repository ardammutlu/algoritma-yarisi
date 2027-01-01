# Algoritma Yarışı

İki algoritmayı aynı veri üzerinde yan yana çalıştıran, adım adım ileri ve geri sarılabilen bir görselleştirici.

**Canlı site:** https://ardammutlu.github.io/algoritma-yarisi/

## Neler var

| Konu | Algoritmalar |
|---|---|
| Sıralama | Kabarcık, kokteyl, taraklı, seçmeli, döngü, eklemeli, ikili eklemeli, Shell, birleştirmeli, doğal birleştirmeli, Timsort, hızlı, hızlı (ortanca pivot), hızlı (üç yollu), hızlı (çift pivot), introsort, yığın, sayarak, basamak |
| Yol bulma | BFS, iki yönlü BFS, DFS, açgözlü (en iyi önce), Dijkstra, iki yönlü Dijkstra, Bellman-Ford (kuyruklu), A*, ağırlıklı A* |

- Her adımda sözde kodun çalışan satırı vurgulanır.
- Bulunulan adım cümleyle de anlatılır: "3. sıradaki 17, 4. sıradaki 9 ile karşılaştırıldı: ilki büyük."
- Karşılaştırma, yazma, incelenen hücre ve yol maliyeti sayılır.
- Her sıralamanın kararlı olup olmadığı, yani eşit değerlerin sırasını koruyup korumadığı yazar.
- Dizi hazır türlerden seçilebilir ya da "Kendi dizim" ile elle yazılabilir (2–80 sayı, 0–999); bağlantıya o da eklenir.
- "Bütün algoritmaları karşılaştır" tablosu, hepsinin ekrandaki dizide ya da haritadaki sayılarını yan yana gösterir.
- "Dizi büyüdükçe ne oluyor?" tablosu, her sıralamanın 10, 20, 40 ve 80 elemandaki adım sayısını ve dizi iki katına çıkınca adımların kaç katına çıktığını gösterir; O(n²) ile O(n log n) arasındaki fark böyle görülür.
- Haritaya duvar ve çamur çizilebilir; başlangıç ve hedef sürüklenebilir.
- Harita klavyeyle de çizilir: Tab ile haritaya geçince oklar imleci gezdirir, boşluk seçili zemini çizer, Shift ile oklar çizerek ilerler. Başlangıcın ya da hedefin üstünde boşluk onu eline alır, ikinci basış bırakır.
- Boşluk tuşu oynatır, ok tuşları (düğmelere tıkladıktan sonra da) bir adım ilerletir ya da geri alır.

## Denenecek karşılaştırmalar

- **Sıralı dizide eklemeli ve hızlı sıralama.** Eklemeli sıralama diziyi bir kez gezip hiçbir şey yazmadan biter; pivotu uçtan seçen hızlı sıralama ise en kötü haline, O(n²)'ye düşer.
- **Neredeyse sıralı dizide eklemeli ve hızlı sıralama.** Genelde yavaş bilinen eklemeli sıralama burada öne geçer.
- **Ters sıralı dizide eklemeli ve ikili eklemeli sıralama.** İkili arama karşılaştırmaları çok azaltır, yazma sayısı ise aynı kalır. Neredeyse sıralı dizide tersine, düz eklemeli daha az karşılaştırır.
- **Neredeyse sıralı dizide birleştirmeli ve doğal birleştirmeli sıralama.** Doğal birleştirmeli, dizideki hazır sıralı parçaları bulup onlardan başlar; sıralı ya da ters sıralı dizide tek tarama yeter. Python'un kullandığı Timsort bu fikre dayanır.
- **Rastgele dizide doğal birleştirmeli ve Timsort.** Rastgele dizide hazır parçalar çok kısadır. Timsort onları ikili eklemeyle uzatıp öyle birleştirir; daha az karşılaştırma ve daha az birleştirme turu yeter.
- **Neredeyse sıralı dizide kabarcık ve kokteyl sıralama.** Kokteyl sıralama sola doğru da tur attığı için yerinden kaymış küçük değerleri bir turda geri getirir.
- **Ters sıralı dizide kabarcık ve taraklı sıralama.** Taraklı sıralama kabarcığın aynısıdır, yalnızca önce uzaktaki elemanları karşılaştırır; sondaki küçük değerler tek adımda öne atlar.
- **Rastgele dizide seçmeli ve döngü sıralaması.** Döngü sıralaması her elemanı doğrudan son yerine yazar; daha çok karşılaştırır ama en az yazan karşılaştırmalı sıralamadır.
- **Sayarak sıralama ile herhangi biri.** Sayarak sıralama hiç karşılaştırma yapmaz; her elemanı bir kez okur, bir kez yazar.
- **Sayarak ve basamak sıralaması.** İkisi de karşılaştırma yapmaz. Basamak sıralaması diziyi her basamak için bir kez dolaştığından burada iki kat çok okur ve yazar, ama değer başına bir sayaç yerine yalnızca on kova kullanır.
- **Ters sıralı dizide hızlı ve birleştirmeli sıralama.** Pivot hep uçtan seçildiği için hızlı sıralama O(n²)'ye düşer.
- **Ters sıralı dizide hızlı ve ortanca pivotlu hızlı sıralama.** Pivotu baştaki, ortadaki ve sondaki elemanın ortancasından seçmek bu en kötü durumu ortadan kaldırır. Çok tekrarlı dizide ise ikisi de yavaşlar, çünkü eşit değerler pivotun hep aynı yanına düşer.
- **Çok tekrarlı dizide hızlı ve üç yollu hızlı sıralama.** Üç yollu bölme pivota eşit değerleri bir kerede yerine koyar; yalnızca birkaç farklı değer varken birkaç turda biter.
- **Rastgele dizide hızlı ve çift pivotlu hızlı sıralama.** İki pivot diziyi tek turda üçe böler, parçalar daha çabuk küçülür. Java'nın `Arrays.sort`'u sayıları bu yöntemle sıralar. Pivotlar burada uçtan seçildiği için sıralı dizide o da O(n²)'ye düşer.
- **Sıralı ya da ters sıralı dizide hızlı sıralama ve introsort.** Introsort hızlı sıralamayla başlar; bölmeler dengesiz gidince o parçayı yığın sıralamasına bırakır, böylece O(n²)'ye düşmez. C++'taki `std::sort` bu yöntemi kullanır.
- **Çamurlu arazide BFS ve Dijkstra.** BFS daha kısa, Dijkstra daha ucuz yolu bulabilir.
- **Boş haritada BFS ve iki yönlü BFS.** İkisi de en az adımlı yolu bulur; iki yönlü arama başlangıçtan ve hedeften yayılıp ortada buluştuğu için daha az hücre inceler.
- **Arazide Dijkstra ve iki yönlü Dijkstra.** İkisi de en ucuz yolu bulur; iki uçtan yayılan iki küçük alan, tek büyük alandan daha az hücre tutar. Çamur olduğunda ilk buluşma en ucuz yol olmayabilir, bu yüzden arama buluşunca hemen durmaz.
- **Arazide Dijkstra ve Bellman-Ford.** İkisi de en ucuz yolu bulur. Bellman-Ford hücreleri maliyet sırasıyla ele almadığı için çamurun ardındaki hücreleri yeniden inceler ve hedefi bulunca duramaz; her yeniden inceleme sayıya eklenir.
- **Boş haritada Dijkstra ve A\*.** İkisi de en ucuz yolu bulur, A* çok daha az hücre inceler.
- **Arazide açgözlü arama ve A\*.** Açgözlü arama yalnızca hedefe uzaklığa bakar; genelde çok daha az hücre inceler ama çoğu zaman daha pahalı bir yol bulur.
- **Arazide A\* ve ağırlıklı A\*.** Ağırlıklı A* hedefe uzaklığı iki kat sayar; daha az hücre inceler, bulduğu yol en ucuzun en çok iki katı pahalı olur.

Yarış, adım sayısını karşılaştırır. Gerçek çalışma süresi önbellek ve dil gibi etkenlere de bağlıdır.

## Nasıl çalışıyor

Adres çubuğu yarışın ayarlarını tutar (`?mod=siralama&a=shell&b=quick&dizi=nearly&n=80&tohum=q1w2`). Diziler ve haritalar bu tohumdan üretildiği için bağlantıyı açan kişi aynı yarışı görür. Elle yazılan dizi olduğu gibi (`&dizi=custom&degerler=5-3-8`), haritaya elle çizilenler ise tohumdan üretilen haritadan farkı olarak bağlantıya eklenir (`&cizim=…`). "Bağlantıyı kopyala" yarışın durduğu adımı da yazar (`&adim=120`); derste ya da soru sorarken tam o an gösterilebilir.

Her algoritma, yaptığı her işlemi bildiren bir JavaScript üreteci (`function*`). Adımlar baştan bir listeye alınır; ekrandaki görüntü, listenin ilk *k* adımı yeniden uygulanarak bulunur. Geri sarma da bu sayede ayrıca kod gerektirmez.

```
site/sorting.js      sıralama algoritmaları
site/share.js        paylaşılabilir bağlantı ve tohumlu rastgele sayı
site/pathfinding.js  yol bulma, labirent ve arazi üretimi
site/compare.js      bütün algoritmaların karşılaştırma tablosu
site/explain.js      adımların cümleyle anlatımı
site/keys.js         klavye kısayolları
site/app.js          arayüz ve çizim
tests/               Node testleri
```

Testler sıralamaların sonucunu, yolların geçerliliğini ve en ucuz yolu bulması gereken algoritmaların bulduğu maliyeti bağımsız bir Bellman-Ford çözümüyle karşılaştırarak doğrular.

## Çalıştırma

Kurulum ve bağımlılık yok.

```bash
python3 -m http.server -d site 8000   # http://localhost:8000
node --test tests/*.mjs
```
