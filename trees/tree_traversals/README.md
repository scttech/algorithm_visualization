# Tree Traversals

A binary tree has no single "natural" reading order the way an array does — visiting every node exactly once can still be done in several different sequences, and which one you pick changes what the traversal is useful for:

* **Pre-order** (node, left, right) visits a node before its children — the order you'd use to copy a tree, since a parent has to exist before you can attach children to it.
* **In-order** (left, node, right) visits a node between its children. For a binary *search* tree specifically, this always produces values in ascending order — it's how you'd read a BST back out as a sorted list.
* **Post-order** (left, right, node) visits a node only after both children — the order you'd use to delete a tree, since children need to be freed before their parent.
* **Level-order** (breadth-first) visits every node at depth 0, then every node at depth 1, and so on, using a queue instead of recursion — the order you'd use to find the shortest path in an unweighted tree, or to print a tree row by row.

Build a tree, then run each traversal to compare the orders directly: every visit highlights the node, stamps it with its visit-order number, and appends its value to the running "Visit order" line underneath the tree.

The following parameters can be adjusted:
* Number of items, and the value range they're drawn from, when building a tree
* Speed of the animation

## Core algorithm and unit tests

Each traversal is implemented as a pure, recursive (or, for level-order, queue-based) function (`js/traversal_core.js`) with no dependency on the DOM or D3. Each takes an optional `onVisit` hook, invoked with the node currently being visited, and returns the values in visit order. `js/traversals.js` wires those functions up to `<algorithm-tree-chart>`.

Because the core functions have no DOM dependency, they're covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/traversal_core.tests.html` in a browser to run the tests.
