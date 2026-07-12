/**
 * Sequential (Linear) Search — core algorithm
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). It never mutates the input array, and reports the
 * comparison count the visualization layer needs instead of writing it to
 * the page itself.
 *
 * Scans the list from the front, comparing each element to the target in
 * turn, and stops as soon as a match is found. The input is not assumed to
 * be sorted, so a miss requires comparing against every element.
 *
 * onCompare is an optional hook invoked with the index currently being
 * examined plus the array. It may return a promise (e.g. to await a
 * visualization delay); it is awaited before the algorithm continues.
 *
 * @param {number[]} input
 * @param {number} target
 * @param {{onCompare?: (i: number, arr: number[]) => any}} [hooks]
 * @returns {Promise<{found: boolean, index: number, comparisons: number}>}
 */
async function sequentialSearch(input, target, hooks = {}) {
  const {onCompare} = hooks;
  const arr = input.slice();
  let comparisons = 0;

  for (let i = 0; i < arr.length; i++) {
    comparisons++;
    if (onCompare) {
      await onCompare(i, arr);
    }

    if (arr[i] === target) {
      return {found: true, index: i, comparisons};
    }
  }

  return {found: false, index: -1, comparisons};
}
