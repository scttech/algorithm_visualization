/**
 * Jaro-Winkler similarity — core algorithm
 *
 * Pure implementation kept free of DOM concerns so it can be unit tested
 * directly (see ../tests). Unlike Levenshtein's edit-count distance,
 * Jaro-Winkler produces a similarity score from 0 (nothing alike) to 1
 * (identical), tuned for short strings like names, in three passes:
 *
 * 1. Matching: walk `a` left to right; for each character, look for an
 *    equal, not-yet-matched character in `b` within a window of
 *    `floor(max(len(a), len(b)) / 2) - 1` positions on either side. This
 *    bounds the search instead of comparing every pair, which is what
 *    keeps Jaro-Winkler fast for strings that are actually similar (few
 *    characters need to look far to find their match) even though its
 *    worst case, when almost nothing matches, is still every character in
 *    `a` scanning its whole window.
 * 2. Transpositions: line up the matched characters from `a` and from `b`
 *    in the order each was encountered; anywhere the two sequences
 *    disagree at the same position, that pair of matches is "out of
 *    order" — counted as half a transposition, since each such disagreement
 *    is shared by a pair of positions.
 * 3. Common prefix: count matching leading characters, up to 4, and use it
 *    to boost strings that start the same way — Winkler's addition to
 *    Jaro's original formula, on the premise that a shared prefix is a
 *    strong signal for typos and short-name variants. The boost only
 *    applies once the base Jaro score already clears a threshold
 *    (conventionally 0.7); below that, two prefix letters in common isn't
 *    enough to call the rest of the string similar.
 *
 * jaro = (m/len(a) + m/len(b) + (m-t)/m) / 3, where m is the match count
 * and t the transposition count. jaroWinkler = jaro + prefixLength * 0.1 *
 * (1 - jaro), when jaro is at or above the boost threshold.
 *
 * This implementation is case-sensitive — 'A' and 'a' are different
 * characters, same as the reference algorithm — so callers wanting
 * case-insensitive matching should normalize case before calling it.
 *
 * Hooks (all optional, all may return a promise that is awaited before the
 * algorithm continues):
 * - onCompare({i, j, start, end, isMatch}) — once per candidate checked
 *   while searching `b`'s window for a match to `a[i]`.
 * - onMatch({i, j, matchNumber}) — once a match is found for `a[i]`.
 * - onUnmatched({i}) — if no match was found for `a[i]` in its window.
 * - onTranspose({posA, posB, transposed}) — once per matched pair, in the
 *   order each was originally encountered.
 * - onPrefix({length, jaro, applied}) — once, after the common prefix is
 *   measured; `applied` says whether it's long enough to actually boost
 *   the score.
 *
 * @param {string} a
 * @param {string} b
 * @param {{onCompare?, onMatch?, onUnmatched?, onTranspose?, onPrefix?}} [hooks]
 * @returns {Promise<{matches: number, transpositions: number, jaro: number, jaroWinkler: number, prefixLength: number, matchWindow: number}>}
 */
async function jaroWinkler(a, b, hooks = {}) {
  const {onCompare, onMatch, onUnmatched, onTranspose, onPrefix} = hooks;
  const len1 = a.length;
  const len2 = b.length;

  if (len1 === 0 || len2 === 0) {
    return {matches: 0, transpositions: 0, jaro: 0, jaroWinkler: 0, prefixLength: 0, matchWindow: 0};
  }

  const matchWindow = Math.max(Math.floor(Math.max(len1, len2) / 2) - 1, 0);
  const matchedA = new Array(len1).fill(false);
  const matchedB = new Array(len2).fill(false);
  let matches = 0;

  for (let i = 0; i < len1; i++) {
    const start = Math.max(0, i - matchWindow);
    const end = Math.min(len2 - 1, i + matchWindow);
    let found = false;

    for (let j = start; j <= end; j++) {
      if (matchedB[j]) {
        continue;
      }
      const isMatch = a[i] === b[j];
      if (onCompare) {
        await onCompare({i, j, start, end, isMatch});
      }
      if (isMatch) {
        matchedA[i] = true;
        matchedB[j] = true;
        matches++;
        found = true;
        if (onMatch) {
          await onMatch({i, j, matchNumber: matches});
        }
        break;
      }
    }

    if (!found && onUnmatched) {
      await onUnmatched({i});
    }
  }

  if (matches === 0) {
    return {matches: 0, transpositions: 0, jaro: 0, jaroWinkler: 0, prefixLength: 0, matchWindow};
  }

  const idxA = [];
  const seqA = [];
  for (let i = 0; i < len1; i++) {
    if (matchedA[i]) {
      idxA.push(i);
      seqA.push(a[i]);
    }
  }
  const idxB = [];
  const seqB = [];
  for (let j = 0; j < len2; j++) {
    if (matchedB[j]) {
      idxB.push(j);
      seqB.push(b[j]);
    }
  }

  let mismatches = 0;
  for (let k = 0; k < seqA.length; k++) {
    const transposed = seqA[k] !== seqB[k];
    if (transposed) {
      mismatches++;
    }
    if (onTranspose) {
      await onTranspose({posA: idxA[k], posB: idxB[k], transposed});
    }
  }
  const transpositions = Math.floor(mismatches / 2);

  const jaro = (matches / len1 + matches / len2 + (matches - transpositions) / matches) / 3;

  let prefixLength = 0;
  for (let k = 0; k < Math.min(4, len1, len2); k++) {
    if (a[k] === b[k]) {
      prefixLength++;
    } else {
      break;
    }
  }

  const boostThreshold = 0.7;
  const applied = jaro >= boostThreshold;
  if (onPrefix && prefixLength > 0) {
    await onPrefix({length: prefixLength, jaro, applied});
  }

  const jaroWinklerScore = applied ? jaro + prefixLength * 0.1 * (1 - jaro) : jaro;

  return {matches, transpositions, jaro, jaroWinkler: jaroWinklerScore, prefixLength, matchWindow};
}
