QUnit.module("quickSort", () => {

  QUnit.test("sorts an unsorted array in ascending order", async (assert) => {
    const {sorted, comparisons, swaps} = await quickSort([5, 3, 8, 1, 9, 2]);
    assert.deepEqual(sorted, [1, 2, 3, 5, 8, 9]);
    assert.strictEqual(comparisons, 10);
    assert.strictEqual(swaps, 4);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [3, 1, 2];
    await quickSort(input);
    assert.deepEqual(input, [3, 1, 2]);
  });

  QUnit.test("handles an empty array", async (assert) => {
    const {sorted, comparisons, swaps} = await quickSort([]);
    assert.deepEqual(sorted, []);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("handles a single-element array", async (assert) => {
    const {sorted, comparisons, swaps} = await quickSort([42]);
    assert.deepEqual(sorted, [42]);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(swaps, 0);
  });

  QUnit.test("is worst-case (full n(n-1)/2 comparisons) on an already-sorted array, with zero swaps needed", async (assert) => {
    const input = [1, 2, 3, 4, 5];
    const n = input.length;
    const {sorted, comparisons, swaps} = await quickSort(input);
    assert.deepEqual(sorted, [1, 2, 3, 4, 5]);
    assert.strictEqual(comparisons, (n * (n - 1)) / 2, "a fixed last-element pivot maximally unbalances on sorted input");
    assert.strictEqual(swaps, 0, "every element is already on the correct side of every pivot it's compared against");
  });

  QUnit.test("is also worst-case comparisons on a reverse-sorted array", async (assert) => {
    const input = [5, 4, 3, 2, 1];
    const n = input.length;
    const {sorted, comparisons, swaps} = await quickSort(input);
    assert.deepEqual(sorted, [1, 2, 3, 4, 5]);
    assert.strictEqual(comparisons, (n * (n - 1)) / 2);
    assert.strictEqual(swaps, 2);
  });

  QUnit.test("handles duplicate values", async (assert) => {
    const {sorted, comparisons, swaps} = await quickSort([2, 2, 1, 2]);
    assert.deepEqual(sorted, [1, 2, 2, 2]);
    assert.strictEqual(comparisons, 4);
    assert.strictEqual(swaps, 3);
  });

  QUnit.test("handles negative numbers and floats", async (assert) => {
    const {sorted} = await quickSort([3.5, -1, 0, -2.25, 2]);
    assert.deepEqual(sorted, [-2.25, -1, 0, 2, 3.5]);
  });

  QUnit.test("calls onCompare for every comparison against the pivot, and onSwap only for real position changes", async (assert) => {
    const compareCalls = [];
    const swapCalls = [];
    const {comparisons, swaps} = await quickSort([3, 1, 2], {
      onCompare: (i, j) => compareCalls.push([i, j]),
      onSwap: (i, j) => swapCalls.push([i, j])
    });
    assert.deepEqual(compareCalls, [[0, 2], [1, 2]]);
    assert.deepEqual(swapCalls, [[0, 1], [1, 2]]);
    assert.strictEqual(compareCalls.length, comparisons);
    assert.strictEqual(swapCalls.length, swaps);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let resolved = false;
    await quickSort([2, 1], {
      onCompare: () => new Promise((resolve) => {
        setTimeout(() => {
          resolved = true;
          resolve();
        }, 10);
      })
    });
    assert.true(resolved, "the promise returned by onCompare was awaited before the sort finished");
  });

  QUnit.test("awaits a promise returned by onSwap before continuing", async (assert) => {
    let resolved = false;
    await quickSort([2, 1], {
      onSwap: () => new Promise((resolve) => {
        setTimeout(() => {
          resolved = true;
          resolve();
        }, 10);
      })
    });
    assert.true(resolved, "the promise returned by onSwap was awaited before the sort finished");
  });

});
