/**
 * Bubble Sort (core algorithm)
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison/swap counts the visualization layer needs instead of writing
 * them to the page itself.
 *
 * Uses the two standard optimizations: each pass shrinks the comparison
 * range by the number of elements already bubbled into place, and a pass
 * that makes no swaps ends the sort early.
 *
 * onCompare/onSwap are optional hooks invoked with the indices being acted
 * on plus the in-progress array. Either may return a promise (e.g. to await
 * a visualization delay); it is awaited before the algorithm continues.
 *
 * @param {number[]} input
 * @param {{onCompare?: (i: number, j: number, arr: number[]) => any, onSwap?: (i: number, j: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{sorted: number[], comparisons: number, swaps: number}>}
 */
async function bubbleSort(input, hooks = {}) {
  const {onCompare, onSwap} = hooks;
  const arr = input.slice();
  let comparisons = 0;
  let swaps = 0;

  for (let i = 0; i < arr.length - 1; i++) {
    let swappedInPass = false;

    for (let j = 1; j < arr.length - i; j++) {
      comparisons++;
      if (onCompare) {
        await onCompare(j - 1, j, arr);
      }

      if (arr[j - 1] > arr[j]) {
        [arr[j - 1], arr[j]] = [arr[j], arr[j - 1]];
        swaps++;
        swappedInPass = true;
        if (onSwap) {
          await onSwap(j - 1, j, arr);
        }
      }
    }

    if (!swappedInPass) {
      break;
    }
  }

  return {sorted: arr, comparisons, swaps};
}
