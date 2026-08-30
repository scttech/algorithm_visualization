async function buildAvl(values) {
  let root = null;
  const rotationLog = [];
  for (const value of values) {
    const {root: newRoot} = await avlInsert(root, value, {
      onRotate: (info) => rotationLog.push(info.type)
    });
    root = newRoot;
  }
  return {root, rotationLog};
}

QUnit.module("avlInsert — single rotation cases", () => {

  QUnit.test("Left-Left case triggers a single right rotation", async (assert) => {
    const {root, rotationLog} = await buildAvl([30, 20, 10]);
    assert.deepEqual(rotationLog, ["Left-Left"]);
    assert.strictEqual(root.value, 20);
    assert.strictEqual(root.left.value, 10);
    assert.strictEqual(root.right.value, 30);
    assert.true(isBalanced(root));
  });

  QUnit.test("Right-Right case triggers a single left rotation", async (assert) => {
    const {root, rotationLog} = await buildAvl([10, 20, 30]);
    assert.deepEqual(rotationLog, ["Right-Right"]);
    assert.strictEqual(root.value, 20);
    assert.strictEqual(root.left.value, 10);
    assert.strictEqual(root.right.value, 30);
    assert.true(isBalanced(root));
  });

  QUnit.test("Left-Right case triggers a left-then-right rotation", async (assert) => {
    const {root, rotationLog} = await buildAvl([30, 10, 20]);
    assert.deepEqual(rotationLog, ["Left-Right"]);
    assert.strictEqual(root.value, 20);
    assert.strictEqual(root.left.value, 10);
    assert.strictEqual(root.right.value, 30);
    assert.true(isBalanced(root));
  });

  QUnit.test("Right-Left case triggers a right-then-left rotation", async (assert) => {
    const {root, rotationLog} = await buildAvl([10, 30, 20]);
    assert.deepEqual(rotationLog, ["Right-Left"]);
    assert.strictEqual(root.value, 20);
    assert.strictEqual(root.left.value, 10);
    assert.strictEqual(root.right.value, 30);
    assert.true(isBalanced(root));
  });

});

QUnit.module("avlInsert — general behavior", () => {

  QUnit.test("stays balanced no matter what order sorted values are inserted in", async (assert) => {
    const ascending = Array.from({length: 100}, (_, i) => i);
    const {root} = await buildAvl(ascending);
    assert.true(isBalanced(root));
    // A balanced tree of 100 nodes should be far shorter than a 100-deep skewed one.
    assert.ok(avlHeight(root) <= 8, `height ${avlHeight(root)} should be <= 8 for n=100`);
  });

  QUnit.test("does not insert a duplicate value", async (assert) => {
    let root = null;
    ({root} = await avlInsert(root, 10));
    ({root} = await avlInsert(root, 20));
    const {inserted} = await avlInsert(root, 10);
    assert.false(inserted);
    assert.strictEqual(avlSize(root), 2);
  });

  QUnit.test("in-order values are always ascending, regardless of rotations", async (assert) => {
    const values = [50, 10, 90, 5, 25, 75, 95, 1, 8, 15, 30];
    const {root} = await buildAvl(values);

    const inOrder = [];
    (function visit(node) {
      if (!node) return;
      visit(node.left);
      inOrder.push(node.value);
      visit(node.right);
    })(root);

    assert.deepEqual(inOrder, [...values].sort((a, b) => a - b));
  });

  QUnit.test("calls onCompare for each node visited while walking down", async (assert) => {
    let root = null;
    for (const value of [50, 30, 70]) {
      ({root} = await avlInsert(root, value));
    }
    const visited = [];
    await avlInsert(root, 40, {onCompare: (node) => visited.push(node.value)});
    assert.deepEqual(visited, [50, 30]);
  });

  QUnit.test("assigns every node a unique id", async (assert) => {
    const {root} = await buildAvl([50, 30, 70, 20, 40, 60, 80, 10, 25]);
    const ids = new Set();
    (function collect(node) {
      if (!node) return;
      ids.add(node.id);
      collect(node.left);
      collect(node.right);
    })(root);
    assert.strictEqual(ids.size, 9);
  });

});
