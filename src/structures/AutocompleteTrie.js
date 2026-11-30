import { TrieNode } from './TrieNode.js';
import { CustomMinHeap } from './CustomMinHeap.js';

/**
 * Normalizes text consistently for Turkish words while preserving their letters.
 * @param {string} value
 * @returns {string}
 */
export function normalizeWord(value) {
  return String(value).trim().toLocaleLowerCase('tr-TR');
}

/**
 * Prefix tree supporting dictionary operations and frequency-ranked suggestions.
 */
export class AutocompleteTrie {
  constructor() {
    this.root = new TrieNode();
    this.wordCount = 0;
    this.nodeCount = 1;
  }

  /**
   * Adds or updates a word in the trie.
   * @param {string} word
   * @param {number} [frequency=1]
   * @param {string} [category='Genel']
   * @returns {boolean} Whether a new word was added.
   */
  insert(word, frequency = 1, category = 'Genel') {
    const normalized = normalizeWord(word);
    if (!normalized) return false;
    let node = this.root;
    for (const character of Array.from(normalized)) {
      if (!node.children.has(character)) {
        node.children.set(character, new TrieNode(character));
        this.nodeCount += 1;
      }
      node = node.children.get(character);
    }
    const isNewWord = !node.isEndOfWord;
    if (isNewWord) this.wordCount += 1;
    node.isEndOfWord = true;
    node.frequency = Math.max(0, Number.isFinite(Number(frequency)) ? Number(frequency) : 1);
    node.category = category || 'Genel';
    return isNewWord;
  }

  /**
   * Returns dictionary data for an exact match, or null.
   * @param {string} word
   * @returns {{word: string, frequency: number, category: string}|null}
   */
  search(word) {
    const normalized = normalizeWord(word);
    const node = this.#findNode(normalized);
    return node && node.isEndOfWord
      ? { word: normalized, frequency: node.frequency, category: node.category }
      : null;
  }

  /**
   * @param {string} prefix
   * @returns {boolean}
   */
  startsWith(prefix) {
    const normalized = normalizeWord(prefix);
    return normalized.length === 0 || this.#findNode(normalized) !== null;
  }

  /**
   * Removes a word and prunes nodes that no longer lead to another word.
   * @param {string} word
   * @returns {boolean} Whether the word existed and was removed.
   */
  delete(word) {
    const normalized = normalizeWord(word);
    if (!normalized) return false;
    const characters = Array.from(normalized);
    const path = [];
    let node = this.root;
    for (const character of characters) {
      const child = node.children.get(character);
      if (!child) return false;
      path.push({ parent: node, character, child });
      node = child;
    }
    if (!node.isEndOfWord) return false;
    node.isEndOfWord = false;
    node.frequency = 0;
    node.category = '';
    this.wordCount -= 1;
    for (let index = path.length - 1; index >= 0; index -= 1) {
      const { parent, character, child } = path[index];
      if (child.isEndOfWord || child.children.size > 0) break;
      parent.children.delete(character);
      this.nodeCount -= 1;
    }
    return true;
  }

  /**
   * Increases a word's popularity after a suggestion is selected.
   * @param {string} word
   * @returns {number|null} The updated frequency, or null if absent.
   */
  incrementFrequency(word) {
    const normalized = normalizeWord(word);
    const node = this.#findNode(normalized);
    if (!node || !node.isEndOfWord) return null;
    node.frequency += 1;
    return node.frequency;
  }

  /**
   * Returns the highest-frequency words below a prefix in O(S log K) time.
   * @param {string} prefix
   * @param {number} k
   * @returns {Array<{word: string, frequency: number, category: string}>}
   */
  getTopSuggestions(prefix, k = 5) {
    const normalized = normalizeWord(prefix);
    const start = this.#findNode(normalized);
    const limit = Math.max(0, Math.floor(k));
    if (!start || limit === 0) return [];
    const compareWorstFirst = (a, b) =>
      a.frequency - b.frequency || b.word.localeCompare(a.word, 'tr');
    const heap = new CustomMinHeap(compareWorstFirst);
    const stack = [{ node: start, word: normalized }];
    while (stack.length > 0) {
      const current = stack.pop();
      if (current.node.isEndOfWord) {
        heap.push({
          word: current.word,
          frequency: current.node.frequency,
          category: current.node.category
        });
        if (heap.size > limit) heap.pop();
      }
      for (const [character, child] of current.node.children) {
        stack.push({ node: child, word: current.word + character });
      }
    }
    const results = [];
    while (heap.size > 0) results.push(heap.pop());
    return results.sort((a, b) =>
      b.frequency - a.frequency || a.word.localeCompare(b.word, 'tr'));
  }

  /**
   * Lists every stored word, primarily for dictionary management and analysis.
   * @returns {Array<{word: string, frequency: number, category: string}>}
   */
  getAllWords() {
    return this.getTopSuggestions('', this.wordCount);
  }

  /**
   * @param {string} word
   * @returns {TrieNode|null}
   */
  #findNode(word) {
    let node = this.root;
    for (const character of Array.from(word)) {
      node = node.children.get(character);
      if (!node) return null;
    }
    return node;
  }
}
