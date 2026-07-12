QUnit.module("mergeSort", () => {

  QUnit.test("sorts an unsorted array in ascending order", async (assert) => {
    const {sorted} = await mergeSort([5, 3, 8, 1, 9, 2]);
    assert.deepEqual(sorted, [1, 2, 3, 5, 8, 9]);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [3, 1, 2];
    await mergeSort(input);
    assert.deepEqual(input, [3, 1, 2]);
  });

  QUnit.test("handles an empty array", async (assert) => {
    const {sorted, comparisons, writes} = await mergeSort([]);
    assert.deepEqual(sorted, []);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(writes, 0);
  });

  QUnit.test("handles a single-element array", async (assert) => {
    const {sorted, comparisons, writes} = await mergeSort([42]);
    assert.deepEqual(sorted, [42]);
    assert.strictEqual(comparisons, 0);
    assert.strictEqual(writes, 0);
  });

  QUnit.test("writes every element once per merge level, a power-of-two case", async (assert) => {
    const {writes} = await mergeSort([4, 3, 2, 1]);
    assert.strictEqual(writes, 8, "4 elements over 2 merge levels");
  });

  QUnit.test("write count depends only on array length, not on element order", async (assert) => {
    const ascending = await mergeSort([1, 2, 3, 4, 5, 6]);
    const descending = await mergeSort([6, 5, 4, 3, 2, 1]);
    assert.strictEqual(ascending.writes, 16);
    assert.strictEqual(descending.writes, 16, "same length always produces the same write count regardless of order");
  });

  QUnit.test("handles duplicate values", async (assert) => {
    const {sorted} = await mergeSort([2, 2, 1, 2]);
    assert.deepEqual(sorted, [1, 2, 2, 2]);
  });

  QUnit.test("handles negative numbers and floats", async (assert) => {
    const {sorted} = await mergeSort([3.5, -1, 0, -2.25, 2]);
    assert.deepEqual(sorted, [-2.25, -1, 0, 2, 3.5]);
  });

  QUnit.test("calls onCompare for every comparison with the correct indices", async (assert) => {
    const calls = [];
    const {comparisons} = await mergeSort([3, 1, 2], {
      onCompare: (i, j) => calls.push([i, j])
    });
    assert.deepEqual(calls, [[0, 1], [0, 2], [1, 2]]);
    assert.strictEqual(calls.length, comparisons);
  });

  QUnit.test("calls onWrite exactly once per write that occurs", async (assert) => {
    const writeCalls = [];
    const {writes} = await mergeSort([3, 1, 2], {
      onWrite: (i, value) => writeCalls.push([i, value])
    });
    assert.strictEqual(writeCalls.length, writes);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let resolved = false;
    await mergeSort([2, 1], {
      onCompare: () => new Promise((resolve) => {
        setTimeout(() => {
          resolved = true;
          resolve();
        }, 10);
      })
    });
    assert.true(resolved, "the promise returned by onCompare was awaited before the sort finished");
  });

  QUnit.test("awaits a promise returned by onWrite before continuing", async (assert) => {
    let resolved = false;
    await mergeSort([2, 1], {
      onWrite: () => new Promise((resolve) => {
        setTimeout(() => {
          resolved = true;
          resolve();
        }, 10);
      })
    });
    assert.true(resolved, "the promise returned by onWrite was awaited before the sort finished");
  });

});
