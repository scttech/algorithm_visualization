/**
 * Tree Traversals
 * Wires the four pure traversal functions (traversal_core.js) up to
 * <algorithm-tree-chart>: each visit highlights the node, stamps it with
 * its visit order number, and appends its value to the "Visit order" line
 * so the four orders (pre/in/post/level) can be compared directly.
 */
let treeRoot = null;

const buttonIds = ["buildTree", "preOrder", "inOrder", "postOrder", "levelOrder"];

function setButtonsDisabled(disabled) {
  for (const id of buttonIds) {
    document.getElementById(id).disabled = disabled;
  }
}

function buildTree() {
  const {numberOfItems, min, max} = getTreeParameters();
  const values = randomUniqueValues(numberOfItems, min, max);

  let root = null;
  for (const value of values) {
    root = insertNode(root, value);
  }
  treeRoot = root;
  viz.reset();
  viz.data = treeRoot;
  clearVisitOrder();
}

async function runTraversal(traversalFn, label) {
  if (!treeRoot) {
    return;
  }
  viz.reset();
  clearVisitOrder();
  setButtonsDisabled(true);
  viz.status = `Running ${label} traversal…`;

  let count = 0;
  await traversalFn(treeRoot, {
    onVisit: async (node) => {
      count++;
      await viz.highlight([node.id], {color: "green"});
      viz.markBadge(node.id, count);
      appendVisitOrder(node.value, count === 1);
    }
  });

  viz.status = `${label} traversal complete`;
  setButtonsDisabled(false);
}

const runPreOrder = () => runTraversal(preOrderTraversal, "Pre-order");
const runInOrder = () => runTraversal(inOrderTraversal, "In-order");
const runPostOrder = () => runTraversal(postOrderTraversal, "Post-order");
const runLevelOrder = () => runTraversal(levelOrderTraversal, "Level-order");

// Default tree so the page isn't blank on load.
buildTree();
