/**
 * Sequential Search
 * Wires the pure sequentialSearch function (sequential_search_core.js) up to
 * the <algorithm-bar-chart>/<algorithm-results-chart> components: every
 * comparison highlights the element currently being examined, and the run
 * ends with either the matching bar turned green or a brief red flash across
 * the whole list when the target isn't present.
 */
async function searchUsingSequentialSearch() {
  viz.reset();
  results.reset();
  const button = document.getElementById("sequentialSearch");
  button.disabled = true;
  let count = 0;

  const target = parseInt(document.getElementById("targetValue").value);

  const {found, index, comparisons} = await sequentialSearch(viz.data, target, {
    onCompare: async (i) => {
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
    reference: n => n,
    legendLabel: "O(n) reference (worst case)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n) = ${value}`
  });

  button.disabled = false;
}
