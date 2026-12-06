// Overzicht van de boeken (met filter en zoekveld) en de pagina van één boek.

// Kleine hulpfunctie: maakt tekst veilig om in HTML te plaatsen.
function veilig(tekst) {
  const d = document.createElement("div");
  d.textContent = tekst;
  return d.innerHTML;
}

async function laadJson(pad) {
  const antwoord = await fetch(pad);
  if (!antwoord.ok) throw new Error(`Kon ${pad} niet laden`);
  return antwoord.json();
}

export async function toonBibliotheek(app) {
  const { categorieen, boeken } = await laadJson("data/boeken.json");
  // De app toont alleen gecontroleerde boeken.
  const beschikbaar = boeken.filter((b) => b.gecontroleerd);
  let gekozen = "alle";
  let zoek = "";

  app.innerHTML = `
    <h1>Bibliotheek</h1>
    <div class="filters">
      <input id="zoek" type="search" placeholder="Zoek op titel" aria-label="Zoek op titel">
      <div id="categorieen" class="chips" role="group" aria-label="Categorie"></div>
    </div>
    <div id="rooster" class="rooster"></div>`;

  const rooster = app.querySelector("#rooster");
  const chips = app.querySelector("#categorieen");

  function tekenChips() {
    const alle = { alle: "Alles", ...categorieen };
    chips.innerHTML = Object.entries(alle)
      .map(([sleutel, naam]) =>
        `<button class="chip" data-cat="${sleutel}" aria-pressed="${sleutel === gekozen}">${veilig(naam)}</button>`)
      .join("");
  }

  function tekenBoeken() {
    const lijst = beschikbaar.filter((b) =>
      (gekozen === "alle" || b.categorie === gekozen) &&
      b.titel.toLowerCase().includes(zoek.toLowerCase()));
    rooster.innerHTML = lijst.length
      ? lijst.map((b) => `
        <a class="boek" href="#/boek/${b.id}" style="background:${b.kleur}">
          <span class="boek-cat">${veilig(categorieen[b.categorie] ?? b.categorie)}</span>
          <span class="boek-titel">${veilig(b.titel)}</span>
          <span class="boek-auteur">${veilig(b.auteur)}</span>
          <span class="boek-aantal">${b.aantalIdeeen} ideeën</span>
        </a>`).join("")
      : "<p>Geen boeken gevonden.</p>";
  }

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

  app.innerHTML = `
    <a class="terug" href="#/">← Bibliotheek</a>
    <section class="boek-kop" style="background:${boek.kleur}">
      <h1>${veilig(boek.titel)}</h1>
      <p>${veilig(boek.auteur)}</p>
      <p class="klein">${veilig(boek.uitgave.uitgever)}, ${boek.uitgave.jaar}</p>
    </section>
    <p class="inleiding">${veilig(boek.inleiding)}</p>
    <a class="knop knop-groot" href="#/lees/${boek.id}/1">Start met lezen</a>
    <h2>Ideeën (${boek.ideeen.length})</h2>
    <ol class="ideeenlijst">
      ${boek.ideeen.map((i) => `
        <li><a class="idee-link" href="#/lees/${boek.id}/${boek.ideeen.indexOf(i) + 1}">
            <span class="idee-kop">${veilig(i.kop)}</span>
            <span class="idee-kern">${veilig(i.kernzin)}</span></a></li>`).join("")}
    </ol>
    <details class="bronnen">
      <summary>Bronnen</summary>
      <p>De ideeën zijn in eigen woorden geschreven op basis van deze pagina's. Ze zijn gecontroleerd tegen die bronnen, niet tegen het boek zelf.</p>
      <ul>${bronnen}</ul>
    </details>`;
}
