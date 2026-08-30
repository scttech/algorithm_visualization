/**
 * Binary Heap — core algorithm
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). A binary heap is a *complete* binary tree stored
 * without any pointers at all: for a node at array index i, its children
 * live at 2i+1 and 2i+2, and its parent at floor((i-1)/2) — the structure is
 * implicit in the indices, not built from linked nodes like the other pages
 * in trees/.
 *
 * Two operations, both O(log n) since they only ever move an element along
 * a single root-to-leaf path:
 * - Insert appends the new value at the end (the next free leaf position),
 *   then "sifts up": swaps it with its parent for as long as it has higher
 *   priority (smaller, for a min-heap; larger, for a max-heap).
 * - Extract removes the root (the highest-priority element), moves the
 *   last element into its place, then "sifts down": repeatedly swaps it
 *   with whichever child has higher priority, until neither does.
 *
 * onCompare/onSwap are optional hooks invoked with the two indices involved
 * plus the in-progress array, mirroring the sorting algorithms elsewhere in
 * this project. Either may return a promise; it is awaited before the
 * algorithm continues.
 */
function parentIndex(i) {
  return Math.floor((i - 1) / 2);
}

function leftIndex(i) {
  return 2 * i + 1;
}

function rightIndex(i) {
  return 2 * i + 2;
}

function hasHigherPriority(a, b, isMax) {
  return isMax ? a > b : a < b;
}

/**
 * @param {number[]} input
 * @param {number} value
 * @param {{isMax?: boolean, onCompare?: (i: number, j: number, arr: number[]) => any, onSwap?: (i: number, j: number, arr: number[]) => any}} [options]
 * @returns {Promise<{heap: number[], comparisons: number}>}
 */
async function heapInsert(input, value, options = {}) {
  const {isMax = true, onCompare, onSwap} = options;
  const arr = input.slice();
  arr.push(value);
  let comparisons = 0;

  let i = arr.length - 1;
  while (i > 0) {
    const p = parentIndex(i);
    comparisons++;
    if (onCompare) {
      await onCompare(i, p, arr);
    }
    if (!hasHigherPriority(arr[i], arr[p], isMax)) {
      break;
    }
    [arr[i], arr[p]] = [arr[p], arr[i]];
    if (onSwap) {
      await onSwap(i, p, arr);
    }
    i = p;
  }

  return {heap: arr, comparisons};
}

/**
 * @param {number[]} input
 * @param {{isMax?: boolean, onCompare?: (i: number, j: number, arr: number[]) => any, onSwap?: (i: number, j: number, arr: number[]) => any}} [options]
 * @returns {Promise<{heap: number[], extracted: number|null, comparisons: number}>}
 */
async function heapExtractRoot(input, options = {}) {
  const {isMax = true, onCompare, onSwap} = options;
  const arr = input.slice();
  let comparisons = 0;

  if (arr.length === 0) {
    return {heap: arr, extracted: null, comparisons};
  }

  const extracted = arr[0];
  const last = arr.pop();
  if (arr.length > 0) {
    arr[0] = last;

    let i = 0;
    while (true) {
      const l = leftIndex(i);
      const r = rightIndex(i);
      let best = i;

      if (l < arr.length) {
        comparisons++;
        if (onCompare) {
          await onCompare(l, best, arr);
        }
        if (hasHigherPriority(arr[l], arr[best], isMax)) {
          best = l;
        }
      }
      if (r < arr.length) {
        comparisons++;
        if (onCompare) {
          await onCompare(r, best, arr);
        }
        if (hasHigherPriority(arr[r], arr[best], isMax)) {
          best = r;
        }
      }
      if (best === i) {
        break;
      }
      [arr[i], arr[best]] = [arr[best], arr[i]];
      if (onSwap) {
        await onSwap(i, best, arr);
      }
      i = best;
    }
  }

  return {heap: arr, extracted, comparisons};
}

/** True if every parent has priority over both its children — the heap invariant. */
function isValidHeap(arr, isMax = true) {
  for (let i = 1; i < arr.length; i++) {
    if (hasHigherPriority(arr[i], arr[parentIndex(i)], isMax)) {
      return false;
    }
  }
  return true;
}

/** Converts the array representation into the {id,value,left,right} shape <algorithm-tree-chart> expects. */
function arrayToTree(arr) {
  if (arr.length === 0) {
    return null;
  }
  function build(i) {
    if (i >= arr.length) {
      return null;
    }
    return {id: String(i), value: arr[i], left: build(leftIndex(i)), right: build(rightIndex(i))};
  }
  return build(0);
}
