QUnit.module("metaphone — digraphs and silent letters", () => {

  QUnit.test("'PH' sounds like F", async (assert) => {
    assert.strictEqual((await metaphone("Phone")).code, "FN");
    assert.strictEqual((await metaphone("Photo")).code, "FT");
  });

  QUnit.test("'CH' -> X, but 'SCH' -> K", async (assert) => {
    assert.strictEqual((await metaphone("Chip")).code, "XP");
    assert.strictEqual((await metaphone("School")).code, "SKL");
  });

  QUnit.test("silent leading letter before KN/GN/PN/WR", async (assert) => {
    assert.strictEqual((await metaphone("Knight")).code, "NT");
    assert.strictEqual((await metaphone("Wright")).code, "RT");
    assert.strictEqual((await metaphone("Gnome")).code, "NM");
  });

  QUnit.test("'GH' is silent mid-word but sounds like F at the end", async (assert) => {
    assert.strictEqual((await metaphone("Knight")).code, "NT", "mid-word GH before T is silent");
    assert.strictEqual((await metaphone("Laugh")).code, "LF", "word-final GH sounds like F");
  });

  QUnit.test("'TH' -> 0 (zero, standing in for the \"th\" sound)", async (assert) => {
    assert.strictEqual((await metaphone("Thin")).code, "0N");
  });

  QUnit.test("'WH' at the start -> W", async (assert) => {
    assert.strictEqual((await metaphone("White")).code, "WT");
  });

  QUnit.test("a leading 'X' sounds like S; elsewhere it's KS", async (assert) => {
    assert.strictEqual((await metaphone("Xylophone")).code, "SLFN");
    assert.strictEqual((await metaphone("Fax")).code, "FKS");
  });

  QUnit.test("silent trailing 'Y' and 'W' when not followed by a vowel", async (assert) => {
    assert.strictEqual((await metaphone("Sky")).code, "SK", "Y at the end is silent");
    assert.strictEqual((await metaphone("My")).code, "M");
    assert.strictEqual((await metaphone("Yes")).code, "YS", "Y before a vowel is kept");
  });

  QUnit.test("silent 'B' after 'M' at the end of a word", async (assert) => {
    assert.strictEqual((await metaphone("Comb")).code, "KM");
    assert.strictEqual((await metaphone("Amber")).code, "AMBR", "M-B mid-word is not silent");
  });

});

QUnit.module("metaphone — soft/hard C and G", () => {

  QUnit.test("soft C before I/E/Y -> S; otherwise hard C -> K", async (assert) => {
    assert.strictEqual((await metaphone("City")).code, "ST");
    assert.strictEqual((await metaphone("Cycle")).code, "SKL");
    assert.strictEqual((await metaphone("Cat")).code, "KT");
  });

  QUnit.test("'CIA' sounds like \"sh\" -> X", async (assert) => {
    assert.strictEqual((await metaphone("Special")).code, "SPXL");
  });

  QUnit.test("soft G before I/E/Y -> J; otherwise hard G -> G", async (assert) => {
    assert.strictEqual((await metaphone("Gym")).code, "JM");
    assert.strictEqual((await metaphone("Give")).code, "JF");
  });

  QUnit.test("'DG' before I/E/Y sounds like \"j\"", async (assert) => {
    // "Judge" is J-U-D-G-E: the leading J and the softened "dge" -> J are two
    // distinct "j" sounds separated by a (skipped) vowel, so they don't collapse.
    assert.strictEqual((await metaphone("Judge")).code, "JJ");
  });

});

QUnit.module("metaphone — S/T patterns and Z/V", () => {

  QUnit.test("'SH' -> X", async (assert) => {
    assert.strictEqual((await metaphone("Watch")).code, "WX");
  });

  QUnit.test("'TIO'/'TIA'/'SIO'/'SIA' sound like \"sh\" -> X", async (assert) => {
    assert.strictEqual((await metaphone("Nation")).code, "NXN");
    assert.strictEqual((await metaphone("Vision")).code, "FXN");
  });

  QUnit.test("silent T before \"ch\"", async (assert) => {
    assert.strictEqual((await metaphone("Watch")).code, "WX", "T is silent, CH -> X");
  });

  QUnit.test("'V' -> F and 'Z' -> S", async (assert) => {
    assert.strictEqual((await metaphone("Van")).code, "FN");
    assert.strictEqual((await metaphone("Buzz")).code, "BS");
  });

});

QUnit.module("metaphone — vowels and duplicates", () => {

  QUnit.test("a leading vowel is kept; every other vowel is dropped", async (assert) => {
    assert.strictEqual((await metaphone("Apple")).code, "APL");
    assert.strictEqual((await metaphone("Banana")).code, "BNN");
  });

  QUnit.test("an immediately adjacent duplicate sound collapses to one letter", async (assert) => {
    assert.strictEqual((await metaphone("Add")).code, "AT", "D,D both map to T and collapse");
    assert.strictEqual((await metaphone("Off")).code, "OF", "F,F collapse");
  });

  QUnit.test("a vowel between two same-sounding consonants keeps both — it isn't a true duplicate", async (assert) => {
    // Banana: B-A-N-A-N-A — the two N's are each preceded by a (skipped) vowel,
    // so — like Soundex's vowel-as-separator rule — neither is dropped as a duplicate.
    assert.strictEqual((await metaphone("Banana")).code, "BNN");
    // Quick: Q-U-I-C-K — Q and C both sound like K, but two vowels separate them,
    // and the silent K is only suppressed because it's directly adjacent to the C.
    assert.strictEqual((await metaphone("Quick")).code, "KK");
  });

});

QUnit.module("metaphone — general behavior", () => {

  QUnit.test("is case-insensitive", async (assert) => {
    const {code: lower} = await metaphone("knight");
    const {code: upper} = await metaphone("KNIGHT");
    assert.strictEqual(lower, "NT");
    assert.strictEqual(upper, "NT");
  });

  QUnit.test("strips non-letter characters before encoding", async (assert) => {
    const {code, letters} = await metaphone("Ph0ne!");
    assert.strictEqual(letters, "PHNE");
    assert.strictEqual(code, "FN");
  });

  QUnit.test("handles a word with no letters", async (assert) => {
    const {code, letters} = await metaphone("42");
    assert.strictEqual(code, "");
    assert.strictEqual(letters, "");
  });

  QUnit.test("handles an empty string", async (assert) => {
    assert.strictEqual((await metaphone("")).code, "");
  });

  QUnit.test("handles a single letter", async (assert) => {
    assert.strictEqual((await metaphone("A")).code, "A");
    assert.strictEqual((await metaphone("B")).code, "B");
  });

  QUnit.test("calls onStep with the input span each rule consumed, covering the whole word", async (assert) => {
    const spans = [];
    await metaphone("Phone", {onStep: (step) => spans.push(step.chars)});
    assert.deepEqual(spans, ["PH", "O", "N", "E"]);
  });

  QUnit.test("reports an empty 'appended' for silent/duplicate steps", async (assert) => {
    const steps = [];
    await metaphone("Knight", {onStep: (step) => steps.push(step)});
    const silentSteps = steps.filter(s => s.appended === "");
    assert.ok(silentSteps.length > 0, "at least one step (the silent K, or GH) should append nothing");
  });

  QUnit.test("awaits a promise returned by onStep before continuing", async (assert) => {
    let resolved = false;
    await metaphone("Cat", {
      onStep: () => new Promise((resolve) => setTimeout(() => {
        resolved = true;
        resolve();
      }, 10))
    });
    assert.true(resolved);
  });

});
