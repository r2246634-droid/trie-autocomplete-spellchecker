/**
 * A single character node in an autocomplete trie.
 */
export class TrieNode {
  /**
   * @param {string} character Character represented by this node.
   */
  constructor(character = '') {
    /** @type {Map<string, TrieNode>} */
    this.children = new Map();
    /** @type {boolean} */
    this.isEndOfWord = false;
    /** @type {number} */
    this.frequency = 0;
    /** @type {string} */
    this.category = '';
    /** @type {string} */
    this.character = character;
  }
}
