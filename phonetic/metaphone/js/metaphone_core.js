/**
 * Metaphone — core algorithm
 *
 * Pure implementation kept free of DOM concerns so it can be unit tested
 * directly (see ../tests). Where Soundex maps every consonant to a digit
 * from a fixed table, Metaphone uses context-sensitive spelling rules —
 * "PH" sounds like F, "CH" sounds like "sh", a "TH" is its own sound, a
 * leading "KN"/"GN"/"WR" has a silent first letter — producing a
 * variable-length *letter* code instead of a fixed digit pattern. This is
 * closer to how a reader actually sounds a word out, at the cost of a much
 * longer rule list than Soundex's.
 *
 * This is a **simplified** version of Lawrence Philips' 1990 Metaphone
 * algorithm: it covers the most notable rules (silent letters, the common
 * digraphs, soft/hard C and G, vowels kept only at the start of a word,
 * consecutive-duplicate collapsing) but not every edge case of the
 * original specification, which has grown a long tail of special cases
 * across its many published implementations. Treat the output as
 * illustrative of *how* phonetic encoding handles spelling irregularities,
 * not as a byte-exact match to any particular library.
 *
 * Rather than the original algorithm's positional "skip this many repeated
 * input letters" bookkeeping, duplicates are collapsed by comparing each
 * newly produced letter to the last letter already in the output — simpler
 * to reason about, and it naturally handles cases the original handles
 * separately (e.g. "CK" producing K once, since C and K both map to K).
 *
 * onStep is an optional hook invoked once per rule application, with
 * `{index, length, chars, rule, appended, code}` — `chars` is the input
 * substring the rule consumed (1-3 letters), `rule` a human-readable
 * description, `appended` the letter(s) (if any) just added to the output
 * (empty if the rule was silent or a duplicate), and `code` the output so
 * far. It may return a promise; it is awaited before the algorithm
 * continues.
 *
 * @param {string} word
 * @param {{onStep?: (step: object) => any}} [hooks]
 * @returns {Promise<{code: string, letters: string}>}
 */
