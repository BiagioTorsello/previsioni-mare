/* Località salvate nel browser (localStorage), chiavi stabili per id.
   Include l'invito "salva anche tu questa località" per chi apre un link condiviso. */

import { store, slugify } from "./utils.js";

const KEY = "ma_favorites";
let favs = store.get(KEY, []);
let listeners = [];

function emit() { listeners.forEach(f => f()); }

export function initFavorites() {
  document.getElementById("favbar").addEventListener("click", e => {
    const chip = e.target.closest(".chipf");
    if (!chip) return;
    if (chip.classList.contains("add")) {
      const cur = currentLoc();
      const id = cur && (cur.id || slugify(cur.label || cur.name));
      if (cur && id && !isFav(id)) { add({ ...cur, id }); renderFavorites(); }
      return;
    }
    if (e.target.classList.contains("x")) {
      remove(chip.dataset.id);
      renderFavorites();
      return;
    }
    const f = get(chip.dataset.id);
    if (f) document.dispatchEvent(new CustomEvent("locchosen", { detail: f }));
  });
}

export function onFavorites(fn) { listeners.push(fn); }

export function getFavs() { return [...favs]; }
export function get(id) { return favs.find(f => f.id === id); }
export function isFav(id) { return !!get(id); }
export function currentLoc() { return window.__currentLoc || null; }
export function setCurrentLoc(loc) { window.__currentLoc = loc; }

export function add(loc) {
  if (!loc) return;
  const id = loc.id || slugify(loc.label || loc.name);
  if (!isFav(id)) {
    favs.push({
      id,
      name: loc.name,
      label: loc.label,
      lat: loc.lat,
      lon: loc.lon
    });
    store.set(KEY, favs);
    emit();
  }
}

export function remove(id) {
  favs = favs.filter(f => f.id !== id);
  store.set(KEY, favs);
  emit();
}

/* invito per il nuovo arrivato da link condiviso */
export function inviteIfShared(loc) {
  const slot = document.getElementById("inviteSlot");
  if (!slot) return;
  const id = loc && (loc.id || slugify(loc.label || loc.name));
  if (!loc || !id || isFav(id) || !isFreshFromUrl(loc)) { slot.innerHTML = ""; return; }
  slot.innerHTML =
    `<button class="chipf invite" data-invite="1">⭐ questa località ti è stata condivisa: salvala tra le tue</button>`;
  slot.querySelector("button").addEventListener("click", () => {
    add({ ...loc, id }); renderFavorites(); slot.innerHTML = "";
  });
}

function isFreshFromUrl() {
  return new URLSearchParams(location.search).has("loc");
}

/* disegna la barra dei preferiti: corrente + salvate + pulsante aggiungi */
export function renderFavorites() {
  const bar = document.getElementById("favbar");
  const cur = currentLoc();
  let html = "";
  const seen = new Set();
  if (cur) {
    const curId = cur.id || slugify(cur.label || cur.name);
    seen.add(curId);
    html += `<button class="chipf active" data-id="${curId}">${cur.label}</button>`;
  }
  for (const f of favs) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    html += `<button class="chipf" data-id="${f.id}">${f.label}<span class="x" data-id="${f.id}" title="Togli">✕</span></button>`;
  }
  html += `<button class="chipf add">＋ salva località</button>`;
  bar.innerHTML = html;
}