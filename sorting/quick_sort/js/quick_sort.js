/**
 * Quick Sort
 * Wires the pure quickSort function (quick_sort_core.js) up to the
 * <algorithm-bar-chart>/<algorithm-results-chart> components: every
 * comparison highlights the candidate element against the pivot (the
 * range's last element), and every swap animates an element moving to the
 * correct side of the pivot, or the pivot dropping into its final sorted
 * position.
 */
async function sortUsingQuickSort() {
  viz.reset();
  results.reset();
  const button = document.getElementById("quickSort");
  button.disabled = true;
  let count = 0;

  await quickSort(viz.data, {
    onCompare: async (i, j) => {
      await viz.highlight([i, j]);
      viz.comparisonCount = ++count;
    },
    onSwap: (i, j) => {
      viz.swap(i, j);
    }
  });

  results.render({
    n: viz.data.length,
    actualComparisons: count,
    reference: n => n <= 1 ? 0 : n * Math.log2(n),
    legendLabel: "O(n log n) reference",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n log n) &asymp; ${value.toFixed(1)}`
  });
  button.disabled = false;
}
