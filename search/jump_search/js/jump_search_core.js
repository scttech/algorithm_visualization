/**
 * Jump Search — core algorithm
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison count the visualization layer needs instead of writing it to
 * the page itself.
 *
 * Assumes the input is sorted in ascending order, same as binary search.
 * Instead of halving the range, it jumps ahead in fixed-size blocks of
 * ~sqrt(n) until it finds a block whose last element is >= target, then
 * falls back to a linear scan within that block. This trades binary
 * search's O(log n) for O(sqrt n), but each step is a single forward jump
 * rather than a midpoint calculation — useful on data structures that are
 * cheap to step through but expensive to index into arbitrarily.
 *
 * onCompare is an optional hook invoked with the index currently being
 * examined plus the current block's [low, high] bounds and the array. It
 * may return a promise (e.g. to await a visualization delay); it is awaited
 * before the algorithm continues.
 *
 * @param {number[]} input
 * @param {number} target
 * @param {{onCompare?: (index: number, low: number, high: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{found: boolean, index: number, comparisons: number}>}
 */
async function jumpSearch(input, target, hooks = {}) {
  const {onCompare} = hooks;
  const arr = input.slice();
  const n = arr.length;
  let comparisons = 0;

  if (n === 0) {
    return {found: false, index: -1, comparisons};
  }

  const step = Math.max(1, Math.floor(Math.sqrt(n)));
  let blockStart = 0;
  let blockEnd = Math.min(step, n) - 1;

  // Jump phase: find the block that may contain the target
  while (true) {
    comparisons++;
    if (onCompare) {
      await onCompare(blockEnd, blockStart, blockEnd, arr);
    }

    if (arr[blockEnd] >= target || blockEnd === n - 1) {
      break;
    }

    blockStart = blockEnd + 1;
    blockEnd = Math.min(blockEnd + step, n - 1);
  }

  // Linear phase: scan the identified block
  for (let i = blockStart; i <= blockEnd; i++) {
    comparisons++;
    if (onCompare) {
      await onCompare(i, blockStart, blockEnd, arr);
    }

    if (arr[i] === target) {
      return {found: true, index: i, comparisons};
    }
  }

  return {found: false, index: -1, comparisons};
}
