/* Configurazione centrale: tocca qui per cambiare punto di partenza, frequenza o scale */

export const DEFAULT_LOC = {
  id: "scalamasciu-corsano",
  name: "Scalamasciu",
  label: "Scalamasciu (Corsano, LE)",
  lat: 39.889038,
  lon: 18.398978
};

/* minuti tra un aggiornamento automatico e il prossimo, a pagina aperta */
export const REFRESH_MIN = 30;

/* raggio del campionamento per stimare l'orientamento della costa (in gradi di latitudine, ~4 km) */
export const COAST_RADIUS_DEG = 0.038;

/* scale usate dalle barrine nei riquadri */
export const SCALE = {
  waveMax: 4,    // m
  periodMax: 12, // s
  windMax: 60,   // nodi
  gustMax: 80,   // nodi
  tempMin: 10,   // °C
  tempMax: 28    // °C
};

export const API_BASE = {
  marine: "https://marine-api.open-meteo.com/v1/marine",
  weather: "https://api.open-meteo.com/v1/forecast",
  geo: "https://geocoding-api.open-meteo.com/v1/search",
  elev: "https://api.open-meteo.com/v1/elevation"
};
