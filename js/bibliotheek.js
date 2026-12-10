// Overzicht van de boeken (met filter en zoekveld) en de pagina van één boek.

import { veilig, laadJson } from "./hulp.js";
import { tekening } from "./tekeningen.js";
import { toonCovers } from "./covers.js";
import { gelezenIn, laatstGelezen, scoreVanBoek, scoreVanIdee, isBoekBewaard, wisselBoekBewaard, isBewaard } from "./opslag.js";

// Welke tab openstaat, blijft zo wanneer je terugkeert van een boek.
let tab = "lezen";

const isUit = (b) => gelezenIn(b.id).length >= b.aantalIdeeen;
const recentstEerst = (a, b) => laatstGelezen(b.id) - laatstGelezen(a.id);

export async function toonBibliotheek(app) {
  const { categorieen, boeken } = await laadJson("data/boeken.json");
  // De app toont alleen gecontroleerde boeken.
  const beschikbaar = boeken.filter((b) => b.gecontroleerd);
  let gekozen = "alle";
  let zoek = "";

  app.innerHTML = `
    <h1>Bibliotheek</h1>
    <p class="ondertitel">Eén idee per keer. Neem rustig de tijd.</p>
    <div id="tabs" class="tabs" role="group" aria-label="Welke boeken"></div>
    <div id="bezig"></div>
    <div class="filters">
      <input id="zoek" type="search" placeholder="Zoek op titel of auteur" aria-label="Zoek op titel of auteur">
      <div id="categorieen" class="chips" role="group" aria-label="Categorie"></div>
    </div>
    <div id="lijst"></div>`;

  const houder = app.querySelector("#lijst");
  const bovenaan = app.querySelector("#bezig");
  const tabs = app.querySelector("#tabs");
  const chips = app.querySelector("#categorieen");

  function tekenChips() {
    const alle = { alle: "Alles", ...categorieen };
    chips.innerHTML = Object.entries(alle)
      .map(([sleutel, naam]) =>
        `<button class="chip" data-cat="${sleutel}" aria-pressed="${sleutel === gekozen}">${veilig(naam)}</button>`)
      .join("");
  }

  function tekenTabs() {
    const uit = beschikbaar.filter(isUit).length;
    const namen = { lezen: `Te lezen (${beschikbaar.length - uit})`, uit: `Gelezen (${uit})` };
    tabs.innerHTML = Object.entries(namen)
      .map(([sleutel, naam]) =>
        `<button type="button" class="tab" data-tab="${sleutel}" aria-pressed="${sleutel === tab}">${naam}</button>`)
      .join("");
  }

  const kaart = (b) => `
    <a class="boek" href="#/boek/${b.id}" style="--kleur:${b.kleur}"
      data-cover-id="${b.id}" data-titel="${veilig(b.titel)}" data-auteur="${veilig(b.auteur)}">
      ${tekening(b.id)}
      <span class="boek-cat">${veilig(categorieen[b.categorie] ?? b.categorie)}</span>
      <span class="boek-titel">${veilig(b.titel)}</span>
      <span class="boek-auteur">${veilig(b.auteur)}</span>
      <span class="boek-aantal">${gelezenIn(b.id).length} van ${b.aantalIdeeen} ideeën gelezen</span>
      <span class="boek-balk"><span style="width:${(100 * gelezenIn(b.id).length) / b.aantalIdeeen}%"></span></span>
    </a>`;

  const rooster = (boeken) => `<div class="rooster">${boeken.map(kaart).join("")}</div>`;

  const begonnen = (b) => gelezenIn(b.id).length > 0 && !isUit(b);

  // Bovenaan, boven de filters: waar je mee bezig bent, het laatst gelezen eerst.
  function tekenBezig() {
    const boeken = tab === "lezen" ? beschikbaar.filter(begonnen).sort(recentstEerst) : [];
    bovenaan.innerHTML = boeken.length ? `<h2 class="groep">Mee bezig</h2>${rooster(boeken)}` : "";
    toonCovers(bovenaan);
  }

  // Onder de filters: de rest van de gekozen tab.
  function tekenBoeken() {
    const tabBoeken = beschikbaar.filter((b) => (tab === "uit" ? isUit(b) : !isUit(b) && !begonnen(b)));
    const lijst = tabBoeken.filter((b) =>
      (gekozen === "alle" || b.categorie === gekozen) &&
      `${b.titel} ${b.auteur}`.toLowerCase().includes(zoek.toLowerCase()));
    if (tab === "uit") lijst.sort(recentstEerst);
    const kop = tab === "lezen" && bovenaan.innerHTML ? `<h2 class="groep">Nog niet begonnen</h2>` : "";
    const leegTekst = tab === "uit" && !tabBoeken.length
      ? "Nog geen boek helemaal uitgelezen."
      : "Geen boeken gevonden.";
    houder.innerHTML = kop + (lijst.length ? rooster(lijst) : `<p>${leegTekst}</p>`);
    toonCovers(houder);
  }

  tabs.addEventListener("click", (e) => {
    const knop = e.target.closest("button");
    if (!knop) return;
    tab = knop.dataset.tab;
    tekenTabs();
    tekenBezig();
    tekenBoeken();
  });
  chips.addEventListener("click", (e) => {
    const knop = e.target.closest("button");
    if (!knop) return;
    gekozen = knop.dataset.cat;
    tekenChips();
    tekenBoeken();
  });
  app.querySelector("#zoek").addEventListener("input", (e) => {
    zoek = e.target.value;
    tekenBoeken();
  });

  tekenTabs();
  tekenBezig();
  tekenChips();
  tekenBoeken();
}

