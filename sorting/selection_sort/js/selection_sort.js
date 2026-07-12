/**
 * Selection Sort
 * Wires the pure selectionSort function (selection_sort_core.js) up to the
 * <algorithm-bar-chart>/<algorithm-results-chart> components: every
 * comparison highlights the current minimum candidate against the element
 * being examined, and every pass-ending swap animates the chosen minimum
 * into place.
 */
async function sortUsingSelectionSort() {
  viz.reset();
  results.reset();
  const button = document.getElementById("selectionSort");
  button.disabled = true;
  let count = 0;

  await selectionSort(viz.data, {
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
