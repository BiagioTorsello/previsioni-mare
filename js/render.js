/* ÚNICO modulo che tocca la pagina: numeri, riquadri, scena animata,
   grafico della settimana, confronto tra località, barra appiccicosa. */

import { SCALE } from "./config.js";
import {
  nf, compass, seaWord, windWord, windEffect, gustEffect, sstEffect,
  airEffect, periodEffect, wx, moon, esc, safeUrl, clamp
} from "./utils.js";

const $ = id => document.getElementById(id);
const it = (v, d) => nf(v, d);

/* ================= SCENA ANIMATA ================= */
const Scene = (function () {
  const svg = $("scene");
  const W = 600, H = 170, HOR = 100;
  let SP = { wave: 1, period: 6, gust: 10, hour: null, rise: 7, set: 19, moonPhase: 0.5 }, t = 0;
  let rafId = null;

  const prefersReduced = () =>
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function dayPhase() {
    const h = SP.hour !== null ? SP.hour : new Date().getHours() + new Date().getMinutes() / 60;
    if (h < SP.rise - 1.2 || h > SP.set + 0.8) return "night";
    if (h < SP.rise + 1.4) return "dawn";
    if (h < SP.set - 1.6) return "day";
    return "dusk";
  }

  function skyColors() {
    const p = dayPhase(), dk = document.documentElement.dataset.theme === "dark";
    const map = {
      night: { a: "#0a1a2c", b: "#050b12", sea1: "#10394d", sea2: "#082435", astro: "moon" },
      dawn:  { a: "#f0a86e", b: "#ffe6c4", sea1: "#7f9db1", sea2: "#3f6d84", astro: "sunlow" },
      day:   dk ? { a: "#123647", b: "#0b1c28", sea1: "#1c5d78", sea2: "#0e3a4d", astro: "moon" }
                : { a: "#9fd8ee", b: "#dff2fa", sea1: "#3fa9cc", sea2: "#127a9e", astro: "sun" },
      dusk:  { a: "#e88a5a", b: "#f7c98b", sea1: "#8a7a96", sea2: "#4a4a6e", astro: "sunlow" }
    };
    return map[p] || map.day;
  }

  const amp = () => 3 + clamp(SP.wave, 0, 4) / 4 * 23;
  const speed = () => Math.max(0.25, 2.2 - clamp(SP.period, 3, 12) / 12 * 1.8);
  const wf = () => clamp(SP.gust / 50, 0, 1);

  function wavePath(base, f, a, ph) {
    let d = `M0 ${H} L0 ${base}`;
    for (let x = 0; x <= W; x += 10) {
      const y = base + Math.sin(x * f + t * speed() * 2 + ph) * a * Math.min(1, wf() + 0.35);
      d += ` L${x} ${y.toFixed(1)}`;
    }
    return d + ` L${W} ${H} Z`;
  }

  function stars(seed) {
    let s = "";
    const rnd = n => { const x = Math.sin(seed + n * 99.7) * 10000; return x - Math.floor(x); };
    for (let i = 0; i < 26; i++) {
      s += `<circle cx="${(rnd(i) * W).toFixed(0)}" cy="${(rnd(i + 50) * 70).toFixed(0)}"
            r="${(rnd(i + 99) * 1.1 + 0.4).toFixed(1)}" fill="#fff"
            opacity="${(0.25 + rnd(i + 7) * 0.5).toFixed(2)}"/>`;
    }
    return s;
  }

  /* Luna SVG calcolata dalla fase 0..1 (emisfero nord) */
  function moonSvg(cx, cy, r, phase, skyColor) {
    const p = ((Number(phase ?? 0.5) % 1) + 1) % 1;
    const isWaxing = p < 0.5;
    const illum = (1 - Math.cos(2 * Math.PI * p)) / 2;
    const rx = Math.max(0.01, Math.abs(2 * illum - 1) * r);
    const sweepOuter = isWaxing ? 1 : 0;
    const sweepInner = illum >= 0.5 ? (isWaxing ? 1 : 0) : (isWaxing ? 0 : 1);

    let g = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#1a2c3d" opacity=".45"/>`;
    if (illum > 0.02) {
      const d = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweepOuter} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweepInner} ${cx} ${cy - r} Z`;
      g += `<path d="${d}" fill="#eef4f8" opacity=".95"/>`;
    }
    g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${skyColor}" stroke-opacity=".18" stroke-width="1"/>`;
    return g;
  }

  function shimmerSvg(cx, waveVal, gustVal, isNight) {
    const p = ((Number(SP.moonPhase ?? 0.5) % 1) + 1) % 1;
    const illum = (1 - Math.cos(2 * Math.PI * p)) / 2;
    const phaseFactor = isNight ? (0.35 + illum * 0.65) : 1;
    const spread = clamp(18 + waveVal * 16 + gustVal * 0.55, 18, 76);
    const op = clamp((isNight ? 0.22 : 0.16) * phaseFactor, 0.05, 0.34);
    const topHalf = 10 + waveVal * 4;
    return `<polygon points="${(cx - topHalf).toFixed(1)},${HOR + 14} ${(cx + topHalf).toFixed(1)},${HOR + 14} ${(cx + spread).toFixed(1)},${H} ${(cx - spread).toFixed(1)},${H}" fill="url(#shimmerGrad)" opacity="${op.toFixed(2)}"/>`;
  }

  function draw() {
    if (!svg) return;
    const c = skyColors(), A = amp(), dp = dayPhase();
    const isNight = c.astro === "moon";
    const foamOp = Math.min(0.9, (SP.wave / 4) * 0.9 + 0.1) * wf();
    const haloColor = isNight ? "#dceeff" : dp === "day" ? "#ffe39a" : "#ffb877";
    const shimmerTop = isNight ? "#d8efff" : "#fff1c2";

    let s = `<defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${c.a}"/><stop offset="100%" stop-color="${c.b}"/>
      </linearGradient>
      <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${c.sea1}"/><stop offset="100%" stop-color="${c.sea2}"/>
      </linearGradient>
      <radialGradient id="astroHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${haloColor}" stop-opacity="0.38"/>
        <stop offset="65%" stop-color="${haloColor}" stop-opacity="0.1"/>
        <stop offset="100%" stop-color="${haloColor}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="shimmerGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${shimmerTop}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="${shimmerTop}" stop-opacity="0"/>
      </linearGradient>
    </defs><rect width="${W}" height="${HOR + 20}" fill="url(#sky)"/>`;

    if (isNight) s += stars(7);
    if (c.astro === "sun") {
      s += `<circle cx="500" cy="34" r="52" fill="url(#astroHalo)"/>`;
      s += `<circle cx="500" cy="34" r="14" fill="#f2b83c" opacity=".95"/>`;
    }
    if (c.astro === "sunlow") {
      const dy = dp === "dawn" ? HOR - 16 : HOR - 4;
      s += `<circle cx="430" cy="${dy}" r="58" fill="url(#astroHalo)"/>`;
      s += `<circle cx="430" cy="${dy}" r="17" fill="#ff9d54" opacity=".95"/>
            <ellipse cx="430" cy="${HOR}" rx="90" ry="12" fill="#ffb877" opacity=".35"/>`;
    }
    if (isNight) {
      s += `<circle cx="500" cy="34" r="50" fill="url(#astroHalo)"/>`;
      s += moonSvg(500, 34, 14, SP.moonPhase, c.a);
    }

    s += `<path d="${wavePath(HOR - 8, 0.013, A * 0.55, 0)}" fill="url(#sea)" opacity=".5"/>`;
    const astroX = c.astro === "sunlow" ? 430 : 500;
    s += shimmerSvg(astroX, Number(SP.wave) || 0, Number(SP.gust) || 0, isNight);
    s += `<path d="${wavePath(HOR + 16, 0.017, A * 0.8, 2.1)}" fill="url(#sea)" opacity=".75"/>`;
    s += `<path d="${wavePath(HOR + 42, 0.023, A, 4.2)}" fill="url(#sea)"/>`;
    s += `<path d="${wavePath(HOR + 42, 0.023, A, 4.2)}" fill="none" stroke="#bce3f5" stroke-width="1" opacity="0.22"/>`;

    if (foamOp > 0.05) {
      s += `<path d="${wavePath(HOR + 44, 0.023, A * 0.96, 4.2)}" fill="none" stroke="#ffffff"
            stroke-width="${(1 + SP.wave).toFixed(1)}" opacity="${foamOp.toFixed(2)}" stroke-linecap="round"/>`;
    }
    if (wf() > 0.6) {
      for (let i = 0; i < 6; i++) {
        const sx = (t * 40 + i * 97) % W, sy = HOR + 40 + 8 * Math.sin(t * 3 + i);
        s += `<circle cx="${sx.toFixed(0)}" cy="${sy.toFixed(0)}" r="1.6" fill="#fff"
              opacity="${(0.5 * wf()).toFixed(2)}"/>`;
      }
    }
    svg.innerHTML = s;
  }

  function loop() {
    if (document.hidden || prefersReduced()) {
      rafId = null;
      return;
    }
    t += 0.016;
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (rafId !== null || prefersReduced() || document.hidden) return;
    rafId = requestAnimationFrame(loop);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    } else {
      draw();
      startLoop();
    }
  });

  draw();
  startLoop();

  return {
    set(o) { Object.assign(SP, o); draw(); startLoop(); },
    setTheme() { draw(); }
  };
})();

