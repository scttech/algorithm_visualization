QUnit.module("levenshtein", () => {

  QUnit.test("classic textbook examples", async (assert) => {
    const cases = [
      ["kitten", "sitting", 3],
      ["flaw", "lawn", 2],
      ["sunday", "saturday", 3],
      ["intention", "execution", 5]
    ];
    for (const [a, b, expected] of cases) {
      const {distance} = await levenshtein(a, b);
      assert.strictEqual(distance, expected, `levenshtein(${a}, ${b})`);
    }
  });

  QUnit.test("identical strings have distance 0", async (assert) => {
    const {distance} = await levenshtein("abc", "abc");
    assert.strictEqual(distance, 0);
  });

  QUnit.test("distance from/to the empty string equals the other string's length", async (assert) => {
    const toEmpty = await levenshtein("abc", "");
    const fromEmpty = await levenshtein("", "abc");
    assert.strictEqual(toEmpty.distance, 3);
    assert.strictEqual(fromEmpty.distance, 3);
  });

  QUnit.test("distance between two empty strings is 0", async (assert) => {
    const {distance} = await levenshtein("", "");
    assert.strictEqual(distance, 0);
  });

  QUnit.test("is symmetric: levenshtein(a, b) === levenshtein(b, a)", async (assert) => {
    const forward = await levenshtein("kitten", "sitting");
    const backward = await levenshtein("sitting", "kitten");
    assert.strictEqual(forward.distance, backward.distance);
  });

  QUnit.test("is case-sensitive", async (assert) => {
    const {distance} = await levenshtein("Abc", "abc");
    assert.strictEqual(distance, 1);
  });

  QUnit.test("a single substitution costs 1", async (assert) => {
    const {distance} = await levenshtein("cat", "cot");
    assert.strictEqual(distance, 1);
  });

  QUnit.test("the backtraced path runs from [0, 0] to [a.length, b.length]", async (assert) => {
    const {path} = await levenshtein("flaw", "lawn");
    assert.deepEqual(path[0], [0, 0]);
    assert.deepEqual(path[path.length - 1], [4, 4]);
  });

  QUnit.test("path steps move by exactly one cell (diagonal, up, or left)", async (assert) => {
    const {path} = await levenshtein("kitten", "sitting");
    for (let k = 1; k < path.length; k++) {
      const [pi, pj] = path[k - 1];
      const [ci, cj] = path[k];
      assert.ok(ci - pi >= 0 && ci - pi <= 1 && cj - pj >= 0 && cj - pj <= 1 && (ci !== pi || cj !== pj),
        `step ${k}: [${pi},${pj}] -> [${ci},${cj}]`);
    }
  });

  QUnit.test("calls onCell once for every cell in the (m+1) x (n+1) table", async (assert) => {
    const a = "flaw", b = "lawn";
    let count = 0;
    await levenshtein(a, b, {onCell: () => count++});
    assert.strictEqual(count, (a.length + 1) * (b.length + 1));
  });

  QUnit.test("calls onBacktrack once per edit on the shortest path", async (assert) => {
    const ops = [];
    const {path} = await levenshtein("kitten", "sitting", {onBacktrack: (step) => ops.push(step.op)});
    assert.strictEqual(ops.length, path.length - 1);
  });

  QUnit.test("awaits promises returned by both hooks before continuing", async (assert) => {
    let cellResolved = false;
    let backtrackResolved = false;
    await levenshtein("ab", "ac", {
      onCell: () => new Promise((resolve) => setTimeout(() => { cellResolved = true; resolve(); }, 5)),
      onBacktrack: () => new Promise((resolve) => setTimeout(() => { backtrackResolved = true; resolve(); }, 5))
    });
    assert.true(cellResolved);
    assert.true(backtrackResolved);
  });

});
