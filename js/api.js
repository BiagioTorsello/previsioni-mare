/* ÚNICO modulo che parla con la rete: Open-Meteo Marine, Weather, Geocoding,
   Elevazione e il rilevamento della costa. Gli altri moduli consumano solo
   i dati normalizzati che escono da qui. */

import { API_BASE, COAST_RADIUS_DEG, REFRESH_MIN } from "./config.js";

/* ---------- fetch con timeout ---------- */
async function jget(url, name) {
  const ctrl = new AbortController();
  const tm = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error(name + ": HTTP " + r.status);
    return await r.json();
  } finally { clearTimeout(tm); }
}

/* ---------- geocoding: nome → coordinate ---------- */
export async function geocode(q) {
  const u = `${API_BASE.geo}?name=${encodeURIComponent(q)}&count=8&language=it&format=json`;
  const j = await jget(u, "geocoding");
  return (j.results || []).map(r => ({
    id: "geo-" + r.id,
    name: r.name,
    label: `${r.name}${r.admin1 ? " (" + r.admin1 : ""}${r.country ? ", " + r.country : ""}${r.admin1 ? ")" : ""}`,
    lat: r.latitude,
    lon: r.longitude,
    admin1: r.admin1 || "",
    country: r.country || ""
  }));
}

/* ---------- dati mare + meteo per un punto ---------- */
export async function fetchSea(loc) {
  const mQ = new URLSearchParams({
    latitude: loc.lat, longitude: loc.lon,
    timezone: "auto", forecast_days: 7,
    hourly: [
      "wave_height", "wave_direction", "wave_period",
      "wind_wave_height", "wind_wave_direction", "wind_wave_period",
      "swell_wave_height", "swell_wave_direction", "swell_wave_period",
      "sea_surface_temperature"
    ].join(","),
    daily: "wave_height_max,swell_wave_height_max"
  });
  const wQ = new URLSearchParams({
    latitude: loc.lat, longitude: loc.lon,
    timezone: "auto", forecast_days: 7,
    hourly: [
      "wind_speed_10m", "wind_gusts_10m", "wind_direction_10m",
      "temperature_2m", "apparent_temperature", "weather_code",
      "precipitation_probability"
    ].join(","),
    daily: [
      "temperature_2m_max", "temperature_2m_min", "weather_code",
      "precipitation_probability_max", "wind_speed_10m_max",
      "wind_gusts_10m_max", "sunrise", "sunset", "moon_phase"
    ].join(","),
    wind_speed_unit: "kn"
  });

  const [mj, wj] = await Promise.all([
    jget(`${API_BASE.marine}?${mQ}`, "marine"),
    jget(`${API_BASE.weather}?${wQ}`, "weather")
  ]);
  return normalize(loc, mj, wj);
}

/* ---------- normalizzazione ---------- */
function normalize(loc, mj, wj) {
  const mh = mj.hourly || {}, wh = wj.hourly || {};
  const md = mj.daily || {}, wd = wj.daily || {};
  const off = mj.utc_offset_seconds ?? wj.utc_offset_seconds ?? 0;

  const out = {
    loc, timezone: mj.timezone || wj.timezone || "auto", utcOffset: off,
    time: wh.time || mh.time || [],   // orari in fuso locale della località
    hourly: {
      wave: mh.wave_height || [],
      waveDir: mh.wave_direction || [],
      wavePer: mh.wave_period || [],
      windWaveH: mh.wind_wave_height || [],
      windWaveDir: mh.wind_wave_direction || [],
      windWavePer: mh.wind_wave_period || [],
      swell: mh.swell_wave_height || [],
      swellDir: mh.swell_wave_direction || [],
      swellPer: mh.swell_wave_period || [],
      sst: mh.sea_surface_temperature || [],
      wind: wh.wind_speed_10m || [],
      gust: wh.wind_gusts_10m || [],
      windDir: wh.wind_direction_10m || [],
      temp: wh.temperature_2m || []
    },
    daily: {
      time: (wd.time || []).slice(0, 7),
      waveMax: (md.wave_height_max || []).slice(0, 7),
      swellMax: (md.swell_wave_height_max || []).slice(0, 7),
      windMax: (wd.wind_speed_10m_max || []).slice(0, 7),
      gustMax: (wd.wind_gusts_10m_max || []).slice(0, 7),
      tMax: (wd.temperature_2m_max || []).slice(0, 7),
      tMin: (wd.temperature_2m_min || []).slice(0, 7),
      code: (wd.weather_code || []).slice(0, 7),
      rain: (wd.precipitation_probability_max || []).slice(0, 7),
      sunrise: (wd.sunrise || []).slice(0, 7),
      sunset: (wd.sunset || []).slice(0, 7),
      moon: (wd.moon_phase || []).slice(0, 7)
    }
  };

  // "adesso" nel fuso della località: gli orari dell'API sono in locale
  const nowIso = new Date(Date.now() + off * 1000).toISOString().slice(0, 13);
  const idx = nowIndex(out.time, nowIso);
  out.nowIdx = idx;
  out.cur = {
    wave:      val(out.hourly.wave, idx),
    waveDir:   val(out.hourly.waveDir, idx),
    wavePer:   val(out.hourly.wavePer, idx),
    windWaveH: val(out.hourly.windWaveH, idx),
    windWaveDir: val(out.hourly.windWaveDir, idx),
    windWavePer: val(out.hourly.windWavePer, idx),
    swell:     val(out.hourly.swell, idx),
    swellDir:  val(out.hourly.swellDir, idx),
    swellPer:  val(out.hourly.swellPer, idx),
    sst:       val(out.hourly.sst, idx),
    wind:      val(out.hourly.wind, idx),
    gust:      val(out.hourly.gust, idx),
    windDir:   val(out.hourly.windDir, idx),
    temp:      val(out.hourly.temp, idx),
    code:      val(wh.weather_code, idx)
  };

  fillGaps(out.hourly.wave);
  fillGaps(out.hourly.wavePer);
  fillGaps(out.hourly.swell);
  fillGaps(out.hourly.sst);

  return out;
}

