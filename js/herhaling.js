// Herhalen met het Leitner-systeem (gespreide herhaling).
// Elk idee om te herhalen zit in een vakje van 1 tot 5. Juist: een vakje verder,
// dus later pas terug. Fout: terug naar vakje 1, dus morgen al terug.
import { data, bewaar } from "./opslag.js";

export const DAGEN_PER_VAK = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };
export const PER_DAG = 5;

// Datum als "2026-12-07", volgens de klok van je toestel.
export function datum(dagenVerder = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dagenVerder);
  const twee = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${twee(d.getMonth() + 1)}-${twee(d.getDate())}`;
}

// Eenmalig: wat je vóór deze versie al bewaarde of fout had, mag meteen herhaald.
if (!data.herhaling) {
  data.herhaling = {};
  for (const id of data.bewaard) data.herhaling[id] = { vak: 1, volgende: datum(), fout: false };
  for (const [id, rij] of Object.entries(data.quizscores)) {
    if (rij.includes(0)) data.herhaling[id] = { vak: 1, volgende: datum(), fout: true };
  }
  bewaar();
}

// Oproepen nadat de ster van een idee aan- of uitgezet is.
export function volgBewaard(ideeId) {
  const item = data.herhaling[ideeId];
  if (data.bewaard.includes(ideeId)) {
    if (!item) data.herhaling[ideeId] = { vak: 1, volgende: datum(DAGEN_PER_VAK[1]), fout: false };
  } else if (item && !item.fout) {
    delete data.herhaling[ideeId]; // een idee dat je ooit fout had, blijft wel
  }
  bewaar();
}

const isAanDeBeurt = (ideeId) => (data.herhaling[ideeId]?.volgende ?? "9999") <= datum();

// Houdt de antwoorden van één idee bij tijdens één keer doorlopen.
// Geeft een functie terug die je na elk antwoord oproept.
export function maakRonde(idee, inHerhaalset = false) {
  const antwoorden = new Map();
  let wasAanDeBeurt = null;
  return (nr, juist) => {
    wasAanDeBeurt ??= isAanDeBeurt(idee.id);
    antwoorden.set(nr, juist);
    if (!juist) {
      data.herhaling[idee.id] = { vak: 1, volgende: datum(DAGEN_PER_VAK[1]), fout: true };
    }
    if (antwoorden.size === idee.quiz.length) {
      const item = data.herhaling[idee.id];
      // Enkel een vakje verder als het idee aan de beurt was.
      // Anders klim je vijf vakjes door vijf keer na elkaar te oefenen.
      if (item && wasAanDeBeurt && [...antwoorden.values()].every(Boolean)) {
        item.vak = Math.min(item.vak + 1, 5);
        item.volgende = datum(DAGEN_PER_VAK[item.vak]);
      }
      if (inHerhaalset) telVandaag(idee.id);
    }
    bewaar();
  };
}

function gedaanVandaag() {
  return data.vandaag?.datum === datum() ? data.vandaag.gedaan : [];
}

function telVandaag(ideeId) {
  data.vandaag = { datum: datum(), gedaan: [...new Set([...gedaanVandaag(), ideeId])] };
}

// De set van vandaag: wat het langst wacht eerst. "bestaat" filtert verdwenen ideeën weg.
export function setVanVandaag(bestaat = () => true) {
  const over = Math.max(PER_DAG - gedaanVandaag().length, 0);
  return Object.entries(data.herhaling)
    .filter(([id]) => isAanDeBeurt(id) && bestaat(id))
    .sort(([, a], [, b]) => a.volgende.localeCompare(b.volgende) || a.vak - b.vak)
    .slice(0, over)
    .map(([id]) => id);
}

export const aantalGedaanVandaag = () => gedaanVandaag().length;

// Wanneer komt er weer iets? null als er niets in de vakjes zit.
export function eerstvolgendeDatum() {
  return Object.values(data.herhaling).map((i) => i.volgende).sort()[0] ?? null;
}