/* ================= HELPER per riquadri ================= */
function setTile(id, valueHTML, sayText, scaleKind, v) {
  const tile = $(id);
  if (!tile) return;
  tile.querySelector(".v").innerHTML = valueHTML;
  tile.querySelector(".say").textContent = sayText || "";
  const fill = tile.querySelector(".bar i"), dot = tile.querySelector(".bar b");
  if (fill && dot && scaleKind && v !== null && v !== undefined && !Number.isNaN(Number(v))) {
    const pct = clamp(pctOf(scaleKind, Number(v)), 2, 100);
    fill.style.width = pct + "%";
    dot.style.left = pct + "%";
  }
}

function pctOf(kind, v) {
  switch (kind) {
    case "wave":  return v / SCALE.waveMax * 100;
    case "per":   return v / SCALE.periodMax * 100;
    case "wind":  return v / SCALE.windMax * 100;
    case "gust":  return v / SCALE.gustMax * 100;
    case "temp":  return (v - SCALE.tempMin) / (SCALE.tempMax - SCALE.tempMin) * 100;
    default:      return 0;
  }
}

function countUp(el, target, decimals = 1, suffix = "") {
  const start = performance.now();
  const from = 0;
  (function tick(now) {
    const k = Math.min((now - start) / 900, 1);
    const v = from + (target - from) * (1 - Math.pow(1 - k, 3));
    el.textContent = it(v, decimals) + suffix;
    if (k < 1) requestAnimationFrame(tick);
  })(start);
}

