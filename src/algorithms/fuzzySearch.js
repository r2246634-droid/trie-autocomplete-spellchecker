import { CustomMinHeap } from '../structures/CustomMinHeap.js';
import { normalizeWord } from '../structures/AutocompleteTrie.js';

/**
 * Calculates Levenshtein edit distance using two dynamic-programming rows.
 * @param {string} first
 * @param {string} second
 * @returns {number}
 */
export function levenshteinDistance(first, second) {
  const left = Array.from(normalizeWord(first));
  const right = Array.from(normalizeWord(second));
  if (left.length > right.length) return levenshteinDistance(second, first);
  let previous = Array.from({ length: left.length + 1 }, (_, index) => index);
  for (let row = 1; row <= right.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= left.length; column += 1) {
      const cost = left[column - 1] === right[row - 1] ? 0 : 1;
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + cost
      );
    }
    previous = current;
  }
  return previous[left.length];
}

/**
 * Finds frequency-ranked dictionary matches within an edit-distance threshold.
 * Trie traversal computes each next DP row incrementally and prunes distant branches.
 * @param {import('../structures/AutocompleteTrie.js').AutocompleteTrie} trie
 * @param {string} query
 * @param {number} [maxDistance=1]
 * @param {number} [limit=5]
 * @returns {Array<{word: string, frequency: number, category: string, distance: number}>}
 */
export function findClosestWords(trie, query, maxDistance = 1, limit = 5) {
  const target = Array.from(normalizeWord(query));
  const threshold = Math.max(0, Math.floor(maxDistance));
  const resultLimit = Math.max(0, Math.floor(limit));
  if (target.length === 0 || resultLimit === 0) return [];

  const compareWorstFirst = (a, b) =>
    b.distance - a.distance ||
    a.frequency - b.frequency ||
    b.word.localeCompare(a.word, 'tr');
  const heap = new CustomMinHeap(compareWorstFirst);
  const initialRow = Array.from({ length: target.length + 1 }, (_, index) => index);
  const stack = [{ node: trie.root, word: '', row: initialRow }];

  while (stack.length > 0) {
    const current = stack.pop();
    for (const [character, child] of current.node.children) {
      const row = [current.row[0] + 1];
      let minimum = row[0];
      for (let column = 1; column <= target.length; column += 1) {
        const cost = target[column - 1] === character ? 0 : 1;
        row[column] = Math.min(
          row[column - 1] + 1,
          current.row[column] + 1,
          current.row[column - 1] + cost
        );
        minimum = Math.min(minimum, row[column]);
      }
      const word = current.word + character;
      if (child.isEndOfWord && row[target.length] <= threshold) {
        heap.push({
          word,
          frequency: child.frequency,
          category: child.category,
          distance: row[target.length]
        });
        if (heap.size > resultLimit) heap.pop();
      }
      if (minimum <= threshold) stack.push({ node: child, word, row });
    }
  }

  const results = [];
  while (heap.size > 0) results.push(heap.pop());
  return results.sort((a, b) =>
    a.distance - b.distance ||
    b.frequency - a.frequency ||
    a.word.localeCompare(b.word, 'tr'));
}