/* indice dell'orario più vicino a "adesso" che abbia un valore non nullo */
function nowIndex(times, nowIso) {
  if (!times || !times.length) return null;
  const target = nowIso.slice(0, 13); // YYYY-MM-DDTHH
  let exact = times.findIndex(t => t.slice(0, 13) === target);
  if (exact === -1) {
    // nearest by hour distance, same day first
    let bd = Infinity, bi = -1;
    for (let i = 0; i < times.length; i++) {
      const d = Math.abs((new Date(times[i]).getTime()) - (new Date(target + ":00").getTime()));
      if (d < bd) { bd = d; bi = i; }
    }
    exact = bi;
  }
  return exact;
}

function val(arr, i) {
  if (!arr || i === null || i === undefined || i < 0 || i >= arr.length) return null;
  const v = arr[i];
  return (v === null || v === undefined) ? null : v;
}

/* riempie i buchi con la media dei due valori validi più vicini (solo per grafici) */
function fillGaps(a) {
  if (!a) return;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== null) continue;
    let l = i - 1, r = i + 1, lv = null, rv = null;
    while (l >= 0 && a[l] === null) l--;
    while (r < a.length && a[r] === null) r++;
    if (l >= 0) lv = a[l];
    if (r < a.length) rv = a[r];
    a[i] = (lv !== null && rv !== null) ? (lv + rv) / 2 : (lv ?? rv);
  }
}

/* ---------- rilevamento dell'orientamento della costa ----------
   Analizza una griglia 5×5 di elevazione attorno al punto: quote alte = terra,
   basse = mare. Stima la direzione della riva e l'attendibilità della stima. */
export async function detectCoast(lat, lon) {
  const r = COAST_RADIUS_DEG;
  const lats = [], lons = [];
  for (let j = 2; j >= -2; j--)          // riga 0 = più a nord
    for (let i = -2; i <= 2; i++) {
      lats.push((lat + j * r).toFixed(4));
      lons.push((lon + i * r).toFixed(4));
    }
  const u = `${API_BASE.elev}?latitude=${lats.join(",")}&longitude=${lons.join(",")}`;
  let e;
  try {
    const j = await jget(u, "elevation");
    e = j.elevation || [];
  } catch (err) {
    return { reliability: 0, shoreDeg: null, incidence: null };
  }
  if (e.length < 25) return { reliability: 0, shoreDeg: null, incidence: null };

  const E = (row, col) => e[row * 5 + col];

  // per ognuna delle 16 direzioni: frazione di terra in anelli di distanza 1 e 2
  const DIRS = [];
  for (let d = 0; d < 360; d += 22.5) DIRS.push(d);
  const land = DIRS.map(deg => {
    const rad = deg * Math.PI / 180;
    let s = 0, n = 0;
    for (const step of [1, 2]) {
      const rr = Math.round(Math.sin(rad) * step);   // verso nord = righe negative
      const cc = Math.round(Math.cos(rad) * step);   // verso est = colonne positive
      const row = 2 - rr, col = 2 + cc;
      if (row < 0 || row > 4 || col < 0 || col > 4) continue;
      n++;
      if (E(row, col) !== null && E(row, col) > 1) s++;
    }
    return n ? s / n : 0;
  });

  // vettore medio della terra: da dove viene, in media, la terraferma
  let vx = 0, vy = 0, tot = 0;
  DIRS.forEach((d, i) => {
    const w = land[i];
    const rad = d * Math.PI / 180;
    vx += Math.sin(rad) * w; vy += Math.cos(rad) * w; tot += w;
  });
  const reliability = Math.max(0, Math.min(1, tot / 6)); // serve terra sufficiente attorno
  if (reliability < 0.2) return { reliability, shoreDeg: null, incidence: null };

  const landFrom = (Math.atan2(vx, vy) * 180 / Math.PI + 360) % 360;
  const shoreDeg = (landFrom + 90) % 180; // direzione della riva, 0..180
  return { reliability, shoreDeg, incidence: null };
}

/* incidenza dell'onda sulla riva: 1 = frontale, 0 = parallela */
export function incidenceOf(waveDirDeg, shoreDeg) {
  if (waveDirDeg === null || waveDirDeg === undefined ||
      shoreDeg === null || shoreDeg === undefined) return null;
  const a = ((waveDirDeg - shoreDeg) % 180 + 180) % 180;
  return Math.abs(Math.cos(a * Math.PI / 180));
}

/* ---------- aggiornamento automatico a pagina aperta ---------- */
export const AUTO_REFRESH_MS = REFRESH_MIN * 60 * 1000;