/* ================= RENDER OGGI ================= */
export function renderToday(D, hour) {
  const h = hour === null || hour === undefined ? D.nowIdx : hour;
  const i = clamp(h, 0, D.time.length - 1);
  const at = (arr) => (arr && arr[i] != null ? arr[i] : null);

  const wave = at(D.hourly.wave), wavePer = at(D.hourly.wavePer),
        wind = at(D.hourly.wind), gust = at(D.hourly.gust),
        sst = at(D.hourly.sst), temp = at(D.hourly.temp);

  const date = (D.time[i] || "").slice(0, 10);
  const di = Math.max(0, D.daily.time.indexOf(date));
  const moonPhase = D.daily.moon && D.daily.moon[di] != null ? D.daily.moon[di] : 0.5;

  // hero
  const hh = String(i).padStart(2, "0");
  $("slLab").textContent = hour === null ? `ore ${hh}:00 (presente)` : `ore ${hh}:00`;
  $("placeLine").textContent = `${D.loc.label} · ${D.loc.lat.toFixed(3)}°N ${D.loc.lon.toFixed(3)}°E · cella modello`;
  if (hour === null) countUp($("bigNum"), Number(wave) || 0);
  else $("bigNum").textContent = it(wave);
  const lvl = seaWord(wave);
  const pill = $("heroPill");
  pill.textContent = `mare ${lvl} · periodo ${it(wavePer)} s`;
  pill.className = "pill " + (wave < 1.25 ? "calm" : wave < 2.5 ? "mid" : "bad");

  const windLbl = windWord(wind);
  const gustNote = (gust != null && wind != null && gust >= wind + 6)
    ? ` (raffiche fino a ${it(gust, 0)} kn)`
    : ` (raffiche ${it(gust, 0)} kn)`;
  $("heroNote").textContent =
    `Mare ${lvl}, vento ${windLbl}${gustNote}. ` +
    (hour === null ? "Stima al largo: sotto costa l'altezza può differire." :
     "Simulazione oraria attiva: il riquadro cielo resta sul giorno selezionato.");

  Scene.set({
    wave: Number(wave) || 0,
    period: Number(wavePer) || 6,
    gust: Number(gust) || 0,
    hour: hour === null ? null : hour,
    rise: sunriseHour(D),
    set: sunsetHour(D),
    moonPhase
  });

  // riquadri
  const wavePct = Math.round(clamp(Number(wave) || 0, 0, SCALE.waveMax) / SCALE.waveMax * 100);
  setTile("tileWave", `${it(wave)} <small>m</small>`, `${lvl} · ${wavePct}% della scala`, "wave", wave);
  setTile("tilePer", `${it(wavePer)} <small>s</small>`, periodEffect(wavePer), "per", wavePer);
  setTile("tileWind", `${it(wind, 0)} <small>kn · ${windLbl}</small>`, windEffect(wind), "wind", wind);
  setTile("tileGust", `${it(gust, 0)} <small>kn</small>`, gustEffect(gust), "gust", gust);

  $("tDir").textContent = compass(at(D.hourly.waveDir));
  $("coastSay").textContent = coastPhraseCached();

  const swell = at(D.hourly.swell);
  setTile("tileSwell", `${it(swell)} <small>m</small>`,
          swell == null ? "" : swell < 0.5 ? "marginale rispetto al vento locale"
                                           : "componente significativa da lontano", "wave", swell);
  setTile("tileSST", `${it(sst)} <small>°C</small>`, sstEffect(sst), "temp", sst);
  setTile("tileAir", `${it(temp)} <small>°C</small>`, airEffect(temp, sst), "temp", temp);

  $("metNote").textContent =
    `Ore ${hh}:00 (fuso locale del modello). I valori rappresentano la cella di griglia, non il singolo tratto di riva.`;

  // barra appiccicosa
  $("stkPlace").textContent = D.loc.name;
  $("stkWave").textContent = `${it(wave)} m`;
  $("stkState").textContent = lvl;

  renderSky(D, i);
}

