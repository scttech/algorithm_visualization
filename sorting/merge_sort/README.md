# Merge Sort

Merge sort recursively splits the list in half until each half has a single element, then merges those halves back together in sorted order.

Because splitting always halves the problem and every merge pass scans each element once, merge sort runs in O(n log n) time regardless of the input's order — there's no especially good or bad case for the number of comparisons the way there is with bubble, selection, or insertion sort.

Merge sort is also the first algorithm in this project that doesn't sort by swapping two existing slots. Instead, each merge writes the next-smallest value from one of two sorted runs into the next open output slot, so the visualization highlights a write rather than a swap.

The code uses D3.js to visualize the algorithm in action.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Speed of the sort

## Core algorithm and unit tests

The sorting algorithm is implemented as a pure function (`js/merge_sort_core.js`) that takes an array and optional
`onCompare`/`onWrite` hooks, and returns a new sorted array plus comparison and
write counts — with no dependency on the DOM or D3. `js/merge_sort.js`
wires that function up to the visualization using the hooks.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/merge_sort_core.tests.html` in a browser to run the tests.
