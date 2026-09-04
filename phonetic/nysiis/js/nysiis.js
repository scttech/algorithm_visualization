/**
 * NYSIIS
 * Wires the pure nysiis function (nysiis_core.js) up to the
 * <algorithm-string-chart>/<algorithm-results-chart> components. Two kinds
 * of step arrive: a "rewrite" step replaces a whole span of input tiles
 * (a prefix like "KN"->"NN", or a suffix like "IE"->"Y" that shortens the
 * word by one letter) via spliceInput; a "letter" step highlights the
 * input letter(s) it consumed and appends to the *raw* output row. The
 * final cleanup (collapsing duplicates, trimming, truncating to 6
 * characters) happens once at the end, so the raw output row is rebuilt
 * as the finished, marked code.
 */
async function runNysiis() {
  const rawWord = document.getElementById("wordInput").value;
  const letters = rawWord.toUpperCase().replace(/[^A-Z]/g, "");

  viz.reset();
  results.reset();
  const button = document.getElementById("runNysiis");
  button.disabled = true;

  viz.input = letters;

  if (letters.length === 0) {
    viz.warn("That input has no letters to encode — try a word.");
    button.disabled = false;
    return;
  }

  let steps = 0;
  const {code} = await nysiis(rawWord, {
    onStep: async (step) => {
      steps++;
      viz.comparisonCount = steps;
      viz.setRule(step.rule);
      if (step.kind === "rewrite") {
        await viz.spliceInput(step.index, step.length, step.replacement);
      } else {
        const indices = Array.from({length: step.length}, (_, k) => step.index + k);
        await viz.highlightInput(indices);
        if (step.appended) {
          viz.appendOutput(step.appended);
        }
      }
    }
  });

  viz.setRule(`Collapse duplicates, trim, truncate to 6 -> ${code}`);
  viz.clearOutput();
  for (const char of code) {
    viz.appendOutput(char);
  }
  viz.markOutput(Array.from({length: code.length}, (_, i) => i), "green");

  viz.status = `NYSIIS code: ${code}`;

  results.render({
    n: letters.length,
    actualComparisons: steps,
    reference: n => n,
    legendLabel: "O(n) reference (one pass over the word)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n) &asymp; ${value}`
  });

  button.disabled = false;
}
