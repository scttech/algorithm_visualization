# Binary Search

Binary search repeatedly halves a sorted list's search range: it compares the target against the middle element, then discards whichever half can't contain it. Because each step eliminates half of what's left, a list of n elements takes at most ~log2(n) comparisons instead of the n comparisons sequential search needs.

The tradeoff is the precondition: binary search only works correctly on **sorted** input. Running it on unsorted data can miss a value that's actually present, or "find" the wrong one — the algorithm has no way to tell the difference, since it trusts the ordering to know which half to discard. This visualization lets you generate unsorted data on purpose (uncheck "Sorted") to see that failure mode; running a search against it still executes, but a warning banner appears over the chart to flag that the result may not be trustworthy.

The code uses D3.js to visualize the algorithm in action. As the search narrows, the eliminated portion of the list is dimmed so you can see the range shrink step by step.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Whether generated data is sorted
* Target value to search for
* Speed of the search

The "Random Data" button searches for a value picked from a random position in the (optionally sorted) list. "Best Case" points the target at the middle element, found in a single comparison. "Worst Case" sets the target just outside the generated value range, guaranteeing it can't be found and forcing the maximum number of halvings.

## Core algorithm and unit tests

The search algorithm is implemented as a pure function (`js/binary_search_core.js`) that takes an array, a target
value, and an optional `onCompare` hook, and returns whether the target was found, its index, and the comparison
count — with no dependency on the DOM or D3. It doesn't sort or validate its input; that's left to the caller, which
is what makes it possible to visualize what happens when the precondition is violated. `js/binary_search.js` wires
that function up to the visualization, checking sortedness itself and calling `viz.warn(...)` when it doesn't hold.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/binary_search_core.tests.html` in a browser to run the tests.
