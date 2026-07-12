/**
 * Insertion Sort
 * Wires the pure insertionSort function (insertion_sort_core.js) up to the
 * <algorithm-bar-chart>/<algorithm-results-chart> components: every
 * comparison highlights the two adjacent elements being examined, and every
 * swap animates the new element sliding one step further left into the
 * sorted prefix.
 */
async function sortUsingInsertionSort() {
  viz.reset();
  results.reset();
  const button = document.getElementById("insertionSort");
  button.disabled = true;
  let count = 0;

  await insertionSort(viz.data, {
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
    reference: n => n * n,
    legendLabel: "O(n²) reference",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n²) = ${value}`
  });
  button.disabled = false;
}
