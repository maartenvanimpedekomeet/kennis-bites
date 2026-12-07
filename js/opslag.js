// Lezen en schrijven van jouw gegevens.
// localStorage is een klein opslagvakje in de browser: het blijft bestaan na
// herladen, maar enkel op dit toestel en in deze browser.
const SLEUTEL = "kennis-bites";

function leeg() {
  return {
    bewaard: [],        // ids van bewaarde ideeën
    bewaardeBoeken: [], // ids van bewaarde boeken
    gelezen: {},        // boek-id -> lijst van gelezen idee-ids
    quizscores: {},     // idee-id -> per vraag 1 (juist), 0 (fout) of null (nog niet)
    // herhaling en vandaag worden bijgehouden door herhaling.js
  };
}

function laad() {
  try {
    return { ...leeg(), ...JSON.parse(localStorage.getItem(SLEUTEL)) };
  } catch {
    return leeg(); // opslag geblokkeerd of beschadigd: de app blijft werken
  }
}

export const data = laad();

export function bewaar() {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(data));
  } catch (fout) {
    console.warn("Bewaren lukt niet in deze browser", fout);
  }
}

// Zet een id in de lijst, of haalt het eruit als het er al stond.
function wissel(lijst, id) {
  const plek = lijst.indexOf(id);
  if (plek === -1) lijst.push(id);
  else lijst.splice(plek, 1);
  bewaar();
  return plek === -1;
}

export const isBewaard = (ideeId) => data.bewaard.includes(ideeId);
export const wisselBewaard = (ideeId) => wissel(data.bewaard, ideeId);
export const isBoekBewaard = (boekId) => data.bewaardeBoeken.includes(boekId);
export const wisselBoekBewaard = (boekId) => wissel(data.bewaardeBoeken, boekId);

export const gelezenIn = (boekId) => data.gelezen[boekId] ?? [];

export function markeerGelezen(boekId, ideeId) {
  if (gelezenIn(boekId).includes(ideeId)) return;
  data.gelezen[boekId] = [...gelezenIn(boekId), ideeId];
  bewaar();
}

// Je laatste antwoord op een vraag telt.
export function bewaarAntwoord(ideeId, nr, juist) {
  const rij = data.quizscores[ideeId] ?? [];
  rij[nr] = juist ? 1 : 0;
  data.quizscores[ideeId] = rij;
  bewaar();
}

export function scoreVanIdee(idee) {
  const rij = (data.quizscores[idee.id] ?? []).slice(0, idee.quiz.length);
  return {
    juist: rij.filter((x) => x === 1).length,
    beantwoord: rij.filter((x) => x === 1 || x === 0).length,
    totaal: idee.quiz.length,
  };
}

// Opgeteld voor een heel boek.
export function scoreVanBoek(boek) {
  return boek.ideeen.map(scoreVanIdee).reduce(
    (som, s) => ({ juist: som.juist + s.juist, beantwoord: som.beantwoord + s.beantwoord }),
    { juist: 0, beantwoord: 0 });
}
