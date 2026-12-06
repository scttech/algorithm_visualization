/**
 * Levenshtein Distance
 * Wires the pure levenshtein function (levenshtein_core.js) up to the
 * <algorithm-matrix-chart>/<algorithm-results-chart> components: every DP
 * cell lights up along with the (up to three) cells its value was derived
 * from, then the backtraced edit path is retraced and colored by operation
 * — match, substitute, delete, or insert.
 */
const LEVENSHTEIN_OP_COLORS = {
  match: "#86efac",
  substitute: "#fde047",
  delete: "#93c5fd",
  insert: "#fca5a5"
};

async function runLevenshtein() {
  const a = document.getElementById("wordA").value;
  const b = document.getElementById("wordB").value;

  viz.reset();
  results.reset();
  const button = document.getElementById("runLevenshtein");
  button.disabled = true;

  viz.setWords(a, b);

  if (a.length === 0 && b.length === 0) {
    viz.warn("Both words are empty — try typing something to compare.");
    button.disabled = false;
    return;
  }

  let cellsComputed = 0;
  const {distance, path} = await levenshtein(a, b, {
    onCell: async (step) => {
      viz.setCell(step.i, step.j, step.value);
      viz.setRule(step.rule);
      if (step.sources.length > 0) {
        cellsComputed++;
        viz.comparisonCount = cellsComputed;
        await viz.highlightCell(step.i, step.j, {
          sources: step.sources,
          color: step.match ? LEVENSHTEIN_OP_COLORS.match : "orange"
        });
      }
    },
    onBacktrack: async (step) => {
      const color = LEVENSHTEIN_OP_COLORS[step.op];
      viz.setRule(`Backtrace: ${step.op} ([${step.from}] -> [${step.to}])`);
      await viz.highlightCell(step.from[0], step.from[1], {sources: [step.to], color, sourceColor: color, duration: viz.delay / 2});
      viz.mark([step.from], color);
    }
  });
  viz.mark([[0, 0]], LEVENSHTEIN_OP_COLORS.match);

  viz.setRule("Done");
  viz.status = `Edit distance: ${distance} (${path.length - 1} edit${path.length - 1 === 1 ? "" : "s"} on the traced path)`;

  results.render({
    n: a.length,
    actualComparisons: cellsComputed,
    reference: n => n * b.length,
    legendLabel: `O(rows × cols) reference (cols fixed at ${b.length})`,
    tooltipFormat: (n, value) => `rows = ${n}<br>O(rows &times; ${b.length}) &asymp; ${value}`
  });

  button.disabled = false;
}
