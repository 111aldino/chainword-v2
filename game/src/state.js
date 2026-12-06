// CHAINFALL round state: the chain, the clock, combo, hints and passes.
// Pure logic with no DOM, so the screenshot scenes can play real rounds.
import {
  COMBO_WINDOW_SECONDS, DIFFICULTIES, FRENZY_SECONDS, LINK_LENGTH, MAX_COMBO,
  MAX_HINTS, MAX_PASSES, MILESTONE_BONUS, MILESTONE_EVERY, MIN_WORD_LENGTH,
  PASS_TIME_COST, TIME_BONUS_PER_WORD, WRONG_TIME_PENALTY,
} from "./config.js";
import { STARTER_WORDS, findHint, isKnownWord } from "./dictionary.js";
import { scoreWord } from "./scoring.js";

/** Small deterministic RNG (mulberry32) so screenshot seeds replay exactly. */
export function seededRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The two letters the next word must start with. */
export function neededPrefix(word) {
  return word.slice(-LINK_LENGTH);
}

export class ChainfallGame {
  constructor(seed = 1, difficultyKey = "classic") {
    this.rng = seededRng(seed);
    this.difficulty = DIFFICULTIES[difficultyKey] || DIFFICULTIES.classic;
    this.reset();
  }

  reset() {
    this.phase = "title"; // title | play | end
    this.chain = [];
    this.used = new Set();
    this.score = 0;
    this.timeLeft = this.difficulty.seconds;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.frenzyTimer = 0;
    this.hintsLeft = MAX_HINTS;
    this.passesLeft = MAX_PASSES;
    this.longest = "";
    this.feedback = { kind: "info", text: "" };
    this.lastPoints = 0;
  }

  start() {
    const starter = STARTER_WORDS[Math.floor(this.rng() * STARTER_WORDS.length) % STARTER_WORDS.length];
    this.chain = [{ word: starter, points: 0 }];
    this.used = new Set([starter]);
    this.score = 0;
    this.timeLeft = this.difficulty.seconds;
    this.combo = 0;
    this.bestCombo = 0;
    this.comboTimer = 0;
    this.frenzyTimer = 0;
    this.hintsLeft = MAX_HINTS;
    this.passesLeft = MAX_PASSES;
    this.longest = starter;
    this.phase = "play";
    this.feedback = { kind: "info", text: `Chain started: ${starter}. Find a word starting with ${neededPrefix(starter)}.` };
    this.lastPoints = 0;
    return this.feedback;
  }

  get currentWord() {
    return this.chain.length ? this.chain[this.chain.length - 1].word : "";
  }

  get frenzy() {
    return this.frenzyTimer > 0;
  }

  /** Advance the clock by dt seconds; returns "end" when time runs out. */
  tick(dt) {
    if (this.phase !== "play") return null;
    this.timeLeft -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.frenzyTimer > 0) this.frenzyTimer -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.phase = "end";
      return "end";
    }
    return null;
  }

  /** Try to extend the chain with `raw`. Returns the feedback object shown to the player. */
  submit(raw) {
    if (this.phase !== "play") return this.feedback;
    const word = String(raw || "").trim().toUpperCase();
    const need = neededPrefix(this.currentWord);
    const reject = (text) => {
      this.timeLeft = Math.max(0, this.timeLeft - WRONG_TIME_PENALTY);
      this.combo = 0;
      this.comboTimer = 0;
      this.lastPoints = 0;
      this.feedback = { kind: "bad", text };
      if (this.timeLeft <= 0) this.phase = "end";
      return this.feedback;
    };
    if (!/^[A-Z]+$/.test(word)) return reject("Letters only — type a word, then press Enter.");
    if (word.length < MIN_WORD_LENGTH) return reject(`Too short: words need at least ${MIN_WORD_LENGTH} letters. -${WRONG_TIME_PENALTY}s`);
    if (!word.startsWith(need)) return reject(`"${word}" does not start with ${need}. The link is ${need}. -${WRONG_TIME_PENALTY}s`);
    if (this.used.has(word)) return reject(`"${word}" is already in the chain. No repeats. -${WRONG_TIME_PENALTY}s`);
    if (!isKnownWord(word)) return reject(`"${word}" is not in the CHAINFALL dictionary. -${WRONG_TIME_PENALTY}s`);

    this.combo = Math.min(MAX_COMBO, this.combo + 1);
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboTimer = COMBO_WINDOW_SECONDS;
    let points = scoreWord(word, this.combo, this.frenzy);
    this.chain.push({ word, points });
    this.used.add(word);
    if (word.length > this.longest.length) this.longest = word;
    this.timeLeft = Math.min(this.difficulty.seconds + 30, this.timeLeft + TIME_BONUS_PER_WORD);
    let extra = "";
    const played = this.chain.length - 1;
    if (played % MILESTONE_EVERY === 0) {
      points += MILESTONE_BONUS;
      this.frenzyTimer = FRENZY_SECONDS;
      extra = ` Milestone ${played}: +${MILESTONE_BONUS} and FRENZY x2 for ${FRENZY_SECONDS}s!`;
    }
    this.chain[this.chain.length - 1].points = points;
    this.score += points;
    this.lastPoints = points;
    this.feedback = {
      kind: "good",
      text: `+${points} — "${word}" links! Combo x${this.combo}. Next link: ${neededPrefix(word)}.${extra}`,
    };
    return this.feedback;
  }

  /** Spend a pass: fresh starter word, at a time cost. */
  pass() {
    if (this.phase !== "play" || this.passesLeft <= 0) return this.feedback;
    this.passesLeft -= 1;
    this.timeLeft = Math.max(0, this.timeLeft - PASS_TIME_COST);
    let starter = STARTER_WORDS[Math.floor(this.rng() * STARTER_WORDS.length) % STARTER_WORDS.length];
    if (this.used.has(starter)) starter = STARTER_WORDS[(STARTER_WORDS.indexOf(starter) + 7) % STARTER_WORDS.length];
    this.chain.push({ word: starter, points: 0, passed: true });
    this.used.add(starter);
    this.combo = 0;
    this.feedback = { kind: "info", text: `Passed (-${PASS_TIME_COST}s). New link word: ${starter} — start with ${neededPrefix(starter)}.` };
    if (this.timeLeft <= 0) this.phase = "end";
    return this.feedback;
  }

  /** Spend a hint: reveal the first three letters of one valid continuation. */
  hint() {
    if (this.phase !== "play" || this.hintsLeft <= 0) return this.feedback;
    const found = findHint(neededPrefix(this.currentWord), this.used, this.rng);
    if (!found) {
      this.feedback = { kind: "info", text: "No hint available for this link — try PASS." };
      return this.feedback;
    }
    this.hintsLeft -= 1;
    const masked = found.slice(0, 3) + "•".repeat(Math.max(0, found.length - 3));
    this.feedback = { kind: "info", text: `Hint: try ${masked} (${found.length} letters). Hints left: ${this.hintsLeft}.` };
    return this.feedback;
  }

  get wordsPlayed() {
    return Math.max(0, this.chain.length - 1);
  }
}
