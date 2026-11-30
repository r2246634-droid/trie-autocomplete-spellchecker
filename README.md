# Akıllı Otomatik Tamamlama ve Yazım Denetimi

Bağımlılıksız HTML5, CSS3, ES6+ JavaScript ve Node.js uygulaması; Trie (ön ek ağacı) ile anlık tamamlama, frekans temelli sıralama ve Levenshtein uzaklığıyla yazım önerileri sunar.

## Çalıştırma

Node.js 18 veya üzeri gerekir. Harici paket kurulumu yoktur.

```powershell
node --test
node server.js
```

Tarayıcıda `http://127.0.0.1:4177` adresini açın. Alternatif olarak `npm start` ve `npm test` komutları kullanılabilir.

## Özellikler

- Genel/akademik veya yazılım sözlüğü; örnek, 100 ve 10.000 kelimelik veri seti.
- `Map` kullanan özel Trie düğümleri, budamalı silme ve seçilen önerinin frekansını artırma.
- Trie üzerinde dinamik programlama ile bulanık arama; not alanında tek tıkla düzeltme.
- Canlı ön ek yolu, kelime/düğüm sayısı, yaklaşık ön ek bellek tasarrufu ve arama benchmark tablosu.
- Yerel Node.js HTTP sunucusu ve `node:test` ile otomatik testler.

## Proje yapısı

```text
src/
  algorithms/fuzzySearch.js
  data/datasets.js
  structures/AutocompleteTrie.js
  structures/CustomMinHeap.js
  structures/TrieNode.js
tests/trie.test.js
app.js
index.html
server.js
styles.css
```

## Karmaşıklık

`L` aranan kelimenin/ön ekin uzunluğu, `N` sözlükteki kelime sayısı, `M` taranan Trie düğümü ve `K` saklanacak ilk sonuç sayısı olsun.

| İşlem | Süre | Açıklama |
|---|---:|---|
| Trie ekleme / tam arama / ön ek yolu | O(L) | Düğüm başına harita erişimi |
| Silme | O(L) | Aranan yol ve en fazla `L` düğümün budanması |
| İlk K öneri | O(M log K) | Alt ağacı dolaşma ve sınırlı min-heap; `M`, ön ek alt ağacının büyüklüğüdür |
| Lineer ön ek arama | O(N · L) | Kelimelerin ortak ön eki karşılaştırılır |
| İki kelimenin Levenshtein mesafesi | O(A · B) süre, O(min(A,B)) bellek | İki dinamik programlama satırı |
| Trie bulanık arama | O(V · Q) | Pruning uygulanır; `V` ziyaret edilen düğüm, `Q` sorgu uzunluğudur |

Trie ortak başlangıçları aynı düğümlerde saklar. Arayüzdeki yaklaşık bellek tasarrufu, tüm karakterleri bağımsız tutan modeldeki karakter düğümleri sayısı ile Trie düğüm sayısının karşılaştırılmasıdır; JavaScript nesne/harita baytlarının birebir ölçümü değildir.
