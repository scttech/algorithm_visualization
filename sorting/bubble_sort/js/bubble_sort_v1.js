/**
 * Bubble Sort V1
 * This version is a basic implementation that does not consider:
 * 1. If there is no more sorting to be done
 * 2. That each pass results in a value being correctly sorted and that it no
 * longer needs to be considered in the comparisons
 */
async function sortUsingBubbleSortV1() {
  viz.reset();
  results.reset();
  const button = document.getElementById("bubbleSort1");
  button.disabled = true;
  let count = 0;
  const n = viz.data.length;

  for (let i = 0; i < n; i++) {
    for (let j = 1; j < n; j++) {
      await viz.highlight([j - 1, j]);
      viz.comparisonCount = ++count;
      if (viz.data[j - 1] > viz.data[j]) {
        viz.swap(j - 1, j);
      }
    }
  }

  results.render({
    n,
    actualComparisons: count,
    reference: n => n * n,
    legendLabel: "O(n²) reference",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n²) = ${value}`
  });
  button.disabled = false;
}
