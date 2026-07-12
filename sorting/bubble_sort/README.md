# Bubble Sort

Bubble sort is a simple sorting algorithm that repeatedly steps through the list, compares adjacent elements and swaps them if they are in the wrong order.

Each successive pass through the list will bubble the largest element to the end of the list.

Various optimizations can be made to the algorithm, such as stopping the algorithm if no swaps are made in a pass, as this indicates that the list is already sorted.

The code uses D3.js to visualize the algorithm in action.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Speed of the sort

![Bubble Sort Image](/img/BubbleSort.png "Bubble Sort Image")

## Bubble Sort V3 and unit tests

V3 behaves the same as V2, but the sorting algorithm is implemented as a pure
function (`js/bubble_sort_core.js`) that takes an array and optional
`onCompare`/`onSwap` hooks, and returns a new sorted array plus comparison and
swap counts — with no dependency on the DOM or D3. `js/bubble_sort_v3.js`
wires that function up to the visualization using the hooks.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/bubble_sort_core.tests.html` in a browser to run the tests.


