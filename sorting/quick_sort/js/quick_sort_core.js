/**
 * Quick Sort (core algorithm)
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison/swap counts the visualization layer needs instead of writing
 * them to the page itself.
 *
 * Uses Lomuto partitioning with the last element of each range as the
 * pivot: elements smaller than the pivot are swapped forward into a
 * growing "less than pivot" region, then the pivot is swapped into its
 * final sorted position between the two partitions.
 *
 * onCompare/onSwap are optional hooks invoked with the indices being acted
 * on plus the in-progress array. Either may return a promise (e.g. to await
 * a visualization delay); it is awaited before the algorithm continues.
 *
 * @param {number[]} input
 * @param {{onCompare?: (i: number, j: number, arr: number[]) => any, onSwap?: (i: number, j: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{sorted: number[], comparisons: number, swaps: number}>}
 */
async function quickSort(input, hooks = {}) {
  const {onCompare, onSwap} = hooks;
  const arr = input.slice();
  let comparisons = 0;
  let swaps = 0;

  async function swapIndices(i, j) {
    if (i === j) {
      return;
    }
    [arr[i], arr[j]] = [arr[j], arr[i]];
    swaps++;
    if (onSwap) {
      await onSwap(i, j, arr);
    }
  }

  async function partition(lo, hi) {
    const pivot = arr[hi];
    let i = lo;

    for (let j = lo; j < hi; j++) {
      comparisons++;
      if (onCompare) {
        await onCompare(j, hi, arr);
      }

      if (arr[j] < pivot) {
        await swapIndices(i, j);
        i++;
      }
    }

    await swapIndices(i, hi);
    return i;
  }

  async function sort(lo, hi) {
    if (lo >= hi) {
      return;
    }
    const p = await partition(lo, hi);
    await sort(lo, p - 1);
    await sort(p + 1, hi);
  }

  await sort(0, arr.length - 1);

  return {sorted: arr, comparisons, swaps};
}
