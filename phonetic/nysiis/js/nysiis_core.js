/**
 * NYSIIS (New York State Identification and Intelligence System) — core
 * algorithm
 *
 * Pure implementation kept free of DOM concerns so it can be unit tested
 * directly (see ../tests). NYSIIS shares Soundex/Metaphone's goal — collapse
 * spelling variants of the same-sounding name to one key — but produces a
 * key made entirely of *letters* (no digits at all) and, unlike either of
 * them, applies a couple of its rules to the whole word (a prefix rewrite,
 * a suffix rewrite) before walking it letter by letter.
 *
 * This implementation follows the commonly published NYSIIS rule set with
 * a few deliberate simplifications, noted inline — NYSIIS has several
 * subtly different variants across implementations, so treat this as one
 * faithful reading of the algorithm rather than a byte-exact match to any
 * particular library.
 *
 * The steps, in order:
 * 1. Rewrite the *start* of the word: "MAC" -> "MCC", "KN" -> "NN",
 *    a lone leading "K" -> "C", "PH"/"PF" -> "FF", "SCH" -> "SSS".
 * 2. Rewrite the *end* of the word: "EE"/"IE" -> "Y";
 *    "DT"/"RT"/"RD"/"NT"/"ND" -> "D".
 * 3. The key's first letter is the (rewritten) word's first letter.
 * 4. Walk the rest of the word left to right, translating as it goes:
 *    "EV" -> A, any other vowel -> A, Q -> G, Z -> S, M -> N,
 *    "KN" -> N, K -> C, "SCH" -> S, "PH" -> F; H is dropped (replaced by
 *    a repeat of the previous output letter, later collapsed) unless both
 *    its neighbors are vowels; W is dropped the same way if it follows a
 *    vowel; everything else passes through unchanged.
 * 5. Collapse every run of consecutive identical letters in the key to one.
 * 6. Drop a trailing S; then a trailing "AY" becomes "Y"; then drop a
 *    (remaining) trailing A.
 * 7. Truncate to 6 characters.
 *
 * onStep is an optional hook invoked once per rule application. Two kinds
 * of step occur:
 * - `{kind: "rewrite", index, length, replacement, rule}` — steps 1-2,
 *   which replace a whole span of the *input* word (same length for the
 *   prefix rules, possibly shorter for the suffix rules) before the
 *   letter-by-letter walk begins.
 * - `{kind: "letter", index, length, chars, rule, appended, code}` — steps
 *   3-4, one per input position consumed (a rule can consume 1-3 letters,
 *   e.g. plain "K" vs. "KN" vs. "SCH"); `code` is the *raw*, not-yet-
 *   cleaned-up key built so far (steps 5-7 run once, after the walk, and
 *   aren't reported step by step).
 * Either may return a promise; it is awaited before the algorithm continues.
 *
 * @param {string} word
 * @param {{onStep?: (step: object) => any}} [hooks]
 * @returns {Promise<{code: string, letters: string}>}
 */
async function nysiis(word, hooks = {}) {
  const {onStep} = hooks;
  let letters = word.toUpperCase().replace(/[^A-Z]/g, "");

  if (letters.length === 0) {
    return {code: "", letters: ""};
  }

  const rewrite = async (index, length, replacement, rule) => {
    if (onStep) {
      await onStep({kind: "rewrite", index, length, replacement, rule});
    }
    letters = letters.slice(0, index) + replacement + letters.slice(index + length);
  };

  // --- Step 1: rewrite the start ---
  if (letters.startsWith("MAC")) {
    await rewrite(0, 3, "MCC", "'MAC' at the start -> MCC");
  } else if (letters.startsWith("KN")) {
    await rewrite(0, 2, "NN", "'KN' at the start -> NN");
  } else if (letters.startsWith("K")) {
    await rewrite(0, 1, "C", "Leading 'K' -> C");
  } else if (letters.startsWith("PH") || letters.startsWith("PF")) {
    await rewrite(0, 2, "FF", `'${letters.slice(0, 2)}' at the start -> FF`);
  } else if (letters.startsWith("SCH")) {
    await rewrite(0, 3, "SSS", "'SCH' at the start -> SSS");
  }

  // --- Step 2: rewrite the end ---
  if (letters.endsWith("EE") || letters.endsWith("IE")) {
    await rewrite(letters.length - 2, 2, "Y", `'${letters.slice(-2)}' at the end -> Y`);
  } else if (["DT", "RT", "RD", "NT", "ND"].some(suffix => letters.endsWith(suffix))) {
    await rewrite(letters.length - 2, 2, "D", `'${letters.slice(-2)}' at the end -> D`);
  }

  const n = letters.length;
  const at = (idx) => (idx >= 0 && idx < n ? letters[idx] : "");
  const isVowel = (ch) => ch !== "" && "AEIOU".includes(ch);

  let raw = "";
  const emit = async (index, length, appended, rule) => {
    raw += appended;
    if (onStep) {
      await onStep({kind: "letter", index, length, chars: letters.slice(index, index + length), rule, appended, code: raw});
    }
  };

  // --- Step 3: the key starts with the (rewritten) word's first letter ---
  await emit(0, 1, letters[0], `The key starts with '${letters[0]}'`);

  // --- Step 4: translate the rest, one rule per position ---
  let i = 1;
  while (i < n) {
    const c = at(i);
    const next = at(i + 1);
    const prev = at(i - 1);

    if (c === "E" && next === "V") {
      await emit(i, 2, "A", "'EV' -> A");
      i += 2;
    } else if (isVowel(c)) {
      await emit(i, 1, "A", `'${c}' is a vowel -> A`);
      i += 1;
    } else if (c === "Q") {
      await emit(i, 1, "G", "'Q' -> G");
      i += 1;
    } else if (c === "Z") {
      await emit(i, 1, "S", "'Z' -> S");
      i += 1;
    } else if (c === "M") {
      await emit(i, 1, "N", "'M' -> N");
      i += 1;
    } else if (c === "K" && next === "N") {
      await emit(i, 2, "N", "'KN' -> N");
      i += 2;
    } else if (c === "K") {
      await emit(i, 1, "C", "'K' -> C");
      i += 1;
    } else if (c === "S" && next === "C" && at(i + 2) === "H") {
      await emit(i, 3, "S", "'SCH' -> S");
      i += 3;
    } else if (c === "P" && next === "H") {
      await emit(i, 2, "F", "'PH' -> F");
      i += 2;
    } else if (c === "H") {
      if (isVowel(prev) && isVowel(next)) {
        await emit(i, 1, "H", "'H' between two vowels — kept");
      } else {
        const repeat = raw[raw.length - 1] || "";
        await emit(i, 1, repeat, "'H' next to a consonant — dropped (repeats the previous letter, collapsed later)");
      }
      i += 1;
    } else if (c === "W") {
      if (isVowel(prev)) {
        const repeat = raw[raw.length - 1] || "";
        await emit(i, 1, repeat, "'W' after a vowel — dropped (repeats the previous letter, collapsed later)");
      } else {
        await emit(i, 1, "W", "'W' -> W");
      }
      i += 1;
    } else {
      await emit(i, 1, c, `'${c}' -> ${c}`);
      i += 1;
    }
  }

  // --- Steps 5-7: cleanup ---
  let code = raw.replace(/(.)\1+/g, "$1");
  if (code.endsWith("S")) {
    code = code.slice(0, -1);
  }
  if (code.endsWith("AY")) {
    code = code.slice(0, -2) + "Y";
  } else if (code.endsWith("A")) {
    code = code.slice(0, -1);
  }
  code = code.slice(0, 6);

  return {code, letters, raw};
}
