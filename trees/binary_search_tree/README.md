# Binary Search Tree

A binary search tree keeps every node's left subtree smaller and its right subtree larger, so both insert and search can start at the root and discard half the remaining tree at each step — the same idea as binary search, but on a pointer structure instead of a sorted array. Both operations cost roughly the tree's height: O(log n) if the tree is balanced, degrading toward O(n) if it isn't.

That "if it isn't" is the point of this visualization. The shape of a BST depends entirely on the order values were inserted in, not just which values are present:

* **Random Tree** inserts a random permutation of distinct values — the typical case.
* **Balanced Tree** inserts values middle-first (recursively bisecting the sorted range), producing the shortest possible tree for that value set.
* **Skewed Tree (Worst Case)** inserts values in already-sorted order, so every node gets exactly one child — the tree degenerates into a linked list, and insert/search become O(n).

Once a tree exists, **Insert** and **Search** each walk down from the root, going left or right depending on how the target compares to the current node — every comparison highlights the node being examined, and the walk ends with the newly inserted node flashing green, or (for search) the matching node marked green, or a red flash across the whole tree if the target isn't present.

The following parameters can be adjusted:
* Number of items, and the value range they're drawn from, when building a tree
* Value to insert
* Target value to search for
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as pure functions (`js/bst_core.js`) — `bstInsert` and `bstSearch` — with no dependency on the DOM or D3. Unlike the array algorithms elsewhere in this project, insert deliberately mutates the tree in place (attaching a new node is what "insert" means for a pointer structure) rather than returning an untouched copy. Both take an optional `onCompare` hook, invoked with the node currently being examined, and report the comparison count the visualization layer needs. `js/bst.js` wires those functions up to `<algorithm-tree-chart>`, and holds the current tree (`bstRoot`) since insert/search need to walk it directly.

Because the core functions have no DOM dependency, they're covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/bst_core.tests.html` in a browser to run the tests.
