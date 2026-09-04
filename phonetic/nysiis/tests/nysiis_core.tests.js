QUnit.module("nysiis — well-known reference values", () => {

  QUnit.test("classic examples", async (assert) => {
    assert.strictEqual((await nysiis("Robert")).code, "RABAD");
    assert.strictEqual((await nysiis("Trueman")).code, "TRANAN");
  });

});

QUnit.module("nysiis — start-of-word rewrite", () => {

  QUnit.test("'MAC' at the start -> MCC", async (assert) => {
    const {raw} = await nysiis("Macintosh");
    assert.ok(raw.startsWith("MC"), `raw "${raw}" should start with the MCC rewrite`);
  });

  QUnit.test("'KN' at the start -> NN", async (assert) => {
    const {letters} = await nysiis("Knight");
    assert.strictEqual(letters.slice(0, 2), "NN");
  });

  QUnit.test("a lone leading 'K' -> C", async (assert) => {
    const {letters} = await nysiis("Kelly");
    assert.strictEqual(letters[0], "C");
  });

  QUnit.test("'PH'/'PF' at the start -> FF", async (assert) => {
    assert.strictEqual((await nysiis("Phillip")).letters.slice(0, 2), "FF");
    assert.strictEqual((await nysiis("Pfeiffer")).letters.slice(0, 2), "FF");
  });

  QUnit.test("'SCH' at the start -> SSS", async (assert) => {
    assert.strictEqual((await nysiis("Schmidt")).letters.slice(0, 3), "SSS");
  });

});

QUnit.module("nysiis — end-of-word rewrite", () => {

  QUnit.test("'EE'/'IE' at the end -> Y", async (assert) => {
    assert.strictEqual((await nysiis("Marie")).letters.slice(-1), "Y");
    assert.strictEqual((await nysiis("Free")).letters.slice(-1), "Y");
  });

  QUnit.test("'DT'/'RT'/'RD'/'NT'/'ND' at the end -> D", async (assert) => {
    assert.strictEqual((await nysiis("Robert")).letters.slice(-1), "D");
    assert.strictEqual((await nysiis("Edward")).letters.slice(-1), "D");
    assert.strictEqual((await nysiis("Bond")).letters.slice(-1), "D");
  });

});

QUnit.module("nysiis — letter-by-letter translation", () => {

  QUnit.test("every vowel except a leading one becomes A", async (assert) => {
    // "Dune" starts with a consonant, so both its non-leading vowels (U, E)
    // get mapped to A — a word starting with a vowel would keep that first
    // letter literally instead (per step 3), which isn't what this checks.
    const {code} = await nysiis("Dune");
    assert.ok(!/[EIOU]/.test(code), `code "${code}" should have no E/I/O/U`);
  });

  QUnit.test("'Q' -> G, 'Z' -> S, 'M' -> N (the very first letter is always kept literally, per step 3)", async (assert) => {
    // Query: Q is the first letter (kept as-is, per step 3) so it does NOT hit
    // the Q->G rule (that only applies to letters after the first).
    assert.strictEqual((await nysiis("Query")).raw[0], "Q");
    // Aqua: mid-word Q -> G.
    assert.strictEqual((await nysiis("Aqua")).raw, "AGAA");
    // Buzz: mid-word Z -> S (both Z's), later collapsed by the cleanup step.
    assert.strictEqual((await nysiis("Buzz")).raw, "BASS");
    assert.ok((await nysiis("Amend")).raw.includes("N"), "mid-word M -> N");
  });

  QUnit.test("'H' between two vowels is kept; otherwise it repeats the previous letter", async (assert) => {
    const {raw: oahuRaw} = await nysiis("Oahu");
    assert.ok(oahuRaw.includes("H"), "H between two vowels should survive into the raw key");

    const {raw: rhodaRaw} = await nysiis("Rhoda");
    // R-H-O-D-A: H is next to a consonant (R), so it repeats 'R' rather than adding a new sound.
    assert.strictEqual(rhodaRaw, "RRADA");
  });

  QUnit.test("'W' after a vowel repeats the previous letter; otherwise it's kept", async (assert) => {
    const {raw: owenRaw} = await nysiis("Owen");
    // O-W-E-N: W follows the vowel O, so it repeats 'O'.
    assert.strictEqual(owenRaw, "OOAN");

    const {raw: edwardRaw} = await nysiis("Edward");
    // Edward -> (suffix rewrite RD->D) -> EDWAD: W follows the consonant D, so it's kept.
    assert.ok(edwardRaw.includes("W"), "W after a consonant should survive into the raw key");
  });

});

QUnit.module("nysiis — cleanup", () => {

  QUnit.test("collapses consecutive identical letters", async (assert) => {
    // Kelly -> C,E->A,L,L,Y->A : raw has "LL" which should collapse to one L.
    const {raw, code} = await nysiis("Kelly");
    assert.ok(raw.includes("LL"), "the raw key should contain the uncollapsed LL");
    assert.ok(!code.includes("LL"), "the cleaned-up code should not");
  });

  QUnit.test("drops a trailing S", async (assert) => {
    const {code} = await nysiis("Watts");
    assert.ok(!code.endsWith("S"));
  });

  QUnit.test("truncates the final code to 6 characters", async (assert) => {
    const {code} = await nysiis("Schwarzenegger");
    assert.ok(code.length <= 6, `"${code}" should be at most 6 characters`);
  });

});

QUnit.module("nysiis — general behavior", () => {

  QUnit.test("is case-insensitive", async (assert) => {
    assert.strictEqual((await nysiis("robert")).code, "RABAD");
    assert.strictEqual((await nysiis("ROBERT")).code, "RABAD");
  });

  QUnit.test("strips non-letter characters before encoding", async (assert) => {
    const {letters} = await nysiis("O'Brien 2");
    assert.strictEqual(letters.replace(/[^A-Z]/g, ""), letters);
  });

  QUnit.test("handles a word with no letters", async (assert) => {
    const {code, letters} = await nysiis("77");
    assert.strictEqual(code, "");
    assert.strictEqual(letters, "");
  });

  QUnit.test("handles an empty string", async (assert) => {
    assert.strictEqual((await nysiis("")).code, "");
  });

  QUnit.test("calls onStep with a 'rewrite' step before any 'letter' steps, when a rewrite applies", async (assert) => {
    const kinds = [];
    await nysiis("Knight", {onStep: (step) => kinds.push(step.kind)});
    assert.strictEqual(kinds[0], "rewrite");
    assert.ok(kinds.slice(1).every(k => k === "letter"));
  });

  QUnit.test("awaits a promise returned by onStep before continuing", async (assert) => {
    let resolved = false;
    await nysiis("Cat", {
      onStep: () => new Promise((resolve) => setTimeout(() => {
        resolved = true;
        resolve();
      }, 10))
    });
    assert.true(resolved);
  });

});
