export function renderMarineSceneSVG({
  hour = 12,
  sunriseHour = 6.8,
  sunsetHour = 17.2,
  moonPhase = 0.25, // 0..1
  waveM = 1.2,
  gustKn = 14,
  reducedMotion = false,
}) {
  const isDay = hour >= sunriseHour && hour <= sunsetHour;
  const span = Math.max(1, isDay ? sunsetHour - sunriseHour : 24 - (sunsetHour - sunriseHour));
  const progress = isDay
    ? (hour - sunriseHour) / span
    : ((hour >= sunsetHour ? hour - sunsetHour : 24 - sunsetHour + hour) / span);

  const clamped = Math.max(0, Math.min(1, progress));
  const x = 110 + clamped * 640;
  const y = 122 - Math.sin(clamped * Math.PI) * 96;

  const skyColors = isDay
    ? ["#1b4f7a", "#3d85b8", "#8ec5e8"]
    : ["#07111e", "#122944", "#21466b"];
  const shimmerSpread = Math.min(95, 22 + waveM * 26 + gustKn * 1.1);
  const chopOpacity = Math.min(0.45, 0.12 + waveM * 0.12);
  const animAttr = reducedMotion
    ? ""
    : `<animateTransform attributeName="transform" type="translate" values="0 0; -26 0; 0 0" dur="${Math.max(4, 10 - waveM * 2).toFixed(1)}s" repeatCount="indefinite"/>`;

  const astroLayer = isDay
    ? `
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="58" fill="url(#astroGlow)"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="21" fill="#ffd166"/>
    `
    : `
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="56" fill="url(#astroGlow)"/>
      <mask id="moonMask">
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="#fff"/>
        <circle cx="${(x + (moonPhase - 0.5) * 34).toFixed(1)}" cy="${(y - 3).toFixed(1)}" r="18" fill="#000"/>
      </mask>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="#f7ecc8" mask="url(#moonMask)"/>
    `;

  return `
    <svg viewBox="0 0 860 220" width="100%" height="220" role="img" aria-label="Scena marina con arco astronomico e riflesso">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${skyColors[0]}"/>
          <stop offset="60%" stop-color="${skyColors[1]}"/>
          <stop offset="100%" stop-color="${skyColors[2]}"/>
        </linearGradient>
        <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0f4c6e"/>
          <stop offset="100%" stop-color="#061d2e"/>
        </linearGradient>
        <radialGradient id="astroGlow">
          <stop offset="0%" stop-color="${isDay ? "#ffe29a" : "#fff4cc"}" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#fff4cc" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="860" height="128" fill="url(#skyGrad)"/>
      <path d="M 110 122 Q 430 16 750 122" fill="none" stroke="rgba(255,255,255,0.18)" stroke-dasharray="5 6"/>
      ${astroLayer}
      <rect y="124" width="860" height="96" fill="url(#seaGrad)"/>
      <polygon points="${(x - 20).toFixed(1)},124 ${(x + 20).toFixed(1)},124 ${(x + shimmerSpread).toFixed(1)},220 ${(x - shimmerSpread).toFixed(1)},220" fill="${isDay ? "#ffe8a3" : "#dff2ff"}" opacity="0.14"/>
      <g ${animAttr ? "" : ""}>
        <path d="M -40 134 Q 70 122 180 134 T 400 134 T 620 134 T 900 134 L 900 220 L -40 220 Z" fill="#0d3d59" opacity="0.72">${animAttr}</path>
      </g>
      <path d="M 0 168 Q 140 156 280 168 T 560 168 T 860 168 L 860 220 L 0 220 Z" fill="#061d2e"/>
      <line x1="80" y1="146" x2="780" y2="146" stroke="#ffffff" stroke-opacity="${chopOpacity.toFixed(2)}" stroke-dasharray="14 28"/>
    </svg>
  `;
}

export function renderRoseSVG({ swellDeg = 0, windDeg = 0, swellPeriod = 0, windKn = 0 }) {
  const arrow = (deg, color, label) => `
    <g transform="translate(46,46) rotate(${Number(deg) || 0})">
      <line x1="0" y1="-26" x2="0" y2="22" stroke="${color}" stroke-width="2.8" stroke-linecap="round"/>
      <polygon points="0,-34 -6.5,-19 6.5,-19" fill="${color}"/>
      <title>${label}: ${Math.round(deg)}°</title>
    </g>
  `;

  return `
    <div style="display:flex;align-items:center;gap:14px">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-label="Rosa direzioni onde e vento">
        <circle cx="46" cy="46" r="38" fill="none" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5"/>
        <text x="46" y="13" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.7">N</text>
        ${arrow(windDeg, "#64b5f6", "Vento")}
        ${arrow(swellDeg, "#2ec4b6", "Swell")}
      </svg>
      <div style="font-size:13px;line-height:1.45">
        <div><strong style="color:#2ec4b6">Swell</strong> ${Math.round(swellDeg)}° · ${Number(swellPeriod || 0).toFixed(1)} s</div>
        <div><strong style="color:#64b5f6">Vento</strong> ${Math.round(windDeg)}° · ${Number(windKn || 0).toFixed(1)} kn</div>
      </div>
    </div>
  `;
}