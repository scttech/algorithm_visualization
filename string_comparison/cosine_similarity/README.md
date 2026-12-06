# Cosine Similarity

Cosine similarity scores two strings by comparing them as vectors instead of comparing their characters directly. Each string is first turned into a vector: slide a window of `n` characters across it (a "character n-gram" — n=2 is a bigram) and count how many times each n-gram occurs. Every distinct n-gram seen in either string becomes an axis, and a string's vector holds its count along each axis (0 if it never produced that n-gram).

The similarity is the cosine of the angle between the two resulting vectors:

```
dot(A, B) = sum over every n-gram of countA * countB
|A|, |B|  = sqrt(sum of that string's own counts squared)
similarity = dot(A, B) / (|A| * |B|)
```

The result ranges from 0 (the strings share no n-grams — the vectors are orthogonal) to 1 (identical n-gram frequencies, up to scale). Because it only cares about frequency, not position, cosine similarity tolerates reordering that would cost Levenshtein or Jaro-Winkler dearly — "fire truck" and "truck fire" share every bigram except the two that straddle the swapped word boundary, scoring 0.78 even though every character has moved. It's a common technique for document and short-text similarity (often on whole words rather than character n-grams, though the same math applies either way), and for fuzzy matching where word order isn't reliable.

This implementation is case-sensitive and does not pad string boundaries, so a string shorter than `n` produces an empty vector — and a similarity of 0, the same as sharing nothing.

The following parameters can be adjusted:
* Word A and Word B
* N-gram size (1, 2, or 3 characters)
* Speed of the animation

## Core algorithm and unit tests

The algorithm is implemented as a pure function (`js/cosine_similarity_core.js`) with no dependency on the DOM. It takes optional `onVocabulary` and `onTerm` hooks — `onVocabulary` fires once with both strings' n-gram frequency counts, `onTerm` fires once per vocabulary entry with the running dot product and sum-of-squares totals — and returns the finished similarity score along with those totals. `js/cosine_similarity.js` wires that function up to `<algorithm-vector-chart>`.

Because the core function has no DOM dependency, it's covered by a [QUnit](https://qunitjs.com/) test suite in `tests/`, including the classic night/nacht bigram example (0.25) and a check that word-reordering scores higher than 0. Open `tests/cosine_similarity_core.tests.html` in a browser to run the tests.
