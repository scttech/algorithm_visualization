# Jump Search

Jump search trades binary search's midpoint calculation for a simpler operation: stepping forward by a fixed block size. It jumps ahead in blocks of ~√n elements until it finds a block whose last element is greater than or equal to the target, then falls back to a linear scan within that one block. That gives it O(√n) worst-case comparisons — worse than binary search's O(log n), but each step is just "move forward N spots," which is cheaper on data structures that support efficient sequential access but not efficient random access.

Like binary search, jump search assumes the input is sorted in ascending order. Running it on unsorted data can miss a value that's actually present — the algorithm has no way to tell the difference, since it trusts the ordering to know which block to scan. This visualization lets you generate unsorted data on purpose (uncheck "Sorted") to see that failure mode; running a search against it still executes, but a warning banner appears over the chart to flag that the result may not be trustworthy.

The code uses D3.js to visualize the algorithm in action. As the search jumps from block to block, everything outside the current block is dimmed so you can see the search area shrink to a single block, then narrow further as the linear scan proceeds.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Whether generated data is sorted
* Target value to search for
* Speed of the search

The "Random Data" button searches for a value picked from a random position in the (optionally sorted) list. "Best Case" points the target at the first element. "Worst Case" sets the target just outside the generated value range, guaranteeing it can't be found and forcing every block to be jumped through plus a full final linear scan.

## Core algorithm and unit tests

The search algorithm is implemented as a pure function (`js/jump_search_core.js`) that takes an array, a target
value, and an optional `onCompare` hook, and returns whether the target was found, its index, and the comparison
count — with no dependency on the DOM or D3. It doesn't sort or validate its input; that's left to the caller.
`js/jump_search.js` wires that function up to the visualization, checking sortedness itself and calling `viz.warn(...)`
when it doesn't hold.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/jump_search_core.tests.html` in a browser to run the tests.
