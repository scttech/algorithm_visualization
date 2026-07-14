QUnit.module("interpolationSearch", () => {

  const uniform = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  QUnit.test("finds a value present in a uniformly-spaced array in a single comparison", async (assert) => {
    const {found, index, comparisons} = await interpolationSearch(uniform, 70);
    assert.true(found);
    assert.strictEqual(index, 6);
    assert.strictEqual(comparisons, 1, "the interpolation estimate lands exactly on target for evenly-spaced data");
  });

  QUnit.test("finds the first element in a single comparison", async (assert) => {
    const {found, index, comparisons} = await interpolationSearch(uniform, 10);
    assert.true(found);
    assert.strictEqual(index, 0);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("finds the last element in a single comparison", async (assert) => {
    const {found, index, comparisons} = await interpolationSearch(uniform, 100);
    assert.true(found);
    assert.strictEqual(index, 9);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("returns found:false when the value falls in a gap between elements", async (assert) => {
    const {found, index} = await interpolationSearch(uniform, 15);
    assert.false(found);
    assert.strictEqual(index, -1);
  });

  QUnit.test("returns found:false when the value is outside the array's range", async (assert) => {
    const {found} = await interpolationSearch(uniform, 1000);
    assert.false(found);
  });

  QUnit.test("does not mutate the input array", async (assert) => {
    const input = [1, 2, 3, 4, 5];
    await interpolationSearch(input, 3);
    assert.deepEqual(input, [1, 2, 3, 4, 5]);
  });

  QUnit.test("handles an empty array", async (assert) => {
    const {found, index, comparisons} = await interpolationSearch([], 1);
    assert.false(found);
    assert.strictEqual(index, -1);
    assert.strictEqual(comparisons, 0);
  });

  QUnit.test("handles a single-element array that matches", async (assert) => {
    const {found, index, comparisons} = await interpolationSearch([42], 42);
    assert.true(found);
    assert.strictEqual(index, 0);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("handles a single-element array that does not match, without probing", async (assert) => {
    const {found, comparisons} = await interpolationSearch([42], 7);
    assert.false(found);
    assert.strictEqual(comparisons, 0, "target is outside [arr[0], arr[0]], so the loop guard skips probing entirely");
  });

  QUnit.test("handles a uniform run of duplicate values", async (assert) => {
    const {found, index, comparisons} = await interpolationSearch([2, 2, 2, 2, 2], 2);
    assert.true(found);
    assert.strictEqual(index, 0);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("degrades toward a linear scan on heavily skewed data", async (assert) => {
    // A tight cluster [1..9] plus one large outlier badly skews the
    // interpolation estimate toward the low end for every target in the
    // cluster, forcing it to creep forward one index at a time.
    const skewed = [1, 2, 3, 4, 5, 6, 7, 8, 1000];
    const {found, index, comparisons} = await interpolationSearch(skewed, 8);
    assert.true(found);
    assert.strictEqual(index, 7);
    assert.ok(comparisons > 4, `${comparisons} comparisons should show clear degradation versus the 1-comparison uniform case`);
  });

  QUnit.test("calls onCompare with the probed index and current bounds", async (assert) => {
    const calls = [];
    await interpolationSearch(uniform, 30, {
      onCompare: (index, low, high) => calls.push([index, low, high])
    });
    assert.deepEqual(calls, [[2, 0, 9]]);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let resolved = false;
    await interpolationSearch([1, 2, 3, 4, 100], 3, {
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
