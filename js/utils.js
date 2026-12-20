/* Formattazione, nomi dei quadranti, frasi del vento, storage sicuro, utilità varie */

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
  if (w < 0.5) return "molto tranquillo";
  if (w < 1.25) return "tranquillo";
  if (w < 2.5) return "mosso";
  if (w < 4) return "molto mosso";
  return "grosso";
}

/* classe di intensità del vento in nodi */
export function windWord(kn) {
  if (kn === null || kn === undefined || Number.isNaN(Number(kn))) return "—";
  if (kn < 6) return "cale";
  if (kn < 12) return "lieve";
  if (kn < 19) return "moderato";
  if (kn < 28) return "fresco";
  if (kn < 34) return "forte";
  return "burrasca";
}

/* effetto percepito a terra, per il riquadro del vento */
export function windEffect(kn) {
  if (kn === null) return "";
  if (kn < 6) return "foglie immobili, mare a specchio";
  if (kn < 12) return "sentito sul viso, bandierine mosse";
  if (kn < 19) return "alberi che si scuotono, onde bianche";
  if (kn < 28) return "cappelli al vento, cammini col peso del vento";
  return "difficile camminare contro il vento";
}

/* effetto percepito, per le raffiche */
export function gustEffect(kn) {
  if (kn === null) return "";
  if (kn < 20) return "spifferi passeggeri";
  if (kn < 35) return "colpi decisi di vento";
  if (kn < 50) return "colpi fortissimi, quasi burrasca";
  return "raffiche da tempesta";
}

/* frase sulla temperatura dell'acqua */
export function sstEffect(t) {
  if (t === null) return "";
  if (t < 14) return "fredda: serve la muta, per proprio bene";
  if (t < 18) return "fresca: ci sta una muta, non un bagno";
  if (t < 23) return "gradevole: si sta in acqua volentieri";
  return "calda come una piscina";
}

/* frase sulla temperatura dell'aria, paragonata all'acqua */
export function airEffect(ta, ts) {
  if (ta === null) return "";
  if (ts !== null && ta < ts) return "più fresca dell'acqua: dà freschetta al ritorno";
  if (ts !== null && ta > ts) return "più calda dell'acqua: si stia in spiaggia";
  return "allineata al mare: nessuno shock termico";
}

/* frase sul ritmo delle onde (periodo) */
export function periodEffect(p) {
  if (p === null) return "";
  if (p < 5) return "ritmo serrato: onde corte e disordinate";
  if (p < 8) return "ritmo medio: onde decise ma non lunghe";
  if (p < 11) return "ritmo lento: onde lunghe e regolari";
  return "ritmo maestoso: energia che viene da lontano";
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
    [51, "🌦️", "piovigginola"],
    [53, "🌦️", "piovigginola"],
    [55, "🌦️", "piovigginola fitta"],
    [61, "🌧️", "pioggia leggera"],
    [63, "🌧️", "pioggia"],
    [65, "🌧️", "pioggia forte"],
    [71, "🌨️", "neve leggera"],
    [73, "❄️", "neve"],
    [75, "❄️", "neve fitta"],
    [80, "🌦️", "rovesci sparsi"],
    [81, "🌧️", "rovesci"],
    [82, "⛈️", "rovesci violenti"],
    [95, "⛈️", "temporali"],
    [96, "⛈️", "temporali con grandine"],
    [99, "⛈️", "temporali con grandine"]
  ];
  const hit = m.find(r => r[0] === code);
  return hit ? { icon: hit[1], word: hit[2] } : { icon: "🌡️", word: "variabile" };
}

/* fase lunare dal valore 0..1 di Open-Meteo */
export function moon(phase) {
  if (phase === null || phase === undefined) return { icon: "🌙", name: "—" };
  const p = ((phase % 1) + 1) % 1;
  let name;
  if (p < 0.03 || p > 0.97) name = "Luna nuova";
  else if (p < 0.22) name = "Luna crescente";
  else if (p < 0.28) name = "Primo quarto";
  else if (p < 0.47) name = "Gibbosa crescente";
  else if (p < 0.53) name = "Luna piena";
  else if (p < 0.72) name = "Gibbosa calante";
  else if (p < 0.78) name = "Ultimo quarto";
  else name = "Luna calante";
  const icon = p < 0.03 || p > 0.97 ? "🌑" : p < 0.47 ? "🌒" : p < 0.53 ? "🌕" : "🌘";
  const illum = Math.round((1 - Math.cos(2 * Math.PI * p)) / 2 * 100);
  return { icon, name, illum };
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
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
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

export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
