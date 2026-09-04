/**
 * Soundex
 * Wires the pure soundex function (soundex_core.js) up to the
 * <algorithm-string-chart>/<algorithm-results-chart> components: every step
 * highlights the input letter being examined, the rule line explains what
 * happened to it, and each digit or kept letter is appended to the output
 * row as it's produced. The finished code is marked green at the end.
 */
async function runSoundex() {
  const rawWord = document.getElementById("wordInput").value;
  const letters = rawWord.toUpperCase().replace(/[^A-Z]/g, "");

  viz.reset();
  results.reset();
  const button = document.getElementById("runSoundex");
  button.disabled = true;

  viz.input = letters;

  if (letters.length === 0) {
    viz.warn("That input has no letters to encode — try a word.");
    button.disabled = false;
    return;
  }

  let steps = 0;
  const {code} = await soundex(rawWord, {
    onStep: async (step) => {
      viz.setRule(step.rule);
      if (step.char) {
        steps++;
        viz.comparisonCount = steps;
        await viz.highlightInput([step.index]);
      }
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
  viz.status = `Soundex code: ${code}`;

  results.render({
    n: letters.length,
    actualComparisons: steps,
    reference: n => n,
    legendLabel: "O(n) reference (one pass over the word)",
    tooltipFormat: (n, value) => `n = ${n}<br>O(n) &asymp; ${value}`
  });

  button.disabled = false;
}
