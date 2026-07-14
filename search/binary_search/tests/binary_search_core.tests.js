QUnit.module("binarySearch", () => {

  QUnit.test("finds a value present in a sorted array and returns its index", async (assert) => {
    const {found, index} = await binarySearch([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 7);
    assert.true(found);
    assert.strictEqual(index, 6);
  });

  QUnit.test("finds the first element", async (assert) => {
    const {found, index} = await binarySearch([1, 2, 3, 4, 5], 1);
    assert.true(found);
    assert.strictEqual(index, 0);
  });

  QUnit.test("finds the last element", async (assert) => {
    const {found, index} = await binarySearch([1, 2, 3, 4, 5], 5);
    assert.true(found);
    assert.strictEqual(index, 4);
  });

  QUnit.test("returns found:false and index:-1 when the value is absent", async (assert) => {
    const {found, index} = await binarySearch([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 42);
    assert.false(found);
    assert.strictEqual(index, -1);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [1, 2, 3, 4, 5];
    await binarySearch(input, 3);
    assert.deepEqual(input, [1, 2, 3, 4, 5]);
  });

  QUnit.test("handles an empty array", async (assert) => {
    const {found, index, comparisons} = await binarySearch([], 1);
    assert.false(found);
    assert.strictEqual(index, -1);
    assert.strictEqual(comparisons, 0);
  });

  QUnit.test("handles a single-element array that matches", async (assert) => {
    const {found, index, comparisons} = await binarySearch([42], 42);
    assert.true(found);
    assert.strictEqual(index, 0);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("handles a single-element array that does not match", async (assert) => {
    const {found, comparisons} = await binarySearch([42], 7);
    assert.false(found);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("best case: finds the middle element in a single comparison", async (assert) => {
    const {found, index, comparisons} = await binarySearch([1, 2, 3, 4, 5], 3);
    assert.true(found);
    assert.strictEqual(index, 2);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("worst case: never exceeds ceil(log2(n+1)) comparisons, found or not", async (assert) => {
    const input = Array.from({length: 100}, (_, i) => i);
    const worstCase = Math.ceil(Math.log2(input.length + 1));

    for (const target of [0, 37, 99, -1, 1000]) {
      const {comparisons} = await binarySearch(input, target);
      assert.ok(comparisons <= worstCase, `${comparisons} comparisons for target ${target} should be <= ${worstCase}`);
    }
  });

  QUnit.test("calls onCompare with the expected mid/low/high sequence", async (assert) => {
    const calls = [];
    await binarySearch([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 4, {
      onCompare: (mid, low, high) => calls.push([mid, low, high])
    });
    assert.deepEqual(calls, [[4, 0, 9], [1, 0, 3], [2, 2, 3], [3, 3, 3]]);
  });

  QUnit.test("handles duplicate values by returning some matching index", async (assert) => {
    const {found, index} = await binarySearch([1, 2, 2, 2, 3], 2);
    assert.true(found);
    assert.strictEqual([1, 2, 2, 2, 3][index], 2);
  });

  QUnit.test("handles negative numbers and floats", async (assert) => {
    const {found, index} = await binarySearch([-5, -2.5, 0, 1.5, 3], -2.5);
    assert.true(found);
    assert.strictEqual(index, 1);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let resolved = false;
    await binarySearch([1, 2], 2, {
      onCompare: () => new Promise((resolve) => {
        setTimeout(() => {
          resolved = true;
          resolve();
        }, 10);
      })
    });
    assert.true(resolved, "the promise returned by onCompare was awaited before the search finished");
  });

});