export async function toonBoek(app, id) {
  const boek = await laadJson(`data/${encodeURIComponent(id)}.json`);
  if (!boek.gecontroleerd) {
    app.innerHTML = `<p>Dit boek is nog niet klaar.</p><a href="#/">Terug naar de bibliotheek</a>`;
    return;
  }
  const bronnen = (boek.bronnen ?? [])
    .map((url) => `<li><a href="${veilig(url)}" target="_blank" rel="noopener">${veilig(new URL(url).hostname)}</a></li>`)
    .join("");

  // Enkel ids die nog in het boek staan, tellen mee.
  const gelezen = new Set(gelezenIn(boek.id));
  const aantal = boek.ideeen.filter((i) => gelezen.has(i.id)).length;
  const score = scoreVanBoek(boek);
  const eersteOngelezen = boek.ideeen.findIndex((i) => !gelezen.has(i.id));
  const startNummer = eersteOngelezen === -1 ? 1 : eersteOngelezen + 1;
  const startTekst = aantal === 0 ? "Start met lezen" : eersteOngelezen === -1 ? "Opnieuw lezen" : "Verder lezen";
  const stand = (idee) => {
    const s = scoreVanIdee(idee);
    return [
      gelezen.has(idee.id) ? "✓ gelezen" : "",
      s.beantwoord ? `quiz ${s.juist}/${s.totaal}` : "",
      isBewaard(idee.id) ? "★ bewaard" : "",
    ].filter(Boolean).join(" · ");
  };

  app.innerHTML = `
    <a class="terug" href="#/">← Bibliotheek</a>
    <section class="boek-kop" style="--kleur:${boek.kleur}"
      data-cover-id="${boek.id}" data-titel="${veilig(boek.titel)}" data-auteur="${veilig(boek.auteur)}">
      ${tekening(boek.id)}
      <h1>${veilig(boek.titel)}</h1>
      <p>${veilig(boek.auteur)}</p>
      <p class="klein">${veilig(boek.uitgave.uitgever)}, ${boek.uitgave.jaar}</p>
    </section>
    <p class="inleiding">${veilig(boek.inleiding)}</p>
    <div class="voortgang">
      <label for="balk">${aantal} van ${boek.ideeen.length} ideeën gelezen</label>
      <progress id="balk" max="${boek.ideeen.length}" value="${aantal}" style="--kleur:${boek.kleur}"></progress>
      <p>${score.beantwoord ? `Quiz: ${score.juist} van ${score.beantwoord} juist` : "Nog geen quizvragen beantwoord"}</p>
    </div>
    <div class="boek-knoppen">
      <a class="knop" href="#/lees/${boek.id}/${startNummer}">${startTekst}</a>
      <button type="button" id="bewaar-boek" class="knop knop-zacht"></button>
    </div>
    <h2>Ideeën (${boek.ideeen.length})</h2>
    <ol class="ideeenlijst">
      ${boek.ideeen.map((i) => `
        <li><a class="idee-link" href="#/lees/${boek.id}/${boek.ideeen.indexOf(i) + 1}">
            <span class="idee-kop">${veilig(i.kop)}</span>
            <span class="idee-kern">${veilig(i.kernzin)}</span>
            <span class="klein">${stand(i)}</span></a></li>`).join("")}
    </ol>
    <details class="bronnen">
      <summary>Bronnen</summary>
      ${bronnen
        ? `<p>De ideeën zijn in eigen woorden geschreven op basis van deze pagina's. Ze zijn gecontroleerd tegen die bronnen, niet tegen het boek zelf.${boek.controle ? " " + veilig(boek.controle) : ""}</p>
      <ul>${bronnen}</ul>`
        : `<p>${veilig(boek.controle ?? "Niet gecontroleerd tegen bronnen.")} Lees het boek zelf voor de volledige uitleg.</p>`}
    </details>`;

  toonCovers(app);
  const bewaarKnop = app.querySelector("#bewaar-boek");
  const tekenKnop = () => {
    const aan = isBoekBewaard(boek.id);
    bewaarKnop.textContent = aan ? "★ Boek bewaard" : "☆ Bewaar boek";
    bewaarKnop.setAttribute("aria-pressed", aan);
  };
  bewaarKnop.addEventListener("click", () => { wisselBoekBewaard(boek.id); tekenKnop(); });
  tekenKnop();
}
