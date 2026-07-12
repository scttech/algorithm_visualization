QUnit.module("selectionSort", () => {

  QUnit.test("sorts an unsorted array in ascending order", async (assert) => {
    const {sorted} = await selectionSort([5, 3, 8, 1, 9, 2]);
    assert.deepEqual(sorted, [1, 2, 3, 5, 8, 9]);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [3, 1, 2];
    await selectionSort(input);
    assert.deepEqual(input, [3, 1, 2]);
  });

  QUnit.test("handles an empty array", async (assert) => {
    const {sorted, comparisons, swaps} = await selectionSort([]);
    assert.deepEqual(sorted, []);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("handles a single-element array", async (assert) => {
    const {sorted, comparisons, swaps} = await selectionSort([42]);
    assert.deepEqual(sorted, [42]);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("handles an already-sorted array with zero swaps", async (assert) => {
    const {sorted, swaps} = await selectionSort([1, 2, 3, 4, 5]);
    assert.deepEqual(sorted, [1, 2, 3, 4, 5]);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("always performs the full n(n-1)/2 comparisons, even on sorted input", async (assert) => {
    const n = 5;
    const {comparisons} = await selectionSort([1, 2, 3, 4, 5]);
    assert.strictEqual(comparisons, (n * (n - 1)) / 2, "selection sort has no early exit");
  });

  QUnit.test("sorts a worst-case (descending) array with the expected comparisons and swaps", async (assert) => {
    const input = [5, 4, 3, 2, 1];
    const n = input.length;
    const {sorted, comparisons, swaps} = await selectionSort(input);
    assert.deepEqual(sorted, [1, 2, 3, 4, 5]);
    assert.strictEqual(comparisons, (n * (n - 1)) / 2);
    assert.strictEqual(swaps, 2, "each pass swaps at most once, regardless of n");
  });

  QUnit.test("handles duplicate values without unnecessary swaps", async (assert) => {
    const {sorted, swaps} = await selectionSort([2, 2, 1, 2]);
    assert.deepEqual(sorted, [1, 2, 2, 2]);
    assert.strictEqual(swaps, 1);
  });

  QUnit.test("handles negative numbers and floats", async (assert) => {
    const {sorted} = await selectionSort([3.5, -1, 0, -2.25, 2]);
    assert.deepEqual(sorted, [-2.25, -1, 0, 2, 3.5]);
  });

  QUnit.test("calls onCompare for every comparison with the current minimum candidate and the element being examined", async (assert) => {
    const calls = [];
    await selectionSort([3, 1, 2], {
      onCompare: (i, j) => calls.push([i, j])
    });
    assert.deepEqual(calls, [[0, 1], [1, 2], [1, 2]]);
  });

  QUnit.test("calls onSwap exactly once per swap that occurs", async (assert) => {
    const swapCalls = [];
    const {swaps} = await selectionSort([3, 1, 2], {
      onSwap: (i, j) => swapCalls.push([i, j])
    });
    assert.strictEqual(swapCalls.length, swaps);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let resolved = false;
    await selectionSort([2, 1], {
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
