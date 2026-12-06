// CHAINFALL tuning: round lengths, scoring knobs and the difficulty table.
export const MIN_WORD_LENGTH = 3;
export const LINK_LENGTH = 2;
export const TIME_BONUS_PER_WORD = 2;
export const WRONG_TIME_PENALTY = 3;
export const PASS_TIME_COST = 10;
export const MAX_PASSES = 3;
export const MAX_HINTS = 3;
export const COMBO_WINDOW_SECONDS = 8;
export const MAX_COMBO = 5;
export const MILESTONE_EVERY = 5;
export const MILESTONE_BONUS = 100;
export const FRENZY_SECONDS = 10;
export const LONG_WORD_LENGTH = 7;
export const LONG_WORD_BONUS = 50;
export const RARE_LETTER_BONUS = 15;
export const RARE_LETTERS = new Set(["J", "Q", "X", "Z"]);

export const DIFFICULTIES = {
  chill: { key: "chill", name: "CHILL", seconds: 120, blurb: "120 seconds. Learn the chain." },
  classic: { key: "classic", name: "CLASSIC", seconds: 90, blurb: "90 seconds. The real CHAINFALL." },
  blitz: { key: "blitz", name: "BLITZ", seconds: 45, blurb: "45 seconds. Pure speed." },
};
export const DEFAULT_DIFFICULTY = "classic";
