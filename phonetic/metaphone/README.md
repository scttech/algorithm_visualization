# Metaphone

Where [Soundex](../soundex/README.md) maps every consonant to a digit from one fixed table, Metaphone uses context-sensitive spelling rules — the kind a reader applies without thinking: "PH" sounds like F, a leading "KN" has a silent K, "TH" is its own sound, a vowel usually only matters at the start of a word. That makes it noticeably better at handling English's spelling irregularities, at the cost of a much longer rule list and a variable-length *letter* code instead of a fixed digit pattern.

This is a **simplified** version of Lawrence Philips' 1990 Metaphone algorithm. It covers the most notable rules — the common digraphs (PH, CH, SH, TH, GH, WH), silent leading letters (KN, GN, PN, WR), soft vs. hard C and G, "CIA"/"TIO"-style endings that sound like "sh", and collapsing an immediately adjacent duplicate sound — but not the full 1990 specification's longer tail of special cases, which in any case differs subtly across its many published implementations. Treat the output as illustrative of *how* context-sensitive phonetic encoding differs from Soundex's fixed table, not as a byte-exact match to any particular library.

One rule worth calling out: a vowel between two consonants that would otherwise sound the same stops them from collapsing — the same way Soundex treats a vowel as a separator. That's why "Banana" keeps both its N's (BNN, since a vowel sits between them) while "Add" collapses its two D's into one T (AT, since they're directly adjacent).

The following parameters can be adjusted:
* The word to encode
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as a pure function (`js/metaphone_core.js`) with no dependency on the DOM. It takes an optional `onStep` hook, invoked once per rule application (a rule can consume 1-3 input letters, e.g. plain "T" vs. "TH" vs. "DGE") with a description of what happened and the output code so far, and returns the finished code. `js/metaphone.js` wires that function up to `<algorithm-string-chart>`.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`, with one test per rule
(digraphs, silent letters, soft/hard C and G, duplicate collapsing) rather
than whole-word reference values, since those vary across Metaphone
implementations. Open `tests/metaphone_core.tests.html` in a browser to run
the tests.
