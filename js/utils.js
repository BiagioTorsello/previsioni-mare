/* Formattazione, nomi dei quadranti, frasi sobrie, storage sicuro, utilità varie */

/* numero in formato italiano; restituisce — se manca il dato */
export function nf(v, d = 1) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return "—";
  return Number(v).toLocaleString("it-IT", { minimumFractionDigits: d, maximumFractionDigits: d });
}

/* gradi → quadrante in italiano (8 settori) */
export function compass(deg) {
  if (deg === null || deg === undefined || Number.isNaN(Number(deg))) return "—";
  const names = ["Nord", "NordEst", "Est", "SudEst", "Sud", "SudOvest", "Ovest", "NordOvest"];
  return names[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

/* aggettivo dello stato del mare dall'altezza significativa */
export function seaWord(w) {
  if (w === null || w === undefined || Number.isNaN(Number(w))) return "—";
  if (w < 0.5) return "calmo";
  if (w < 1.25) return "poco mosso";
  if (w < 2.5) return "mosso";
  if (w < 4) return "molto mosso";
  return "grosso";
}

/* classe di intensità del vento in nodi */
export function windWord(kn) {
  if (kn === null || kn === undefined || Number.isNaN(Number(kn))) return "—";
  if (kn < 6) return "debole";
  if (kn < 12) return "moderato";
  if (kn < 19) return "teso";
  if (kn < 28) return "fresco";
  if (kn < 34) return "forte";
  return "burrasca";
}

/* effetto percepito a terra, per il riquadro del vento */
export function windEffect(kn) {
  if (kn === null || Number.isNaN(Number(kn))) return "";
  if (kn < 6) return "bava leggera, superficie quasi liscia";
  if (kn < 12) return "brezza avvertibile, increspature diffuse";
  if (kn < 19) return "vento regolare, creste bianche in formazione";
  if (kn < 28) return "vento sostenuto, schiuma e spruzzi frequenti";
  return "vento intenso, moto ondoso marcato";
}

/* effetto percepito, per le raffiche */
export function gustEffect(kn) {
  if (kn === null || Number.isNaN(Number(kn))) return "";
  if (kn < 20) return "oscillazioni contenute";
  if (kn < 35) return "colpi marcati rispetto alla media";
  if (kn < 50) return "raffiche molto forti";
  return "raffiche da tempesta";
}

/* frase sulla temperatura dell'acqua */
export function sstEffect(t) {
  if (t === null || Number.isNaN(Number(t))) return "";
  if (t < 14) return "fredda: muta consigliata";
  if (t < 18) return "fresca: esposizione breve senza muta";
  if (t < 23) return "temperata: balneazione agevole";
  return "tiepida";
}

/* frase sulla temperatura dell'aria, paragonata all'acqua */
export function airEffect(ta, ts) {
  if (ta === null || Number.isNaN(Number(ta))) return "";
  if (ts !== null && !Number.isNaN(Number(ts)) && ta < ts) return "inferiore all'acqua: sensazione più fresca all'uscita";
  if (ts !== null && !Number.isNaN(Number(ts)) && ta > ts) return "superiore all'acqua: comfort maggiore a riva";
  return "allineata alla superficie del mare";
}

/* frase sul ritmo delle onde (periodo) */
export function periodEffect(p) {
  if (p === null || Number.isNaN(Number(p))) return "";
  if (p < 5) return "periodo corto: onda locale e disordinata";
  if (p < 8) return "periodo medio: treni d'onda regolari";
  if (p < 11) return "periodo lungo: energia ben organizzata";
  return "periodo molto lungo: swell dominante";
}

/* codice meteo Open-Meteo → icona e parola italiana */
export function wx(code) {
  const m = [
    [0,  "☀️", "sereno"],
    [1,  "🌤️", "prevalentemente sereno"],
    [2,  "⛅", "parzialmente nuvoloso"],
    [3,  "☁️", "coperto"],
    [45, "🌫️", "nebbia"],
    [48, "🌫️", "nebbia con brina"],
    [51, "🌦️", "pioviggine"],
    [53, "🌦️", "pioviggine"],
    [55, "🌦️", "pioviggine fitta"],
    [61, "🌧️", "pioggia debole"],
    [63, "🌧️", "pioggia"],
    [65, "🌧️", "pioggia intensa"],
    [71, "🌨️", "neve debole"],
    [73, "❄️", "neve"],
    [75, "❄️", "neve intensa"],
    [80, "🌦️", "rovesci isolati"],
    [81, "🌧️", "rovesci"],
    [82, "⛈️", "rovesci forti"],
    [95, "⛈️", "temporali"],
    [96, "⛈️", "temporali con grandine"],
    [99, "⛈️", "temporali con grandine"]
  ];
  const hit = m.find(r => r[0] === code);
  return hit ? { icon: hit[1], word: hit[2] } : { icon: "🌡️", word: "variabile" };
}

/* fase lunare dal valore 0..1 di Open-Meteo (8 fasi reali) */
export function moon(phase) {
  if (phase === null || phase === undefined || Number.isNaN(Number(phase))) {
    return { icon: "🌙", name: "—", phase: null, illum: null };
  }
  const p = ((Number(phase) % 1) + 1) % 1;
  const stages = [
    { max: 0.03, icon: "🌑", name: "Luna nuova" },
    { max: 0.22, icon: "🌒", name: "Luna crescente" },
    { max: 0.28, icon: "🌓", name: "Primo quarto" },
    { max: 0.47, icon: "🌔", name: "Gibbosa crescente" },
    { max: 0.53, icon: "🌕", name: "Luna piena" },
    { max: 0.72, icon: "🌖", name: "Gibbosa calante" },
    { max: 0.78, icon: "🌗", name: "Ultimo quarto" },
    { max: 0.97, icon: "🌘", name: "Luna calante" },
    { max: 1.01, icon: "🌑", name: "Luna nuova" }
  ];
  const hit = stages.find(s => p < s.max) || stages[0];
  const illum = Math.round((1 - Math.cos(2 * Math.PI * p)) / 2 * 100);
  return { icon: hit.icon, name: hit.name, phase: p, illum };
}

/* storage sicuro: mai eccezioni se localStorage è bloccato */
export const store = {
  get(k, fallback) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  },
  set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* spazio o permessi: ignorato */ }
  }
};

export function slugify(s) {
  return String(s || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 40) || "loc";
}

export function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

/* escape per testi scritti dall'utente (note) prima di inserirli nell'HTML */
export function esc(s) {
  return String(s || "").replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

/* validazione URL per link/immagini esterne */
export function safeUrl(u) {
  try {
    const parsed = new URL(String(u || ""), location.href);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") ? parsed.href : "";
  } catch (e) { return ""; }
}

export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }