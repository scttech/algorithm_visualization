# Soundex

Soundex encodes a word into a 4-character code — one letter followed by three digits — designed so that words that sound alike, or are commonly misspelled variants of each other, produce the same code. It's the oldest and simplest of the phonetic algorithms in this project, and still widely used for fuzzy name matching (genealogy records, census data, customer databases).

The rules, applied in a single left-to-right pass:
1. Keep the input's first letter as-is.
2. Map every consonant after that to a digit by articulation group: labials (b, f, p, v) -> 1, gutturals/sibilants (c, g, j, k, q, s, x, z) -> 2, dentals (d, t) -> 3, l -> 4, nasals (m, n) -> 5, r -> 6.
3. If a digit is the same as the one immediately before it, drop it — adjacent letters from the same group only count once (this is why "Robert" and "Rupert" both encode to R163).
4. A vowel breaks that adjacency check without being coded itself; 'h' and 'w' are skipped too, but — unlike vowels — don't break the check, which is why "Ashcraft" encodes its s/h/c as a single digit (A261, not A226).
5. Pad the result with zeros to 4 characters, or stop once 4 have been produced.

Because it's a single pass, the "Steps" count and the O(n) reference line should track closely — and for a long word, the run stops early once the 4-character code is full, so the step count will fall visibly *below* n instead of matching it exactly.

The following parameters can be adjusted:
* The word to encode
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as a pure function (`js/soundex_core.js`) with no dependency on the DOM. It takes an optional `onStep` hook, invoked once per input character with a description of what happened to it and the output code so far, and returns the finished code. `js/soundex.js` wires that function up to `<algorithm-string-chart>`.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`, including the classic
Knuth textbook examples (Robert/Rupert -> R163, Ashcraft -> A261, and
others). Open `tests/soundex_core.tests.html` in a browser to run the tests.
