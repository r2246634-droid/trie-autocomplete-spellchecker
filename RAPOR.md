# Teknik Rapor

## Amaç ve mimari

Uygulama, bir sözlükte hızlı ön ek araması ve yazım hatası düzeltmesi yapmak için harici bağımlılık olmadan geliştirilmiştir. Tarayıcı arayüzü ES modüllerini kullanır; Node.js sunucusu yalnızca yerleşik `http`, `fs` ve `path` modüllerine dayanır.

### Trie / Prefix Tree

`AutocompleteTrie`, her karakter için `Map<string, TrieNode>` kullanır. Kelime sonundaki düğüm frekans ve kategori metaverisini taşır. Ekleme, tam arama, ön ek arama ve frekans artırma O(L) beklenen sürededir. Silme, hedef yolu O(L) sürede bulur ve başka kelimeye ait olmayan yaprak düğümleri geriye doğru budar. Top-K öneri için yalnızca istenen ön ekin alt ağacı taranır ve `CustomMinHeap` ile K sınırı korunur: O(M log K).

### Levenshtein bulanık araması

Levenshtein uzaklığı ekleme, silme ve değiştirme maliyetlerini dinamik programlama matrisiyle hesaplar. Tam kelime karşılaştırması O(A·B) süre ve iki satır saklandığı için O(min(A,B)) ek bellek kullanır. Trie bulanık aramasında her karakter için DP satırı güncellenir; satırın en küçük değeri eşik üstündeyse o dal taranmaz. Böylece pratik maliyet ziyaret edilen düğüm ve sorgu uzunluğuna bağlıdır; en kötü durum O(V·Q).

### Bellek paylaşımı

Ortak önekli sözcükler Trie'de başlangıç düğümlerini paylaşır. Örneğin `veri` ve `veritabanı` kelimelerinin `veri` yolu ortak tutulur. Panelde gösterilen oran, sözlük karakterlerinin ayrı düğümlerde tutulacağı temel yaklaşım ile Trie düğüm sayısı arasındaki yaklaşık farktır; çalışma zamanı heap ölçümü veya gerçek bayt tasarrufu değildir.

### Benchmark ve test

Arayüz; 100 ve 10.000 kelimelik sözlükler için Trie önek sorgusu, `Array.filter` lineer tarama ve bulanık arama ortalama sürelerini tarayıcı `performance.now()` API'siyle ölçer. Sonuçlar çalışma ortamına ve makine yüküne bağlıdır. `node --test` testleri ekleme, arama, düğüm budama, sıralama, heap, Levenshtein, fuzzy öneriler ve 10.000 kayıtlı çalışma ölçeğini doğrular.

## Sınırlamalar

- Büyük test veri setindeki üretilen kayıtlar algoritmik benchmark için deterministik türetilmiştir; gerçek dil korpusu değildir.
- Bellek tasarrufu karakter düğümü sayısına dayalı yaklaşık orandır.
- Uygulama verileri bellekte yaşar; sayfa yenilenince kullanıcı eklemeleri ve artan frekanslar sıfırlanır.
