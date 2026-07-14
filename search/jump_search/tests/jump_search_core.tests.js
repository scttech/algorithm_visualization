QUnit.module("jumpSearch", () => {

  QUnit.test("finds a value present in a sorted array and returns its index", async (assert) => {
    const {found, index, comparisons} = await jumpSearch([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 7);
    assert.true(found);
    assert.strictEqual(index, 6);
    assert.strictEqual(comparisons, 4);
  });

  QUnit.test("finds the first element", async (assert) => {
    const {found, index} = await jumpSearch([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 1);
    assert.true(found);
    assert.strictEqual(index, 0);
  });

  QUnit.test("finds the last element", async (assert) => {
    const {found, index} = await jumpSearch([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 10);
    assert.true(found);
    assert.strictEqual(index, 9);
  });

  QUnit.test("returns found:false when the value is absent and greater than every element", async (assert) => {
    const {found, index} = await jumpSearch([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 100);
    assert.false(found);
    assert.strictEqual(index, -1);
  });

  QUnit.test("returns found:false when the value is absent and less than every element", async (assert) => {
    const {found, index} = await jumpSearch([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], -5);
    assert.false(found);
    assert.strictEqual(index, -1);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [1, 2, 3, 4, 5];
    await jumpSearch(input, 3);
    assert.deepEqual(input, [1, 2, 3, 4, 5]);
  });

  QUnit.test("handles an empty array", async (assert) => {
    const {found, index, comparisons} = await jumpSearch([], 1);
    assert.false(found);
    assert.strictEqual(index, -1);
    assert.strictEqual(comparisons, 0);
  });

  QUnit.test("handles a single-element array that matches", async (assert) => {
    const {found, index} = await jumpSearch([42], 42);
    assert.true(found);
    assert.strictEqual(index, 0);
  });

  QUnit.test("handles a single-element array that does not match", async (assert) => {
    const {found} = await jumpSearch([42], 7);
    assert.false(found);
  });

  QUnit.test("handles duplicate values by returning some matching index", async (assert) => {
    const input = [2, 2, 2, 2, 2];
    const {found, index} = await jumpSearch(input, 2);
    assert.true(found);
    assert.strictEqual(input[index], 2);
  });

  QUnit.test("handles negative numbers and floats", async (assert) => {
    const {found, index} = await jumpSearch([-5, -2.5, 0, 1.5, 3], -2.5);
    assert.true(found);
    assert.strictEqual(index, 1);
  });

  QUnit.test("calls onCompare with the expected index/block-bounds sequence", async (assert) => {
    const calls = [];
    await jumpSearch([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 7, {
      onCompare: (index, low, high) => calls.push([index, low, high])
    });
    assert.deepEqual(calls, [[2, 0, 2], [5, 3, 5], [8, 6, 8], [6, 6, 8]]);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let resolved = false;
    await jumpSearch([1, 2, 3], 3, {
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
