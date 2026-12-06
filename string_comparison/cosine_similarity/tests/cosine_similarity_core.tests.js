function closeTo(assert, actual, expected, tolerance, message) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: expected ${actual} to be within ${tolerance} of ${expected}`);
}

QUnit.module("cosineSimilarity", () => {

  QUnit.test("classic reference example: night/nacht bigrams share only 'ht'", async (assert) => {
    const {similarity} = await cosineSimilarity("night", "nacht", 2);
    closeTo(assert, similarity, 0.25, 0.0001, "night/nacht");
  });

  QUnit.test("identical strings score 1", async (assert) => {
    const {similarity} = await cosineSimilarity("night", "night", 2);
    assert.strictEqual(similarity, 1);
  });

  QUnit.test("strings with no n-grams in common score 0", async (assert) => {
    const {similarity, dot} = await cosineSimilarity("abc", "xyz", 2);
    assert.strictEqual(similarity, 0);
    assert.strictEqual(dot, 0);
  });

  QUnit.test("either string being empty scores 0", async (assert) => {
    const a = await cosineSimilarity("", "abc", 2);
    const b = await cosineSimilarity("abc", "", 2);
    assert.strictEqual(a.similarity, 0);
    assert.strictEqual(b.similarity, 0);
  });

  QUnit.test("a string shorter than the n-gram size produces an empty vector", async (assert) => {
    const {similarity, vocabulary, ngramsA} = await cosineSimilarity("ab", "abcdef", 3);
    assert.deepEqual(ngramsA, []);
    assert.strictEqual(similarity, 0);
    assert.ok(vocabulary.length > 0, "the longer string still contributes vocabulary");
  });

  QUnit.test("is symmetric: cosineSimilarity(a, b) === cosineSimilarity(b, a)", async (assert) => {
    const forward = await cosineSimilarity("karolin", "kathrin", 2);
    const backward = await cosineSimilarity("kathrin", "karolin", 2);
    closeTo(assert, forward.similarity, backward.similarity, 0.0001, "karolin/kathrin symmetry");
  });

  QUnit.test("is case-sensitive", async (assert) => {
    const {similarity} = await cosineSimilarity("AB", "ab", 1);
    assert.strictEqual(similarity, 0);
  });

  QUnit.test("tolerates reordered words better than a character-position metric would", async (assert) => {
    const {similarity} = await cosineSimilarity("fire truck", "truck fire", 2);
    closeTo(assert, similarity, 0.7778, 0.0001, "fire truck/truck fire");
  });

  QUnit.test("defaults to bigrams (n=2) when n is omitted", async (assert) => {
    const withDefault = await cosineSimilarity("night", "nacht");
    const explicitBigram = await cosineSimilarity("night", "nacht", 2);
    assert.strictEqual(withDefault.similarity, explicitBigram.similarity);
  });

  QUnit.test("n=1 compares single-character frequency, ignoring order entirely", async (assert) => {
    const {similarity} = await cosineSimilarity("abc", "cba", 1);
    assert.strictEqual(similarity, 1);
  });

  QUnit.test("vocabulary lists A's n-grams first, then any of B's not already seen", async (assert) => {
    const {vocabulary} = await cosineSimilarity("night", "nacht", 2);
    assert.deepEqual(vocabulary, ["ni", "ig", "gh", "ht", "na", "ac", "ch"]);
  });

  QUnit.test("calls onVocabulary once with both frequency maps", async (assert) => {
    let seen = null;
    await cosineSimilarity("aab", "aac", 1, {onVocabulary: (step) => { seen = step; }});
    assert.strictEqual(seen.freqA.get("a"), 2);
    assert.strictEqual(seen.freqB.get("a"), 2);
    assert.deepEqual(seen.vocabulary, ["a", "b", "c"]);
  });

  QUnit.test("calls onTerm once per vocabulary entry with running totals", async (assert) => {
    const seen = [];
    await cosineSimilarity("aab", "aac", 1, {onTerm: (step) => seen.push(step)});
    assert.strictEqual(seen.length, 3);
    assert.strictEqual(seen[0].term, "a");
    assert.strictEqual(seen[0].dot, 4); // countA=2, countB=2 -> dot contribution 4
    assert.true(seen[0].shared);
    assert.false(seen[1].shared); // "b" only appears in a
  });

  QUnit.test("awaits promises returned by both hooks before continuing", async (assert) => {
    let vocabResolved = false;
    let termResolved = false;
    await cosineSimilarity("ab", "ab", 1, {
      onVocabulary: () => new Promise((resolve) => setTimeout(() => { vocabResolved = true; resolve(); }, 5)),
      onTerm: () => new Promise((resolve) => setTimeout(() => { termResolved = true; resolve(); }, 5))
    });
    assert.true(vocabResolved);
    assert.true(termResolved);
  });

});
