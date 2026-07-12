# Sequential Search

Sequential (linear) search checks each element of a list in order, starting from the front, until it finds the target value or runs out of elements to check. It makes no assumption that the data is sorted, which is what makes it applicable to any list but also means it can't do better than checking every element in the worst case.

The best case is finding the target on the very first comparison; the worst case — scanning the entire list, whether because the target is the last element or isn't present at all — takes n comparisons for a list of n elements.

The code uses D3.js to visualize the algorithm in action.

The following parameters can be adjusted:
* Number of elements in the list
* Minimum value in the list
* Maximum value in the list
* Target value to search for
* Speed of the search

The "Random Data" button searches for a value picked from a random position in the list (average case). "Best Case" points the target at the first element. "Worst Case" sets the target just outside the generated value range, guaranteeing it can't be found and forcing a full scan.

## Core algorithm and unit tests

The search algorithm is implemented as a pure function (`js/sequential_search_core.js`) that takes an array, a target
value, and an optional `onCompare` hook, and returns whether the target was found, its index, and the comparison
count — with no dependency on the DOM or D3. `js/sequential_search.js` wires that function up to the visualization
using the hook.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`. Open
`tests/sequential_search_core.tests.html` in a browser to run the tests.
