// DOM rendering for the three CHAINFALL screens: title + how to play,
// the live chain board, and the end-of-round report.
import { DIFFICULTIES } from "./config.js";
import { neededPrefix } from "./state.js";
import { gradeForScore } from "./scoring.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function tilesFor(word, highlightLink) {
  const wrap = el("div", "tiles");
  [...word].forEach((letter, index) => {
    const tile = el("div", highlightLink && index >= word.length - 2 ? "tile link" : "tile", letter);
    wrap.appendChild(tile);
  });
  return wrap;
}

function header(game) {
  const bar = el("div", "topbar");
  bar.appendChild(el("div", "logo", "CHAINFALL"));
  bar.appendChild(el("div", "tagline", "The two-letter word chain — every word must start with the last TWO letters of the word before it."));
  return bar;
}

function hud(game) {
  const wrap = el("div", "hud");
  const cells = [
    ["Score", String(game.score), "amber"],
    ["Time", `${Math.ceil(game.timeLeft)}s`, ""],
    ["Combo", `x${Math.max(1, game.combo)}${game.frenzy ? " FRENZY" : ""}`, game.frenzy ? "amber" : ""],
    ["Chain", `${game.wordsPlayed} words`, ""],
    ["Hints / Pass", `${game.hintsLeft} / ${game.passesLeft}`, ""],
  ];
  for (const [label, value, cls] of cells) {
    const cell = el("div", "cell");
    cell.appendChild(el("div", "label", label));
    cell.appendChild(el("div", `value ${cls}`.trim(), value));
    wrap.appendChild(cell);
  }
  return wrap;
}

function timeBar(game) {
  const bar = el("div", "timebar");
  const fill = el("div", "fill");
  const pct = Math.max(0, Math.min(100, (game.timeLeft / game.difficulty.seconds) * 100));
  fill.style.width = `${pct}%`;
  bar.appendChild(fill);
  return bar;
}

function chainList(game) {
  const list = el("ul", "chainlist");
  game.chain.slice(-9).forEach((entry, i, arr) => {
    const item = el("li");
    const number = game.chain.length - arr.length + i + 1;
    item.appendChild(el("span", "num", String(number)));
    const wordSpan = el("span");
    const link = neededPrefix(entry.word);
    const head = entry.word.slice(0, -2);
    wordSpan.append(document.createTextNode(head));
    const linkSpan = el("span", "linkpair", link);
    wordSpan.appendChild(linkSpan);
    item.appendChild(wordSpan);
    if (entry.passed) item.appendChild(el("span", "pts", "PASS"));
    else if (entry.points > 0) item.appendChild(el("span", "pts", `+${entry.points}`));
    list.appendChild(item);
  });
  return list;
}

export function renderTitle(root, game, handlers) {
  root.replaceChildren();
  root.appendChild(header(game));
  const board = el("div", "board");
  const left = el("section", "panel");
  left.appendChild(el("h2", "", "How to play — the twist"));
  const rules = el("ul", "rules");
  [
    "CHAINFALL is a word chain with a harder link: your next word must start with the last TWO letters of the current word — not just the last letter.",
    "Type a word and press Enter (or tap LINK IT). Words need 3+ letters, must be in the dictionary, and cannot repeat.",
    "Correct words score by length, rare letters (J Q X Z) and combo. Answer fast to grow the combo up to x5. Every 5th word triggers FRENZY: double points for 10 seconds.",
    "Wrong words cost 3 seconds and reset the combo. Correct words add 2 seconds. HINT reveals a valid word (3 per game). PASS swaps in a fresh word for 10 seconds (3 per game).",
    "Controls: keyboard A–Z to type, Enter to link, Backspace to delete. Mouse: click the buttons. Beat the clock and grow the longest chain you can!",
  ].forEach((line) => rules.appendChild(el("li", "", line)));
  left.appendChild(rules);
  const example = el("div", "example");
  example.innerHTML = "Example chain: APP<b>LE</b> → <b>LE</b>AF → <b>AF</b>TER → <b>ER</b>ROR → <b>OR</b>ANGE → <b>GE</b>NIUS";
  left.appendChild(example);
  left.appendChild(el("h2", "", "Pick your clock"));
  const diffs = el("div", "difficulties");
  for (const diff of Object.values(DIFFICULTIES)) {
    const btn = el("button", `diff ghost${game.difficulty.key === diff.key ? " sel" : ""}`, `${diff.name} — ${diff.blurb}`);
    btn.addEventListener("click", () => handlers.onDifficulty(diff.key));
    diffs.appendChild(btn);
  }
  left.appendChild(diffs);
  const startBtn = el("button", "", "▶ START CHAINFALL");
  startBtn.addEventListener("click", handlers.onStart);
  left.appendChild(startBtn);
  const right = el("section", "panel");
  right.appendChild(el("h2", "", "Scoring at a glance"));
  const scoring = el("ul", "rules");
  [
    "Base: 10 points per letter.",
    "Rare letters J, Q, X, Z: +15 each.",
    "Long words (7+ letters): +50 bonus.",
    "Combo: consecutive fast answers multiply up to x5.",
    "Milestone every 5 words: +100 and FRENZY x2 for 10s.",
    "Grades at the end: S ≥ 2500, A ≥ 1700, B ≥ 1100, C ≥ 600.",
  ].forEach((line) => scoring.appendChild(el("li", "", line)));
  right.appendChild(scoring);
  right.appendChild(el("h2", "", "Starter word preview"));
  right.appendChild(tilesFor("APPLE", true));
  right.appendChild(el("p", "need", "The amber tiles are the link: your first word must start with LE."));
  board.append(left, right);
  root.appendChild(board);
  root.appendChild(el("p", "footer", "CHAINFALL runs fully offline in your browser. No account, no network — just you, the clock and the chain."));
}

