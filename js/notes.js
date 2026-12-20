/* Nota personale legata alla località: resta nel browser (localStorage),
   si mostra sotto la scena e nel confronto tra località. */

import { store, esc, slugify } from "./utils.js";

const KEY = "ma_notes";
let notes = store.get(KEY, {});

export function getNote(id) { return (notes[id] || "").trim(); }
export function setNote(id, text) {
  notes[id] = text;
  store.set(KEY, notes);
}

export function initNotes() {
  const box = document.getElementById("noteBox");
  const btn = document.getElementById("noteSave");
  const msg = document.getElementById("noteSaved");

  document.addEventListener("locloaded", e => {
    const { loc } = e.detail;
    box.value = getNote(loc.id);
    msg.textContent = "";
    refreshShowcase(loc);
  });

  btn.addEventListener("click", () => {
    const loc = window.__currentLoc;
    if (!loc) return;
    setNote(loc.id, box.value);
    msg.textContent = "salvata ✓";
    refreshShowcase(loc);
    setTimeout(() => { msg.textContent = ""; }, 2500);
  });
}

/* schedina sotto la scena: visibile solo se la nota non è vuota */
function refreshShowcase(loc) {
  const wrap = document.getElementById("usernoteShow");
  const txt = document.getElementById("usernoteTxt");
  if (!wrap || !txt) return;
  const v = getNote(loc.id);
  if (v) {
    txt.innerHTML = `<b>La tua nota:</b> ${esc(v)}`;
    wrap.style.display = "block";
  } else {
    wrap.style.display = "none";
  }
}
