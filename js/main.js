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
import { readShareState, syncShareUrl, formatSpeed, formatTemp } from "./units.js";
import { renderMarineSceneSVG, renderRoseSVG } from "./scene-pro.js";
import {
  updateOpenGraph,
  renderUnitSwitch,
  renderBestWindowBadge,
  renderSpotMap,
} from "./ui-pro.js";

const $ = id => document.getElementById(id);

const QUICK_SPOTS = [
  { id: "leuca", name: "Santa Maria di Leuca", label: "Santa Maria di Leuca", lat: 39.795, lon: 18.363 },
  { id: "otranto", name: "Otranto", label: "Otranto", lat: 40.147, lon: 18.491 },
  { id: "gallipoli", name: "Gallipoli", label: "Gallipoli", lat: 40.055, lon: 17.997 },
  { id: "palermo", name: "Palermo", label: "Palermo", lat: 38.116, lon: 13.361 },
  { id: "trieste", name: "Trieste", label: "Trieste", lat: 45.649, lon: 13.776 },
];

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

function currentPane() {
  return document.querySelector(".tab.active")?.dataset.pane || "today";
}

function showPane(pane) {
  const valid = ["today", "week", "detail", "map"].includes(pane) ? pane : "today";
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.pane === valid));
  document.querySelectorAll(".pane").forEach(p => p.classList.toggle("show", p.id === `pane-${valid}`));
  const loc = currentLoc() || state.loc;
  if (loc) {
    syncShareUrl({
      loc: loc.id,
      name: loc.label || loc.name,
      lat: loc.lat,
      lon: loc.lon,
      tab: valid,
      h: state.hour ?? undefined,
    });
  }
}

function buildHourlyRows(D) {
  const times = D.hourly?.time || [];
  const wave = D.hourly?.wave || [];
  const period = D.hourly?.period || [];
  const gust = D.hourly?.gust || [];
  return times.slice(0, 48).map((t, i) => ({
    time: String(t).slice(5, 16).replace("T", " "),
    waveM: Number(wave[i] ?? D.cur?.wave ?? 1),
    periodS: Number(period[i] ?? D.cur?.period ?? 6),
    gustKn: Number(gust[i] ?? D.cur?.gust ?? 14),
  }));
}

function renderProExtras(D, hourIdx = null) {
  const cur = D?.cur || {};
  const idx = hourIdx ?? 0;
  const waveM = Number(D?.hourly?.wave?.[idx] ?? cur.wave ?? 1.1);
  const gustKn = Number(D?.hourly?.gust?.[idx] ?? cur.gust ?? 14);
  const swellDeg = Number(cur.swellDir ?? cur.waveDir ?? 115);
  const windDeg = Number(cur.windDir ?? 90);
  const swellPeriod = Number(cur.swellPeriod ?? cur.period ?? 7.5);
  const windKn = Number(cur.wind ?? 12);
  const hour = state.hour ?? new Date().getHours();
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

  const scenePro = $("scenePro");
  if (scenePro) {
    scenePro.innerHTML = renderMarineSceneSVG({
      hour,
      waveM,
      gustKn,
      reducedMotion,
    });
  }

  const rosePro = $("rosePro");
  if (rosePro) {
    rosePro.innerHTML = renderRoseSVG({ swellDeg, windDeg, swellPeriod, windKn });
  }

  const bestWin = $("bestWindowPro");
  if (bestWin) {
    renderBestWindowBadge(bestWin, buildHourlyRows(D));
  }

  const loc = currentLoc() || state.loc;
  if (loc) {
    updateOpenGraph({
      title: `Il Mare Adesso · ${loc.label || loc.name}`,
      description: `Onda ${waveM.toFixed(1)} m · Vento ${formatSpeed(windKn)} · Temp ${formatTemp(Number(cur.air ?? NaN))}`,
    });
  }
}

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

    renderToday(D, state.hour);
    renderWeek(D);
    renderDetails(D);
    renderProExtras(D, state.hour);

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
    renderProExtras(state.data, state.hour);
    const loc = currentLoc() || state.loc;
    if (loc) {
      syncShareUrl({
        loc: loc.id,
        name: loc.label || loc.name,
        lat: loc.lat,
        lon: loc.lon,
        tab: currentPane(),
        h: state.hour,
      });
    }
  });
  sl.addEventListener("change", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.hour = null;
      if (state.data) {
        renderToday(state.data, null);
        renderProExtras(state.data, null);
      }
    }, 8000);
  });
}

/* ---------- link condivisibile ---------- */
function initShare() {
  $("btnShare").addEventListener("click", () => {
    const loc = currentLoc();
    if (!loc) return;
    const url = syncShareUrl({
      loc: loc.id,
      name: loc.label || loc.name,
      lat: loc.lat,
      lon: loc.lon,
      tab: currentPane(),
      h: state.hour ?? undefined,
    });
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

  const unitSlot = $("unitSwitchSlot");
  if (unitSlot) {
    renderUnitSwitch(unitSlot, () => {
      if (state.data) {
        renderToday(state.data, state.hour);
        renderProExtras(state.data, state.hour);
      }
    });
  }

  const mapSlot = $("spotMapPro");
  if (mapSlot) {
    renderSpotMap(mapSlot, QUICK_SPOTS, (spot) => {
      showPane("today");
      document.dispatchEvent(new CustomEvent("locchosen", { detail: spot }));
    });
  }

  const shareState = readShareState();
  if (shareState.h !== null) {
    state.hour = shareState.h;
    if ($("hourSlider")) $("hourSlider").value = String(shareState.h);
  }
  const tabMap = { oggi: "today", settimana: "week", dettagli: "detail", mappa: "map" };
  const initialPane = tabMap[shareState.tab] || "today";
  showPane(initialPane);

  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => showPane(btn.dataset.pane));
  });

  document.addEventListener("locchosen", e => {
    state.hour = null;
    loadLocation(e.detail);
  });
  document.addEventListener("coastready", e => {
    if (e.detail && e.detail.seq !== loadSeq) return;
    if (state.data) $("coastSay").textContent = coastPhrase();
  });
  document.addEventListener("themechange", () => {
    Scene.setTheme();
    if (state.data) renderProExtras(state.data, state.hour);
  });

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