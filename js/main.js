/* Cablaggio generale: avvio, scelta della località, aggiornamento dati,
   slider della giornata, confronto, link condivisibile, refresh automatico. */

import { DEFAULT_LOC } from "./config.js";
import { state } from "./state.js";
import { store } from "./utils.js";
import { initTheme } from "./theme.js";
import { fetchSea, AUTO_REFRESH_MS as ARM } from "./api.js";
import { initGeocode } from "./geocode-bootstrap.js";
import { initFavorites, setCurrentLoc, currentLoc, getFavs, renderFavorites, inviteIfShared } from "./favorites.js";
import { getNote } from "./notes.js";
import { analyseCoast } from "./coast.js";
import { fetchPhotos } from "./photos.js";
import {
  renderToday, renderWeek, renderDetails, renderCompare, showPhotos,
  bindQButtons, bindTabs, cacheCoastPhrase, Scene
} from "./render.js";

const $ = id => document.getElementById(id);

/* ---------- località corrente: URL, memoria, default ---------- */
function locFromUrl() {
  const p = new URLSearchParams(location.search).get("loc");
  if (!p) return null;
  const saved = store.get("ma_last", null);
  const inFavs = getFavs().find(f => f.id === p);
  if (inFavs) return inFavs;
  // il link porta un id non noto: serve almeno lat/lon, passati solo da memoria recente
  if (saved && saved.id === p) return saved;
  return null;
}

function resolveInitialLoc() {
  const fromUrl = locFromUrl();
  if (fromUrl) return fromUrl;
  const last = store.get("ma_last", null);
  if (last) return last;
  return { ...DEFAULT_LOC };
}

function rememberLoc(loc) { store.set("ma_last", loc); }

/* ---------- caricamento di una località ---------- */
let loadSeq = 0;

async function loadLocation(loc, { fromUrl = false } = {}) {
  if (!loc) return;
  const seq = ++loadSeq;
  setCurrentLoc(loc);
  rememberLoc(loc);
  state.loc = loc;

  $("placeLine").textContent = "caricamento…";
  $("bigNum").textContent = "—";
  document.querySelectorAll(".bar i").forEach(i => i.style.width = "0");
  document.querySelectorAll(".bar b").forEach(b => b.style.left = "0");
  cacheCoastPhrase("analisi della costa in corso…");

  renderFavorites();
  if (fromUrl) inviteIfShared(loc);

  try {
    const D = await fetchSea(loc);
    if (seq !== loadSeq) return; // arrivata una località più recente: scarta
    state.data = D;

    // avviso se il punto sembra a terra (mare nullo ovunque)
    const allNull = (D.rawHourly?.wave ?? D.hourly.wave ?? []).every(v => v === null || v === undefined);
    if (allNull) {
      $("heroNote").textContent =
        "Il modello non riporta valori di mare in questo punto: sembra a terra o troppo interno. Prova una località vicina alla costa.";
    }

    renderToday(D, null);
    renderWeek(D);
    renderDetails(D);

    // costa: analisi asincrona, poi aggiorna solo la frase
    analyseCoast(loc, D.cur.waveDir).then(c => {
      state.coast = c;
      cacheCoastPhrase(c.phrase);
      document.dispatchEvent(new CustomEvent("coastready"));
    }).catch(() => { cacheCoastPhrase(""); });

    // foto: asincrone, la fascia appare solo se ci sono
    fetchPhotos(loc).then(showPhotos).catch(() => showPhotos([]));

    document.dispatchEvent(new CustomEvent("locloaded", { detail: { loc } }));

    // scarica in silenzio i dati delle altre località salvate per il confronto
    state.comparing[loc.id] = D;
    window.__cmpData = state.comparing;
    for (const f of getFavs()) {
      if (f.id === loc.id || state.comparing[f.id]) continue;
      fetchSea(f).then(d => {
        state.comparing[f.id] = d;
        window.__cmpData = state.comparing;
        buildCompare();
      }).catch(() => {});
    }
    buildCompare();
  } catch (e) {
    $("heroNote").textContent =
      "Non riesco a parlare con il servizio dati (Open-Meteo): riprovo tra un minuto. Controlla la connessione se continua.";
  }
}

/* ---------- confronto ---------- */
function buildCompare() {
  const cands = [];
  const cur = currentLoc();
  if (cur) cands.push(cur);
  for (const f of getFavs()) if (!cands.some(c => c.id === f.id)) cands.push(f);
  if (cands.length < 1) { $("cmpGrid").innerHTML = ""; return; }
  renderCompare(cands, getNote);
}

/* ---------- slider della giornata ---------- */
function initSlider() {
  const sl = $("hourSlider");
  let timer;
  sl.addEventListener("input", () => {
    if (!state.data) return;
    state.hour = +sl.value;
    renderToday(state.data, state.hour);
  });
  sl.addEventListener("change", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.hour = null;
      if (state.data) renderToday(state.data, null);
    }, 8000);
  });
}

/* ---------- link condivisibile ---------- */
function initShare() {
  $("btnShare").addEventListener("click", () => {
    const loc = currentLoc();
    if (!loc) return;
    const url = location.origin + location.pathname + "?loc=" + encodeURIComponent(loc.id);
    if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
    const t = $("toast");
    t.classList.add("on");
    setTimeout(() => t.classList.remove("on"), 2200);
  });
}

/* ---------- mini-barra appiccicosa ---------- */
function initSticky() {
  const bar = $("sticky"), hero = document.querySelector(".hero");
  if (!hero) return;
  new IntersectionObserver(es => {
    es.forEach(e => bar.classList.toggle("on", !e.isIntersecting && e.boundingClientRect.top < 0));
  }, { threshold: 0 }).observe(hero);
}

/* ---------- avvio ---------- */
async function start() {
  initTheme();
  bindTabs();
  bindQButtons();
  initShare();
  initSticky();
  initSlider();
  initFavorites();
  await initGeocode();
  await initNotesBridge();
  renderFavorites();

  document.addEventListener("locchosen", e => {
    state.hour = null;
    loadLocation(e.detail);
  });
  document.addEventListener("coastready", () => {
    if (state.data) $("coastSay").textContent = coastPhrase();
  });
  document.addEventListener("themechange", () => Scene.setTheme());

  const loc = resolveInitialLoc();
  await loadLocation(loc, { fromUrl: new URLSearchParams(location.search).has("loc") });

  setInterval(() => {
    if (state.loc && state.hour === null) loadLocation(state.loc);
  }, ARM);
}

/* la nota vive in notes.js; qui solo il bridge di inizializzazione */
async function initNotesBridge() {
  const m = await import("./notes.js");
  m.initNotes();
}
function coastPhrase() {
  const say = $("coastSay");
  return say ? say.textContent : "";
}

start();