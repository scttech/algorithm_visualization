/**
 * Jaro-Winkler Similarity
 * Wires the pure jaroWinkler function (jaro_winkler_core.js) up to the
 * <algorithm-dual-string-chart>/<algorithm-results-chart> components: for
 * each character of string A, the matching window in string B lights up
 * while candidates are checked one by one; a matched pair gets a shared
 * badge number, a second pass flags any matched pair that's out of order
 * (a transposition), and finally the common prefix is ringed to show the
 * Winkler bonus.
 */
const JW_MATCH_COLOR = "#86efac";

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runJaroWinkler() {
  const a = document.getElementById("wordA").value;
  const b = document.getElementById("wordB").value;

  viz.reset();
  results.reset();
  const button = document.getElementById("runJaroWinkler");
  button.disabled = true;

  viz.setStrings(a, b);

  if (a.length === 0 || b.length === 0) {
    viz.warn("Both words need at least one letter to compare.");
    button.disabled = false;
    return;
  }

  let comparisons = 0;

  const result = await jaroWinkler(a, b, {
    onCompare: async (step) => {
      viz.setWindow("B", step.start, step.end);
      viz.setRule(`Checking A[${step.i}]='${a[step.i]}' against B[${step.j}]='${b[step.j]}'`);
      comparisons++;
      viz.comparisonCount = comparisons;
      await Promise.all([
        viz.highlight("A", [step.i], {color: "orange"}),
        viz.highlight("B", [step.j], {color: step.isMatch ? JW_MATCH_COLOR : "#fca5a5"})
      ]);
    },
    onMatch: async (step) => {
      viz.clearWindow("B");
      viz.mark("A", [step.i], JW_MATCH_COLOR);
      viz.mark("B", [step.j], JW_MATCH_COLOR);
      viz.setBadge("A", step.i, String(step.matchNumber));
      viz.setBadge("B", step.j, String(step.matchNumber));
    },
    onUnmatched: async (step) => {
      viz.clearWindow("B");
      viz.setRule(`No match for A[${step.i}]='${a[step.i]}' within its window`);
      await viz.highlight("A", [step.i], {color: "#fca5a5"});
      viz.mark("A", [step.i], "#cbd5e1");
    },
    onTranspose: async (step) => {
      if (!step.transposed) {
        return;
      }
      viz.setRule(`Matched letters out of order at A[${step.posA}]/B[${step.posB}] — a transposition`);
      viz.mark("A", [step.posA], "#c084fc");
      viz.mark("B", [step.posB], "#c084fc");
      await wait(viz.delay);
    },
    onPrefix: async (step) => {
      viz.setRule(step.applied
        ? `Common prefix of ${step.length} letter(s) earns the Winkler bonus`
        : `Common prefix of ${step.length} letter(s), but jaro (${step.jaro.toFixed(3)}) is below the 0.7 boost threshold — no bonus`);
      if (step.applied) {
        viz.markPrefix(step.length);
      }
      await wait(viz.delay);
    }
  });

  viz.setRule("Done");
  viz.status = `Jaro: ${result.jaro.toFixed(4)} — Jaro-Winkler: ${result.jaroWinkler.toFixed(4)} `
    + `(matches=${result.matches}, transpositions=${result.transpositions}, prefix=${result.prefixLength})`;

  const n = Math.max(a.length, b.length);
  results.render({
    n,
    actualComparisons: comparisons,
    reference: k => k * k,
    legendLabel: "O(n²) worst-case reference (n = longer word, full window scan)",
    tooltipFormat: (k, value) => `n = ${k}<br>O(n&sup2;) &asymp; ${value}`
  });

  button.disabled = false;
}
