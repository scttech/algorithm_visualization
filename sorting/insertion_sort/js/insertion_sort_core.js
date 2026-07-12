/**
 * Insertion Sort (core algorithm)
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison/swap counts the visualization layer needs instead of writing
 * them to the page itself.
 *
 * Builds a sorted prefix one element at a time: each new element is walked
 * left via adjacent swaps until it reaches a neighbor that isn't larger than
 * it, which naturally stops after a single comparison on already-sorted
 * data. This swap-based walk visualizes the same way as bubble/selection
 * sort while remaining a standard insertion sort.
 *
 * onCompare/onSwap are optional hooks invoked with the indices being acted
 * on plus the in-progress array. Either may return a promise (e.g. to await
 * a visualization delay); it is awaited before the algorithm continues.
 *
 * @param {number[]} input
 * @param {{onCompare?: (i: number, j: number, arr: number[]) => any, onSwap?: (i: number, j: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{sorted: number[], comparisons: number, swaps: number}>}
 */
async function insertionSort(input, hooks = {}) {
  const {onCompare, onSwap} = hooks;
  const arr = input.slice();
  let comparisons = 0;
  let swaps = 0;

  for (let i = 1; i < arr.length; i++) {
    let j = i;

    while (j > 0) {
      comparisons++;
      if (onCompare) {
        await onCompare(j - 1, j, arr);
      }

      if (arr[j - 1] > arr[j]) {
        [arr[j - 1], arr[j]] = [arr[j], arr[j - 1]];
        swaps++;
        if (onSwap) {
          await onSwap(j - 1, j, arr);
        }
        j--;
      } else {
        break;
      }
    }
  }

  return {sorted: arr, comparisons, swaps};
}
