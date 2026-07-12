QUnit.module("bubbleSort", () => {

  QUnit.test("sorts an unsorted array in ascending order", async (assert) => {
    const {sorted} = await bubbleSort([5, 3, 8, 1, 9, 2]);
    assert.deepEqual(sorted, [1, 2, 3, 5, 8, 9]);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [3, 1, 2];
    await bubbleSort(input);
    assert.deepEqual(input, [3, 1, 2]);
  });

  QUnit.test("handles an empty array", async (assert) => {
    const {sorted, comparisons, swaps} = await bubbleSort([]);
    assert.deepEqual(sorted, []);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("handles a single-element array", async (assert) => {
    const {sorted, comparisons, swaps} = await bubbleSort([42]);
    assert.deepEqual(sorted, [42]);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("handles an already-sorted array with zero swaps", async (assert) => {
    const {sorted, swaps} = await bubbleSort([1, 2, 3, 4, 5]);
    assert.deepEqual(sorted, [1, 2, 3, 4, 5]);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("exits early on an already-sorted array instead of running every pass", async (assert) => {
    const n = 6;
    const {comparisons} = await bubbleSort([1, 2, 3, 4, 5, 6]);
    const worstCaseComparisons = (n * (n - 1)) / 2;
    assert.ok(comparisons < worstCaseComparisons, `${comparisons} comparisons should be less than the worst case of ${worstCaseComparisons}`);
    assert.strictEqual(comparisons, n - 1, "a single pass should be enough to detect the sorted list");
  });

  QUnit.test("performs the full n(n-1)/2 comparisons and swaps on a worst-case (descending) array", async (assert) => {
    const input = [5, 4, 3, 2, 1];
    const n = input.length;
    const {comparisons, swaps} = await bubbleSort(input);
    assert.strictEqual(comparisons, (n * (n - 1)) / 2);
    assert.strictEqual(swaps, (n * (n - 1)) / 2);
  });

  QUnit.test("handles duplicate values without unnecessary swaps", async (assert) => {
    const {sorted, swaps} = await bubbleSort([2, 2, 1, 2]);
    assert.deepEqual(sorted, [1, 2, 2, 2]);
    assert.strictEqual(swaps, 2);
  });

  QUnit.test("handles negative numbers and floats", async (assert) => {
    const {sorted} = await bubbleSort([3.5, -1, 0, -2.25, 2]);
    assert.deepEqual(sorted, [-2.25, -1, 0, 2, 3.5]);
  });

  QUnit.test("calls onCompare for every comparison with the correct indices", async (assert) => {
    const calls = [];
    await bubbleSort([3, 1, 2], {
      onCompare: (i, j) => calls.push([i, j])
    });
    assert.deepEqual(calls, [[0, 1], [1, 2], [0, 1]]);
  });

  QUnit.test("calls onSwap exactly once per swap that occurs", async (assert) => {
    const swapCalls = [];
    const {swaps} = await bubbleSort([3, 1, 2], {
      onSwap: (i, j) => swapCalls.push([i, j])
    });
    assert.strictEqual(swapCalls.length, swaps);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let resolved = false;
    await bubbleSort([2, 1], {
      onCompare: () => new Promise((resolve) => {
        setTimeout(() => {
          resolved = true;
          resolve();
        }, 10);
      })
    });
    assert.true(resolved, "the promise returned by onCompare was awaited before the sort finished");
  });

});
