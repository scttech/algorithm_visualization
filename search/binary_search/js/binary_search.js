/**
 * Binary Search
 * Wires the pure binarySearch function (binary_search_core.js) up to the
 * <algorithm-bar-chart>/<algorithm-results-chart> components: every
 * comparison dims the eliminated portion of the list and highlights the
 * midpoint being examined, and the run ends with either the matching bar
 * turned green or a brief red flash across the whole list when the target
 * isn't present.
 *
 * Binary search assumes ascending input. If the current data isn't sorted,
 * the search still runs (its result just isn't reliable), and a warning
 * overlay tells the user why.
 */
async function searchUsingBinarySearch() {
  viz.reset();
  results.reset();
  const button = document.getElementById("binarySearch");
  button.disabled = true;
  let count = 0;

  const target = parseInt(document.getElementById("targetValue").value);

  const isSorted = viz.data.every((value, i, arr) => i === 0 || arr[i - 1] <= value);
  if (!isSorted) {
    viz.warn("This data isn't sorted. Binary search requires sorted input, so results may be incorrect.");
  }

  const {found, index, comparisons} = await binarySearch(viz.data, target, {
    onCompare: async (mid, low, high) => {
      viz.setActiveRange(low, high);
      await viz.highlight([mid], {color: "orange"});
      viz.comparisonCount = ++count;
    }
  });

  if (found) {
    viz.mark([index]);
    viz.status = `Found at index ${index}`;
  } else {
    await viz.flash();
    viz.status = "Not found";
  }

  results.render({
    n: viz.data.length,
    actualComparisons: comparisons,
    reference: n => n <= 0 ? 0 : Math.ceil(Math.log2(n + 1)),
    legendLabel: "O(log n) reference (worst case)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(log n) &asymp; ${value}`
  });

  button.disabled = false;
}
