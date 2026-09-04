# NYSIIS

NYSIIS (the New York State Identification and Intelligence System algorithm) shares [Soundex](../soundex/README.md) and [Metaphone](../metaphone/README.md)'s goal — collapse spelling variants of a name to the same key — but works a little differently from both: it rewrites the *whole* start and end of the word first, and its output is entirely letters, with no digits at all.

The steps, in order:
1. **Rewrite the start**: "MAC" -> "MCC", "KN" -> "NN", a lone leading "K" -> "C", "PH"/"PF" -> "FF", "SCH" -> "SSS".
2. **Rewrite the end**: "EE"/"IE" -> "Y"; "DT"/"RT"/"RD"/"NT"/"ND" -> "D".
3. The key's first letter is the (rewritten) word's first letter, kept as-is.
4. **Walk the rest of the word**, translating as it goes: every vowel other than "EV" (which becomes "AF"'s A) becomes A, Q -> G, Z -> S, M -> N, "KN" -> N, K -> C, "SCH"/"PH" collapse to a single S/F. H is dropped unless both its neighbors are vowels; W is dropped if it follows a vowel — both are "dropped" by repeating whatever letter came before them, which the next step then collapses away.
5. Collapse every run of consecutive identical letters in the key down to one.
6. Drop a trailing S; then a trailing "AY" becomes "Y"; then drop a (remaining) trailing A.
7. Truncate to 6 characters.

This implementation follows the commonly published rule set with a few deliberate simplifications (noted in `js/nysiis_core.js`) — NYSIIS has several subtly different variants across implementations, so treat the output as illustrative rather than a byte-exact match to any particular library. That said, a couple of results here do match widely-cited reference values: "Robert" -> RABAD and "Trueman" -> TRANAN.

Because steps 1-2 rewrite a whole span of the word — sometimes shortening it (a 2-letter ending collapsing to 1) — the visualization redraws that span of input tiles first, before the letter-by-letter walk begins over the *rewritten* word.

The following parameters can be adjusted:
* The word to encode
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as a pure function (`js/nysiis_core.js`) with no dependency on the DOM. It takes an optional `onStep` hook, invoked once per rule application — either a whole-word `"rewrite"` step (steps 1-2) or a per-position `"letter"` step (steps 3-4) — and returns the finished code along with the raw (not yet collapsed/trimmed) key. `js/nysiis.js` wires that function up to `<algorithm-string-chart>`, splicing the input tiles for rewrite steps and appending to the output row for letter steps, then rebuilds the output row once at the end to show the cleanup pass's result.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`, with tests targeting
each rule individually plus the two well-known reference values above. Open
`tests/nysiis_core.tests.html` in a browser to run the tests.