export function renderPlay(root, game, handlers) {
  root.replaceChildren();
  root.appendChild(header(game));
  root.appendChild(hud(game));
  root.appendChild(timeBar(game));
  const board = el("div", "board");
  const left = el("section", "panel");
  left.appendChild(el("h2", "", "Current word — the amber tiles are your link"));
  left.appendChild(tilesFor(game.currentWord, true));
  const need = el("p", "need");
  need.append(document.createTextNode("Your next word must start with "));
  need.appendChild(el("b", "", neededPrefix(game.currentWord)));
  need.append(document.createTextNode(`  (3+ letters, no repeats)`));
  left.appendChild(need);
  const row = el("div", "entryrow");
  const input = el("input");
  input.id = "word";
  input.type = "text";
  input.autocomplete = "off";
  input.autocapitalize = "characters";
  input.placeholder = `${neededPrefix(game.currentWord)}…`;
  input.setAttribute("aria-label", "Type your next word");
  const linkBtn = el("button", "", "LINK IT ⏎");
  linkBtn.addEventListener("click", () => handlers.onSubmit(input.value));
  row.append(input, linkBtn);
  left.appendChild(row);
  const actions = el("div", "entryrow");
  const hintBtn = el("button", "ghost", `💡 HINT (${game.hintsLeft})`);
  hintBtn.disabled = game.hintsLeft <= 0;
  hintBtn.addEventListener("click", handlers.onHint);
  const passBtn = el("button", "ghost", `↷ PASS −10s (${game.passesLeft})`);
  passBtn.disabled = game.passesLeft <= 0;
  passBtn.addEventListener("click", handlers.onPass);
  const quitBtn = el("button", "ghost", "END ROUND");
  quitBtn.addEventListener("click", handlers.onEnd);
  actions.append(hintBtn, passBtn, quitBtn);
  left.appendChild(actions);
  const feedback = el("p", `feedback ${game.feedback.kind}`, game.feedback.text);
  feedback.id = "feedback";
  left.appendChild(feedback);
  const right = el("section", "panel");
  right.appendChild(el("h2", "", "Your chain so far"));
  right.appendChild(chainList(game));
  board.append(left, right);
  root.appendChild(board);
  root.appendChild(el("p", "footer", "Enter = link word · Backspace = delete · Fast answers grow the combo · Every 5th word = FRENZY x2"));
  return input;
}

export function renderEnd(root, game, handlers) {
  root.replaceChildren();
  root.appendChild(header(game));
  const panel = el("section", "panel center");
  panel.appendChild(el("h2", "", "Time! — round over"));
  panel.appendChild(el("div", "bigscore", String(game.score)));
  panel.appendChild(el("div", "grade", `GRADE ${gradeForScore(game.score)}`));
  const stats = el("div", "stats");
  const cells = [
    ["Words linked", String(game.wordsPlayed)],
    ["Longest word", game.longest || "—"],
    ["Best combo", `x${Math.max(1, game.bestCombo)}`],
    ["Clock", game.difficulty.name],
  ];
  for (const [label, value] of cells) {
    const cell = el("div", "cell");
    cell.appendChild(el("div", "value", value));
    cell.appendChild(el("div", "label", label));
    stats.appendChild(cell);
  }
  panel.appendChild(stats);
  panel.appendChild(el("h2", "", "Your full chain"));
  panel.appendChild(chainList(game));
  const again = el("button", "", "↻ PLAY AGAIN");
  again.addEventListener("click", handlers.onStart);
  const title = el("button", "ghost", "BACK TO TITLE");
  title.addEventListener("click", handlers.onTitle);
  const row = el("div", "entryrow");
  row.style.justifyContent = "center";
  row.append(again, title);
  panel.appendChild(row);
  root.appendChild(panel);
  root.appendChild(el("p", "footer", "Tip: short links like ER, OR, LE and ST open the most words. Save HINT for dead ends like RM or US."));
}
