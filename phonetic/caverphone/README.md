# Caverphone

Caverphone was created by the Caversham Project at the University of Otago (New Zealand) for matching names in historical death and burial records. It works completely differently from [Soundex](../soundex/README.md), [Metaphone](../metaphone/README.md), and [NYSIIS](../nysiis/README.md), which all walk the word once, left to right. Caverphone is a fixed pipeline of 58 whole-word substitution rules, applied in strict, unconditional order — every rule runs against the current string regardless of the word's length or whether any earlier rule matched anything.

A few things make the pipeline work:
* **Placeholders before deletion.** Vowels and letters that are about to become silent are first turned into numeric placeholders (`2` for "silent", `3` for "vowel") rather than deleted outright, so later rules can still tell "a letter that's about to be dropped" from "a letter that was never there" — for instance, a consonant right before a `3` (a vowel) is treated differently than one that's followed by nothing. The placeholders are only stripped near the very end.
* **Hard-coded exceptions.** English spelling has irregularities no general rule captures — "rough", "tough", "enough", "cough", and "trough" all pronounce "-ough" as "f", unlike "though" or "through". Caverphone just special-cases those five words outright at the start of the pipeline, rather than trying to derive the rule.
* **A fixed-length output.** The result is always padded with `1`s and truncated to exactly 10 characters, so any two words can be compared for equality directly.

Because Caverphone doesn't correspond letter-for-letter to the input the way the other three algorithms do — the whole string reshapes with every rule that fires — this visualization redraws the entire working string each time a rule actually changes it, rather than highlighting individual input letters. Most of the 58 rules don't match a given word at all; the "Steps" counter reflects every rule *examined*, and the final line reports how many of them actually fired.

There's no O(n) results chart on this page, unlike the other phonetic algorithms — Caverphone's rule count is fixed regardless of word length, so there's no meaningful "n" to plot it against.

The following parameters can be adjusted:
* The word to encode
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as a pure function (`js/caverphone_core.js`), a faithful port of David Hood's Caverphone 2.0 specification ("Caverphone Revisited"), cross-checked directly against the widely used `tcort/caverphone` reference implementation rather than reconstructed from memory — the ordered list of regular-expression rules matches that reference exactly. It takes an optional `onStep` hook, invoked once per rule (all ~55 of them, whether or not that rule matched anything) with the string immediately before/after and whether it changed, and returns the finished 10-character code. `js/caverphone.js` wires that function up to `<algorithm-string-chart>`.

Because the core function has no DOM dependency, it's covered by a
[QUnit](https://qunitjs.com/) test suite in `tests/`, including reference
values cross-checked against the same source used to build the
implementation. Open `tests/caverphone_core.tests.html` in a browser to run
the tests.
