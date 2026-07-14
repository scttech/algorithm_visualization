/**
 * Interpolation Search
 * Wires the pure interpolationSearch function (interpolation_search_core.js)
 * up to the <algorithm-bar-chart>/<algorithm-results-chart> components:
 * every comparison dims everything outside the current [low, high] bounds
 * and highlights the probed element. The run ends with either the matching
 * bar turned green or a brief red flash when the target isn't present.
 *
 * Interpolation search assumes ascending input, same as binary search. If
 * the current data isn't sorted, the search still runs (its result just
 * isn't reliable), and a warning overlay tells the user why.
 */
async function searchUsingInterpolationSearch() {
  viz.reset();
  results.reset();
  const button = document.getElementById("interpolationSearch");
  button.disabled = true;
  let count = 0;

  const target = parseInt(document.getElementById("targetValue").value);

  const isSorted = viz.data.every((value, i, arr) => i === 0 || arr[i - 1] <= value);
  if (!isSorted) {
    viz.warn("This data isn't sorted. Interpolation search requires sorted input, so results may be incorrect.");
  }

  const {found, index, comparisons} = await interpolationSearch(viz.data, target, {
    onCompare: async (i, low, high) => {
      viz.setActiveRange(low, high);
      await viz.highlight([i], {color: "orange"});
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
    reference: n => n <= 1 ? n : Math.ceil(Math.log2(Math.log2(n + 1) + 1)),
    legendLabel: "O(log log n) reference (uniform data)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(log log n) &asymp; ${value}`
  });

  button.disabled = false;
}
