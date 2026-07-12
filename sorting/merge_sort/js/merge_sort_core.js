/**
 * Merge Sort (core algorithm)
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison/write counts the visualization layer needs instead of writing
 * them to the page itself.
 *
 * Classic top-down merge sort: recursively splits the array in half, sorts
 * each half, then merges the two sorted halves back together using a
 * temporary copy. Unlike the swap-based O(n²) sorts, merge sort never swaps
 * two existing array slots — it writes a value into the next output
 * position, so the visualization hook is onWrite rather than onSwap.
 *
 * onCompare/onWrite are optional hooks invoked with the indices/values being
 * acted on plus the in-progress array. Either may return a promise (e.g. to
 * await a visualization delay); it is awaited before the algorithm
 * continues.
 *
 * @param {number[]} input
 * @param {{onCompare?: (i: number, j: number, arr: number[]) => any, onWrite?: (i: number, value: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{sorted: number[], comparisons: number, writes: number}>}
 */
async function mergeSort(input, hooks = {}) {
  const {onCompare, onWrite} = hooks;
  const arr = input.slice();
  let comparisons = 0;
  let writes = 0;

  async function merge(lo, mid, hi) {
    const left = arr.slice(lo, mid + 1);
    const right = arr.slice(mid + 1, hi + 1);
    let i = 0;
    let j = 0;
    let k = lo;

    const writeAt = async (index, value) => {
      arr[index] = value;
      writes++;
      if (onWrite) {
        await onWrite(index, value, arr);
      }
    };

    while (i < left.length && j < right.length) {
      comparisons++;
      if (onCompare) {
        await onCompare(lo + i, mid + 1 + j, arr);
      }

      if (left[i] <= right[j]) {
        await writeAt(k, left[i]);
        i++;
      } else {
        await writeAt(k, right[j]);
        j++;
      }
      k++;
    }

    while (i < left.length) {
      await writeAt(k, left[i]);
      i++;
      k++;
    }

    while (j < right.length) {
      await writeAt(k, right[j]);
      j++;
      k++;
    }
  }

  async function sort(lo, hi) {
    if (lo >= hi) {
      return;
    }
    const mid = Math.floor((lo + hi) / 2);
    await sort(lo, mid);
    await sort(mid + 1, hi);
    await merge(lo, mid, hi);
  }

  await sort(0, arr.length - 1);

  return {sorted: arr, comparisons, writes};
}
