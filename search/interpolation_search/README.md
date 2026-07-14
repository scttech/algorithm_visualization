# Interpolation Search

Interpolation search improves on binary search's "always guess the middle" strategy by estimating where the target actually should be, based on its value relative to the elements at the current low and high bounds — the same idea as flipping straight to the back of a phone book when looking for "Zimmerman" instead of opening to the middle first. On uniformly-distributed sorted data, this converges in O(log log n) comparisons, dramatically fewer than binary search's O(log n).

The catch is that the estimate is only as good as the assumption that values are evenly spread between the low and high bounds. Skewed data — a tight cluster of values plus one outlier, for example — throws the estimate off so badly that it degrades toward O(n), no better than sequential search. This page's "Worst Case" generator builds exactly that kind of data on purpose so you can watch the degradation happen.

Like binary search, interpolation search assumes the input is sorted in ascending order. Running it on unsorted data can miss a value that's actually present. This visualization lets you generate unsorted data on purpose (uncheck "Sorted") to see that failure mode; running a search against it still executes, but a warning banner appears over the chart to flag that the result may not be trustworthy.

The code uses D3.js to visualize the algorithm in action. As the search narrows, everything outside the current bounds is dimmed so you can see how much (or how little) each estimate eliminates.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Whether generated data is sorted
* Target value to search for
* Speed of the search

The "Random Data" button searches for a value picked from a random position in the (optionally sorted) list. "Best Case" generates an evenly-spaced sequence, where the interpolation estimate lands exactly on any target present in a single comparison. "Worst Case" generates a tight cluster of consecutive values plus one large outlier and targets a value deep in the cluster, forcing the search to creep forward one index at a time.

## Core algorithm and unit tests

The search algorithm is implemented as a pure function (`js/interpolation_search_core.js`) that takes an array, a
target value, and an optional `onCompare` hook, and returns whether the target was found, its index, and the
comparison count — with no dependency on the DOM or D3. It doesn't sort or validate its input; that's left to the
caller. `js/interpolation_search.js` wires that function up to the visualization, checking sortedness itself and
calling `viz.warn(...)` when it doesn't hold.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/interpolation_search_core.tests.html` in a browser to run the tests.
