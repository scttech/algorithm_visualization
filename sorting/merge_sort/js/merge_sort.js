/**
 * Merge Sort
 * Wires the pure mergeSort function (merge_sort_core.js) up to the
 * <algorithm-bar-chart>/<algorithm-results-chart> components: every
 * comparison highlights the two candidates at the front of the runs being
 * merged, and every write animates the merged value landing in its output
 * slot.
 */
async function sortUsingMergeSort() {
  viz.reset();
  results.reset();
  const button = document.getElementById("mergeSort");
  button.disabled = true;
  let count = 0;

  await mergeSort(viz.data, {
    onCompare: async (i, j) => {
      await viz.highlight([i, j]);
      viz.comparisonCount = ++count;
    },
    onWrite: (i, value) => {
      viz.overwrite(i, value);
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
