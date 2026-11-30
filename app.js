import { AutocompleteTrie, normalizeWord } from './src/structures/AutocompleteTrie.js';
import { findClosestWords } from './src/algorithms/fuzzySearch.js';
import { createDataset, datasetOptions } from './src/data/datasets.js';

const $ = (selector) => document.querySelector(selector);
const elements = {
  mode: $('#modeSelect'), size: $('#sizeSelect'), distance: $('#distanceSelect'),
  search: $('#searchInput'), suggestions: $('#suggestions'), hint: $('#searchHint'),
  timing: $('#searchTiming'), editor: $('#editor'), errorCount: $('#errorCount'),
  form: $('#dictionaryForm'), word: $('#wordInput'), category: $('#categoryInput'),
  delete: $('#deleteButton'), message: $('#dictionaryMessage'), prefix: $('#treePrefix'),
  tree: $('#treeView'), nodes: $('#nodeCount'), words: $('#wordCount'),
  saving: $('#memorySaving'), memoryBar: $('#memoryBar'), pathMessage: $('#pathMessage'),
  ranking: $('#rankingList'), rankingScope: $('#rankingScope'),
  categories: $('#categoryList'), categoryCount: $('#categoryCount'),
  benchmarks: $('#benchmarkRows'), toast: $('#toast'), refresh: $('#refreshButton')
};

let trie = new AutocompleteTrie();
let activeMode = 'general';
let toastTimer;
let editorText = elements.editor.innerText;
const benchmarkCache = new Map();

function buildTrie(entries) {
  const next = new AutocompleteTrie();
  for (const [word, frequency, category] of entries) next.insert(word, frequency, category);
  return next;
}

function selectedDataset() {
  const size = elements.size.value;
  if (size === 'sample') return datasetOptions[activeMode];
  return createDataset(activeMode, Number(size));
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove('show'), 2200);
}

function loadDictionary() {
  trie = buildTrie(selectedDataset());
  benchmarkCache.clear();
  refreshEverything();
  renderSuggestions(elements.search.value);
  showToast(`${trie.wordCount.toLocaleString('tr-TR')} kelimelik sözlük yüklendi`);
}

function renderSuggestions(rawQuery = '') {
  const query = normalizeWord(rawQuery);
  const started = performance.now();
  const words = query ? trie.getTopSuggestions(query, 5) : [];
  const fuzzy = query && words.length === 0
    ? findClosestWords(trie, query, Number(elements.distance.value), 4)
    : [];
  elements.timing.textContent = `${(performance.now() - started).toFixed(2)} ms`;
  elements.suggestions.replaceChildren();

  if (!query) {
    elements.hint.textContent = 'Öneriler yazdıkça güncellenir';
    elements.suggestions.innerHTML = '<div class="empty-suggestions">Başlamak için bir kelime veya ön ek yazın</div>';
    return;
  }
  if (words.length) {
    elements.hint.textContent = `${words.length} öneri · frekansa göre sıralandı`;
    for (const entry of words) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'suggestion';
      button.innerHTML = `<span class="suggestion-icon">↳</span><span class="suggestion-text"><strong></strong><small>Önerilen kelime</small></span><span class="category-tag"></span><span class="frequency"></span>`;
      button.querySelector('strong').textContent = entry.word;
      button.querySelector('.category-tag').textContent = entry.category;
      button.querySelector('.frequency').textContent = entry.frequency;
      button.addEventListener('click', () => {
        trie.incrementFrequency(entry.word);
        elements.search.value = entry.word;
        renderSuggestions(entry.word);
        refreshInsights();
        renderTree(entry.word);
      });
      elements.suggestions.append(button);
    }
    return;
  }
  if (fuzzy.length) {
    elements.hint.textContent = 'Bunu mu demek istediniz?';
    for (const entry of fuzzy) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'suggestion';
      button.innerHTML = `<span class="suggestion-icon">✦</span><span class="suggestion-text"><strong></strong><small>${entry.distance} düzenleme adımı</small></span><span class="category-tag"></span><span class="frequency"></span>`;
      button.querySelector('strong').textContent = entry.word;
      button.querySelector('.category-tag').textContent = entry.category;
      button.querySelector('.frequency').textContent = entry.frequency;
      button.addEventListener('click', () => {
        trie.incrementFrequency(entry.word);
        elements.search.value = entry.word;
        renderSuggestions(entry.word);
        refreshInsights();
        renderTree(entry.word);
      });
      elements.suggestions.append(button);
    }
    return;
  }
  elements.hint.textContent = 'Eşleşme veya yakın öneri bulunamadı';
  elements.suggestions.innerHTML = '<div class="empty-suggestions">Bu ön ek sözlükte bulunamadı</div>';
}

