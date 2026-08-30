/**
 * Binary Search Tree — core algorithm
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). Unlike the array algorithms elsewhere in this
 * project, a BST is a pointer structure, so insert deliberately *does*
 * mutate the tree in place — that's what "insert" means for a linked
 * structure — instead of returning an untouched copy.
 *
 * Each node is `{id, value, left, right}`. `id` is a stable, unique key
 * (independent of value) so a visualization layer can track a node across
 * re-renders using D3's data-join.
 *
 * Insert and search both walk from the root comparing the target against
 * the current node, moving left for smaller values and right for larger
 * ones — so both cost roughly the tree's height, which is O(log n) for a
 * balanced tree but degrades to O(n) for a skewed one (e.g. built by
 * inserting already-sorted values).
 *
 * onCompare is an optional hook invoked with the node being examined (plus,
 * for insert, the value being inserted). It may return a promise (e.g. to
 * await a visualization delay); it is awaited before the algorithm
 * continues.
 */

let _bstNextId = 0;

/** @returns {{id: string, value: number, left: null, right: null}} */
function makeBstNode(value) {
  return {id: `bst-${_bstNextId++}`, value, left: null, right: null};
}

/**
 * @param {{id:string,value:number,left:*,right:*}|null} root
 * @param {number} value
 * @param {{onCompare?: (node: object, value: number) => any}} [hooks]
 * @returns {Promise<{root: object, comparisons: number, inserted: boolean, node: object}>}
 */
async function bstInsert(root, value, hooks = {}) {
  const {onCompare} = hooks;
  let comparisons = 0;

  if (!root) {
    const node = makeBstNode(value);
    return {root: node, comparisons, inserted: true, node};
  }

  let current = root;
  while (true) {
    comparisons++;
    if (onCompare) {
      await onCompare(current, value);
    }

    if (value < current.value) {
      if (!current.left) {
        const node = makeBstNode(value);
        current.left = node;
        return {root, comparisons, inserted: true, node};
      }
      current = current.left;
    } else if (value > current.value) {
      if (!current.right) {
        const node = makeBstNode(value);
        current.right = node;
        return {root, comparisons, inserted: true, node};
      }
      current = current.right;
    } else {
      // Value already present — BSTs here don't store duplicates.
      return {root, comparisons, inserted: false, node: current};
    }
  }
}

/**
 * @param {{id:string,value:number,left:*,right:*}|null} root
 * @param {number} target
 * @param {{onCompare?: (node: object) => any}} [hooks]
 * @returns {Promise<{found: boolean, node: object|null, comparisons: number}>}
 */
async function bstSearch(root, target, hooks = {}) {
  const {onCompare} = hooks;
  let comparisons = 0;
  let node = root;

  while (node) {
    comparisons++;
    if (onCompare) {
      await onCompare(node);
    }

    if (target === node.value) {
      return {found: true, node, comparisons};
    }
    node = target < node.value ? node.left : node.right;
  }

  return {found: false, node: null, comparisons};
}

/** Number of nodes in the tree — used to size the O(log n) reference line. */
function bstSize(root) {
  if (!root) {
    return 0;
  }
  return 1 + bstSize(root.left) + bstSize(root.right);
}

/** In-order traversal as a plain array of values — a sorted BST always yields ascending output. */
function bstToSortedArray(root) {
  if (!root) {
    return [];
  }
  return [...bstToSortedArray(root.left), root.value, ...bstToSortedArray(root.right)];
}

/** Longest root-to-leaf path, in edges (an empty tree has height -1, a single node has height 0). */
function bstHeight(root) {
  if (!root) {
    return -1;
  }
  return 1 + Math.max(bstHeight(root.left), bstHeight(root.right));
}
