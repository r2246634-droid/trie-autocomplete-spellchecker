import test from 'node:test';
import assert from 'node:assert/strict';
import { AutocompleteTrie } from '../src/structures/AutocompleteTrie.js';
import { CustomMinHeap } from '../src/structures/CustomMinHeap.js';
import { findClosestWords, levenshteinDistance } from '../src/algorithms/fuzzySearch.js';
import { createDataset } from '../src/data/datasets.js';

test('insert ve exact search kelime bilgisini döndürür', () => {
  const trie = new AutocompleteTrie();
  assert.equal(trie.insert('Algoritma', 8, 'Teknoloji'), true);
  assert.deepEqual(trie.search('ALGORİTMA'), { word: 'algoritma', frequency: 8, category: 'Teknoloji' });
  assert.equal(trie.wordCount, 1);
});

test('var olan kelime yeniden eklenince frekans ve kategori güncellenir', () => {
  const trie = new AutocompleteTrie();
  trie.insert('veri', 3, 'Bilim');
  assert.equal(trie.insert('veri', 12, 'Teknoloji'), false);
  assert.deepEqual(trie.search('veri'), { word: 'veri', frequency: 12, category: 'Teknoloji' });
  assert.equal(trie.wordCount, 1);
});

test('başlangıç ön eki aranır; kelime olması gerekmez', () => {
  const trie = new AutocompleteTrie();
  trie.insert('algoritma');
  assert.equal(trie.startsWith('algo'), true);
  assert.equal(trie.search('algo'), null);
  assert.equal(trie.startsWith('xyz'), false);
  assert.equal(trie.startsWith(''), true);
});

test('delete kelimeyi kaldırır ve paylaşılmayan düğümleri budar', () => {
  const trie = new AutocompleteTrie();
  trie.insert('car');
  trie.insert('cart');
  const before = trie.nodeCount;
  assert.equal(trie.delete('cart'), true);
  assert.equal(trie.search('cart'), null);
  assert.equal(trie.search('car').word, 'car');
  assert.equal(trie.nodeCount, before - 1);
});

test('delete son kelimeyi silince tüm karakter düğümlerini budar', () => {
  const trie = new AutocompleteTrie();
  trie.insert('tek');
  assert.equal(trie.delete('tek'), true);
  assert.equal(trie.nodeCount, 1);
  assert.equal(trie.wordCount, 0);
});

test('olmayan kelime silme ağacı değiştirmez', () => {
  const trie = new AutocompleteTrie();
  trie.insert('veri');
  const nodes = trie.nodeCount;
  assert.equal(trie.delete('veriler'), false);
  assert.equal(trie.nodeCount, nodes);
});

test('frequency seçilen kelime için artırılır', () => {
  const trie = new AutocompleteTrie();
  trie.insert('bilgi', 4);
  assert.equal(trie.incrementFrequency('bilgi'), 5);
  assert.equal(trie.incrementFrequency('yok'), null);
});

test('getTopSuggestions frekansla sıralar ve K sınırını uygular', () => {
  const trie = new AutocompleteTrie();
  trie.insert('algoritma', 7);
  trie.insert('algı', 9);
  trie.insert('algoritmik', 9);
  trie.insert('başka', 100);
  assert.deepEqual(trie.getTopSuggestions('alg', 2).map(({ word }) => word), ['algı', 'algoritmik']);
});

test('top suggestions aynı frekansta Türkçe alfabetik sıralar', () => {
  const trie = new AutocompleteTrie();
  trie.insert('çözüm', 4);
  trie.insert('bilim', 4);
  assert.deepEqual(trie.getTopSuggestions('', 2).map(({ word }) => word), ['bilim', 'çözüm']);
});

test('CustomMinHeap ikili min-heap sırasını korur', () => {
  const heap = new CustomMinHeap();
  [7, 2, 9, 1, 4].forEach((value) => heap.push(value));
  assert.deepEqual(Array.from({ length: 5 }, () => heap.pop()), [1, 2, 4, 7, 9]);
  assert.equal(heap.pop(), undefined);
});

test('Levenshtein ekleme, silme, değiştirme ve Türkçe karakteri hesaplar', () => {
  assert.equal(levenshteinDistance('kitap', 'kitap'), 0);
  assert.equal(levenshteinDistance('algoritm', 'algoritma'), 1);
  assert.equal(levenshteinDistance('algortima', 'algoritma'), 2);
  assert.equal(levenshteinDistance('kedi', 'kesi'), 1);
  assert.equal(levenshteinDistance('cagri', 'çağrı'), 3);
});

test('fuzzy arama en yakın ve frekansı yüksek sonuçları önerir', () => {
  const trie = new AutocompleteTrie();
  trie.insert('algoritma', 90, 'Teknoloji');
  trie.insert('algoritmik', 20, 'Teknoloji');
  trie.insert('matematik', 80, 'Bilim');
  const suggestions = findClosestWords(trie, 'algortima', 2, 3);
  assert.equal(suggestions[0].word, 'algoritma');
  assert.equal(suggestions[0].distance, 2);
  assert.equal(suggestions.some(({ word }) => word === 'matematik'), false);
});

test('fuzzy arama mesafe eşiğinin dışındaki kelimeleri döndürmez', () => {
  const trie = new AutocompleteTrie();
  trie.insert('algoritma', 5);
  assert.deepEqual(findClosestWords(trie, 'xyz', 1), []);
});

test('veri seti istenen 10.000 kelimeyi benzersiz olarak üretir', () => {
  const entries = createDataset('general', 10000);
  assert.equal(entries.length, 10000);
  assert.equal(new Set(entries.map(([word]) => word)).size, 10000);
});

test('10.000 kelimelik Trie arama ve fuzzy sorgularını tamamlar', () => {
  const trie = new AutocompleteTrie();
  for (const [word, frequency, category] of createDataset('software', 10000)) {
    trie.insert(word, frequency, category);
  }
  const started = performance.now();
  assert.ok(trie.getTopSuggestions('alg', 5).length > 0);
  assert.equal(findClosestWords(trie, 'algortima', 2, 5)[0].word, 'algoritma');
  assert.ok(performance.now() - started < 5000, '10.000 kelimelik sorgular 5 saniyeden kısa sürmeli');
  assert.equal(trie.wordCount, 10000);
});
