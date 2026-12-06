/**
 * Cosine Similarity
 * Wires the pure cosineSimilarity function (cosine_similarity_core.js) up
 * to the <algorithm-vector-chart>/<algorithm-results-chart> components: the
 * n-gram vocabulary is rendered as a grouped bar chart up front, then each
 * term is highlighted in turn while the running dot product and
 * sum-of-squares totals grow, before the final cosine score is computed.
 */
async function runCosineSimilarity() {
  const a = document.getElementById("wordA").value;
  const b = document.getElementById("wordB").value;
  const n = parseInt(document.getElementById("ngramSize").value, 10);

  viz.reset();
  results.reset();
  const button = document.getElementById("runCosineSimilarity");
  button.disabled = true;

  let termsProcessed = 0;

  const result = await cosineSimilarity(a, b, n, {
    onVocabulary: async (step) => {
      const countsA = step.vocabulary.map(term => step.freqA.get(term) || 0);
      const countsB = step.vocabulary.map(term => step.freqB.get(term) || 0);
      viz.setVocabulary(step.vocabulary, countsA, countsB);

      if (step.vocabulary.length === 0) {
        viz.warn(`Both words need at least ${n} character(s) to form a ${n}-gram — try a longer word or a smaller n-gram size.`);
      }
    },
    onTerm: async (step) => {
      viz.setRule(step.shared
        ? `'${step.term}' appears in both (${step.countA} × ${step.countB} = ${step.countA * step.countB}) — contributes to the dot product`
        : `'${step.term}' only appears in ${step.countA > 0 ? "A" : "B"} — contributes 0 to the dot product`);
      termsProcessed++;
      viz.comparisonCount = termsProcessed;
      await viz.highlightTerm(step.term);
      if (step.shared) {
        viz.markShared(step.term);
      } else {
        viz.markUnique(step.term);
      }
      viz.updateTotals({dot: step.dot, sumSqA: step.sumSqA, sumSqB: step.sumSqB});
    }
  });

  if (result.vocabulary.length > 0) {
    viz.setRule("Done");
    viz.status = `Cosine similarity: ${result.similarity.toFixed(4)} `
      + `(dot=${result.dot}, |A|=${result.magnitudeA.toFixed(3)}, |B|=${result.magnitudeB.toFixed(3)})`;
  }

  results.render({
    n: result.vocabulary.length,
    actualComparisons: termsProcessed,
    reference: k => k,
    legendLabel: "O(n) reference (n = vocabulary size)",
    tooltipFormat: (k, value) => `vocabulary size = ${k}<br>O(n) &asymp; ${value}`
  });

  button.disabled = false;
}
