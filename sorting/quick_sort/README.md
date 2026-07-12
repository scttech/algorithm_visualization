# Quick Sort

Quick sort picks a pivot value, partitions the list so everything smaller than the pivot ends up before it and everything larger ends up after it, then recursively sorts each side.

This implementation uses Lomuto partitioning with the **last element of each range as the pivot**. That choice matters: quick sort's performance depends heavily on how well the pivot splits the data. An already-sorted (or reverse-sorted) range is the worst case for a fixed last-element pivot, since every partition is maximally unbalanced (one side ends up empty), giving O(n²) comparisons. A well-shuffled range is close to the best case, giving the expected O(n log n).

That means the page's "Best Case" and "Worst Case" data generators (which produce a sorted and a reverse-sorted array, respectively) actually trigger the *opposite* of their names for this pivot strategy — worth exploring in the visualization.

The code uses D3.js to visualize the algorithm in action.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Speed of the sort

## Core algorithm and unit tests

The sorting algorithm is implemented as a pure function (`js/quick_sort_core.js`) that takes an array and optional
`onCompare`/`onSwap` hooks, and returns a new sorted array plus comparison and
swap counts — with no dependency on the DOM or D3. `js/quick_sort.js`
wires that function up to the visualization using the hooks.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/quick_sort_core.tests.html` in a browser to run the tests.
