/**
 * Jump Search
 * Wires the pure jumpSearch function (jump_search_core.js) up to the
 * <algorithm-bar-chart>/<algorithm-results-chart> components: every
 * comparison dims everything outside the current block and highlights the
 * element being examined — first as it jumps ahead in blocks, then as it
 * scans linearly once the right block is found. The run ends with either
 * the matching bar turned green or a brief red flash when the target isn't
 * present.
 *
 * Jump search assumes ascending input, same as binary search. If the
 * current data isn't sorted, the search still runs (its result just isn't
 * reliable), and a warning overlay tells the user why.
 */
async function searchUsingJumpSearch() {
  viz.reset();
  results.reset();
  const button = document.getElementById("jumpSearch");
  button.disabled = true;
  let count = 0;

  const target = parseInt(document.getElementById("targetValue").value);

  const isSorted = viz.data.every((value, i, arr) => i === 0 || arr[i - 1] <= value);
  if (!isSorted) {
    viz.warn("This data isn't sorted. Jump search requires sorted input, so results may be incorrect.");
  }

  const {found, index, comparisons} = await jumpSearch(viz.data, target, {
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
    reference: n => Math.ceil(2 * Math.sqrt(n)),
    legendLabel: "O(√n) reference (worst case)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(√n) &asymp; ${value}`
  });

  button.disabled = false;
}
