/**
 * Binary Search Tree — insert & search
 * Wires the pure bstInsert/bstSearch functions (bst_core.js) up to the
 * <algorithm-tree-chart>/<algorithm-results-chart> components: every
 * comparison highlights the node being examined, an inserted value briefly
 * flashes green where it lands, and a search ends with the matching node
 * marked green or a red flash across the tree when the target isn't found.
 *
 * The tree itself (bstRoot) lives here rather than in the chart, since
 * insert/search need to walk it directly; the chart is just handed the
 * current root to render after every mutation.
 */
let bstRoot = null;

const buttonIds = ["randomTree", "balancedTree", "skewedTree", "insertValue", "searchTree"];

function setButtonsDisabled(disabled) {
  for (const id of buttonIds) {
    document.getElementById(id).disabled = disabled;
  }
}

/** Inserts every value in sequence, animating each walk down the tree. */
async function insertSequence(values) {
  let totalComparisons = 0;
  for (const value of values) {
    const {root, comparisons, inserted, node} = await bstInsert(bstRoot, value, {
      onCompare: (current) => viz.highlight([current.id])
    });
    bstRoot = root;
    totalComparisons += comparisons;
    viz.data = bstRoot;
    if (inserted) {
      await viz.highlight([node.id], {color: "green"});
    }
  }
  return totalComparisons;
}

async function buildTree(values) {
  viz.reset();
  results.reset();
  setButtonsDisabled(true);

  bstRoot = null;
  viz.data = null;
  const comparisons = await insertSequence(values);

  viz.comparisonCount = comparisons;
  results.render({
    n: bstSize(bstRoot),
    actualComparisons: comparisons,
    reference: n => n <= 1 ? 0 : n * Math.log2(n),
    legendLabel: "O(n log n) reference (total cost to build this tree)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n log n) &asymp; ${value.toFixed(1)}`
  });

  setButtonsDisabled(false);
}

function buildRandomTree() {
  const {numberOfItems, min, max} = getTreeParameters();
  return buildTree(randomUniqueValues(numberOfItems, min, max));
}

function buildBalancedTree() {
  const {numberOfItems, min, max} = getTreeParameters();
  const sorted = randomUniqueValues(numberOfItems, min, max).sort((a, b) => a - b);

  // Inserting the middle element of each remaining range first keeps every
  // subtree's left/right halves the same size, producing a balanced tree.
  const order = [];
  (function pickMiddleFirst(lo, hi) {
    if (lo > hi) return;
    const mid = Math.floor((lo + hi) / 2);
    order.push(sorted[mid]);
    pickMiddleFirst(lo, mid - 1);
    pickMiddleFirst(mid + 1, hi);
  })(0, sorted.length - 1);

  return buildTree(order);
}

function buildSkewedTree() {
  const {numberOfItems, min, max} = getTreeParameters();
  // Inserting already-sorted values gives every node exactly one child,
  // degenerating the tree into a linked list — insert/search become O(n).
  const sorted = randomUniqueValues(numberOfItems, min, max).sort((a, b) => a - b);
  return buildTree(sorted);
}

async function insertValue() {
  const value = parseInt(document.getElementById("insertNumber").value);
  if (Number.isNaN(value)) {
    return;
  }

  viz.reset();
  results.reset();
  setButtonsDisabled(true);

  const {root, comparisons, inserted, node} = await bstInsert(bstRoot, value, {
    onCompare: (current) => viz.highlight([current.id])
  });
  bstRoot = root;
  viz.data = bstRoot;
  viz.comparisonCount = comparisons;

  if (inserted) {
    await viz.highlight([node.id], {color: "green"});
    viz.status = `Inserted ${value}`;
  } else {
    viz.status = `${value} is already in the tree`;
  }

  results.render({
    n: bstSize(bstRoot),
    actualComparisons: comparisons,
    reference: n => n <= 0 ? 0 : Math.ceil(Math.log2(n + 1)),
    legendLabel: "O(log n) reference (balanced case)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(log n) &asymp; ${value}`
  });

  setButtonsDisabled(false);
}

async function searchTree() {
  const target = parseInt(document.getElementById("targetValue").value);

  viz.reset();
  results.reset();
  setButtonsDisabled(true);

  const {found, node, comparisons} = await bstSearch(bstRoot, target, {
    onCompare: (current) => viz.highlight([current.id])
  });

  viz.comparisonCount = comparisons;
  if (found) {
    viz.mark([node.id]);
    viz.status = `Found ${target}`;
  } else {
    await viz.flash();
    viz.status = "Not found";
  }

  results.render({
    n: bstSize(bstRoot),
    actualComparisons: comparisons,
    reference: n => n <= 0 ? 0 : Math.ceil(Math.log2(n + 1)),
    legendLabel: "O(log n) reference (balanced case)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(log n) &asymp; ${value}`
  });

  setButtonsDisabled(false);
}

// Default tree, built without a visible animation so the page isn't blank on load.
(async () => {
  for (const value of [50, 30, 70, 20, 40, 60, 80]) {
    ({root: bstRoot} = await bstInsert(bstRoot, value));
  }
  viz.data = bstRoot;
  setTargetValue(80);
})();
