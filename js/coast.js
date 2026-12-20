/* Ponte tra il rilevamento automatico della costa (api.js) e le frasi che
   l'utente legge. Mantiene la stima prudente: se la geometria non è affidabile,
   la frase resta generica invece di azzardare. */

import { detectCoast, incidenceOf } from "./api.js";

export async function analyseCoast(loc, waveDirDeg) {
  const c = await detectCoast(loc.lat, loc.lon);
  const incidence = (c.shoreDeg !== null) ? incidenceOf(waveDirDeg, c.shoreDeg) : null;
  return { ...c, incidence, phrase: phraseFor(c.reliability, incidence) };
}

/* tre frasi possibili, ordinate per incidfenza: frontale, diagonale, parallela */
function phraseFor(rel, inc) {
  if (rel < 0.2 || inc === null) {
    return "niente riferimenti locali: il valore è del mare aperto davanti alla costa";
  }
  if (inc > 0.55) {
    return "entrano quasi di fronte: la costa le riceve in pieno";
  }
  if (inc > 0.25) {
    return "arrivano in diagonale: ridotte ma presenti lungo la riva";
  }
  return "scorrono quasi parallele alla costa: sulla spiaggia arriveranno più fiacche";
}
