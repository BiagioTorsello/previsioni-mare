/* Ponte d'avvio per la ricerca: geocode.js si registra da solo all'evento "locchosen";
   qui esponiamo solo l'inizializzazione per mantenere main.js pulito. */

export async function initGeocode() {
  const m = await import("./geocode.js");
  // geocode.js esegue il binding al caricamento del modulo: nessun export runtime necessario
  return m;
}
