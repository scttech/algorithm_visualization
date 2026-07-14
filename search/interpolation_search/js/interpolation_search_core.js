/**
 * Interpolation Search — core algorithm
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison count the visualization layer needs instead of writing it to
 * the page itself.
 *
 * Assumes the input is sorted in ascending order, same as binary search.
 * Instead of always probing the midpoint, it estimates where the target
 * *should* be using linear interpolation between the values at the current
 * low/high bounds — the same idea as flipping to the right page of a
 * phone book instead of always opening to the middle. On uniformly
 * distributed data this converges in O(log log n), dramatically fewer
 * comparisons than binary search. But the estimate is only as good as the
 * assumption that values are evenly spread between low and high — skewed
 * data (e.g. a tight cluster of values plus one outlier) can degrade it
 * toward O(n), no better than sequential search.
 *
 * onCompare is an optional hook invoked with the probed index plus the
 * current [low, high] bounds and the array. It may return a promise (e.g.
 * to await a visualization delay); it is awaited before the algorithm
 * continues.
 *
 * @param {number[]} input
 * @param {number} target
 * @param {{onCompare?: (index: number, low: number, high: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{found: boolean, index: number, comparisons: number}>}
 */
async function interpolationSearch(input, target, hooks = {}) {
  const {onCompare} = hooks;
  const arr = input.slice();
  let comparisons = 0;
  let low = 0;
  let high = arr.length - 1;

  while (low <= high && target >= arr[low] && target <= arr[high]) {
    const pos = arr[high] === arr[low]
      ? low
      : low + Math.floor((target - arr[low]) * (high - low) / (arr[high] - arr[low]));

    comparisons++;
    if (onCompare) {
      await onCompare(pos, low, high, arr);
    }

    if (arr[pos] === target) {
      return {found: true, index: pos, comparisons};
    } else if (arr[pos] < target) {
      low = pos + 1;
    } else {
      high = pos - 1;
    }
  }

  return {found: false, index: -1, comparisons};
}
