/**
 * Caverphone (2.0) — core algorithm
 *
 * Pure implementation kept free of DOM concerns so it can be unit tested
 * directly (see ../tests). Unlike Soundex, Metaphone, and NYSIIS — which
 * all walk the word once, left to right — Caverphone is a fixed pipeline
 * of 58 whole-word substitution rules applied in a strict, unconditional
 * order: every rule runs against the current string regardless of the
 * word's length or whether earlier rules matched anything. Silent letters
 * and vowels are first turned into numeric placeholders ('2' and '3') so
 * later rules can tell "a letter that's about to be dropped" from "a real
 * letter", then those placeholders are stripped at the end and the result
 * is padded with '1's and truncated to a fixed 10 characters.
 *
 * This is a faithful port of David Hood's Caverphone 2.0 specification
 * ("Caverphone Revisited"), cross-checked against the widely used
 * `tcort/caverphone` reference implementation — the rule list below is the
 * same ordered sequence of regular-expression replacements, not a
 * simplification.
 *
 * onStep is an optional hook invoked once per rule — all of them, whether
 * or not the rule actually matched anything on this word — with
 * `{index, rule, before, after, changed}`, where `before`/`after` are the
 * whole working string immediately before/after this rule and `changed`
 * is whether it did anything. It may return a promise; it is awaited
 * before the algorithm continues.
 *
 * @param {string} word
 * @param {{onStep?: (step: object) => any}} [hooks]
 * @returns {Promise<{code: string, raw: string}>}
 */
