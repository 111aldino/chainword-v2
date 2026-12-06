// Deterministic screenshot scenes behind ?shot=title|play|end&seed=N.
// Each scene plays the real rules: the play scene links a real chain through
// ChainfallGame.submit, and the end scene runs the same chain to time-out,
// so the frames are honest renders of actual gameplay.
import { ChainfallGame } from "./state.js";

// A chain that satisfies the two-letter link at every step:
// APPLE(LE) -> LEAF(AF) -> AFTER(ER) -> ERROR(OR) -> ORANGE(GE) -> GENIUS(US)
export const SHOT_CHAIN = ["LEAF", "AFTER", "ERROR", "ORANGE", "GENIUS"];

/** Build the game for a screenshot scene; returns { game, screen }. */
export function stageShot(name, seed = 1) {
  const game = new ChainfallGame(seed, "classic");
  if (name !== "play" && name !== "end") {
    game.phase = "title";
    return { game, screen: "title" };
  }
  game.start();
  // Force the documented starter so the chain below always links.
  game.chain = [{ word: "APPLE", points: 0 }];
  game.used = new Set(["APPLE"]);
  game.longest = "APPLE";
  game.feedback = { kind: "info", text: "Chain started: APPLE. Find a word starting with LE." };
  for (const word of SHOT_CHAIN) {
    game.submit(word);
  }
  if (name === "end") {
    game.tick(game.timeLeft + 1);
  } else {
    // Freeze a believable mid-round clock for the frame.
    game.timeLeft = 57;
    game.feedback = { kind: "good", text: game.feedback.text };
  }
  return { game, screen: name === "end" ? "end" : "play" };
}
