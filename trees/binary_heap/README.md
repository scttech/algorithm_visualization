# Binary Heap

Every other page in `trees/` is a pointer structure — nodes with explicit `left`/`right` references. A binary heap is a binary tree too (specifically a *complete* one: every level full except possibly the last, filled left to right), but it's stored without any pointers at all: for a node at array index `i`, its children live at `2i+1` and `2i+2`, and its parent at `floor((i-1)/2)`. The structure is implicit in the indices. This page shows both representations side by side, kept in sync, so you can see the same operation as an array swap and as a tree edge at once.

A heap keeps one invariant: every parent has priority over both its children — smaller, for a **min-heap**; larger, for a **max-heap**. That's weaker than a binary search tree's ordering (a heap says nothing about how two *siblings* compare), but it's enough to guarantee the highest-priority element is always at the root, in O(1) to read.

Two operations, both O(log n) since they only ever move an element along one root-to-leaf path:

* **Insert** appends the new value at the next free leaf position, then **sifts up**: swaps it with its parent for as long as it has higher priority, walking toward the root.
* **Extract Root** removes the root (the highest-priority element), moves the *last* element into its place, then **sifts down**: repeatedly swaps it with whichever child has higher priority, walking toward a leaf.

Extracting repeatedly from a heap built from the same values always removes them in priority order — smallest-first for a min-heap, largest-first for a max-heap — which is the basis of heapsort and of priority queues generally.

The following parameters can be adjusted:
* Min-heap vs. max-heap
* Number of items, and the value range they're drawn from, when building a heap
* Value to insert
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as pure functions (`js/heap_core.js`) — `heapInsert` and `heapExtractRoot` — with no dependency on the DOM or D3, following the same array-cloning convention as the sorting algorithms elsewhere in this project (they return a new array rather than mutating the input). Both take optional `onCompare`/`onSwap` hooks and report the comparison count the visualization layer needs. A third function, `arrayToTree`, converts the array into the `{id, value, left, right}` shape `<algorithm-tree-chart>` expects — using the array index itself as each node's id, so the array view (`<algorithm-bar-chart>`) and the tree view can be driven by the same index during a single animated step. `js/heap.js` wires all of it up to both charts at once.

Because the core functions have no DOM dependency, they're covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/heap_core.tests.html` in a browser to run the tests.
