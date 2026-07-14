/**
 * Exponential Search
 * Wires the pure exponentialSearch function (exponential_search_core.js) up
 * to the <algorithm-bar-chart>/<algorithm-results-chart> components: every
 * comparison dims everything outside the current bounds and highlights the
 * element being examined — first as the bound doubles (1, 2, 4, 8, ...),
 * then as the binary search phase narrows within the range that doubling
 * found. The run ends with either the matching bar turned green or a brief
 * red flash when the target isn't present.
 *
 * Exponential search assumes ascending input, same as binary search. If the
 * current data isn't sorted, the search still runs (its result just isn't
 * reliable), and a warning overlay tells the user why.
 */
async function searchUsingExponentialSearch() {
  viz.reset();
  results.reset();
  const button = document.getElementById("exponentialSearch");
  button.disabled = true;
  let count = 0;

  const target = parseInt(document.getElementById("targetValue").value);

  const isSorted = viz.data.every((value, i, arr) => i === 0 || arr[i - 1] <= value);
  if (!isSorted) {
    viz.warn("This data isn't sorted. Exponential search requires sorted input, so results may be incorrect.");
  }

  const {found, index, comparisons} = await exponentialSearch(viz.data, target, {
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
    reference: n => n <= 0 ? 0 : Math.ceil(2 * Math.log2(n + 1)),
    legendLabel: "O(log n) reference (worst case, ~2x binary search)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(log n) &asymp; ${value}`
  });

  button.disabled = false;
}
