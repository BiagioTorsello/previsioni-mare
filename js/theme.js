/* Tema chiaro o scuro. Chiaro di default (o come impostato dal sistema alla prima visita);
   la scelta dell'utente resta memorizzata nel browser. */

import { store } from "./utils.js";

const KEY = "ma_theme";
const root = document.documentElement;

function apply(t) {
  root.dataset.theme = t;
  const btn = document.getElementById("btnTheme");
  if (btn) btn.textContent = t === "dark" ? "☀️" : "🌙";
}

export function initTheme() {
  const saved = store.get(KEY, null);
  const prefersDark = typeof matchMedia === "function" &&
                      matchMedia("(prefers-color-scheme: dark)").matches;
  apply(saved || (prefersDark ? "dark" : "light"));

  document.getElementById("btnTheme").addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    store.set(KEY, next);
    // la scena animata deve ridisegnarsi coi colori nuovi
    document.dispatchEvent(new CustomEvent("themechange"));
  });
}

export function currentTheme() {
  return root.dataset.theme || "light";
}
