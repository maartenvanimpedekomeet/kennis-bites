// De leesstroom: elk idee en elke quizvraag is één scherm, en je swipet omhoog
// naar het volgende. Dat "vastklikken" per scherm doet CSS (scroll-snap).
// Na het gekozen boek loopt de stroom door met de andere boeken.
import { veilig, laadJson } from "./hulp.js";
import { maakVraag } from "./quiz.js";
import { scoreVanIdee, markeerGelezen, isBewaard, wisselBewaard } from "./opslag.js";

// Eén toetsenbordluisteraar tegelijk, anders stapelen ze zich op.
let toetsLuisteraar = null;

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
  // Eerst het gekozen boek, daarna de rest.
  const volgorde = [...klaar.slice(start), ...klaar.slice(0, start)];
  const reeks = await Promise.all(volgorde.map((b) => laadJson(`data/${b.id}.json`)));

  stopLezer();
  document.body.classList.add("leest");
  app.innerHTML = `
    <div class="lezer">
      <div class="lezer-boven">
        <a class="terug"></a>
        <span class="teller"></span>
        <nav class="bolletjes" aria-label="Voortgang"></nav>
      </div>
      <div class="stroom"></div>
      <button type="button" class="verder" aria-label="Volgend scherm">↓</button>
    </div>`;

  const lezer = app.querySelector(".lezer");
  const stroom = app.querySelector(".stroom");
  const schermen = []; // { element, boek, index } in de volgorde van de stroom
  const overzichten = []; // functies die een scoreoverzicht opnieuw tekenen

  function nieuwScherm(boek, index, klasse = "") {
    const element = document.createElement("section");
    element.className = `scherm ${klasse}`;
    element.style.setProperty("--kleur", boek.kleur);
    stroom.append(element);
    schermen.push({ element, boek, index });
    return element;
  }

  reeks.forEach((boek, boekNr) => {
    if (boekNr > 0) {
      nieuwScherm(boek, 0).innerHTML = `
        <div class="boek-kop" style="background:${boek.kleur}">
          <p class="klein">Volgend boek</p>
          <h2>${veilig(boek.titel)}</h2>
          <p>${veilig(boek.auteur)}</p>
        </div>`;
    }
    boek.ideeen.forEach((idee, index) => {
      nieuwScherm(boek, index, "idee").innerHTML = `
        <article class="kaartje">
          <button type="button" class="ster" data-idee="${idee.id}" aria-label="Bewaar dit idee"></button>
          <h1>${veilig(idee.kop)}</h1>
          <p class="kernzin">${veilig(idee.kernzin)}</p>
          <p class="uitleg">${veilig(idee.uitleg)}</p>
          <div class="voorbeeld"><strong>Voorbeeld</strong><p>${veilig(idee.voorbeeld)}</p></div>
          <div class="onthoud"><strong>Onthoud</strong><p>${veilig(idee.onthoud)}</p></div>
        </article>`;
      idee.quiz.forEach((_, nr) => {
        maakVraag(nieuwScherm(boek, index), idee, nr, () => overzichten.forEach((teken) => teken()));
      });
    });
    const overzicht = nieuwScherm(boek, boek.ideeen.length - 1);
    const teken = () => tekenOverzicht(overzicht, boek);
    overzichten.push(teken);
    teken();
  });

  nieuwScherm(reeks[reeks.length - 1], reeks[reeks.length - 1].ideeen.length - 1).innerHTML = `
    <article class="kaartje">
      <h2>Je bent helemaal rond</h2>
      <p>Je hebt alle boeken gezien.</p>
      <a class="knop" href="#/">Naar de bibliotheek</a>
    </article>`;

  stroom.querySelectorAll(".ster").forEach(tekenSter);
  stroom.addEventListener("click", (e) => {
    const knop = e.target.closest(".ster");
    if (!knop) return;
    wisselBewaard(knop.dataset.idee);
    // Hetzelfde idee kan maar één keer in de stroom staan, dus enkel deze ster.
    tekenSter(knop);
  });

  // Welk scherm staat in beeld? Het laatste dat boven het midden begint.
  let huidig = -1;
  function werkBij() {
    const midden = stroom.scrollTop + stroom.clientHeight / 2;
    let nu = 0;
    schermen.forEach((s, i) => { if (s.element.offsetTop <= midden) nu = i; });
    if (nu === huidig) return;
    huidig = nu;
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

  const rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function ga(i) {
    const doel = schermen[Math.min(Math.max(i, 0), schermen.length - 1)];
    stroom.scrollTo({ top: doel.element.offsetTop, behavior: rustig ? "auto" : "smooth" });
  }
  const zoek = (id, index) =>
    schermen.findIndex((s) => s.boek.id === id && s.index === index && s.element.classList.contains("idee"));

  stroom.addEventListener("scroll", werkBij, { passive: true });
  lezer.querySelector(".verder").addEventListener("click", () => ga(huidig + 1));
  lezer.querySelector(".bolletjes").addEventListener("click", (e) => {
    const knop = e.target.closest("button");
    if (knop) ga(zoek(knop.dataset.boek, Number(knop.dataset.index)));
  });

  toetsLuisteraar = (e) => {
    if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); ga(huidig + 1); }
    if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); ga(huidig - 1); }
  };
  document.addEventListener("keydown", toetsLuisteraar);

  // Beginnen bij het gevraagde idee (het adres telt vanaf 1).
  const eerste = reeks[0];
  const index = Math.min(Math.max(parseInt(nummer, 10) || 1, 1), eerste.ideeen.length) - 1;
  stroom.scrollTop = schermen[zoek(eerste.id, index)].element.offsetTop;
  werkBij();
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

// Opruimen als we het leesscherm verlaten.
export function stopLezer() {
  clearTimeout(leesTimer);
  document.body.classList.remove("leest");
  if (toetsLuisteraar) {
    document.removeEventListener("keydown", toetsLuisteraar);
    toetsLuisteraar = null;
  }
}
