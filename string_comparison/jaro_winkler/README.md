# Jaro-Winkler Similarity

Jaro-Winkler produces a similarity score from 0 (nothing alike) to 1 (identical), tuned for short strings like personal names — it's widely used for fuzzy record linkage (matching "MARTHA" to a misspelled "MARHTA" in two different databases).

It's computed in three passes:

1. **Matching.** Walk word A left to right; for each character, look for an equal, not-yet-matched character in word B within a window of `floor(max(len(A), len(B)) / 2) - 1` positions on either side, rather than comparing every pair. Two strings that are actually similar find most of their matches quickly, close to their own position — it's only strings with almost nothing in common that force every character in A to scan its entire window, which is what makes the worst case `O(n²)`.
2. **Transpositions.** Line up the matched characters from A and from B in the order each was encountered. Wherever the two sequences disagree at the same position, that pair of matches is "out of order" — every two such disagreements count as one transposition.
3. **Common prefix.** Count matching leading characters, up to 4, and use it to boost strings that start the same way. This is Winkler's addition to Jaro's original formula, on the premise that a shared prefix is a strong signal for typos and short-name variants — but it only kicks in once the base Jaro score already clears a threshold of 0.7; two shared leading letters isn't enough to call the rest of two very different strings similar.

```
jaro         = (m/len(A) + m/len(B) + (m - t)/m) / 3     (m = matches, t = transpositions)
jaroWinkler  = jaro + prefixLength * 0.1 * (1 - jaro)     (only when jaro >= 0.7)
```

This implementation is case-sensitive, same as the reference algorithm — `'A'` and `'a'` are different characters.

The following parameters can be adjusted:
* Word A and Word B
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as a pure function (`js/jaro_winkler_core.js`) with no dependency on the DOM. It takes optional `onCompare`, `onMatch`, `onUnmatched`, `onTranspose`, and `onPrefix` hooks covering each phase above, and returns the match count, transposition count, the plain Jaro score, the final Jaro-Winkler score, and the measured prefix length. `js/jaro_winkler.js` wires that function up to `<algorithm-dual-string-chart>`.

Because the core function has no DOM dependency, it's covered by a [QUnit](https://qunitjs.com/) test suite in `tests/`, including the classic MARTHA/MARHTA and DIXON/DICKSONX examples from Winkler's original paper. Open `tests/jaro_winkler_core.tests.html` in a browser to run the tests.