function sunriseHour(D) {
  const s = D.daily.sunrise && D.daily.sunrise[0];
  return s ? parseInt(s.slice(11, 13), 10) : 7;
}
function sunsetHour(D) {
  const s = D.daily.sunset && D.daily.sunset[0];
  return s ? parseInt(s.slice(11, 13), 10) : 19;
}

let cachedCoast = "";
export function cacheCoastPhrase(s) { cachedCoast = s; }
function coastPhraseCached() { return cachedCoast || "analisi costiera in corso…"; }

/* ================= CIELO ================= */
export function renderSky(D, i) {
  const date = (D.time[i] || "").slice(0, 10);
  const di = Math.max(0, D.daily.time.indexOf(date));

  const c = wx(D.daily.code[di]);
  $("skyDay").textContent = `${c.icon} ${c.word[0].toUpperCase()}${c.word.slice(1)}`;
  $("skyDaySay").textContent =
    (D.daily.rain[di] != null && D.daily.rain[di] > 40) ? `prob. precipitazioni ${D.daily.rain[di]}%` : "precipitazioni improbabili";

  const sr = D.daily.sunrise[di], ss = D.daily.sunset[di];
  $("skySunrise").textContent = sr ? sr.slice(11, 16) : "—";
  $("skySunset").textContent = ss ? ss.slice(11, 16) : "—";
  if (sr && ss) {
    const mins = Math.round((new Date(ss) - new Date(sr)) / 60000);
    $("skyDayLen").textContent = `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m di luce`;

    const m = moon(D.daily.moon[di]);
    $("skyMoon").textContent = `${m.icon} ${m.name}`;
    $("skyMoonSay").textContent = m.illum != null ? `illuminazione ${m.illum}%` : "";

    const toLocalSec = iso => {
      const [d, t] = iso.split("T");
      const [Y, M, Dd] = d.split("-").map(Number);
      const [h, min] = t.split(":").map(Number);
      return Date.UTC(Y, M - 1, Dd, h, min) / 1000 - (D.utcOffset || 0);
    };
    const nowSec = Date.now() / 1000;
    const srSec = toLocalSec(sr);
    const ssSec = toLocalSec(ss);
    const k = clamp((ssSec - nowSec) / (ssSec - srSec), 0, 1);
    $("lightfill").style.width = (k * 100).toFixed(0) + "%";
    const left = Math.round((ssSec - nowSec) / 60);
    $("lightnote").textContent = left <= 0
      ? "Tramonto avvenuto."
      : `Luce residua stimata: ${Math.floor(left / 60)}h ${String(left % 60).padStart(2, "0")}m.`;
  }
}

