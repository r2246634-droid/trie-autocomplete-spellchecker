/**
 * A binary min-heap with a caller-provided comparison function.
 */
export class CustomMinHeap {
  /**
   * @param {(a: any, b: any) => number} compare Negative means a has lower priority.
   */
  constructor(compare = (a, b) => a - b) {
    this.items = [];
    this.compare = compare;
  }

  /** @returns {number} */
  get size() {
    return this.items.length;
  }

  /** @returns {any|undefined} */
  peek() {
    return this.items[0];
  }

  /**
   * @param {any} value
   */
  push(value) {
    this.items.push(value);
    this.#bubbleUp(this.items.length - 1);
  }

  /** @returns {any|undefined} */
  pop() {
    if (this.items.length === 0) return undefined;
    const minimum = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0) {
      this.items[0] = last;
      this.#bubbleDown(0);
    }
    return minimum;
  }

  #bubbleUp(index) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[index], this.items[parent]) >= 0) break;
      [this.items[index], this.items[parent]] = [this.items[parent], this.items[index]];
      index = parent;
    }
  }

  #bubbleDown(index) {
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if (left < this.items.length && this.compare(this.items[left], this.items[smallest]) < 0) {
        smallest = left;
      }
      if (right < this.items.length && this.compare(this.items[right], this.items[smallest]) < 0) {
        smallest = right;
      }
      if (smallest === index) break;
      [this.items[index], this.items[smallest]] = [this.items[smallest], this.items[index]];
      index = smallest;
    }
  }
}
