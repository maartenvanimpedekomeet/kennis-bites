// De leesstroom: elk idee en elke quizvraag is één scherm, en je swipet omhoog
// naar het volgende. Dat "vastklikken" per scherm doet CSS (scroll-snap).
// Na het gekozen boek loopt de stroom door met de volgende boeken.
import { veilig, laadJson } from "./hulp.js";
import { maakVraag } from "./quiz.js";
import { tekening } from "./tekeningen.js";
import { maakStroom, bijStoppen } from "./stroom.js";
import { maakRonde, volgBewaard } from "./herhaling.js";
import { scoreVanIdee, markeerGelezen, isBewaard, wisselBewaard } from "./opslag.js";

// Niet alle boeken tegelijk laden: dat wordt traag op een gsm.
const BOEKEN_IN_STROOM = 3;

// Een idee telt pas als gelezen als het even in beeld blijft.
// Zo telt razendsnel voorbij swipen niet mee.
const LEESTIJD_MS = 2000;
let leesTimer = null;

function tekenSter(knop) {
  const aan = isBewaard(knop.dataset.idee);
  knop.textContent = aan ? "★" : "☆";
  knop.setAttribute("aria-pressed", aan);
}

export async function toonIdee(app, boekId, nummer) {
  const { boeken } = await laadJson("data/boeken.json");
  const klaar = boeken.filter((b) => b.gecontroleerd);
  const start = klaar.findIndex((b) => b.id === boekId);
  if (start === -1) {
    app.innerHTML = `<p>Dit boek is nog niet klaar.</p><a href="#/">Terug naar de bibliotheek</a>`;
    return;
  }
  // Eerst het gekozen boek, daarna de volgende.
  const volgorde = [...klaar.slice(start), ...klaar.slice(0, start)].slice(0, BOEKEN_IN_STROOM);
  const reeks = await Promise.all(volgorde.map((b) => laadJson(`data/${b.id}.json`)));

  const schermen = []; // { element, boek, index } in de volgorde van de stroom
  const overzichten = []; // functies die een scoreoverzicht opnieuw tekenen
  const { lezer, stroom, nieuwScherm: maakScherm, ga, begin } = maakStroom(app, bijScherm);
  bijStoppen(() => clearTimeout(leesTimer));

  function nieuwScherm(boek, index, klasse = "") {
    const element = maakScherm(boek.kleur, klasse);
    schermen.push({ element, boek, index });
    return element;
  }

  reeks.forEach((boek, boekNr) => {
    if (boekNr > 0) {
      nieuwScherm(boek, 0).innerHTML = `
        <div class="boek-kop" style="--kleur:${boek.kleur}">
          ${tekening(boek.id)}
          <p class="klein">Volgend boek</p>
          <h2>${veilig(boek.titel)}</h2>
          <p>${veilig(boek.auteur)}</p>
        </div>`;
    }
    boek.ideeen.forEach((idee, index) => {
      nieuwScherm(boek, index, "idee").innerHTML = `
        <article class="kaartje">
          <button type="button" class="ster" data-idee="${idee.id}" aria-label="Bewaar dit idee"></button>
          <p class="kaart-merk">${tekening(boek.id)}<span>Idee ${index + 1}</span></p>
          <h1>${veilig(idee.kop)}</h1>
          <p class="kernzin">${veilig(idee.kernzin)}</p>
          <p class="uitleg">${veilig(idee.uitleg)}</p>
          <div class="voorbeeld"><strong>Voorbeeld</strong><p>${veilig(idee.voorbeeld)}</p></div>
          <div class="onthoud"><strong>Onthoud</strong><p>${veilig(idee.onthoud)}</p></div>
        </article>`;
      const ronde = maakRonde(idee);
      idee.quiz.forEach((_, nr) => {
        maakVraag(nieuwScherm(boek, index), idee, nr, (juist) => {
          ronde(nr, juist);
          overzichten.forEach((teken) => teken());
        });
      });
    });
    const overzicht = nieuwScherm(boek, boek.ideeen.length - 1);
    const teken = () => tekenOverzicht(overzicht, boek);
    overzichten.push(teken);
    teken();
  });

  nieuwScherm(reeks[reeks.length - 1], reeks[reeks.length - 1].ideeen.length - 1).innerHTML = `
    <article class="kaartje">
      <h2>Tijd voor een pauze</h2>
      <p>Wil je verder? Kies een volgend boek in de bibliotheek.</p>
      <a class="knop" href="#/">Naar de bibliotheek</a>
    </article>`;

  stroom.querySelectorAll(".ster").forEach(tekenSter);
  stroom.addEventListener("click", (e) => {
    const knop = e.target.closest(".ster");
    if (!knop) return;
    wisselBewaard(knop.dataset.idee);
    volgBewaard(knop.dataset.idee);
    // Hetzelfde idee kan maar één keer in de stroom staan, dus enkel deze ster.
    tekenSter(knop);
  });

  function bijScherm(nu) {
    const { element, boek, index } = schermen[nu];
    clearTimeout(leesTimer);
    if (element.classList.contains("idee")) {
      leesTimer = setTimeout(() => markeerGelezen(boek.id, boek.ideeen[index].id), LEESTIJD_MS);
    }
    lezer.style.setProperty("--kleur", boek.kleur);
    const terug = lezer.querySelector(".terug");
    terug.href = `#/boek/${boek.id}`;
    terug.textContent = `← ${boek.titel}`;
    lezer.querySelector(".teller").textContent = `Idee ${index + 1} van ${boek.ideeen.length}`;
    lezer.querySelector(".bolletjes").innerHTML = boek.ideeen
      .map((_, i) => {
        const stand = i < index ? "gedaan" : i === index ? "nu" : "";
        return `<button type="button" class="bolletje ${stand}" data-boek="${boek.id}" data-index="${i}" aria-label="Idee ${i + 1}"></button>`;
      })
      .join("");
    // Het adres mee aanpassen (zonder het scherm opnieuw op te bouwen),
    // zodat je na herladen op dezelfde plek zit.
    history.replaceState(null, "", `#/lees/${boek.id}/${index + 1}`);
  }

  const zoek = (id, index) =>
    schermen.findIndex((x) => x.boek.id === id && x.index === index && x.element.classList.contains("idee"));
  lezer.querySelector(".bolletjes").addEventListener("click", (e) => {
    const knop = e.target.closest("button");
    if (knop) ga(zoek(knop.dataset.boek, Number(knop.dataset.index)));
  });

  // Beginnen bij het gevraagde idee (het adres telt vanaf 1).
  const eerste = reeks[0];
  const index = Math.min(Math.max(parseInt(nummer, 10) || 1, 1), eerste.ideeen.length) - 1;
  begin(zoek(eerste.id, index));
}

function tekenOverzicht(scherm, boek) {
  let juist = 0;
  let totaal = 0;
  const regels = boek.ideeen.map((idee) => {
    const s = scoreVanIdee(idee);
    juist += s.juist;
    totaal += s.totaal;
    const stand = s.beantwoord === 0 ? "–" : `${s.juist}/${s.totaal}`;
    return `<li><span>${veilig(idee.kop)}</span><strong>${stand}</strong></li>`;
  });
  scherm.innerHTML = `
    <article class="kaartje">
      <h2>Je score voor ${veilig(boek.titel)}</h2>
      <p class="kernzin">${juist} van ${totaal} juist</p>
      <ul class="scores">${regels.join("")}</ul>
      <p class="hint">Swipe omhoog om verder te gaan.</p>
    </article>`;
}
