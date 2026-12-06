// Keyboard wiring: typing letters, Enter to link, Backspace to delete.
// Mouse/touch go through the buttons rendered by render.js.
export function attachKeyboard(input, handlers) {
  if (!input) return;
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handlers.onSubmit(input.value);
    }
  });
  input.addEventListener("input", () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 16);
    input.classList.remove("bad", "good");
  });
  // Keep the caret in the box during play so typing never gets lost.
  input.focus();
}

export function markInput(input, kind) {
  if (!input) return;
  input.classList.remove("bad", "good");
  // Restart the shake animation on repeated rejects.
  void input.offsetWidth;
  input.classList.add(kind);
  if (kind === "good") input.value = "";
  input.focus();
}
