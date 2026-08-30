async function buildMinHeap(values) {
  let heap = [];
  for (const value of values) {
    ({heap} = await heapInsert(heap, value, {isMax: false}));
  }
  return heap;
}

async function buildMaxHeap(values) {
  let heap = [];
  for (const value of values) {
    ({heap} = await heapInsert(heap, value, {isMax: true}));
  }
  return heap;
}

QUnit.module("heapInsert", () => {

  QUnit.test("min-heap: every parent is <= both its children after each insert", async (assert) => {
    const heap = await buildMinHeap([5, 3, 8, 1, 9, 2, 7]);
    assert.true(isValidHeap(heap, false));
    assert.strictEqual(heap[0], 1, "the smallest value should be at the root");
  });

  QUnit.test("max-heap: every parent is >= both its children after each insert", async (assert) => {
    const heap = await buildMaxHeap([5, 3, 8, 1, 9, 2, 7]);
    assert.true(isValidHeap(heap, true));
    assert.strictEqual(heap[0], 9, "the largest value should be at the root");
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [5, 3, 8];
    await heapInsert(input, 1, {isMax: false});
    assert.deepEqual(input, [5, 3, 8]);
  });

  QUnit.test("inserting into an empty heap needs no comparisons", async (assert) => {
    const {heap, comparisons} = await heapInsert([], 42, {isMax: false});
    assert.deepEqual(heap, [42]);
    assert.strictEqual(comparisons, 0);
  });

  QUnit.test("calls onCompare and onSwap with the indices involved", async (assert) => {
    const compares = [];
    const swaps = [];
    await heapInsert([10, 20], 5, {
      isMax: false,
      onCompare: (i, j) => compares.push([i, j]),
      onSwap: (i, j) => swaps.push([i, j])
    });
    assert.deepEqual(compares, [[2, 0]]);
    assert.deepEqual(swaps, [[2, 0]]);
  });

});

QUnit.module("heapExtractRoot", () => {

  QUnit.test("min-heap: extracts values in ascending order", async (assert) => {
    let heap = await buildMinHeap([5, 3, 8, 1, 9, 2, 7]);
    const extracted = [];
    while (heap.length > 0) {
      const result = await heapExtractRoot(heap, {isMax: false});
      extracted.push(result.extracted);
      heap = result.heap;
      assert.true(isValidHeap(heap, false));
    }
    assert.deepEqual(extracted, [1, 2, 3, 5, 7, 8, 9]);
  });

  QUnit.test("max-heap: extracts values in descending order", async (assert) => {
    let heap = await buildMaxHeap([5, 3, 8, 1, 9, 2, 7]);
    const extracted = [];
    while (heap.length > 0) {
      const result = await heapExtractRoot(heap, {isMax: true});
      extracted.push(result.extracted);
      heap = result.heap;
    }
    assert.deepEqual(extracted, [9, 8, 7, 5, 3, 2, 1]);
  });

  QUnit.test("handles an empty heap", async (assert) => {
    const {heap, extracted, comparisons} = await heapExtractRoot([], {isMax: false});
    assert.deepEqual(heap, []);
    assert.strictEqual(extracted, null);
    assert.strictEqual(comparisons, 0);
  });

  QUnit.test("handles a single-element heap", async (assert) => {
    const {heap, extracted} = await heapExtractRoot([42], {isMax: false});
    assert.deepEqual(heap, []);
    assert.strictEqual(extracted, 42);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [1, 5, 3];
    await heapExtractRoot(input, {isMax: false});
    assert.deepEqual(input, [1, 5, 3]);
  });

});

QUnit.module("arrayToTree", () => {

  QUnit.test("returns null for an empty heap", (assert) => {
    assert.strictEqual(arrayToTree([]), null);
  });

  QUnit.test("builds children at 2i+1/2i+2, keyed by index", (assert) => {
    const tree = arrayToTree([9, 8, 7, 1, 3]);
    assert.strictEqual(tree.value, 9);
    assert.strictEqual(tree.id, "0");
    assert.strictEqual(tree.left.value, 8);
    assert.strictEqual(tree.right.value, 7);
    assert.strictEqual(tree.left.left.value, 1);
    assert.strictEqual(tree.left.right.value, 3);
    assert.strictEqual(tree.right.left, null);
  });

});

QUnit.module("isValidHeap", () => {

  QUnit.test("detects a violated min-heap invariant", (assert) => {
    assert.false(isValidHeap([5, 3, 8], false));
  });

  QUnit.test("an empty or single-element array is trivially valid", (assert) => {
    assert.true(isValidHeap([], false));
    assert.true(isValidHeap([1], true));
  });

});