function renderTree(prefix = '') {
  const normalized = normalizeWord(prefix);
  elements.prefix.textContent = normalized ? `ROOT → ${Array.from(normalized).join(' → ').toLocaleUpperCase('tr-TR')}` : 'ROOT';
  elements.tree.replaceChildren();
  const root = document.createElement('span');
  root.className = 'tree-node root';
  root.textContent = 'ROOT';
  elements.tree.append(root);
  let node = trie.root;
  let connected = true;
  for (const character of Array.from(normalized).slice(0, 12)) {
    const arrow = document.createElement('span');
    arrow.className = 'tree-arrow';
    arrow.textContent = '→';
    elements.tree.append(arrow);
    node = connected ? node.children.get(character) : null;
    connected = Boolean(node);
    const item = document.createElement('span');
    item.className = `tree-node ${connected ? 'active' : ''}${connected && node.isEndOfWord ? ' end' : ''}`;
    item.textContent = character.toLocaleUpperCase('tr-TR');
    elements.tree.append(item);
  }
  if (normalized.length > 12) {
    const more = document.createElement('span');
    more.className = 'tree-empty';
    more.textContent = `+${Array.from(normalized).length - 12} harf`;
    elements.tree.append(more);
  }
  if (normalized && !trie.startsWith(normalized)) {
    const missing = document.createElement('span');
    missing.className = 'tree-empty';
    missing.textContent = 'Bu yol sözlükte yok';
    elements.tree.append(missing);
  }
  elements.pathMessage.textContent = normalized
    ? (trie.startsWith(normalized) ? 'Ön ek yolu Trie içinde vurgulandı' : 'Girilen ön ek için yol bulunamadı')
    : 'Arama kutusuna bir ön ek yazın';
  updateStats();
}

function updateStats() {
  const allWords = trie.getAllWords();
  const uncompressedCharacters = allWords.reduce((sum, entry) => sum + Array.from(entry.word).length, 1);
  const saving = uncompressedCharacters ? Math.max(0, (1 - trie.nodeCount / uncompressedCharacters) * 100) : 0;
  elements.nodes.textContent = trie.nodeCount.toLocaleString('tr-TR');
  elements.words.textContent = trie.wordCount.toLocaleString('tr-TR');
  elements.saving.textContent = `${saving.toFixed(1)}%`;
  elements.memoryBar.style.width = `${Math.min(100, saving)}%`;
}

function refreshInsights() {
  const prefix = normalizeWord(elements.search.value);
  const entries = prefix ? trie.getTopSuggestions(prefix, 5) : trie.getTopSuggestions('', 5);
  elements.rankingScope.textContent = prefix && entries.length ? `“${prefix}” ön eki` : 'Tüm sözlük';
  elements.ranking.replaceChildren();
  entries.forEach((entry, index) => {
    const item = document.createElement('li');
    item.innerHTML = '<span class="rank-number"></span><span class="rank-word"></span><span class="rank-frequency"></span>';
    item.children[0].textContent = String(index + 1).padStart(2, '0');
    item.children[1].textContent = entry.word;
    item.children[2].textContent = entry.frequency;
    elements.ranking.append(item);
  });
  const counts = new Map();
  for (const entry of trie.getAllWords()) counts.set(entry.category, (counts.get(entry.category) || 0) + 1);
  const categories = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  elements.categoryCount.textContent = `${categories.length} kategori`;
  elements.categories.replaceChildren();
  for (const [category, count] of categories.slice(0, 6)) {
    const chip = document.createElement('span');
    chip.className = 'category-chip';
    chip.append(document.createTextNode(category));
    const total = document.createElement('b');
    total.textContent = count;
    chip.append(total);
    elements.categories.append(chip);
  }
}

function measureBenchmarks(mode) {
  if (benchmarkCache.has(mode)) return benchmarkCache.get(mode);
  const result = [];
  for (const count of [100, 10000]) {
    const data = createDataset(mode, count);
    const benchmarkTrie = buildTrie(data);
    const prefix = mode === 'software' ? 'alg' : 'bil';
    const typo = mode === 'software' ? 'algortima' : 'bilgii';
    const repetitions = count === 100 ? 120 : 35;
    const measure = (operation, runs = repetitions) => {
      const start = performance.now();
      for (let index = 0; index < runs; index += 1) operation();
      const average = (performance.now() - start) / runs;
      return average < 0.001 ? '<0.001' : average.toFixed(3);
    };
    result.push({
      count,
      trie: measure(() => benchmarkTrie.startsWith(prefix)),
      linear: measure(() => data.filter(([word]) => word.startsWith(prefix))),
      fuzzy: measure(() => findClosestWords(benchmarkTrie, typo, 1, 5), count === 100 ? 16 : 8)
    });
  }
  benchmarkCache.set(mode, result);
  return result;
}

function renderBenchmarks() {
  const results = measureBenchmarks(activeMode);
  elements.benchmarks.replaceChildren();
  for (const result of results) {
    const row = document.createElement('tr');
    row.innerHTML = '<td></td><td></td><td></td><td></td>';
    row.children[0].textContent = `${result.count.toLocaleString('tr-TR')} kelime`;
    row.children[1].textContent = `${result.trie} ms`;
    row.children[2].textContent = `${result.linear} ms`;
    row.children[3].textContent = `${result.fuzzy} ms`;
    elements.benchmarks.append(row);
  }
}

