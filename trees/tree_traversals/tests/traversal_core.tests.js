function buildSampleTree() {
  //         4
  //       /   \
  //      2     6
  //     / \   / \
  //    1   3 5   7
  const node = (value, left = null, right = null) => ({value, left, right});
  return node(4,
    node(2, node(1), node(3)),
    node(6, node(5), node(7))
  );
}

QUnit.module("preOrderTraversal", () => {
  QUnit.test("visits node, then left subtree, then right subtree", async (assert) => {
    const order = await preOrderTraversal(buildSampleTree());
    assert.deepEqual(order, [4, 2, 1, 3, 6, 5, 7]);
  });

  QUnit.test("handles an empty tree", async (assert) => {
    assert.deepEqual(await preOrderTraversal(null), []);
  });

  QUnit.test("handles a single node", async (assert) => {
    assert.deepEqual(await preOrderTraversal({value: 1, left: null, right: null}), [1]);
  });
});

QUnit.module("inOrderTraversal", () => {
  QUnit.test("visits left subtree, then node, then right subtree", async (assert) => {
    const order = await inOrderTraversal(buildSampleTree());
    assert.deepEqual(order, [1, 2, 3, 4, 5, 6, 7]);
  });

  QUnit.test("yields ascending order for a binary search tree", async (assert) => {
    const node = (value, left = null, right = null) => ({value, left, right});
    const bst = node(50, node(30, node(20), node(40)), node(70, node(60), node(80)));
    assert.deepEqual(await inOrderTraversal(bst), [20, 30, 40, 50, 60, 70, 80]);
  });

  QUnit.test("handles an empty tree", async (assert) => {
    assert.deepEqual(await inOrderTraversal(null), []);
  });
});

QUnit.module("postOrderTraversal", () => {
  QUnit.test("visits left subtree, then right subtree, then node", async (assert) => {
    const order = await postOrderTraversal(buildSampleTree());
    assert.deepEqual(order, [1, 3, 2, 5, 7, 6, 4]);
  });

  QUnit.test("handles an empty tree", async (assert) => {
    assert.deepEqual(await postOrderTraversal(null), []);
  });
});

QUnit.module("levelOrderTraversal", () => {
  QUnit.test("visits every node at each depth before moving to the next", async (assert) => {
    const order = await levelOrderTraversal(buildSampleTree());
    assert.deepEqual(order, [4, 2, 6, 1, 3, 5, 7]);
  });

  QUnit.test("handles an empty tree", async (assert) => {
    assert.deepEqual(await levelOrderTraversal(null), []);
  });

  QUnit.test("handles a tree with only left children", async (assert) => {
    const node = (value, left = null) => ({value, left, right: null});
    const tree = node(3, node(2, node(1)));
    assert.deepEqual(await levelOrderTraversal(tree), [3, 2, 1]);
  });
});

QUnit.module("all traversals", () => {
  QUnit.test("visit every node exactly once, for any given tree", async (assert) => {
    const tree = buildSampleTree();
    for (const traversal of [preOrderTraversal, inOrderTraversal, postOrderTraversal, levelOrderTraversal]) {
      const order = await traversal(tree);
      assert.strictEqual(order.length, 7);
      assert.deepEqual([...order].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7]);
    }
  });

  QUnit.test("calls onVisit once per node, awaiting a returned promise", async (assert) => {
    const tree = buildSampleTree();
    let calls = 0;
    await preOrderTraversal(tree, {
      onVisit: () => new Promise((resolve) => {
        calls++;
        setTimeout(resolve, 5);
      })
    });
    assert.strictEqual(calls, 7);
  });
});
