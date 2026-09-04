QUnit.module("soundex", () => {

  QUnit.test("classic textbook examples", async (assert) => {
    const cases = {
      "Robert": "R163",
      "Rupert": "R163",
      "Euler": "E460",
      "Gauss": "G200",
      "Knuth": "K530",
      "Lloyd": "L300",
      "Tymczak": "T522",
      "Soundex": "S532"
    };
    for (const [word, expected] of Object.entries(cases)) {
      const {code} = await soundex(word);
      assert.strictEqual(code, expected, `soundex(${word})`);
    }
  });

  QUnit.test("'h' and 'w' don't break adjacency, unlike vowels", async (assert) => {
    // Ashcraft: A, then s(2) - h(skip, no reset) - c(2, dropped as duplicate) - r(6) - a(vowel, reset) - f(1) - t(3, truncated)
    const {code} = await soundex("Ashcraft");
    assert.strictEqual(code, "A261");
  });

  QUnit.test("words that sound alike collapse to the same code", async (assert) => {
    const a = await soundex("Robert");
    const b = await soundex("Rupert");
    assert.strictEqual(a.code, b.code);
  });

  QUnit.test("is case-insensitive", async (assert) => {
    const {code: lower} = await soundex("robert");
    const {code: upper} = await soundex("ROBERT");
    const {code: mixed} = await soundex("RoBeRt");
    assert.strictEqual(lower, "R163");
    assert.strictEqual(upper, "R163");
    assert.strictEqual(mixed, "R163");
  });

  QUnit.test("strips non-letter characters before encoding", async (assert) => {
    const {code, letters} = await soundex("O'Brien-Smith 42");
    assert.strictEqual(letters, "OBRIENSMITH");
    assert.strictEqual(code, "O165");
  });

  QUnit.test("pads a short word's code with trailing zeros", async (assert) => {
    const {code} = await soundex("Lee");
    assert.strictEqual(code, "L000");
  });

  QUnit.test("truncates to 4 characters, ignoring extra consonants", async (assert) => {
    const {code} = await soundex("Rrrrrrrrrr");
    assert.strictEqual(code.length, 4);
  });

  QUnit.test("handles a single-letter word", async (assert) => {
    const {code} = await soundex("A");
    assert.strictEqual(code, "A000");
  });

  QUnit.test("handles a word with no letters", async (assert) => {
    const {code, letters} = await soundex("1234");
    assert.strictEqual(code, "");
    assert.strictEqual(letters, "");
  });

  QUnit.test("handles an empty string", async (assert) => {
    const {code} = await soundex("");
    assert.strictEqual(code, "");
  });

  QUnit.test("calls onStep for each input character plus a final padding step", async (assert) => {
    const seen = [];
    await soundex("Bob", {onStep: (step) => seen.push(step.char)});
    // "Bob" -> B, O (vowel, resets), B (-> 1, code="B1"), then a padding step (char: "") to reach "B100".
    assert.deepEqual(seen, ["B", "O", "B", ""]);
  });

  QUnit.test("reports the code-so-far growing on each step that appends", async (assert) => {
    const codes = [];
    await soundex("Robert", {onStep: (step) => { if (step.appended) codes.push(step.code); }});
    assert.deepEqual(codes, ["R", "R1", "R16", "R163"]);
  });

  QUnit.test("awaits a promise returned by onStep before continuing", async (assert) => {
    let resolved = false;
    await soundex("Bob", {
      onStep: () => new Promise((resolve) => setTimeout(() => {
        resolved = true;
        resolve();
      }, 10))
    });
    assert.true(resolved);
  });

});
