// Het scherm "Herhalen": eerst de vraag, zonder het kaartje.
// Zelf het antwoord ophalen uit je geheugen werkt beter dan opnieuw lezen.
import { veilig, laadJson } from "./hulp.js";
import { maakStroom } from "./stroom.js";
import { maakVraag } from "./quiz.js";
import { setVanVandaag, maakRonde, aantalGedaanVandaag, eerstvolgendeDatum, datum, PER_DAG } from "./herhaling.js";

function wanneer() {
  const d = eerstvolgendeDatum();
  if (!d) return "Er zit nog niets in je herhaling. Een fout antwoord of een ster zet een idee erin.";
  if (aantalGedaanVandaag() >= PER_DAG) return `Je set van ${PER_DAG} voor vandaag is klaar. Morgen is er een nieuwe.`;
  if (d <= datum()) return "Er staat nog iets klaar.";
  if (d === datum(1)) return "Morgen is er weer iets te herhalen.";
  const [jaar, maand, dag] = d.split("-");
  return `De volgende herhaling is op ${Number(dag)}/${Number(maand)}/${jaar}.`;
}

export async function toonHerhaling(app) {
  const { boeken } = await laadJson("data/boeken.json");
  const alle = await Promise.all(
    boeken.filter((b) => b.gecontroleerd).map((b) => laadJson(`data/${b.id}.json`)));
  const perId = new Map(alle.flatMap((boek) =>
    boek.ideeen.map((idee, i) => [idee.id, { boek, idee, nummer: i + 1 }])));

  const ids = setVanVandaag((id) => perId.has(id));
  if (!ids.length) {
    app.innerHTML = `
      <h1>Herhalen</h1>
      <p>Niets te doen nu. ${wanneer()}</p>
      <a class="knop" href="#/">Naar de bibliotheek</a>`;
    return;
  }

  const standen = []; // per scherm: welk idee van de set
  const { lezer, nieuwScherm, begin } = maakStroom(app, (i) => {
    const nr = standen[i] ?? ids.length - 1;
    lezer.querySelector(".teller").textContent = `Herhaling ${nr + 1} van ${ids.length}`;
    lezer.style.setProperty("--kleur", perId.get(ids[nr]).boek.kleur);
  });
  const terug = lezer.querySelector(".terug");
  terug.href = "#/";
  terug.textContent = "← Bibliotheek";

  ids.forEach((id, setNr) => {
    const { boek, idee, nummer } = perId.get(id);
    const ronde = maakRonde(idee, true);
    idee.quiz.forEach((_, nr) => {
      const scherm = nieuwScherm(boek.kleur);
      standen.push(setNr);
      maakVraag(scherm, idee, nr, (juist) => {
        ronde(nr, juist);
        scherm.querySelector(".feedback").insertAdjacentHTML("beforeend",
          `<p><a href="#/lees/${boek.id}/${nummer}">Lees het kaartje opnieuw</a> (${veilig(boek.titel)})</p>`);
      });
    });
  });

  nieuwScherm(perId.get(ids[ids.length - 1]).boek.kleur).innerHTML = `
    <article class="kaartje">
      <h2>Einde van de herhaling</h2>
      <p>Heb je alles beantwoord? Dan komen de juiste ideeën later terug en de foute morgen.</p>
      <p>Overgeslagen vragen blijven klaarstaan.</p>
      <a class="knop" href="#/">Naar de bibliotheek</a>
    </article>`;
  begin();
}
