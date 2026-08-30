# AVL Tree

A plain binary search tree's height depends entirely on insertion order — see [Binary Search Tree](../binary_search_tree/README.md), where inserting already-sorted values produces a linked-list-shaped tree and O(n) operations. An AVL tree fixes that: after every insert, it walks back up the path to the root checking each node's **balance factor** (its left subtree's height minus its right subtree's), and if any node's balance factor falls outside [-1, 1], it rotates that subtree back into shape. This keeps the tree's height within a constant factor of log2(n) no matter what order values arrive in — the "Sorted Sequence" button demonstrates this directly, feeding the tree the exact input that breaks a plain BST.

Four rotation shapes can occur, named after which side is heavy and where the newly inserted value landed:

* **Left-Left** — a single right rotation.
* **Right-Right** — a single left rotation.
* **Left-Right** — a left rotation on the left child, then a right rotation.
* **Right-Left** — a right rotation on the right child, then a left rotation.

As values are inserted, every comparison on the way down highlights the node being examined, every rotation is announced in the status line and counted, and the newly inserted value briefly flashes green where it lands.

The following parameters can be adjusted:
* Number of items, and the value range they're drawn from, when building a tree
* Value to insert
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as a pure function (`js/avl_core.js`) — `avlInsert` — with no dependency on the DOM or D3. Like the plain BST's insert, it mutates the tree in place; unlike the plain BST, every node also tracks its own height so the balance factor can be computed in O(1) after each recursive insert unwinds. It takes optional `onCompare` and `onRotate` hooks and reports the comparison and rotation counts the visualization layer needs. `js/avl.js` wires that function up to `<algorithm-tree-chart>`, and holds the current tree (`avlRoot`).

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/avl_core.tests.html` in a browser to run the tests.
