const STORAGE_KEY = "mare_adesso_units_v1";
const DEFAULTS = { speed: "kn", temp: "C" };

export function getUnits() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return {
      speed: ["kn", "kmh", "ms"].includes(raw?.speed) ? raw.speed : DEFAULTS.speed,
      temp: ["C", "F"].includes(raw?.temp) ? raw.temp : DEFAULTS.temp,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function setUnits(patch) {
  const next = { ...getUnits(), ...patch };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  return next;
}

export function formatSpeed(knots, unit = getUnits().speed) {
  if (!Number.isFinite(knots)) return "--";
  if (unit === "kmh") return `${(knots * 1.852).toFixed(1)} km/h`;
  if (unit === "ms") return `${(knots * 0.514444).toFixed(1)} m/s`;
  return `${knots.toFixed(1)} kn`;
}

export function formatTemp(celsius, unit = getUnits().temp) {
  if (!Number.isFinite(celsius)) return "--";
  if (unit === "F") return `${((celsius * 9) / 5 + 32).toFixed(1)} °F`;
  return `${celsius.toFixed(1)} °C`;
}

export function syncShareUrl({ loc, name, lat, lon, tab, h }) {
  const url = new URL(window.location.href);
  const p = url.searchParams;
  if (loc) p.set("loc", loc);
  if (name) p.set("name", name);
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    p.set("lat", lat.toFixed(4));
    p.set("lon", lon.toFixed(4));
  }
  if (tab) p.set("tab", tab);
  if (Number.isFinite(h)) p.set("h", String(Math.round(h)));
  history.replaceState(null, "", url.toString());
  return url.toString();
}

export function readShareState() {
  const p = new URLSearchParams(window.location.search);
  const tab = p.get("tab");
  const hRaw = Number(p.get("h"));
  return {
    loc: p.get("loc") || "",
    name: p.get("name") || "",
    lat: Number.isFinite(Number(p.get("lat"))) ? Number(p.get("lat")) : null,
    lon: Number.isFinite(Number(p.get("lon"))) ? Number(p.get("lon")) : null,
    tab: ["oggi", "settimana", "dettagli", "mappa"].includes(tab) ? tab : "oggi",
    h: Number.isFinite(hRaw) && hRaw >= 0 && hRaw <= 23 ? hRaw : null,
  };
}

/**
 * Trova la finestra consecutiva più pulita nelle prossime 24-48h.
 * rows: [{ time, waveM, periodS, gustKn }]
 */
export function findBestWindow(rows = [], horizonHours = 36, span = 3) {
  const slice = rows.slice(0, horizonHours);
  if (slice.length < span) return null;

  let best = null;
  for (let i = 0; i <= slice.length - span; i++) {
    const win = slice.slice(i, i + span);
    const avgWave = avg(win.map((r) => r.waveM ?? 2));
    const avgPeriod = avg(win.map((r) => r.periodS ?? 6));
    const avgGust = avg(win.map((r) => r.gustKn ?? 20));
    const score = avgWave * 2.2 + avgGust * 0.14 - Math.min(avgPeriod, 14) * 0.25;
    if (!best || score < best.score) {
      best = {
        start: win[0].time,
        end: win[win.length - 1].time,
        avgWave,
        avgPeriod,
        avgGust,
        score,
      };
    }
  }
  return best;
}

const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;