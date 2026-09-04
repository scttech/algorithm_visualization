QUnit.module("caverphone — reference values", () => {

  QUnit.test("matches the reference implementation on a range of words", async (assert) => {
    // Cross-checked directly against tcort/caverphone's rule chain (a
    // faithful port of "Caverphone Revisited"), one rule per line — these
    // are that reference implementation's outputs, not just self-consistent
    // values.
    const cases = {
      "Thompson": "TMPSN11111",
      "Peter": "PTA1111111",
      "Robert": "RPT1111111",
      "Smith": "SMT1111111",
      "Williams": "WLMS111111",
      "Caverphone": "KFFN111111",
      "Stevenson": "STFNSN1111",
      "Enough": "ANF1111111",
      "Rough": "RF11111111",
      "Knight": "KNT1111111",
      "Bishop": "PSP1111111"
    };
    for (const [word, expected] of Object.entries(cases)) {
      const {code} = await caverphone(word);
      assert.strictEqual(code, expected, `caverphone(${word})`);
    }
  });

});

QUnit.module("caverphone — output shape", () => {

  QUnit.test("the code is always exactly 10 characters", async (assert) => {
    for (const word of ["A", "Robert", "Extraordinarily", ""]) {
      const {code} = await caverphone(word);
      assert.strictEqual(code.length, 10, `caverphone(${JSON.stringify(word)})`);
    }
  });

  QUnit.test("pads a short word's code with trailing 1s", async (assert) => {
    const {code} = await caverphone("Lee");
    assert.ok(code.endsWith("1"), `"${code}" should end with padding 1s`);
  });

  QUnit.test("truncates a long word's code to 10 characters, dropping the padding entirely", async (assert) => {
    // This word's un-padded key is 11 characters (TRNSFMSNLST), so the
    // 10-character code needs no padding '1's at all.
    const {code} = await caverphone("Transformationalist");
    assert.strictEqual(code, "TRNSFMSNLS");
    assert.ok(!code.endsWith("1"));
  });

  QUnit.test("an empty or non-letter input still produces a fully padded code", async (assert) => {
    assert.strictEqual((await caverphone("")).code, "1111111111");
    assert.strictEqual((await caverphone("777")).code, "1111111111");
  });

});

QUnit.module("caverphone — notable rules", () => {

  QUnit.test("the special-case 'rough'/'tough'/'enough' word-initial substitutions fire", async (assert) => {
    assert.strictEqual((await caverphone("Rough")).code, "RF11111111");
    assert.strictEqual((await caverphone("Enough")).code, "ANF1111111");
  });

  QUnit.test("is case-insensitive", async (assert) => {
    const {code: lower} = await caverphone("robert");
    const {code: upper} = await caverphone("ROBERT");
    assert.strictEqual(lower, "RPT1111111");
    assert.strictEqual(upper, "RPT1111111");
  });

  QUnit.test("strips non-letter characters before encoding", async (assert) => {
    const {code} = await caverphone("Rob-ert 42");
    assert.strictEqual(code, "RPT1111111");
  });

});

QUnit.module("caverphone — general behavior", () => {

  QUnit.test("calls onStep exactly once per rule in the pipeline, in order", async (assert) => {
    const indices = [];
    await caverphone("Robert", {onStep: (step) => indices.push(step.index)});
    assert.deepEqual(indices, Array.from({length: indices.length}, (_, i) => i));
    assert.ok(indices.length > 50, "the pipeline has dozens of rules");
  });

  QUnit.test("reports changed:false for a rule that doesn't match anything", async (assert) => {
    const steps = [];
    await caverphone("Robert", {onStep: (step) => steps.push(step)});
    const noOps = steps.filter(s => !s.changed);
    assert.ok(noOps.length > 0, "most rules should not apply to any given word");
  });

  QUnit.test("the last step is always the padding rule, and always changes the string", async (assert) => {
    const steps = [];
    await caverphone("Robert", {onStep: (step) => steps.push(step)});
    const last = steps[steps.length - 1];
    assert.true(last.changed);
    assert.ok(last.after.endsWith("1111111111"));
  });

  QUnit.test("awaits a promise returned by onStep before continuing", async (assert) => {
    let resolved = false;
    await caverphone("Cat", {
      onStep: () => new Promise((resolve) => setTimeout(() => {
        resolved = true;
        resolve();
      }, 10))
    });
    assert.true(resolved);
  });

});
