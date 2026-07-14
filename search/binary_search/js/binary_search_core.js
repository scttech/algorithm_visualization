/**
 * Binary Search — core algorithm
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison count the visualization layer needs instead of writing it to
 * the page itself.
 *
 * Assumes the input is sorted in ascending order. Each step compares the
 * target against the midpoint of the current [low, high] range and discards
 * the half that can't contain it, so a miss only requires ~log2(n)
 * comparisons instead of scanning every element. Running it against unsorted
 * input is not guaranteed to find a value that is actually present, or may
 * report one that isn't there — the visualization layer is responsible for
 * warning the user when that precondition doesn't hold.
 *
 * onCompare is an optional hook invoked with the midpoint index plus the
 * current low/high bounds and the array. It may return a promise (e.g. to
 * await a visualization delay); it is awaited before the algorithm
 * continues.
 *
 * @param {number[]} input
 * @param {number} target
 * @param {{onCompare?: (mid: number, low: number, high: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{found: boolean, index: number, comparisons: number}>}
 */
async function binarySearch(input, target, hooks = {}) {
  const {onCompare} = hooks;
  const arr = input.slice();
  let comparisons = 0;
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    comparisons++;
    if (onCompare) {
      await onCompare(mid, low, high, arr);
    }

    if (arr[mid] === target) {
      return {found: true, index: mid, comparisons};
    } else if (arr[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return {found: false, index: -1, comparisons};
}
