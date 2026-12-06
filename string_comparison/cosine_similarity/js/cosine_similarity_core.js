/**
 * Cosine similarity — core algorithm
 *
 * Pure implementation kept free of DOM concerns so it can be unit tested
 * directly (see ../tests). Where Levenshtein counts edits and Jaro-Winkler
 * matches characters directly, cosine similarity compares two strings
 * indirectly, by first turning each into a vector: slide a window of `n`
 * characters (a "character n-gram" — n=2 is a bigram) across the string and
 * count how many times each n-gram occurs. Every distinct n-gram seen in
 * either string becomes an axis; a string's vector holds its count along
 * each axis (0 if it never produced that n-gram).
 *
 * The similarity is the cosine of the angle between those two vectors —
 * 1 when they point the same direction (identical n-gram frequencies, up to
 * scale), 0 when they share no n-grams at all (orthogonal):
 *
 *   dot(A, B)     = sum over every n-gram of countA * countB
 *   |A|, |B|      = sqrt(sum of that string's own counts squared)
 *   similarity    = dot(A, B) / (|A| * |B|)
 *
 * Because it works on n-gram frequencies rather than character positions,
 * cosine similarity tolerates word reordering that would cost Levenshtein
 * or Jaro-Winkler dearly (e.g. "fire truck" vs "truck fire" share every
 * n-gram) but is blind to how those n-grams are arranged relative to each
 * other.
 *
 * This implementation is case-sensitive and does not pad string
 * boundaries, so two strings shorter than `n` produce empty vectors (and a
 * similarity of 0, same as sharing nothing).
 *
 * onVocabulary is an optional hook invoked once, after both strings' n-gram
 * frequencies are counted, with `{vocabulary, freqA, freqB}` — `vocabulary`
 * is every distinct n-gram in first-seen order (A's n-grams, then any of
 * B's not already seen), `freqA`/`freqB` are Maps from n-gram to count.
 * onTerm is invoked once per vocabulary entry, in that order, with
 * `{term, countA, countB, dot, sumSqA, sumSqB, shared}` — `dot`, `sumSqA`,
 * and `sumSqB` are the running totals *including* this term, and `shared`
 * is true when the n-gram appears in both strings (only shared n-grams
 * contribute to the dot product). Both hooks may return a promise; each is
 * awaited before the algorithm continues.
 *
 * @param {string} a
 * @param {string} b
 * @param {number} [n=2] n-gram size (2 = bigrams)
 * @param {{onVocabulary?: (step: object) => any, onTerm?: (step: object) => any}} [hooks]
 * @returns {Promise<{similarity: number, dot: number, magnitudeA: number, magnitudeB: number, vocabulary: string[], ngramsA: string[], ngramsB: string[]}>}
 */
async function cosineSimilarity(a, b, n = 2, hooks = {}) {
  const {onVocabulary, onTerm} = hooks;

  const ngramsA = characterNgrams(a, n);
  const ngramsB = characterNgrams(b, n);
  const freqA = frequencyMap(ngramsA);
  const freqB = frequencyMap(ngramsB);

  const vocabulary = [...freqA.keys()];
  for (const term of freqB.keys()) {
    if (!freqA.has(term)) {
      vocabulary.push(term);
    }
  }

  if (onVocabulary) {
    await onVocabulary({vocabulary, freqA, freqB});
  }

  let dot = 0;
  let sumSqA = 0;
  let sumSqB = 0;

  for (const term of vocabulary) {
    const countA = freqA.get(term) || 0;
    const countB = freqB.get(term) || 0;
    dot += countA * countB;
    sumSqA += countA * countA;
    sumSqB += countB * countB;
    if (onTerm) {
      await onTerm({term, countA, countB, dot, sumSqA, sumSqB, shared: countA > 0 && countB > 0});
    }
  }

  const magnitudeA = Math.sqrt(sumSqA);
  const magnitudeB = Math.sqrt(sumSqB);
  const similarity = (magnitudeA === 0 || magnitudeB === 0) ? 0 : dot / (magnitudeA * magnitudeB);

  return {similarity, dot, magnitudeA, magnitudeB, vocabulary, ngramsA, ngramsB};
}

/** Slides a window of `n` characters across `str`, one step at a time. Empty if `str` is shorter than `n`. */
function characterNgrams(str, n) {
  const grams = [];
  for (let i = 0; i + n <= str.length; i++) {
    grams.push(str.slice(i, i + n));
  }
  return grams;
}

/** Counts occurrences of each item, preserving first-seen order (Map iteration order). */
function frequencyMap(items) {
  const freq = new Map();
  for (const item of items) {
    freq.set(item, (freq.get(item) || 0) + 1);
  }
  return freq;
}
