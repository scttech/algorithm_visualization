/**
 * Bubble Sort V3
 * Same optimizations as V2 (shrinking comparison range + early exit), but the
 * sorting logic itself lives in bubble_sort_core.js as a pure, unit-tested
 * function. This file only wires that function up to the visualization.
 */
async function sortUsingBubbleSortV3() {
  viz.reset();
  results.reset();
  const button = document.getElementById("bubbleSort3");
  button.disabled = true;
  let count = 0;

  await bubbleSort(viz.data, {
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
