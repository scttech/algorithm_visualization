# Exponential Search

Exponential search finds a range likely to contain the target by doubling a bound outward — checking index 1, then 2, then 4, then 8, and so on — until the element there is greater than or equal to the target (or the array runs out). It then binary searches within the range the doubling identified. The doubling phase costs O(log i) where i is the target's actual index, which makes exponential search a good fit for very large or effectively unbounded sorted sequences where you'd rather not assume you know the full length up front, and especially good when the target tends to be near the front.

Like binary search, exponential search assumes the input is sorted in ascending order. Running it on unsorted data can miss a value that's actually present. This visualization lets you generate unsorted data on purpose (uncheck "Sorted") to see that failure mode; running a search against it still executes, but a warning banner appears over the chart to flag that the result may not be trustworthy.

The code uses D3.js to visualize the algorithm in action. Everything outside the current bounds is dimmed as the algorithm runs — first the fast-growing doubling range, then the binary search range once the target has been bracketed.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Whether generated data is sorted
* Target value to search for
* Speed of the search

The "Random Data" button searches for a value picked from a random position in the (optionally sorted) list. "Best Case" points the target at the first element, found in a single comparison. "Worst Case" sets the target just outside the generated value range, guaranteeing it can't be found and forcing the bound to double all the way to the end of the list before the binary search phase even starts.

## Core algorithm and unit tests

The search algorithm is implemented as a pure function (`js/exponential_search_core.js`) that takes an array, a
target value, and an optional `onCompare` hook, and returns whether the target was found, its index, and the
comparison count — with no dependency on the DOM or D3. It doesn't sort or validate its input; that's left to the
caller. `js/exponential_search.js` wires that function up to the visualization, checking sortedness itself and
calling `viz.warn(...)` when it doesn't hold.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/exponential_search_core.tests.html` in a browser to run the tests.
