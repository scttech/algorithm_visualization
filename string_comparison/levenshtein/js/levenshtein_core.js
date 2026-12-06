/**
 * Levenshtein distance — core algorithm
 *
 * Pure implementation kept free of DOM concerns so it can be unit tested
 * directly (see ../tests). Levenshtein distance is the minimum number of
 * single-character insertions, deletions, and substitutions needed to turn
 * one string into another. It's computed by filling an (m+1) x (n+1) table
 * where cell [i][j] holds the distance between the first i characters of
 * `a` and the first j characters of `b`:
 *
 *   dp[i][0] = i                          (delete all of a's first i chars)
 *   dp[0][j] = j                          (insert all of b's first j chars)
 *   dp[i][j] = dp[i-1][j-1]               if a[i-1] === b[j-1] (a free match)
 *   dp[i][j] = 1 + min(dp[i-1][j-1],      otherwise the cheapest of a
 *                       dp[i-1][j],        substitution, a deletion, or an
 *                       dp[i][j-1])        insertion
 *
 * The finished dp[m][n] is the distance; walking back from dp[m][n] to
 * dp[0][0] by re-deriving which of those cases produced each cell's value
 * recovers one shortest edit path (there can be more than one — ties are
 * broken match > substitute > delete > insert, the same preference order
 * the fill loop checks in).
 *
 * onCell is an optional hook invoked once per cell as it's filled, with
 * `{i, j, value, match, rule, sources}` — `sources` is the list of [i, j]
 * cells (up to three) the value was derived from, empty for the base-case
 * row/column. onBacktrack is invoked once per step of the backtrace, with
 * `{from: [i, j], to: [i, j], op}` where op is "match", "substitute",
 * "delete", or "insert". Both may return a promise; each is awaited before
 * the algorithm continues.
 *
 * @param {string} a
 * @param {string} b
 * @param {{onCell?: (step: object) => any, onBacktrack?: (step: object) => any}} [hooks]
 * @returns {Promise<{distance: number, dp: number[][], path: [number, number][]}>}
 */
async function levenshtein(a, b, hooks = {}) {
  const {onCell, onBacktrack} = hooks;
  const m = a.length;
  const n = b.length;
  const dp = Array.from({length: m + 1}, () => new Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) {
    dp[i][0] = i;
    if (onCell) {
      const rule = i === 0
        ? "Both prefixes empty — distance 0"
        : `Deleting all ${i} letter(s) of "${a.slice(0, i)}" costs ${i}`;
      await onCell({i, j: 0, value: i, rule, sources: []});
    }
  }
  for (let j = 1; j <= n; j++) {
    dp[0][j] = j;
    if (onCell) {
      await onCell({i: 0, j, value: j, rule: `Inserting all ${j} letter(s) of "${b.slice(0, j)}" costs ${j}`, sources: []});
    }
  }

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const match = a[i - 1] === b[j - 1];
      const substitution = dp[i - 1][j - 1] + (match ? 0 : 1);
      const deletion = dp[i - 1][j] + 1;
      const insertion = dp[i][j - 1] + 1;
      const value = Math.min(substitution, deletion, insertion);
      dp[i][j] = value;

      let rule;
      if (match && value === substitution) {
        rule = `'${a[i - 1]}' = '${b[j - 1]}' — carry the diagonal value ${substitution}`;
      } else if (value === substitution) {
        rule = `Substitute '${a[i - 1]}' -> '${b[j - 1]}': diagonal ${dp[i - 1][j - 1]} + 1 = ${substitution}`;
      } else if (value === deletion) {
        rule = `Delete '${a[i - 1]}': above ${dp[i - 1][j]} + 1 = ${deletion}`;
      } else {
        rule = `Insert '${b[j - 1]}': left ${dp[i][j - 1]} + 1 = ${insertion}`;
      }

      if (onCell) {
        await onCell({i, j, value, match, rule, sources: [[i - 1, j - 1], [i - 1, j], [i, j - 1]]});
      }
    }
  }

  const path = [[m, n]];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    let op, ni = i, nj = j;
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      op = "match";
      ni = i - 1;
      nj = j - 1;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      op = "substitute";
      ni = i - 1;
      nj = j - 1;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      op = "delete";
      ni = i - 1;
      nj = j;
    } else {
      op = "insert";
      ni = i;
      nj = j - 1;
    }
    if (onBacktrack) {
      await onBacktrack({from: [i, j], to: [ni, nj], op});
    }
    i = ni;
    j = nj;
    path.push([i, j]);
  }
  path.reverse();

  return {distance: dp[m][n], dp, path};
}
