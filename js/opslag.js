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
    laatst: {},         // boek-id -> tijdstip waarop je er het laatst in las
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

// Eenmalige herstelling: bij deze vragen stond het verkeerde antwoord als juist.
// Wat je toen scoorde, klopt dus niet. We wissen enkel die scores.
const HERSTELD = {
  "comfort-crisis-03": [0], "comfort-crisis-04": [1], "comfort-crisis-05": [1],
  "comfort-crisis-06": [0], "comfort-crisis-07": [0], "comfort-crisis-08": [0],
  "youre-not-listening-01": [0], "youre-not-listening-02": [0], "youre-not-listening-03": [0, 1],
  "youre-not-listening-04": [0], "youre-not-listening-05": [0], "youre-not-listening-06": [0],
  "youre-not-listening-07": [0], "youre-not-listening-08": [0],
  "power-of-habit-01": [0, 1], "power-of-habit-04": [0], "power-of-habit-06": [0],
  "power-of-habit-08": [0],
};

if (!data.quizHersteld) {
  for (const [id, vragen] of Object.entries(HERSTELD)) {
    const rij = data.quizscores[id];
    if (!rij || !vragen.some((nr) => rij[nr] === 0 || rij[nr] === 1)) continue;
    for (const nr of vragen) if (nr < rij.length) rij[nr] = null;
    // Ook uit de herhaling, tenzij je het idee zelf met een ster bewaarde
    // of een andere vraag ervan echt fout had.
    const item = data.herhaling?.[id];
    if (!item || rij.includes(0)) continue;
    if (data.bewaard.includes(id)) Object.assign(item, { vak: 1, fout: false });
    else delete data.herhaling[id];
  }
  data.quizHersteld = true;
  bewaar();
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
  data.laatst[boekId] = Date.now(); // ook bij herlezen
  if (!gelezenIn(boekId).includes(ideeId)) data.gelezen[boekId] = [...gelezenIn(boekId), ideeId];
  bewaar();
}

// Voor het sorteren: hoe hoger, hoe recenter je erin las. 0 = nog nooit.
// Wat je las vóór we het tijdstip bijhielden, krijgt de volgorde waarin je eraan begon.
export const laatstGelezen = (boekId) =>
  data.laatst[boekId] ?? Object.keys(data.gelezen).indexOf(boekId) + 1;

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
