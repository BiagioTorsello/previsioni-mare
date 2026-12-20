/* Ricerca località con suggerimenti: geocoding Open-Meteo, debounced,
   navigabile da tastiera (frecce + Invio). Se il punto risultato è a terra,
   la pagina lo dirà chiaramente dopo il caricamento (controllo in render.js). */

import { geocode } from "./api.js";
import { debounce } from "./utils.js";

const box = document.getElementById("searchInput");
const sug = document.getElementById("suggest");
let items = [], sel = -1;

function close() { sug.classList.remove("open"); sel = -1; }
function open() { if (items.length) sug.classList.add("open"); }

function render(list) {
  items = list;
  if (!list.length) { close(); return; }
  sug.innerHTML = list.map((r, i) =>
    `<div class="sg" data-i="${i}"><b>${r.name}</b><small>${(r.admin1 || r.country || "")}</small></div>`
  ).join("");
  [...sug.children].forEach(el => {
    el.addEventListener("mousedown", e => { e.preventDefault(); pick(+el.dataset.i); });
  });
  open();
}

export async function pick(i) {
  const r = items[i];
  close();
  if (!r) return;
  box.value = r.name;
  document.dispatchEvent(new CustomEvent("locchosen", { detail: r }));
}

const debounced = debounce(async () => {
  const q = box.value.trim();
  if (q.length < 3) { close(); items = []; return; }
  try { render(await geocode(q)); } catch (e) { close(); }
}, 320);

box.addEventListener("input", debounced);
box.addEventListener("keydown", e => {
  if (!sug.classList.contains("open")) return;
  if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % items.length; hi(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; hi(); }
  else if (e.key === "Enter") { e.preventDefault(); pick(sel === -1 ? 0 : sel); }
  else if (e.key === "Escape") close();
});
function hi() { [...sug.children].forEach((el, i) => el.classList.toggle("sel", i === sel)); }

document.getElementById("searchBtn").addEventListener("click", () => {
  if (items.length) pick(sel === -1 ? 0 : sel);
  else debounced();
});

document.addEventListener("click", e => {
  if (!sug.contains(e.target) && e.target !== box) close();
});