/* ================= SETTIMANA ================= */
export function renderWeek(D) {
  const d = D.daily;

  let best = -1, bestScore = Infinity;
  d.time.forEach((t, i) => {
    const w = d.waveMax[i], wn = d.windMax[i];
    if (w == null) return;
    const score = (w || 0) * 2 + (wn || 0) / 10;
    if (score < bestScore) { bestScore = score; best = i; }
  });
  const bc = $("bestCard");
  if (best >= 0) {
    const day = new Date(d.time[best] + "T12:00:00");
    const name = day.toLocaleDateString("it-IT", { weekday: "long" }).replace(/^./, x => x.toUpperCase());
    const num = day.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" });
    bc.innerHTML = `<h2>🎯 Finestra più favorevole della settimana</h2>
      <p><b>${name} ${num}</b>: picco onde <b>${it(d.waveMax[best])} m</b>, vento fino a ${it(d.windMax[best], 0)} kn.</p>
      <p class="note">Indice sintetico basato su onde e vento massimi giornalieri (stime di modello).</p>`;
  } else {
    bc.innerHTML = `<h2>🎯 Finestra più favorevole della settimana</h2>
      <p class="note">Dati insufficienti per il calcolo.</p>`;
  }

  drawChart(d, best);

  $("meteoGrid").innerHTML = d.time.map((t, i) => {
    const day = new Date(t + "T12:00:00");
    const lbl = day.toLocaleDateString("it-IT", { weekday: "short", day: "2-digit", month: "2-digit" });
    const c = wx(d.code[i]);
    const isBest = i === best;
    return `<div class="tile"${isBest ? ' style="border-color:var(--good)"' : ""}>
      <div class="lbl">${lbl}${isBest ? " 🎯" : ""}</div>
      <div class="v">${c.icon} ${it(d.tMax[i], 0)}°<small>/${it(d.tMin[i], 0)}°</small></div>
      <div class="say">onde ${it(d.waveMax[i])} m · vento ${it(d.windMax[i], 0)} kn${d.rain[i] > 40 ? ` · pioggia ${d.rain[i]}%` : ""}</div>
    </div>`;
  }).join("");

  const first = d.time[0], last = d.time[d.time.length - 1];
  $("chartNote").textContent =
    `Massimi giornalieri ${fmtDate(first)} – ${fmtDate(last)} · Picco onde: ${it(Math.max(...d.waveMax.filter(v => v != null)))} m.`;
}

function fmtDate(iso) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" });
}

