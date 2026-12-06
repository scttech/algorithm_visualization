# Levenshtein Distance

Levenshtein distance is the minimum number of single-character edits — insertions, deletions, or substitutions — needed to turn one string into another. It's one of the most widely used "how similar are these two strings" metrics: spell checkers, DNA sequence comparison, and fuzzy diffing all build on it.

The distance is computed by filling an `(m+1) x (n+1)` dynamic-programming table, where cell `[i][j]` holds the distance between the first `i` characters of word A and the first `j` characters of word B:

* `dp[i][0] = i` and `dp[0][j] = j` — turning a prefix into the empty string (or vice versa) costs one edit per character.
* `dp[i][j] = dp[i-1][j-1]` when the two characters at that position already match — free, no edit needed.
* Otherwise `dp[i][j] = 1 + min(dp[i-1][j-1], dp[i-1][j], dp[i][j-1])` — the cheapest of substituting, deleting, or inserting.

The bottom-right cell holds the finished distance. Walking back from there to the top-left corner, re-deriving at each cell which of those cases produced its value, recovers one shortest sequence of edits (there can be more than one path of the same total cost; ties are broken match > substitute > delete > insert).

Because every cell depends only on its up, left, and upper-left neighbors, the whole table can be filled in a single pass — but that pass still visits all `(m+1)(n+1)` cells, which is why Levenshtein distance is `O(m*n)` in both time and space for two words of length `m` and `n`.

The following parameters can be adjusted:
* Word A and Word B
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as a pure function (`js/levenshtein_core.js`) with no dependency on the DOM. It takes optional `onCell` and `onBacktrack` hooks — `onCell` fires once per DP cell with the value just computed and the cells it was derived from, `onBacktrack` fires once per step of the backtrace with the edit operation it represents — and returns the finished distance, table, and edit path. `js/levenshtein.js` wires that function up to `<algorithm-matrix-chart>`.

Because the core function has no DOM dependency, it's covered by a [QUnit](https://qunitjs.com/) test suite in `tests/`, including the classic kitten/sitting example and checks that the backtraced path is well-formed. Open `tests/levenshtein_core.tests.html` in a browser to run the tests.
