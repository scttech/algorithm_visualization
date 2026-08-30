QUnit.module("bstInsert", () => {

  QUnit.test("creates a root node when the tree is empty", async (assert) => {
    const {root, comparisons, inserted} = await bstInsert(null, 50);
    assert.strictEqual(root.value, 50);
    assert.strictEqual(comparisons, 0);
    assert.true(inserted);
  });

  QUnit.test("inserts smaller values to the left and larger values to the right", async (assert) => {
    let root = null;
    ({root} = await bstInsert(root, 50));
    ({root} = await bstInsert(root, 30));
    ({root} = await bstInsert(root, 70));

    assert.strictEqual(root.value, 50);
    assert.strictEqual(root.left.value, 30);
    assert.strictEqual(root.right.value, 70);
  });

  QUnit.test("walks past existing nodes to find the correct leaf position", async (assert) => {
    let root = null;
    for (const value of [50, 30, 70, 20, 40]) {
      ({root} = await bstInsert(root, value));
    }
    assert.strictEqual(root.left.left.value, 20);
    assert.strictEqual(root.left.right.value, 40);
  });

  QUnit.test("does not insert a duplicate value", async (assert) => {
    let root = null;
    ({root} = await bstInsert(root, 50));
    ({root} = await bstInsert(root, 30));
    const {inserted, comparisons} = await bstInsert(root, 30);
    assert.false(inserted);
    assert.strictEqual(comparisons, 2);
    assert.strictEqual(bstSize(root), 2);
  });

  QUnit.test("assigns every node a unique id", async (assert) => {
    let root = null;
    for (const value of [50, 30, 70, 20, 40, 60, 80]) {
      ({root} = await bstInsert(root, value));
    }
    const ids = new Set();
    (function collect(node) {
      if (!node) return;
      ids.add(node.id);
      collect(node.left);
      collect(node.right);
    })(root);
    assert.strictEqual(ids.size, 7);
  });

  QUnit.test("an in-order traversal is always sorted, regardless of insertion order", async (assert) => {
    let root = null;
    for (const value of [40, 10, 90, 25, 5, 70, 100, 60]) {
      ({root} = await bstInsert(root, value));
    }
    assert.deepEqual(bstToSortedArray(root), [5, 10, 25, 40, 60, 70, 90, 100]);
  });

  QUnit.test("calls onCompare once per node visited on the way down", async (assert) => {
    let root = null;
    for (const value of [50, 30, 70]) {
      ({root} = await bstInsert(root, value));
    }
    const visited = [];
    await bstInsert(root, 40, {onCompare: (node) => visited.push(node.value)});
    assert.deepEqual(visited, [50, 30]);
  });

  QUnit.test("awaits a promise returned by onCompare before continuing", async (assert) => {
    let root = null;
    ({root} = await bstInsert(root, 50));
    let resolved = false;
    await bstInsert(root, 30, {
      onCompare: () => new Promise((resolve) => setTimeout(() => {
        resolved = true;
        resolve();
      }, 10))
    });
    assert.true(resolved);
  });

});

QUnit.module("bstSearch", () => {

  QUnit.test("finds a value present in the tree", async (assert) => {
    let root = null;
    for (const value of [50, 30, 70, 20, 40, 60, 80]) {
      ({root} = await bstInsert(root, value));
    }
    const {found, node, comparisons} = await bstSearch(root, 40);
    assert.true(found);
    assert.strictEqual(node.value, 40);
    assert.strictEqual(comparisons, 3);
  });

  QUnit.test("finds the root in a single comparison", async (assert) => {
    let root = null;
    ({root} = await bstInsert(root, 50));
    await bstInsert(root, 30);
    const {found, comparisons} = await bstSearch(root, 50);
    assert.true(found);
    assert.strictEqual(comparisons, 1);
  });

  QUnit.test("returns found:false for a value that isn't present", async (assert) => {
    let root = null;
    for (const value of [50, 30, 70]) {
      ({root} = await bstInsert(root, value));
    }
    const {found, node} = await bstSearch(root, 999);
    assert.false(found);
    assert.strictEqual(node, null);
  });

  QUnit.test("handles an empty tree", async (assert) => {
    const {found, comparisons} = await bstSearch(null, 5);
    assert.false(found);
    assert.strictEqual(comparisons, 0);
  });

  QUnit.test("does not exceed the tree's height + 1 comparisons", async (assert) => {
    let root = null;
    const values = Array.from({length: 50}, (_, i) => i);
    for (const value of values) {
      ({root} = await bstInsert(root, value));
    }
    const maxComparisons = bstHeight(root) + 1;
    for (const target of [0, 25, 49, -1, 1000]) {
      const {comparisons} = await bstSearch(root, target);
      assert.ok(comparisons <= maxComparisons, `${comparisons} comparisons for ${target} should be <= ${maxComparisons}`);
    }
  });

});

QUnit.module("bstSize / bstHeight / bstToSortedArray", () => {

  QUnit.test("bstSize counts all nodes", async (assert) => {
    let root = null;
    for (const value of [1, 2, 3, 4]) {
      ({root} = await bstInsert(root, value));
    }
    assert.strictEqual(bstSize(root), 4);
    assert.strictEqual(bstSize(null), 0);
  });

  QUnit.test("bstHeight reflects a balanced vs. a skewed tree", async (assert) => {
    let balanced = null;
    for (const value of [50, 25, 75, 12, 37, 62, 87]) {
      ({root: balanced} = await bstInsert(balanced, value));
    }
    assert.strictEqual(bstHeight(balanced), 2);

    let skewed = null;
    for (const value of [1, 2, 3, 4, 5]) {
      ({root: skewed} = await bstInsert(skewed, value));
    }
    assert.strictEqual(bstHeight(skewed), 4);

    assert.strictEqual(bstHeight(null), -1);
  });

});
