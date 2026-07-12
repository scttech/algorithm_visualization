/**
 * Selection Sort (core algorithm)
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison/swap counts the visualization layer needs instead of writing
 * them to the page itself.
 *
 * Each pass scans the unsorted remainder for the smallest value and swaps it
 * into place at the front of that remainder. Unlike bubble sort, there is no
 * early exit: every pass scans the full remainder regardless of how sorted
 * the data already is, so comparisons are always n(n-1)/2.
 *
 * onCompare/onSwap are optional hooks invoked with the indices being acted
 * on plus the in-progress array. Either may return a promise (e.g. to await
 * a visualization delay); it is awaited before the algorithm continues.
 *
 * @param {number[]} input
 * @param {{onCompare?: (i: number, j: number, arr: number[]) => any, onSwap?: (i: number, j: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{sorted: number[], comparisons: number, swaps: number}>}
 */
async function selectionSort(input, hooks = {}) {
  const {onCompare, onSwap} = hooks;
  const arr = input.slice();
  let comparisons = 0;
  let swaps = 0;

  for (let i = 0; i < arr.length - 1; i++) {
    let minIndex = i;

    for (let j = i + 1; j < arr.length; j++) {
      comparisons++;
      if (onCompare) {
        await onCompare(minIndex, j, arr);
      }

      if (arr[j] < arr[minIndex]) {
        minIndex = j;
      }
    }

    if (minIndex !== i) {
      [arr[i], arr[minIndex]] = [arr[minIndex], arr[i]];
      swaps++;
      if (onSwap) {
        await onSwap(i, minIndex, arr);
      }
    }
  }

  return {sorted: arr, comparisons, swaps};
}
