QUnit.module("sequentialSearch", () => {

  QUnit.test("finds a value present in the array and returns its index", async (assert) => {
    const {found, index} = await sequentialSearch([5, 3, 8, 1, 9, 2], 8);
    assert.true(found);
    assert.strictEqual(index, 2);
  });

  QUnit.test("returns found:false and index:-1 when the value is absent", async (assert) => {
    const {found, index} = await sequentialSearch([5, 3, 8, 1, 9, 2], 42);
    assert.false(found);
    assert.strictEqual(index, -1);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [3, 1, 2];
    await sequentialSearch(input, 1);
    assert.deepEqual(input, [3, 1, 2]);
  });

  QUnit.test("handles an empty array", async (assert) => {
    const {found, index, comparisons} = await sequentialSearch([], 1);
    assert.false(found);
    assert.strictEqual(index, -1);
    assert.strictEqual(comparisons, 0);
  });

  QUnit.test("handles a single-element array that matches", async (assert) => {
    const {found, index, comparisons} = await sequentialSearch([42], 42);
    assert.true(found);
    assert.strictEqual(index, 0);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("handles a single-element array that does not match", async (assert) => {
    const {found, comparisons} = await sequentialSearch([42], 7);
    assert.false(found);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("best case: stops after a single comparison when the target is the first element", async (assert) => {
    const {found, index, comparisons} = await sequentialSearch([1, 2, 3, 4, 5], 1);
    assert.true(found);
    assert.strictEqual(index, 0);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("worst case: scans every element when the target is the last element", async (assert) => {
    const input = [1, 2, 3, 4, 5];
    const {found, index, comparisons} = await sequentialSearch(input, 5);
    assert.true(found);
    assert.strictEqual(index, 4);
    assert.strictEqual(comparisons, input.length);
  });

  QUnit.test("worst case: scans every element when the target is absent", async (assert) => {
    const input = [1, 2, 3, 4, 5];
    const {found, comparisons} = await sequentialSearch(input, 99);
    assert.false(found);
    assert.strictEqual(comparisons, input.length);
  });

  QUnit.test("handles duplicate values by returning the first matching index", async (assert) => {
    const {found, index} = await sequentialSearch([2, 2, 1, 2], 2);
    assert.true(found);
    assert.strictEqual(index, 0);
  });

  QUnit.test("handles negative numbers and floats", async (assert) => {
    const {found, index} = await sequentialSearch([3.5, -1, 0, -2.25, 2], -2.25);
    assert.true(found);
    assert.strictEqual(index, 3);
  });

  QUnit.test("calls onCompare for every index examined, in order, stopping at the match", async (assert) => {
    const calls = [];
    await sequentialSearch([3, 1, 2], 1, {
      onCompare: (i) => calls.push(i)
    });
    assert.deepEqual(calls, [0, 1]);
  });

  QUnit.test("calls onCompare for every index when the target is absent", async (assert) => {
    const calls = [];
    await sequentialSearch([3, 1, 2], 99, {
      onCompare: (i) => calls.push(i)
    });
    assert.deepEqual(calls, [0, 1, 2]);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let resolved = false;
    await sequentialSearch([2, 1], 1, {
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