function drawChart(d, best) {
  const svg = $("chartWeek");
  const W = 720, H = 260, pl = 42, pr = 46, pt = 18, pb = 30;
  const iw = W - pl - pr, ih = H - pt - pb, n = d.time.length;
  const x = i => pl + i * iw / (n - 1);
  const vW = d.waveMax.map(v => Number(v) || 0);
  const vK = d.gustMax.map(v => Number(v) || 0);
  const wMax = Math.max(...vW), kMax = Math.max(...vK);
  const yScaleW = v => pt + ih - (v / Math.max(3.5, wMax + 0.4)) * ih;
  const yScaleK = v => pt + ih - (v / Math.max(60, kMax + 8)) * ih;

  let s = "";
  for (let g = 0; g <= 4; g++) {
    const yy = yScaleW(g * Math.max(0.5, wMax / 4));
    s += `<line x1="${pl}" y1="${yy}" x2="${W - pr}" y2="${yy}" stroke="rgba(128,160,180,.18)"/>`;
  }
  const pw = vW.map((v, i) => `${x(i)},${yScaleW(v)}`).join(" ");
  const pk = vK.map((v, i) => `${x(i)},${yScaleK(v)}`).join(" ");

  s += `<polyline points="${pw}" fill="none" stroke="#2e93bd" stroke-width="2.5"/>`;
  vW.forEach((v, i) => {
    s += `<circle cx="${x(i)}" cy="${yScaleW(v)}" r="3.5" fill="#2e93bd"/>
          <text x="${x(i)}" y="${yScaleW(v) - 10}" fill="#2e93bd" font-size="10"
          text-anchor="middle" font-weight="600">${it(v)}</text>`;
  });
  s += `<polyline points="${pk}" fill="none" stroke="#e0a13a" stroke-width="1.8" stroke-dasharray="5 4"/>`;
  vK.forEach((v, i) => {
    s += `<circle cx="${x(i)}" cy="${yScaleK(v)}" r="3" fill="#e0a13a"/>`;
  });
  d.time.forEach((t, i) => {
    const mark = i === best ? " 🎯" : "";
    s += `<text x="${x(i)}" y="${H - 8}" fill="var(--muted)" font-size="11"
          text-anchor="middle">${fmtDate(t)}${mark}</text>`;
  });
  for (let g = 0; g <= kMax + 8; g += 20) {
    const yy = yScaleK(g);
    s += `<text x="${W - pr + 6}" y="${yy + 4}" fill="var(--muted)" font-size="10">${g} kn</text>`;
  }
  svg.innerHTML = s;
}

/* ================= DETTAGLI ================= */
export function renderDetails(D) {
  const cur = D.cur;
  $("dTotal").innerHTML = `${it(cur.wave)} <small>m</small>`;
  const tot = Number(cur.wave) || 0;
  const ww = Number(cur.windWaveH) || 0;
  const sw = Number(cur.swell) || 0;
  const share = tot > 0 ? Math.round(ww / tot * 100) : 0;
  $("dWindWave").innerHTML = `${it(ww)} <small>m</small>`;
  $("dWindWaveSay").textContent =
    `da ${compass(cur.windWaveDir)} · ${it(cur.windWavePer)} s · ${share}% del totale`;
  $("dSwell").innerHTML = `${it(sw)} <small>m</small>`;
  $("dSwellSay").textContent =
    `da ${compass(cur.swellDir)} · ${it(cur.swellPer)} s · ${100 - share}% del totale`;
  $("dSST").innerHTML = `${it(cur.sst)} <small>°C</small>`;
}

