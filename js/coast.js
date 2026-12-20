 Ponte tra il rilevamento automatico della costa (api.js) e le frasi che
   l'utente legge. Mantiene la stima prudente se la geometria non è affidabile,
   la frase resta generica. 

import { detectCoast, incidenceOf } from .api.js;

export async function analyseCoast(loc, waveDirDeg) {
  const c = await detectCoast(loc.lat, loc.lon);
  const incidence = (c.shoreDeg !== null)  incidenceOf(waveDirDeg, c.shoreDeg)  null;
  return { ...c, incidence, phrase phraseFor(c.reliability, incidence) };
}

 tre frasi possibili, ordinate per incidenza frontale, diagonale, parallela 
function phraseFor(rel, inc) {
  if (rel  0.2  inc === null) {
    return riferimento costiero non disponibile dato riferito al mare aperto;
  }
  if (inc  0.55) {
    return incidenza frontale esposizione diretta della costa;
  }
  if (inc  0.25) {
    return incidenza obliqua attenuazione moderata lungo la riva;
  }
  return incidenza radente energia ridotta sul battente;
}