async function metaphone(word, hooks = {}) {
  const {onStep} = hooks;
  const letters = word.toUpperCase().replace(/[^A-Z]/g, "");
  const n = letters.length;

  if (n === 0) {
    return {code: "", letters: ""};
  }

  const VOWELS = "AEIOU";
  const at = (idx) => (idx >= 0 && idx < n ? letters[idx] : "");
  // `set.includes(ch)` is true for ch === "" (an empty string is a substring
  // of everything), which would otherwise make every end-of-word/
  // start-of-word boundary look like a match. Guard against that here once.
  const isIn = (ch, set) => ch !== "" && set.includes(ch);

  let code = "";
  let i = 0;
  // Tracks the last *sound* produced, so an immediately adjacent duplicate
  // (literal, like "LL", or phonetic, like "CK" — C and K both sound like
  // K) collapses to one letter. Reset on every vowel, kept or skipped, the
  // same way Soundex treats a vowel as a separator: it's what stops
  // "Banana"'s two non-adjacent N's from merging into one, the way they
  // would if a silently-dropped vowel didn't break the adjacency check.
  let lastSound = null;

  const emit = async (mapped, consumed, rule) => {
    let appended = "";
    for (const ch of mapped) {
      if (ch !== lastSound) {
        code += ch;
        appended += ch;
      }
      lastSound = ch;
    }
    if (onStep) {
      await onStep({index: i, length: consumed, chars: letters.slice(i, i + consumed), rule, appended, code});
    }
    i += Math.max(consumed, 1);
  };

  const skip = (consumed, rule) => emit("", consumed, rule);

  // Silent leading letters.
  if (/^(KN|GN|PN|AE|WR)/.test(letters)) {
    await skip(1, `Silent leading '${letters[0]}' before '${letters[1]}'`);
  } else if (/^WH/.test(letters)) {
    await emit("W", 2, "'WH' at the start -> W");
  } else if (at(0) === "X") {
    await emit("S", 1, "Leading 'X' sounds like \"s\"");
  }

  while (i < n) {
    const c = at(i);
    const next = at(i + 1);
    const next2 = at(i + 2);

    if (isIn(c, VOWELS)) {
      if (i === 0) {
        await emit(c, 1, `'${c}' is the first letter — kept`);
      } else {
        await skip(1, `'${c}' is a vowel — only kept as the first letter`);
        lastSound = null;
      }
      continue;
    }

    switch (c) {
      case "B":
        if (i === n - 1 && at(i - 1) === "M") {
          await skip(1, "Silent 'B' after 'M' at the end of a word");
        } else {
          await emit("B", 1, "'B' -> B");
        }
        break;
      case "C":
        if (next === "I" && next2 === "A") {
          await emit("X", 3, "'CIA' sounds like \"sh\" -> X");
        } else if (next === "H") {
          if (at(i - 1) === "S") {
            await emit("K", 2, "'SCH' -> K");
          } else {
            await emit("X", 2, "'CH' -> X");
          }
        } else if (isIn(next, "IEY")) {
          await emit("S", 1, `Soft 'C' before '${next}' -> S`);
        } else {
          await emit("K", 1, "Hard 'C' -> K");
        }
        break;
      case "D":
        if (next === "G" && isIn(next2, "IEY")) {
          await emit("J", 3, `'DG' before '${next2}' sounds like "j" -> J`);
        } else {
          await emit("T", 1, "'D' -> T");
        }
        break;
      case "F":
        await emit("F", 1, "'F' -> F");
        break;
      case "G":
        if (next === "H") {
          if (i + 2 === n) {
            await emit("F", 2, "'GH' at the end sounds like \"f\" -> F");
          } else {
            await skip(2, "'GH' is silent here");
          }
        } else if (next === "N") {
          await skip(1, "'G' before 'N' is silent");
        } else if (isIn(next, "IEY")) {
          await emit("J", 1, `Soft 'G' before '${next}' -> J`);
        } else {
          await emit("G", 1, "Hard 'G' -> G");
        }
        break;
      case "H":
        if (i === 0 || (isIn(at(i - 1), VOWELS) && isIn(next, VOWELS))) {
          await emit("H", 1, "'H' starts a syllable — kept");
        } else {
          await skip(1, "'H' is silent here");
        }
        break;
      case "J":
        await emit("J", 1, "'J' -> J");
        break;
      case "K":
        if (at(i - 1) === "C") {
          await skip(1, "Silent 'K' after 'C'");
        } else {
          await emit("K", 1, "'K' -> K");
        }
        break;
      case "L":
        await emit("L", 1, "'L' -> L");
        break;
      case "M":
        await emit("M", 1, "'M' -> M");
        break;
      case "N":
        await emit("N", 1, "'N' -> N");
        break;
      case "P":
        if (next === "H") {
          await emit("F", 2, "'PH' sounds like \"f\" -> F");
        } else {
          await emit("P", 1, "'P' -> P");
        }
        break;
      case "Q":
        await emit("K", 1, "'Q' -> K");
        break;
      case "R":
        await emit("R", 1, "'R' -> R");
        break;
      case "S":
        if (next === "I" && (next2 === "O" || next2 === "A")) {
          await emit("X", 3, `'SI${next2}' sounds like "sh" -> X`);
        } else if (next === "H") {
          await emit("X", 2, "'SH' -> X");
        } else {
          await emit("S", 1, "'S' -> S");
        }
        break;
      case "T":
        if (next === "I" && (next2 === "O" || next2 === "A")) {
          await emit("X", 3, `'TI${next2}' sounds like "sh" -> X`);
        } else if (next === "H") {
          await emit("0", 2, "'TH' -> 0");
        } else if (next === "C" && next2 === "H") {
          await skip(1, "Silent 'T' before \"ch\"");
        } else {
          await emit("T", 1, "'T' -> T");
        }
        break;
      case "V":
        await emit("F", 1, "'V' -> F");
        break;
      case "W":
        if (isIn(next, VOWELS)) {
          await emit("W", 1, "'W' before a vowel — kept");
        } else {
          await skip(1, "'W' is silent here");
        }
        break;
      case "X":
        await emit("KS", 1, "'X' sounds like \"ks\" -> KS");
        break;
      case "Y":
        if (isIn(next, VOWELS)) {
          await emit("Y", 1, "'Y' before a vowel — kept");
        } else {
          await skip(1, "'Y' is silent here");
        }
        break;
      case "Z":
        await emit("S", 1, "'Z' -> S");
        break;
      default:
        await skip(1, `'${c}' is skipped`);
    }
  }

  return {code, letters};
}
