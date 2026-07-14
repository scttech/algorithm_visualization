/**
 * Exponential Search — core algorithm
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison count the visualization layer needs instead of writing it to
 * the page itself.
 *
 * Assumes the input is sorted in ascending order, same as binary search.
 * It first finds a range that must contain the target by doubling a bound
 * (1, 2, 4, 8, ...) until the element there is >= target or the array ends,
 * then binary searches within that range. The doubling phase means the
 * total cost is O(log i) where i is the target's index, rather than
 * O(log n) — useful when the target is expected to be near the front of a
 * very large (or unbounded) sorted sequence, since it doesn't need to know
 * the array's length up front the way binary search does.
 *
 * onCompare is an optional hook invoked with the index currently being
 * examined plus the current [low, high] bounds and the array — the doubling
 * phase's [0, bound] range for the first comparisons, then the binary
 * search's shrinking range for the rest. It may return a promise (e.g. to
 * await a visualization delay); it is awaited before the algorithm
 * continues.
 *
 * @param {number[]} input
 * @param {number} target
 * @param {{onCompare?: (index: number, low: number, high: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{found: boolean, index: number, comparisons: number}>}
 */
async function exponentialSearch(input, target, hooks = {}) {
  const {onCompare} = hooks;
  const arr = input.slice();
  const n = arr.length;
  let comparisons = 0;

  if (n === 0) {
    return {found: false, index: -1, comparisons};
  }

  comparisons++;
  if (onCompare) {
    await onCompare(0, 0, 0, arr);
  }
  if (arr[0] === target) {
    return {found: true, index: 0, comparisons};
  }

  let bound = 1;
  while (bound < n) {
    comparisons++;
    if (onCompare) {
      await onCompare(bound, 0, Math.min(bound, n - 1), arr);
    }

    if (arr[bound] >= target) {
      break;
    }
    bound *= 2;
  }

  let low = Math.floor(bound / 2);
  let high = Math.min(bound, n - 1);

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
