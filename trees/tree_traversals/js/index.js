const viz = document.getElementById("viz");
const visitOrderEl = document.getElementById("visitOrder");

let _nodeNextId = 0;

const makeNode = (value) => ({id: `t-${_nodeNextId++}`, value, left: null, right: null});

/** Plain BST insert (no hooks) — just needs *a* tree shape to traverse. */
const insertNode = (root, value) => {
  if (!root) {
    return makeNode(value);
  }
  let node = root;
  while (true) {
    if (value < node.value) {
      if (!node.left) {
        node.left = makeNode(value);
        return root;
      }
      node = node.left;
    } else if (value > node.value) {
      if (!node.right) {
        node.right = makeNode(value);
        return root;
      }
      node = node.right;
    } else {
      return root;
    }
  }
}

const getTreeParameters = () => {
  const numberOfItems = parseInt(document.getElementById("numItems").value);
  const min = parseInt(document.getElementById("minNumber").value);
  const max = parseInt(document.getElementById("maxNumber").value);
  return {numberOfItems, min, max};
}

const randomUniqueValues = (numberOfItems, min, max) => {
  const possible = Math.max(max - min + 1, 0);
  const n = Math.min(numberOfItems, possible);
  const seen = new Set();
  while (seen.size < n) {
    seen.add(Math.floor(Math.random() * (max - min + 1)) + min);
  }
  return Array.from(seen);
}

const updateDelayValue = (value) => {
  const delayValueElement = document.getElementById('delayValue');
  if (value >= 1000) {
    delayValueElement.textContent = (value / 1000).toFixed(1) + ' s';
  } else {
    delayValueElement.textContent = value + ' ms';
  }
  viz.delay = value;
}

const clearVisitOrder = () => {
  visitOrderEl.textContent = "(run a traversal to see the visit order)";
}

const appendVisitOrder = (value, isFirst) => {
  if (isFirst) {
    visitOrderEl.textContent = "";
  }
  visitOrderEl.textContent += (isFirst ? "" : ", ") + value;
}