function refreshEverything() {
  renderTree(elements.search.value);
  refreshInsights();
  renderBenchmarks();
}

function getCaretOffset(element) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || !element.contains(selection.anchorNode)) return element.innerText.length;
  const range = selection.getRangeAt(0).cloneRange();
  range.selectNodeContents(element);
  range.setEnd(selection.anchorNode, selection.anchorOffset);
  return range.toString().length;
}

function setCaretOffset(element, offset) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  let remaining = offset;
  while (current && remaining > current.textContent.length) {
    remaining -= current.textContent.length;
    current = walker.nextNode();
  }
  const range = document.createRange();
  if (current) range.setStart(current, Math.min(remaining, current.textContent.length));
  else {
    range.selectNodeContents(element);
    range.collapse(false);
  }
  range.collapse(true);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function spellcheckEditor(caret = null) {
  const text = elements.editor.innerText.replace(/\r/g, '');
  editorText = text;
  const fragment = document.createDocumentFragment();
  const tokenPattern = /[\p{L}\p{N}]+(?:[.'’][\p{L}\p{N}]+)*/gu;
  let offset = 0;
  let errors = 0;
  for (const match of text.matchAll(tokenPattern)) {
    const start = match.index;
    if (start > offset) fragment.append(document.createTextNode(text.slice(offset, start)));
    const token = match[0];
    const normalized = normalizeWord(token);
    const isCorrect = trie.search(normalized);
    if (isCorrect) {
      fragment.append(document.createTextNode(token));
    } else {
      const closest = findClosestWords(trie, normalized, Number(elements.distance.value), 1)[0];
      if (closest) {
        const marked = document.createElement('span');
        marked.className = 'misspelled';
        marked.dataset.word = token;
        marked.dataset.suggestion = closest.word;
        marked.dataset.start = String(start);
        marked.title = `“${closest.word}” olarak değiştir`;
        marked.textContent = token;
        fragment.append(marked);
        errors += 1;
      } else {
        fragment.append(document.createTextNode(token));
      }
    }
    offset = start + token.length;
  }
  if (offset < text.length) fragment.append(document.createTextNode(text.slice(offset)));
  if (text.length === 0) fragment.append(document.createElement('br'));
  elements.editor.replaceChildren(fragment);
  elements.errorCount.textContent = `${errors} hata`;
  if (caret !== null) setCaretOffset(elements.editor, caret);
}

function replaceEditorWord(markedWord) {
  const fullText = editorText;
  const needle = markedWord.dataset.word;
  const index = Number(markedWord.dataset.start);
  if (!Number.isInteger(index) || fullText.slice(index, index + needle.length) !== needle) return;
  const replacement = markedWord.dataset.suggestion;
  const updated = fullText.slice(0, index) + replacement + fullText.slice(index + needle.length);
  elements.editor.textContent = updated;
  editorText = updated;
  spellcheckEditor(index + replacement.length);
  trie.incrementFrequency(replacement);
  refreshEverything();
}

elements.search.addEventListener('input', () => {
  renderSuggestions(elements.search.value);
  renderTree(elements.search.value);
  refreshInsights();
});
elements.distance.addEventListener('change', () => {
  renderSuggestions(elements.search.value);
  spellcheckEditor(getCaretOffset(elements.editor));
});
elements.mode.addEventListener('change', () => {
  activeMode = elements.mode.value;
  loadDictionary();
});
elements.size.addEventListener('change', loadDictionary);
elements.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const word = normalizeWord(elements.word.value);
  if (!word) return;
  const added = trie.insert(word, 1, elements.category.value);
  elements.message.textContent = added ? `“${word}” sözlüğe eklendi.` : `“${word}” güncellendi.`;
  elements.word.value = '';
  refreshEverything();
  spellcheckEditor(getCaretOffset(elements.editor));
});
elements.delete.addEventListener('click', () => {
  const word = normalizeWord(elements.word.value);
  if (!word) {
    elements.message.textContent = 'Silmek için kelime alanına bir sözcük yazın.';
    return;
  }
  const removed = trie.delete(word);
  elements.message.textContent = removed ? `“${word}” sözlükten silindi.` : `“${word}” sözlükte bulunamadı.`;
  refreshEverything();
  spellcheckEditor(getCaretOffset(elements.editor));
});
elements.editor.addEventListener('input', () => spellcheckEditor(getCaretOffset(elements.editor)));
elements.editor.addEventListener('click', (event) => {
  const marked = event.target.closest('.misspelled');
  if (marked) replaceEditorWord(marked);
});
elements.refresh.addEventListener('click', refreshEverything);
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    elements.search.focus();
  }
});

loadDictionary();
spellcheckEditor();
