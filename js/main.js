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
  const sp = new URLSearchParams(location.search);
  const p = sp.get("loc");
  if (!p) return null;
  const saved = store.get("ma_last", null);
  const inFavs = getFavs().find(f => f.id === p);
  if (inFavs) return inFavs;
  if (saved && saved.id === p) return saved;
  const lat = Number(sp.get("lat")), lon = Number(sp.get("lon"));
  if (!Number.isNaN(lat) && !Number.isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
    const name = (sp.get("name") || p).slice(0, 80);
    return { id: p, name, label: name, lat, lon };
  }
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
  cacheCoastPhrase("analisi costiera in corso…");

  renderFavorites();
  if (fromUrl) inviteIfShared(loc);

  try {
    const D = await fetchSea(loc);
    if (seq !== loadSeq) return;
    state.data = D;

    const allNull = (D.rawHourly?.wave ?? D.hourly.wave ?? []).every(v => v === null || v === undefined);
    if (allNull) {
      $("heroNote").textContent =
        "Nessun valore marino disponibile per questo punto (possibile area interna o non coperta).";
    }

    renderToday(D, null);
    renderWeek(D);
    renderDetails(D);

    analyseCoast(loc, D.cur.waveDir).then(c => {
      if (seq !== loadSeq) return;
      state.coast = c;
      cacheCoastPhrase(c.phrase);
      document.dispatchEvent(new CustomEvent("coastready", { detail: { seq } }));
    }).catch(() => {
      if (seq !== loadSeq) return;
      cacheCoastPhrase("");
    });

    fetchPhotos(loc).then(ps => {
      if (seq !== loadSeq) return;
      showPhotos(ps);
    }).catch(() => {
      if (seq !== loadSeq) return;
      showPhotos([]);
    });

    document.dispatchEvent(new CustomEvent("locloaded", { detail: { loc } }));

    state.comparing[loc.id] = D;
    window.__cmpData = state.comparing;
    for (const f of getFavs()) {
      if (f.id === loc.id || state.comparing[f.id]) continue;
      fetchSea(f).then(d => {
        state.comparing[f.id] = d;
        window.__cmpData = state.comparing;
        buildCompare();
      }).catch(() => {
        state.comparing[f.id] = { __error: true };
        window.__cmpData = state.comparing;
        buildCompare();
      });
    }
    buildCompare();
  } catch (e) {
    if (seq !== loadSeq) return;
    $("heroNote").textContent =
      "Errore nel recupero dati Open-Meteo. Riprovo al prossimo ciclo.";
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
    const params = new URLSearchParams({
      loc: loc.id,
      name: loc.label || loc.name,
      lat: String(loc.lat),
      lon: String(loc.lon)
    });
    const url = location.origin + location.pathname + "?" + params.toString();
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
  document.addEventListener("coastready", e => {
    if (e.detail && e.detail.seq !== loadSeq) return;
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