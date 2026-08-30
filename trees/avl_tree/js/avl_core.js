/**
 * AVL Tree — core algorithm
 *
 * Pure implementation kept free of DOM/D3 concerns so it can be unit tested
 * directly (see ../tests). Like a plain binary search tree, insert mutates
 * the tree in place, but every node also tracks its own height, and after
 * each insert every ancestor on the path back to the root is checked for a
 * balance factor (left height − right height) outside [-1, 1]. If one is
 * found, a rotation restructures that subtree so the imbalance is fixed —
 * which is what guarantees an AVL tree's height stays O(log n) no matter
 * what order values are inserted in, unlike a plain BST (see
 * ../../binary_search_tree).
 *
 * Four rotation cases can occur, named by the shape of the imbalance:
 * - Left-Left:   a single right rotation.
 * - Right-Right: a single left rotation.
 * - Left-Right:  a left rotation on the left child, then a right rotation.
 * - Right-Left:  a right rotation on the right child, then a left rotation.
 *
 * onCompare is invoked with the node being examined while walking down to
 * find the insert position. onRotate is invoked with `{type, pivotValue}`
 * whenever a rotation is applied, where pivotValue is the value at the root
 * of the subtree being rotated. Both may return a promise; it is awaited
 * before the algorithm continues.
 */

let _avlNextId = 0;

/** @returns {{id:string,value:number,height:number,left:null,right:null}} */
function makeAvlNode(value) {
  return {id: `avl-${_avlNextId++}`, value, height: 0, left: null, right: null};
}

function heightOf(node) {
  return node ? node.height : -1;
}

function updateHeight(node) {
  node.height = 1 + Math.max(heightOf(node.left), heightOf(node.right));
}

function balanceFactor(node) {
  return heightOf(node.left) - heightOf(node.right);
}

function rotateRight(y) {
  const x = y.left;
  y.left = x.right;
  x.right = y;
  updateHeight(y);
  updateHeight(x);
  return x;
}

function rotateLeft(x) {
  const y = x.right;
  x.right = y.left;
  y.left = x;
  updateHeight(x);
  updateHeight(y);
  return y;
}

/**
 * @param {object|null} root
 * @param {number} value
 * @param {{onCompare?: (node: object, value: number) => any, onRotate?: (info: {type: string, pivotValue: number}) => any}} [hooks]
 * @returns {Promise<{root: object, comparisons: number, rotations: number, inserted: boolean, node: object}>}
 */
async function avlInsert(root, value, hooks = {}) {
  const {onCompare, onRotate} = hooks;
  let comparisons = 0;
  let rotations = 0;
  let insertedNode = null;
  let inserted = false;

  async function insert(node) {
    if (!node) {
      insertedNode = makeAvlNode(value);
      inserted = true;
      return insertedNode;
    }

    comparisons++;
    if (onCompare) {
      await onCompare(node, value);
    }

    if (value < node.value) {
      node.left = await insert(node.left);
    } else if (value > node.value) {
      node.right = await insert(node.right);
    } else {
      // Value already present — AVL trees here don't store duplicates.
      insertedNode = node;
      return node;
    }

    updateHeight(node);
    const balance = balanceFactor(node);

    if (balance > 1 && value < node.left.value) {
      rotations++;
      if (onRotate) {
        await onRotate({type: "Left-Left", pivotValue: node.value});
      }
      return rotateRight(node);
    }
    if (balance < -1 && value > node.right.value) {
      rotations++;
      if (onRotate) {
        await onRotate({type: "Right-Right", pivotValue: node.value});
      }
      return rotateLeft(node);
    }
    if (balance > 1 && value > node.left.value) {
      rotations++;
      if (onRotate) {
        await onRotate({type: "Left-Right", pivotValue: node.value});
      }
      node.left = rotateLeft(node.left);
      return rotateRight(node);
    }
    if (balance < -1 && value < node.right.value) {
      rotations++;
      if (onRotate) {
        await onRotate({type: "Right-Left", pivotValue: node.value});
      }
      node.right = rotateRight(node.right);
      return rotateLeft(node);
    }

    return node;
  }

  const newRoot = await insert(root);
  return {root: newRoot, comparisons, rotations, inserted, node: insertedNode};
}

/** Number of nodes in the tree — used to size the O(log n) reference line. */
function avlSize(root) {
  if (!root) {
    return 0;
  }
  return 1 + avlSize(root.left) + avlSize(root.right);
}

/** Longest root-to-leaf path, in edges. Guaranteed O(log n) for any AVL tree. */
function avlHeight(root) {
  return heightOf(root);
}

/** True if every node's balance factor is within [-1, 1] — the AVL invariant. */
function isBalanced(root) {
  if (!root) {
    return true;
  }
  return Math.abs(balanceFactor(root)) <= 1 && isBalanced(root.left) && isBalanced(root.right);
}
