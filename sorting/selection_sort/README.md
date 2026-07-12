# Selection Sort

Selection sort repeatedly scans the unsorted remainder of the list for its smallest element and swaps it into place at the front of that remainder.

Unlike bubble sort, selection sort has no early exit: every pass scans the full unsorted remainder regardless of how sorted the data already is, so it always performs exactly n(n-1)/2 comparisons. What varies with the input is the number of swaps — at most one per pass, and zero for any pass where the current element is already the minimum.

The code uses D3.js to visualize the algorithm in action.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Speed of the sort

## Core algorithm and unit tests

The sorting algorithm is implemented as a pure function (`js/selection_sort_core.js`) that takes an array and optional
`onCompare`/`onSwap` hooks, and returns a new sorted array plus comparison and
swap counts — with no dependency on the DOM or D3. `js/selection_sort.js`
wires that function up to the visualization using the hooks.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/selection_sort_core.tests.html` in a browser to run the tests.
