// Word scoring: length, rare letters, combo multiplier and frenzy doubling.
import { LONG_WORD_BONUS, LONG_WORD_LENGTH, RARE_LETTER_BONUS, RARE_LETTERS } from "./config.js";

/** Points for one accepted word, before the combo multiplier is applied. */
export function basePoints(word) {
  let points = word.length * 10;
  for (const letter of word) {
    if (RARE_LETTERS.has(letter)) points += RARE_LETTER_BONUS;
  }
  if (word.length >= LONG_WORD_LENGTH) points += LONG_WORD_BONUS;
  return points;
}

/** Full points for an accepted word at the given combo (and frenzy state). */
export function scoreWord(word, combo, frenzy) {
  const multiplied = basePoints(word) * Math.max(1, combo);
  return frenzy ? multiplied * 2 : multiplied;
}

/** Letter grade for the end screen, from the final score. */
export function gradeForScore(score) {
  if (score >= 2500) return "S";
  if (score >= 1700) return "A";
  if (score >= 1100) return "B";
  if (score >= 600) return "C";
  return "D";
}
