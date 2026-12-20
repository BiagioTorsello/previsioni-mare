/* Stato condiviso dell'applicazione: nessuna magia, solo un oggetto che tutti leggono
   e che main.js tiene aggiornato; dopo ogni aggiornamento main chiama il rendering. */

export const state = {
  loc: null,      // località corrente {id,name,label,lat,lon,admin1?}
  data: null,     // dati normalizzati di marine+weather (vedi api.fetchSea)
  hour: null,     // ora selezionata con lo slider (0..23) o null = presente
  coast: null,    // esito del rilevamento costa (vedi coast.js)
  comparing: {}   // cache dei dati scaricati per il confronto, per id località
};
