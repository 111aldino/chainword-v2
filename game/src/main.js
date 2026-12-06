// CHAINFALL boot: wires the state machine, renderer, input and sounds.
// Supports ?shot=title|play|end&seed=N for deterministic screenshots and
// ?seed=N to replay a specific round.
import { ChainfallGame } from "./state.js";
import { renderEnd, renderPlay, renderTitle } from "./render.js";
import { attachKeyboard, markInput } from "./input.js";
import { playClick, playEnd, playLink, playMilestone, playReject } from "./audio.js";
import { stageShot } from "./shots.js";

const root = document.getElementById("app");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get("seed") || "1", 10) || 1;
const shot = params.get("shot");

let game = new ChainfallGame(seed, "classic");
let timer = null;
let input = null;

function announce(text) {
  if (status) status.textContent = text;
}

function stopTimer() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

function startTimer() {
  stopTimer();
  let last = performance.now();
  timer = setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    const result = game.tick(dt);
    if (result === "end" || game.phase === "end") {
      stopTimer();
      playEnd();
      showEnd();
      return;
    }
    showPlay(false);
  }, 250);
}

function showTitle() {
  stopTimer();
  game.phase = "title";
  renderTitle(root, game, handlers);
  announce("CHAINFALL title screen. Choose a clock and press start.");
}

function showPlay(refocus = true) {
  const currentValue = input ? input.value : "";
  input = renderPlay(root, game, handlers);
  if (input) {
    input.value = currentValue;
    attachKeyboard(input, handlers);
    if (!refocus) input.focus();
  }
  announce(game.feedback.text);
}

function showEnd() {
  stopTimer();
  renderEnd(root, game, handlers);
  announce(`Round over. Final score ${game.score}.`);
}

const handlers = {
  onDifficulty(key) {
    playClick();
    game = new ChainfallGame(seed, key);
    showTitle();
  },
  onStart() {
    playClick();
    game.start();
    showPlay();
    startTimer();
  },
  onSubmit(value) {
    const before = game.chain.length;
    const feedback = game.submit(value);
    if (feedback.kind === "good") {
      if (game.wordsPlayed % 5 === 0) playMilestone();
      else playLink(game.combo);
      markInput(input, "good");
    } else if (feedback.kind === "bad") {
      playReject();
      markInput(input, "bad");
    }
    if (game.phase === "end") {
      stopTimer();
      playEnd();
      showEnd();
      return;
    }
    if (game.chain.length !== before || feedback.kind === "bad") showPlay();
  },
  onHint() {
    playClick();
    game.hint();
    showPlay();
  },
  onPass() {
    playClick();
    game.pass();
    if (game.phase === "end") {
      stopTimer();
      playEnd();
      showEnd();
      return;
    }
    showPlay();
  },
  onEnd() {
    game.phase = "end";
    stopTimer();
    playEnd();
    showEnd();
  },
  onTitle() {
    playClick();
    showTitle();
  },
};

if (shot) {
  const staged = stageShot(shot, seed);
  game = staged.game;
  if (staged.screen === "title") showTitle();
  else if (staged.screen === "end") showEnd();
  else showPlay();
} else {
  showTitle();
}
