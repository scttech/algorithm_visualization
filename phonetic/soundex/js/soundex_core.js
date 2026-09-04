/**
 * Soundex — core algorithm
 *
 * Pure implementation kept free of DOM concerns so it can be unit tested
 * directly (see ../tests). Soundex maps a word to a 4-character code — one
 * letter followed by three digits — so that words that *sound* similar
 * (mostly: differ only in vowels, or in consonants from the same articulation
 * group) collapse to the same code. It's a single left-to-right pass, so
 * every step visits exactly one character: O(n) in the length of the word.
 *
 * The rules, applied in order:
 * 1. Keep the input's first letter as-is (uppercased).
 * 2. Map every consonant after that to a digit by sound group:
 *      b,f,p,v -> 1        (labials)
 *      c,g,j,k,q,s,x,z -> 2 (gutturals/sibilants)
 *      d,t -> 3            (dentals)
 *      l -> 4              (liquid)
 *      m,n -> 5            (nasals)
 *      r -> 6              (liquid)
 * 3. If a digit is the same as the one immediately before it, drop it —
 *    adjacent letters from the same sound group only count once.
 * 4. A vowel (a,e,i,o,u — and y) breaks that adjacency: it isn't coded
 *    itself, but it resets the "previous digit" so a later letter from the
 *    same group as the one before the vowel is *not* dropped.
 * 5. 'h' and 'w' are skipped too, but — unlike vowels — do NOT reset the
 *    adjacency check, so e.g. "Ashcraft" codes the "s" and "c" (both group
 *    2, separated only by a silent "h") as a single digit.
 * 6. Pad the result with trailing zeros to 4 characters, or stop once 4
 *    characters have been produced.
 *
 * onStep is an optional hook invoked once per input character with
 * `{index, char, rule, appended, code}` — `rule` is a human-readable
 * description of what happened, `appended` is the character(s) (if any)
 * just added to the output, and `code` is the output so far. It may return
 * a promise; it is awaited before the algorithm continues.
 *
 * @param {string} word
 * @param {{onStep?: (step: object) => any}} [hooks]
 * @returns {Promise<{code: string, letters: string}>}
 */
const SOUNDEX_DIGITS = {
  b: "1", f: "1", p: "1", v: "1",
  c: "2", g: "2", j: "2", k: "2", q: "2", s: "2", x: "2", z: "2",
  d: "3", t: "3",
  l: "4",
  m: "5", n: "5",
  r: "6"
};

const SOUNDEX_VOWELS = new Set(["a", "e", "i", "o", "u", "y"]);

async function soundex(word, hooks = {}) {
  const {onStep} = hooks;
  const letters = word.toUpperCase().replace(/[^A-Z]/g, "");

  if (letters.length === 0) {
    return {code: "", letters};
  }

  let code = letters[0];
  let lastDigit = SOUNDEX_DIGITS[letters[0].toLowerCase()] || "0";

  if (onStep) {
    await onStep({index: 0, char: letters[0], rule: `Keep the first letter, '${letters[0]}'`, appended: letters[0], code});
  }

  for (let i = 1; i < letters.length && code.length < 4; i++) {
    const char = letters[i];
    const lower = char.toLowerCase();
    const digit = SOUNDEX_DIGITS[lower];

    if (digit) {
      if (digit !== lastDigit) {
        code += digit;
        if (onStep) {
          await onStep({index: i, char, rule: `'${char}' is in the code-${digit} group -> ${digit}`, appended: digit, code});
        }
      } else if (onStep) {
        await onStep({index: i, char, rule: `'${char}' is code-${digit}, same as the previous letter — dropped`, appended: null, code});
      }
      lastDigit = digit;
    } else if (SOUNDEX_VOWELS.has(lower)) {
      lastDigit = "0";
      if (onStep) {
        await onStep({index: i, char, rule: `'${char}' is a vowel — skipped, and resets the duplicate check`, appended: null, code});
      }
    } else if (onStep) {
      await onStep({index: i, char, rule: `'${char}' is skipped, but doesn't reset the duplicate check`, appended: null, code});
    }
  }

  const padded = code.padEnd(4, "0").slice(0, 4);
  if (padded !== code && onStep) {
    await onStep({index: letters.length, char: "", rule: "Pad with zeros to 4 characters", appended: padded.slice(code.length), code: padded});
  }

  return {code: padded, letters};
}