/* ================= CONFRONTO ================= */
export async function renderCompare(cands, notesGetter) {
  const selA = $("cmpA"), selB = $("cmpB");
  const prevA = selA.value, prevB = selB.value;
  const opts = cands.map(l => `<option value="${esc(l.id)}">${esc(l.label)}</option>`).join("");
  selA.innerHTML = opts; selB.innerHTML = opts;
  if (prevA && cands.some(c => c.id === prevA)) selA.value = prevA;
  if (prevB && cands.some(c => c.id === prevB)) selB.value = prevB;
  else if (cands.length > 1) selB.selectedIndex = 1;

  const build = async () => {
    const a = cands.find(l => l.id === selA.value);
    const b = cands.find(l => l.id === selB.value);
    if (!a || !b) return;
    const grid = $("cmpGrid"), verdict = $("verdict"), notes = $("cmpNotes");

    const storeCmp = window.__cmpData || {};
    const dataA = storeCmp[a.id];
    const dataB = storeCmp[b.id];
    if (!dataA || !dataB) {
      const errA = dataA && dataA.__error;
      const errB = dataB && dataB.__error;
      grid.innerHTML = `<p class="note">${(errA || errB)
        ? "Impossibile caricare i dati di confronto per una delle località."
        : "Caricamento dati per il confronto…"}</p>`;
      return;
    }

    const dA = dataA.daily, dB = dataB.daily;
    const rows = [
      { who: "Onda",     va: dA.waveMax, vb: dB.waveMax, unit: " m",  lowerBetter: true,  dec: 1 },
      { who: "Vento",    va: dA.windMax, vb: dB.windMax, unit: " kn", lowerBetter: true,  dec: 0 },
      { who: "Raffiche", va: dA.gustMax, vb: dB.gustMax, unit: " kn", lowerBetter: true,  dec: 0 },
      { who: "Acqua",    va: null,       vb: null,       unit: " °C", lowerBetter: null,  dec: 1, curA: dataA.cur.sst, curB: dataB.cur.sst }
    ];

    grid.innerHTML = rows.map(r => {
      const avg = arr => arr ? arr.filter(v => v != null).reduce((s, v) => s + v, 0) / arr.filter(v => v != null).length : null;
      const A = r.va ? avg(r.va) : r.curA, B = r.vb ? avg(r.vb) : r.curB;
      let winner = null, deltaTxt = "";
      if (A != null && B != null && A !== B) {
        const aWin = r.lowerBetter ? A < B : A > B;
        winner = aWin ? a : b;
        const diff = Math.abs(A - B);
        deltaTxt = `<div class="sub">Δ ${it(diff, r.dec)}${r.unit}</div>`;
      }
      return `<div class="cmp-cell"><div class="who">${esc(r.who)}</div>
        <div class="val">${A != null ? it(A, r.dec) + r.unit : "—"}</div>
        <div class="val" style="opacity:.55">${B != null ? it(B, r.dec) + r.unit : "—"}</div>
        ${deltaTxt}</div>
        ${winner ? `<div class="cmp-cell win"><div class="who">${esc(r.who)} · delta</div>
          <div class="val">${esc(winner.name)}</div></div>` : ""}`;
    }).join("");

    verdict.innerHTML = `<b>Confronto:</b> valori medi su 7 giorni (temperatura acqua istantanea).`;
    if (notesGetter) {
      const na = notesGetter(a.id), nb = notesGetter(b.id);
      notes.innerHTML =
        (na || nb) ? `
        <div class="cmp-note">${na ? `<b>📝 ${esc(a.name)}:</b> ${esc(na)}` : ""}</div>
        <div class="cmp-note">${nb ? `<b>📝 ${esc(b.name)}:</b> ${esc(nb)}` : ""}</div>` : "";
    } else notes.innerHTML = "";
  };

  selA.onchange = build; selB.onchange = build;
  await build();
}

/* ================= MISC ================= */
export function showPhotos(photos) {
  const card = $("photosCard"), strip = $("photos");
  if (!photos || !photos.length) { card.style.display = "none"; strip.innerHTML = ""; return; }
  const items = photos
    .map(p => ({ src: safeUrl(p.src), page: safeUrl(p.page), credit: p.credit }))
    .filter(p => p.src);
  if (!items.length) { card.style.display = "none"; strip.innerHTML = ""; return; }
  strip.innerHTML = items.map(p =>
    `<figure class="ph">
       <img src="${esc(p.src)}" alt="Foto della località" loading="lazy" referrerpolicy="no-referrer">
       <figcaption class="cap">${esc(p.credit)}${p.page ? ` · <a href="${esc(p.page)}" target="_blank" rel="noopener">fonte</a>` : ""}</figcaption>
     </figure>`).join("");
  card.style.display = "block";
}

export function bindQButtons() {
  document.querySelectorAll(".qbtn").forEach(b => b.addEventListener("click", () => {
    $(b.dataset.why).classList.toggle("open");
  }));
}

export function bindTabs() {
  document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(x => x.classList.remove("active"));
    document.querySelectorAll(".pane").forEach(p => p.classList.remove("show"));
    t.classList.add("active");
    $("pane-" + t.dataset.pane).classList.add("show");
  }));
}

export { Scene };