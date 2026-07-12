QUnit.module("insertionSort", () => {

  QUnit.test("sorts an unsorted array in ascending order", async (assert) => {
    const {sorted} = await insertionSort([5, 3, 8, 1, 9, 2]);
    assert.deepEqual(sorted, [1, 2, 3, 5, 8, 9]);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [3, 1, 2];
    await insertionSort(input);
    assert.deepEqual(input, [3, 1, 2]);
  });

  QUnit.test("handles an empty array", async (assert) => {
    const {sorted, comparisons, swaps} = await insertionSort([]);
    assert.deepEqual(sorted, []);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("handles a single-element array", async (assert) => {
    const {sorted, comparisons, swaps} = await insertionSort([42]);
    assert.deepEqual(sorted, [42]);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("handles an already-sorted array with zero swaps, one comparison per element", async (assert) => {
    const n = 5;
    const {sorted, comparisons, swaps} = await insertionSort([1, 2, 3, 4, 5]);
    assert.deepEqual(sorted, [1, 2, 3, 4, 5]);
    assert.strictEqual(swaps, 0);
    assert.strictEqual(comparisons, n - 1, "each element only needs to check its immediate left neighbor");
  });

  QUnit.test("performs the full n(n-1)/2 comparisons and swaps on a worst-case (descending) array", async (assert) => {
    const input = [5, 4, 3, 2, 1];
    const n = input.length;
    const {sorted, comparisons, swaps} = await insertionSort(input);
    assert.deepEqual(sorted, [1, 2, 3, 4, 5]);
    assert.strictEqual(comparisons, (n * (n - 1)) / 2);
    assert.strictEqual(swaps, (n * (n - 1)) / 2);
  });

  QUnit.test("handles duplicate values without unnecessary swaps", async (assert) => {
    const {sorted, swaps} = await insertionSort([2, 2, 1, 2]);
    assert.deepEqual(sorted, [1, 2, 2, 2]);
    assert.strictEqual(swaps, 2);
  });

  QUnit.test("handles negative numbers and floats", async (assert) => {
    const {sorted} = await insertionSort([3.5, -1, 0, -2.25, 2]);
    assert.deepEqual(sorted, [-2.25, -1, 0, 2, 3.5]);
  });

  QUnit.test("calls onCompare for every comparison with the correct indices", async (assert) => {
    const calls = [];
    await insertionSort([3, 1, 2], {
      onCompare: (i, j) => calls.push([i, j])
    });
    assert.deepEqual(calls, [[0, 1], [1, 2], [0, 1]]);
  });

  QUnit.test("calls onSwap exactly once per swap that occurs", async (assert) => {
    const swapCalls = [];
    const {swaps} = await insertionSort([3, 1, 2], {
      onSwap: (i, j) => swapCalls.push([i, j])
    });
    assert.strictEqual(swapCalls.length, swaps);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let resolved = false;
    await insertionSort([2, 1], {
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
