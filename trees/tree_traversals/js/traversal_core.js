/**
 * Tree Traversals — core algorithm
 *
 * Pure implementations kept free of DOM/D3 concerns so they can be unit
 * tested directly (see ../tests). Each function visits every node of a
 * binary tree exactly once, but in a different order:
 *
 * - Pre-order:  node, then left subtree, then right subtree.
 *   Visits a node before its children — useful for copying a tree.
 * - In-order:   left subtree, then node, then right subtree.
 *   For a binary *search* tree specifically, this always visits values in
 *   ascending order.
 * - Post-order: left subtree, then right subtree, then node.
 *   Visits a node only after both children — useful for deleting a tree,
 *   since children are freed before their parent.
 * - Level-order (breadth-first): every node at depth 0, then depth 1, then
 *   depth 2, and so on, using a queue instead of recursion.
 *
 * onVisit is an optional hook invoked with each node as it's visited. It may
 * return a promise (e.g. to await a visualization delay); it is awaited
 * before the traversal continues.
 *
 * @param {{value:number,left:*,right:*}|null} root
 * @param {{onVisit?: (node: object) => any}} [hooks]
 * @returns {Promise<number[]>} the values in visit order
 */
async function preOrderTraversal(root, hooks = {}) {
  const {onVisit} = hooks;
  const order = [];

  async function visit(node) {
    if (!node) return;
    if (onVisit) await onVisit(node);
    order.push(node.value);
    await visit(node.left);
    await visit(node.right);
  }

  await visit(root);
  return order;
}

async function inOrderTraversal(root, hooks = {}) {
  const {onVisit} = hooks;
  const order = [];

  async function visit(node) {
    if (!node) return;
    await visit(node.left);
    if (onVisit) await onVisit(node);
    order.push(node.value);
    await visit(node.right);
  }

  await visit(root);
  return order;
}

async function postOrderTraversal(root, hooks = {}) {
  const {onVisit} = hooks;
  const order = [];

  async function visit(node) {
    if (!node) return;
    await visit(node.left);
    await visit(node.right);
    if (onVisit) await onVisit(node);
    order.push(node.value);
  }

  await visit(root);
  return order;
}

async function levelOrderTraversal(root, hooks = {}) {
  const {onVisit} = hooks;
  const order = [];
  if (!root) return order;

  const queue = [root];
  while (queue.length > 0) {
    const node = queue.shift();
    if (onVisit) await onVisit(node);
    order.push(node.value);
    if (node.left) queue.push(node.left);
    if (node.right) queue.push(node.right);
  }

  return order;
}
