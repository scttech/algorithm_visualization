# Insertion Sort

Insertion sort builds a sorted prefix of the list one element at a time. Each new element is walked left, swapping with its neighbor, until it reaches a neighbor that isn't larger than it.

Because that walk stops as soon as the element finds its place, insertion sort is adaptive: a single pass over already-sorted data costs only one comparison per element (n-1 total), while a fully reversed list costs the full n(n-1)/2 comparisons and swaps — the same worst case as bubble sort.

The code uses D3.js to visualize the algorithm in action.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Speed of the sort

## Core algorithm and unit tests

The sorting algorithm is implemented as a pure function (`js/insertion_sort_core.js`) that takes an array and optional
`onCompare`/`onSwap` hooks, and returns a new sorted array plus comparison and
swap counts — with no dependency on the DOM or D3. `js/insertion_sort.js`
wires that function up to the visualization using the hooks.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/insertion_sort_core.tests.html` in a browser to run the tests.
