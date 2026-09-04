/**
 * Metaphone
 * Wires the pure metaphone function (metaphone_core.js) up to the
 * <algorithm-string-chart>/<algorithm-results-chart> components: each rule
 * application highlights the input letter(s) it consumed (one rule can
 * span 1-3 letters, e.g. "PH" or "DGE"), the rule line explains what
 * happened, and any produced letter(s) are appended to the output row.
 */
async function runMetaphone() {
  const rawWord = document.getElementById("wordInput").value;
  const letters = rawWord.toUpperCase().replace(/[^A-Z]/g, "");

  viz.reset();
  results.reset();
  const button = document.getElementById("runMetaphone");
  button.disabled = true;

  viz.input = letters;

  if (letters.length === 0) {
    viz.warn("That input has no letters to encode — try a word.");
    button.disabled = false;
    return;
  }

  let steps = 0;
  const {code} = await metaphone(rawWord, {
    onStep: async (step) => {
      steps++;
      viz.comparisonCount = steps;
      viz.setRule(step.rule);
      const indices = Array.from({length: step.length}, (_, k) => step.index + k);
      await viz.highlightInput(indices);
      if (step.appended) {
        for (const char of step.appended) {
          viz.appendOutput(char);
        }
      }
    }
  });

  const outputIndices = Array.from({length: code.length}, (_, i) => i);
  viz.markOutput(outputIndices, "green");
  viz.setRule("Done");
  viz.status = `Metaphone code: ${code}`;

  results.render({
    n: letters.length,
    actualComparisons: steps,
    reference: n => n,
    legendLabel: "O(n) reference (one pass over the word)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n) &asymp; ${value}`
  });

  button.disabled = false;
}
