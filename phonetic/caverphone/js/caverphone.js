/**
 * Caverphone
 * Wires the pure caverphone function (caverphone_core.js) up to
 * <algorithm-string-chart>. Unlike Soundex/Metaphone/NYSIIS, Caverphone
 * doesn't walk the word once left to right — it's a fixed pipeline of
 * 58 whole-word substitution rules, most of which don't match a given
 * word at all. So instead of highlighting individual letters, this
 * redraws the *entire* input row to the pipeline's current working string
 * whenever a rule actually changes it, skipping the (usually many) rules
 * that don't. The "Steps" count still reflects every rule examined, not
 * just the ones that fired — there's no O(n) results chart on this page,
 * since the rule count is fixed regardless of word length.
 */
async function runCaverphone() {
  const rawWord = document.getElementById("wordInput").value;
  const initialLetters = rawWord.toLowerCase().replace(/[^a-z]/g, "");

  viz.reset();
  const button = document.getElementById("runCaverphone");
  button.disabled = true;

  if (initialLetters.length === 0) {
    viz.input = "";
    viz.warn("That input has no letters to encode — try a word.");
    button.disabled = false;
    return;
  }

  viz.input = initialLetters;

  let rulesChecked = 0;
  let rulesApplied = 0;

  const {code} = await caverphone(rawWord, {
    onStep: async (step) => {
      rulesChecked++;
      viz.comparisonCount = rulesChecked;
      if (step.changed) {
        rulesApplied++;
        viz.setRule(step.rule);
        viz.input = step.after;
        const indices = Array.from({length: step.after.length}, (_, i) => i);
        await viz.highlightInput(indices, {color: "orange"});
      }
    }
  });

  viz.setRule(`Done — ${rulesApplied} of ${rulesChecked} rules changed the word`);
  for (const char of code) {
    viz.appendOutput(char);
  }
  viz.markOutput(Array.from({length: code.length}, (_, i) => i), "green");
  viz.status = `Caverphone code: ${code}`;

  button.disabled = false;
}
