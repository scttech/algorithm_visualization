/**
 * Binary Heap — insert & extract
 * Wires the pure heapInsert/heapExtractRoot functions (heap_core.js) up to
 * two synchronized views: <algorithm-bar-chart> for the underlying array
 * (indices double as tree positions: children of i live at 2i+1/2i+2), and
 * <algorithm-tree-chart> for the same data drawn as a tree, via
 * arrayToTree(). Every comparison/swap the core algorithm reports is
 * mirrored on both at once, so you can watch the sift-up/sift-down walk a
 * single root-to-leaf path in either representation.
 */
let heap = [];

const buttonIds = ["buildHeapBtn", "insertBtn", "extractBtn"];

function setButtonsDisabled(disabled) {
  for (const id of buttonIds) {
    document.getElementById(id).disabled = disabled;
  }
}

function resetViews() {
  arrayViz.reset();
  viz.reset();
  results.reset();
}

function onHeapTypeChange() {
  heap = [];
  arrayViz.data = [];
  viz.data = null;
  resetViews();
}

async function buildHeap() {
  setButtonsDisabled(true);
  resetViews();

  const {numberOfItems, min, max} = getDataParameters();
  const values = randomArray(numberOfItems, min, max);
  const isMax = isMaxHeap();

  heap = [];
  arrayViz.data = [];
  viz.data = null;
  let totalComparisons = 0;

  for (const value of values) {
    const withNewLeaf = [...heap, value];
    arrayViz.data = withNewLeaf;
    viz.data = arrayToTree(withNewLeaf);

    const {heap: newHeap, comparisons} = await heapInsert(heap, value, {
      isMax,
      onCompare: (i, j) => Promise.all([arrayViz.highlight([i, j]), viz.highlight([String(i), String(j)])]),
      onSwap: (i, j, arr) => {
        arrayViz.swap(i, j);
        viz.data = arrayToTree(arr);
      }
    });
    heap = newHeap;
    totalComparisons += comparisons;
  }

  arrayViz.comparisonCount = totalComparisons;
  viz.comparisonCount = totalComparisons;
  results.render({
    n: heap.length,
    actualComparisons: totalComparisons,
    reference: n => n <= 1 ? 0 : n * Math.log2(n),
    legendLabel: "O(n log n) reference (total cost to build this heap)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n log n) &asymp; ${value.toFixed(1)}`
  });

  setButtonsDisabled(false);
}

async function onInsertClick() {
  const value = parseInt(document.getElementById("insertNumber").value);
  if (Number.isNaN(value)) {
    return;
  }

  setButtonsDisabled(true);
  resetViews();
  const isMax = isMaxHeap();

  const withNewLeaf = [...heap, value];
  arrayViz.data = withNewLeaf;
  viz.data = arrayToTree(withNewLeaf);

  const {heap: newHeap, comparisons} = await heapInsert(heap, value, {
    isMax,
    onCompare: (i, j) => Promise.all([arrayViz.highlight([i, j]), viz.highlight([String(i), String(j)])]),
    onSwap: (i, j, arr) => {
      arrayViz.swap(i, j);
      viz.data = arrayToTree(arr);
    }
  });

  heap = newHeap;
  arrayViz.comparisonCount = comparisons;
  viz.comparisonCount = comparisons;
  arrayViz.status = `Inserted ${value}`;
  viz.status = `Inserted ${value}`;

  results.render({
    n: heap.length,
    actualComparisons: comparisons,
    reference: n => n <= 0 ? 0 : Math.floor(Math.log2(n)) + 1,
    legendLabel: "O(log n) reference (heap height)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(log n) &asymp; ${value}`
  });

  setButtonsDisabled(false);
}

async function extractRoot() {
  if (heap.length === 0) {
    return;
  }

  setButtonsDisabled(true);
  resetViews();
  const isMax = isMaxHeap();
  const n = heap.length;

  const removedValue = heap[0];
  const last = heap[heap.length - 1];
  const afterRemoval = heap.length === 1 ? [] : [last, ...heap.slice(1, -1)];

  await Promise.all([
    arrayViz.highlight([0], {color: "crimson"}),
    viz.highlight(["0"], {color: "crimson"})
  ]);

  // heapExtractRoot silently pops the last element and moves it to the root
  // before it starts sifting down — mirror that instantly here so the
  // index-based hooks below stay in sync with what's on screen.
  arrayViz.data = afterRemoval;
  viz.data = arrayToTree(afterRemoval);

  const {heap: newHeap, comparisons} = await heapExtractRoot(heap, {
    isMax,
    onCompare: (i, j) => Promise.all([arrayViz.highlight([i, j]), viz.highlight([String(i), String(j)])]),
    onSwap: (i, j, arr) => {
      arrayViz.swap(i, j);
      viz.data = arrayToTree(arr);
    }
  });

  heap = newHeap;
  arrayViz.comparisonCount = comparisons;
  viz.comparisonCount = comparisons;
  arrayViz.status = `Extracted ${removedValue}`;
  viz.status = `Extracted ${removedValue}`;

  results.render({
    n,
    actualComparisons: comparisons,
    reference: m => m <= 0 ? 0 : Math.floor(Math.log2(m)) + 1,
    legendLabel: "O(log n) reference (heap height)",
    tooltipFormat: (m, value) => `n = ${m}<br>O(log n) &asymp; ${value}`
  });

  setButtonsDisabled(false);
}