const CAVERPHONE_RULES = [
  {pattern: /[^a-z]/g, replacement: "", rule: "Keep only letters a-z"},
  {pattern: /e$/, replacement: "", rule: "Drop a trailing silent 'e'"},
  {pattern: /^cough/, replacement: "cou2f", rule: "'cough' at the start -> cou2f"},
  {pattern: /^rough/, replacement: "rou2f", rule: "'rough' at the start -> rou2f"},
  {pattern: /^tough/, replacement: "tou2f", rule: "'tough' at the start -> tou2f"},
  {pattern: /^enough/, replacement: "enou2f", rule: "'enough' at the start -> enou2f"},
  {pattern: /^trough/, replacement: "trou2f", rule: "'trough' at the start -> trou2f"},
  {pattern: /^gn/, replacement: "2n", rule: "'gn' at the start -> 2n"},
  {pattern: /mb$/, replacement: "m2", rule: "'mb' at the end -> m2"},
  {pattern: /cq/g, replacement: "2q", rule: "'cq' -> 2q"},
  {pattern: /ci/g, replacement: "si", rule: "'ci' -> si"},
  {pattern: /ce/g, replacement: "se", rule: "'ce' -> se"},
  {pattern: /cy/g, replacement: "sy", rule: "'cy' -> sy"},
  {pattern: /tch/g, replacement: "2ch", rule: "'tch' -> 2ch"},
  {pattern: /c/g, replacement: "k", rule: "'c' -> k"},
  {pattern: /q/g, replacement: "k", rule: "'q' -> k"},
  {pattern: /x/g, replacement: "k", rule: "'x' -> k"},
  {pattern: /v/g, replacement: "f", rule: "'v' -> f"},
  {pattern: /dg/g, replacement: "2g", rule: "'dg' -> 2g"},
  {pattern: /tio/g, replacement: "sio", rule: "'tio' -> sio"},
  {pattern: /tia/g, replacement: "sia", rule: "'tia' -> sia"},
  {pattern: /d/g, replacement: "t", rule: "'d' -> t"},
  {pattern: /ph/g, replacement: "fh", rule: "'ph' -> fh"},
  {pattern: /b/g, replacement: "p", rule: "'b' -> p"},
  {pattern: /sh/g, replacement: "s2", rule: "'sh' -> s2"},
  {pattern: /z/g, replacement: "s", rule: "'z' -> s"},
  {pattern: /^[aeiou]/, replacement: "A", rule: "An initial vowel becomes 'A'"},
  {pattern: /[aeiou]/g, replacement: "3", rule: "Every other vowel becomes the placeholder '3'"},
  {pattern: /j/g, replacement: "y", rule: "'j' -> y"},
  {pattern: /^y3/, replacement: "Y3", rule: "An initial 'y' before a vowel placeholder becomes 'Y'"},
  {pattern: /^y/, replacement: "A", rule: "An initial 'y' becomes 'A'"},
  {pattern: /y/g, replacement: "3", rule: "'y' -> the vowel placeholder '3'"},
  {pattern: /3gh3/g, replacement: "3kh3", rule: "'gh' between two vowel placeholders -> kh"},
  {pattern: /gh/g, replacement: "22", rule: "'gh' -> silent placeholders"},
  {pattern: /g/g, replacement: "k", rule: "'g' -> k"},
  {pattern: /s+/g, replacement: "S", rule: "A run of 's' collapses to one, marked 'S'"},
  {pattern: /t+/g, replacement: "T", rule: "A run of 't' collapses to one, marked 'T'"},
  {pattern: /p+/g, replacement: "P", rule: "A run of 'p' collapses to one, marked 'P'"},
  {pattern: /k+/g, replacement: "K", rule: "A run of 'k' collapses to one, marked 'K'"},
  {pattern: /f+/g, replacement: "F", rule: "A run of 'f' collapses to one, marked 'F'"},
  {pattern: /m+/g, replacement: "M", rule: "A run of 'm' collapses to one, marked 'M'"},
  {pattern: /n+/g, replacement: "N", rule: "A run of 'n' collapses to one, marked 'N'"},
  {pattern: /w3/g, replacement: "W3", rule: "'w' before a vowel placeholder is kept, marked 'W'"},
  {pattern: /wh3/g, replacement: "Wh3", rule: "'wh' before a vowel placeholder is kept"},
  {pattern: /w$/, replacement: "3", rule: "A trailing 'w' becomes a vowel placeholder"},
  {pattern: /w/g, replacement: "2", rule: "Any other 'w' is silent"},
  {pattern: /^h/, replacement: "A", rule: "An initial 'h' becomes 'A'"},
  {pattern: /h/g, replacement: "2", rule: "Any other 'h' is silent"},
  {pattern: /r3/g, replacement: "R3", rule: "'r' before a vowel placeholder is kept, marked 'R'"},
  {pattern: /r$/, replacement: "3", rule: "A trailing 'r' becomes a vowel placeholder"},
  {pattern: /r/g, replacement: "2", rule: "Any other 'r' is silent"},
  {pattern: /l3/g, replacement: "L3", rule: "'l' before a vowel placeholder is kept, marked 'L'"},
  {pattern: /l$/, replacement: "3", rule: "A trailing 'l' becomes a vowel placeholder"},
  {pattern: /l/g, replacement: "2", rule: "Any other 'l' is silent"},
  {pattern: /2/g, replacement: "", rule: "Remove every silent-letter placeholder ('2')"},
  {pattern: /3$/, replacement: "A", rule: "A trailing vowel placeholder becomes 'A'"},
  {pattern: /3/g, replacement: "", rule: "Remove every remaining vowel placeholder ('3')"},
  {pattern: /$/, replacement: "1111111111", rule: "Pad the end with '1's"}
];

async function caverphone(word, hooks = {}) {
  const {onStep} = hooks;
  let current = word.toLowerCase();

  for (let index = 0; index < CAVERPHONE_RULES.length; index++) {
    const {pattern, replacement, rule} = CAVERPHONE_RULES[index];
    const before = current;
    current = current.replace(pattern, replacement);
    const changed = current !== before;
    if (onStep) {
      await onStep({index, rule, before, after: current, changed});
    }
  }

  return {code: current.slice(0, 10), raw: current};
}
