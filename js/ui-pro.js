import { getUnits, setUnits, formatSpeed, formatTemp, findBestWindow, syncShareUrl } from "./units.js";

export function updateOpenGraph({ title, description, url = window.location.href }) {
  const ensure = (attr, key, val) => {
    let el = document.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", val);
  };
  document.title = title;
  ensure("name", "description", description);
  ensure("property", "og:title", title);
  ensure("property", "og:description", description);
  ensure("property", "og:url", url);
}

export function renderUnitSwitch(container, onChange) {
  const u = getUnits();
  container.innerHTML = `
    <div class="unit-switch" role="group" aria-label="Unità di misura">
      ${["kn", "kmh", "ms"].map((s) => `<button type="button" data-speed="${s}" class="${u.speed === s ? "is-active" : ""}">${s === "kmh" ? "km/h" : s === "ms" ? "m/s" : "kn"}</button>`).join("")}
      <span class="sep">|</span>
      ${["C", "F"].map((t) => `<button type="button" data-temp="${t}" class="${u.temp === t ? "is-active" : ""}">°${t}</button>`).join("")}
    </div>
  `;
  container.querySelectorAll("button[data-speed]").forEach((btn) =>
    btn.addEventListener("click", () => {
      onChange(setUnits({ speed: btn.dataset.speed }));
      renderUnitSwitch(container, onChange);
    })
  );
  container.querySelectorAll("button[data-temp]").forEach((btn) =>
    btn.addEventListener("click", () => {
      onChange(setUnits({ temp: btn.dataset.temp }));
      renderUnitSwitch(container, onChange);
    })
  );
}

export function renderBestWindowBadge(container, hourlyRows) {
  const best = findBestWindow(hourlyRows, 36, 3);
  if (!best) {
    container.textContent = "";
    return;
  }
  const u = getUnits();
  container.innerHTML = `
    Finestra migliore 24–48h: <strong>${best.start}–${best.end}</strong>
    (${best.avgWave.toFixed(1)} m · ${best.avgPeriod.toFixed(1)} s · raffiche ${formatSpeed(best.avgGust, u.speed)})
  `;
}

export function renderSpotMap(container, spots = [], onSelectSpot) {
  const pins = spots.map((s) => {
    const x = ((s.lon + 180) / 360) * 600;
    const y = ((90 - s.lat) / 180) * 260;
    return `
      <g class="spot-pin" data-id="${s.id}" style="cursor:pointer">
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#2ec4b6" stroke="#061d2e" stroke-width="2"/>
        <text x="${(x + 9).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="11" fill="#e9f2f8">${s.name}</text>
      </g>
    `;
  }).join("");

  container.innerHTML = `
    <svg viewBox="0 0 600 260" width="100%" style="background:#0a2236;border-radius:14px" aria-label="Mappa spot costieri">
      <line x1="0" y1="130" x2="600" y2="130" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4"/>
      <line x1="300" y1="0" x2="300" y2="260" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4"/>
      ${pins}
    </svg>
  `;

  container.querySelectorAll(".spot-pin").forEach((el) => {
    el.addEventListener("click", () => {
      const spot = spots.find((s) => String(s.id) === el.dataset.id);
      if (spot) onSelectSpot?.(spot);
    });
  });
}

export { formatSpeed, formatTemp, syncShareUrl };