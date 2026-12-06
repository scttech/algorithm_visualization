// QUnit 2.x dropped the old assert.close; this is its replacement for
// comparing floating-point similarity scores against reference values.
function closeTo(assert, actual, expected, tolerance, message) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: expected ${actual} to be within ${tolerance} of ${expected}`);
}

QUnit.module("jaroWinkler", () => {

  QUnit.test("classic reference examples (Winkler's paper)", async (assert) => {
    const martha = await jaroWinkler("MARTHA", "MARHTA");
    closeTo(assert, martha.jaro, 0.9444, 0.0001, "MARTHA/MARHTA jaro");
    closeTo(assert, martha.jaroWinkler, 0.9611, 0.0001, "MARTHA/MARHTA jaro-winkler");

    const dixon = await jaroWinkler("DIXON", "DICKSONX");
    closeTo(assert, dixon.jaro, 0.7667, 0.0001, "DIXON/DICKSONX jaro");
    closeTo(assert, dixon.jaroWinkler, 0.8133, 0.0001, "DIXON/DICKSONX jaro-winkler");
  });

  QUnit.test("identical strings score 1", async (assert) => {
    const {jaro, jaroWinkler: jw} = await jaroWinkler("abc", "abc");
    assert.strictEqual(jaro, 1);
    assert.strictEqual(jw, 1);
  });

  QUnit.test("strings with no characters in common score 0", async (assert) => {
    const {matches, jaro, jaroWinkler: jw} = await jaroWinkler("ABC", "XYZ");
    assert.strictEqual(matches, 0);
    assert.strictEqual(jaro, 0);
    assert.strictEqual(jw, 0);
  });

  QUnit.test("either string being empty scores 0", async (assert) => {
    const a = await jaroWinkler("", "abc");
    const b = await jaroWinkler("abc", "");
    const both = await jaroWinkler("", "");
    assert.strictEqual(a.jaroWinkler, 0);
    assert.strictEqual(b.jaroWinkler, 0);
    assert.strictEqual(both.jaroWinkler, 0);
  });

  QUnit.test("is case-sensitive", async (assert) => {
    const {matches} = await jaroWinkler("ABC", "abc");
    assert.strictEqual(matches, 0);
  });

  QUnit.test("is symmetric: jaroWinkler(a, b) === jaroWinkler(b, a)", async (assert) => {
    const forward = await jaroWinkler("DWAYNE", "DUANE");
    const backward = await jaroWinkler("DUANE", "DWAYNE");
    closeTo(assert, forward.jaroWinkler, backward.jaroWinkler, 0.0001, "DWAYNE/DUANE symmetry");
  });

  QUnit.test("common prefix is capped at 4 characters", async (assert) => {
    const {prefixLength} = await jaroWinkler("ABCDE", "ABCDF");
    assert.strictEqual(prefixLength, 4);
  });

  QUnit.test("the Winkler boost is skipped below the 0.7 jaro threshold", async (assert) => {
    const {jaro, jaroWinkler: jw, prefixLength} = await jaroWinkler("AB", "AXYZWV");
    assert.ok(prefixLength > 0, "the strings do share a prefix");
    assert.ok(jaro < 0.7, "but the base jaro score is below the boost threshold");
    assert.strictEqual(jw, jaro, "so jaro-winkler falls back to the plain jaro score");
  });

  QUnit.test("calls onCompare for every candidate checked within a window", async (assert) => {
    let calls = 0;
    await jaroWinkler("MARTHA", "MARHTA", {onCompare: () => calls++});
    assert.ok(calls > 0);
  });

  QUnit.test("calls onMatch with a 1-based, increasing matchNumber", async (assert) => {
    const numbers = [];
    await jaroWinkler("MARTHA", "MARHTA", {onMatch: (step) => numbers.push(step.matchNumber)});
    assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6]);
  });

  QUnit.test("calls onUnmatched for a character with no candidate in its window", async (assert) => {
    const unmatched = [];
    await jaroWinkler("DIXON", "DICKSONX", {onUnmatched: (step) => unmatched.push(step.i)});
    assert.deepEqual(unmatched, [2]); // 'X' in "DIXON" has no match
  });

  QUnit.test("calls onTranspose flagging exactly the out-of-order matched pairs", async (assert) => {
    const transposed = [];
    await jaroWinkler("MARTHA", "MARHTA", {onTranspose: (step) => { if (step.transposed) transposed.push(step.posA); }});
    assert.deepEqual(transposed, [3, 4]); // 'T' and 'H' land on each other's positions
  });

  QUnit.test("calls onPrefix once with the measured length and whether the boost applied", async (assert) => {
    let seen = null;
    await jaroWinkler("MARTHA", "MARHTA", {onPrefix: (step) => { seen = step; }});
    assert.strictEqual(seen.length, 3);
    assert.true(seen.applied);
  });

});
