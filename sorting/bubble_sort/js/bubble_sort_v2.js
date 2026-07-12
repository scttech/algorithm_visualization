/**
 * Bubble Sort V2
 * This version uses a sort indicator to determine if any swaps have been done essentially
 * ending the sorting earlier when everything is sorted
 */
async function sortUsingBubbleSortV2() {
  viz.reset();
  results.reset();
  const button = document.getElementById("bubbleSort2");
  button.disabled = true;
  let count = 0;
  const n = viz.data.length;
  let swapped = false;

  for (let i = 0; i < n; i++) {
    swapped = false;
    for (let j = 1; j < n; j++) {
      await viz.highlight([j - 1, j]);
      viz.comparisonCount = ++count;
      if (viz.data[j - 1] > viz.data[j]) {
        swapped = true;
        viz.swap(j - 1, j);
      }
    }
    if (!swapped) {
      break;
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
