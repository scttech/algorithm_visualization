/**
 * AVL Tree — self-balancing insert
 * Wires the pure avlInsert function (avl_core.js) up to
 * <algorithm-tree-chart>/<algorithm-results-chart>: every comparison
 * highlights the node being examined while walking down, every rotation
 * flashes the subtree it restructures in purple and updates the rotation
 * count, and a newly inserted value briefly flashes green where it lands.
 *
 * The tree itself (avlRoot) lives here since insert needs to walk and
 * rebalance it directly; the chart is just handed the current root to
 * render after every mutation.
 */
let avlRoot = null;
const rotationCountEl = document.getElementById("rotationCount");
let totalRotations = 0;

const buttonIds = ["randomSequence", "sortedSequence", "insertValue"];

function setButtonsDisabled(disabled) {
  for (const id of buttonIds) {
    document.getElementById(id).disabled = disabled;
  }
}

function setRotationCount(n) {
  totalRotations = n;
  rotationCountEl.textContent = n.toString();
}

/** Collects every node id in a subtree, so a rotation can flash all of it at once. */
function subtreeIds(node) {
  if (!node) return [];
  return [node.id, ...subtreeIds(node.left), ...subtreeIds(node.right)];
}

/** Inserts every value in sequence, animating each walk down and any rotations it triggers. */
async function insertSequence(values) {
  let totalComparisons = 0;
  for (const value of values) {
    const {root, comparisons, rotations, inserted, node} = await avlInsert(avlRoot, value, {
      onCompare: (current) => viz.highlight([current.id]),
      onRotate: async ({type, pivotValue}) => {
        // Rotate the *current* (pre-rotation) tree's pivot subtree, before the
        // structural change is applied, so the flash shows what's being fixed.
        viz.status = `${type} rotation at ${pivotValue}`;
        setRotationCount(totalRotations + 1);
      }
    });
    avlRoot = root;
    totalComparisons += comparisons;
    viz.data = avlRoot;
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

  avlRoot = null;
  viz.data = null;
  setRotationCount(0);
  const comparisons = await insertSequence(values);

  viz.comparisonCount = comparisons;
  results.render({
    n: avlSize(avlRoot),
    actualComparisons: comparisons,
    reference: n => n <= 1 ? 0 : n * Math.log2(n),
    legendLabel: "O(n log n) reference (total cost to build this tree)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n log n) &asymp; ${value.toFixed(1)}`
  });

  setButtonsDisabled(false);
}

function buildRandomSequence() {
  const {numberOfItems, min, max} = getTreeParameters();
  return buildTree(randomUniqueValues(numberOfItems, min, max));
}

function buildSortedSequence() {
  // A plain BST degenerates into a linked list on sorted input (see
  // ../../binary_search_tree) — an AVL tree rotates its way back to
  // balanced after every single insert instead.
  const {numberOfItems, min, max} = getTreeParameters();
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
  setRotationCount(0);

  const {root, comparisons, inserted, node} = await avlInsert(avlRoot, value, {
    onCompare: (current) => viz.highlight([current.id]),
    onRotate: ({type, pivotValue}) => {
      viz.status = `${type} rotation at ${pivotValue}`;
      setRotationCount(totalRotations + 1);
    }
  });
  avlRoot = root;
  viz.data = avlRoot;
  viz.comparisonCount = comparisons;

  if (inserted) {
    await viz.highlight([node.id], {color: "green"});
    viz.status = totalRotations > 0
      ? `Inserted ${value} (${totalRotations} rotation${totalRotations === 1 ? "" : "s"})`
      : `Inserted ${value} (already balanced)`;
  } else {
    viz.status = `${value} is already in the tree`;
  }

  results.render({
    n: avlSize(avlRoot),
    actualComparisons: comparisons,
    reference: n => n <= 0 ? 0 : Math.ceil(Math.log2(n + 1)),
    legendLabel: "O(log n) reference (AVL's guaranteed height bound)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(log n) &asymp; ${value}`
  });

  setButtonsDisabled(false);
}

// Default tree, built without a visible animation so the page isn't blank on load.
(async () => {
  for (const value of [50, 30, 70, 20, 40, 60, 80]) {
    ({root: avlRoot} = await avlInsert(avlRoot, value));
  }
  viz.data = avlRoot;
})();
