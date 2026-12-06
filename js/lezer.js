// Ideekaartjes tonen: één idee per scherm, met voortgangsbolletjes en een Volgende-knop.
// De quiz na elk idee komt in fase 3.

function veilig(tekst) {
  const d = document.createElement("div");
  d.textContent = tekst;
  return d.innerHTML;
}

// Eén toetsenbordluisteraar tegelijk, anders stapelen ze zich op bij elk nieuw scherm.
let toetsLuisteraar = null;

export async function toonIdee(app, boekId, nummer) {
  const antwoord = await fetch(`data/${encodeURIComponent(boekId)}.json`);
  if (!antwoord.ok) throw new Error("Boek niet gevonden");
  const boek = await antwoord.json();
  if (!boek.gecontroleerd) {
    app.innerHTML = `<p>Dit boek is nog niet klaar.</p><a href="#/">Terug naar de bibliotheek</a>`;
    return;
  }

  const totaal = boek.ideeen.length;
  // Het adres telt vanaf 1; in de lijst begint het bij 0.
  const index = Math.min(Math.max(parseInt(nummer, 10) || 1, 1), totaal) - 1;
  const idee = boek.ideeen[index];
  const isLaatste = index === totaal - 1;
  const adres = (n) => `#/lees/${boek.id}/${n}`;
  const volgendeAdres = isLaatste ? `#/boek/${boek.id}` : adres(index + 2);
  const vorigeAdres = index > 0 ? adres(index) : null;

  const bolletjes = boek.ideeen
    .map((_, i) => {
      const stand = i < index ? "gedaan" : i === index ? "nu" : "";
      return `<a class="bolletje ${stand}" href="${adres(i + 1)}" aria-label="Idee ${i + 1}"${i === index ? ' aria-current="step"' : ""}></a>`;
    })
    .join("");

  app.innerHTML = `
    <div class="lezer" style="--kleur:${boek.kleur}">
      <div class="lezer-boven">
        <a class="terug" href="#/boek/${boek.id}">← ${veilig(boek.titel)}</a>
        <span class="teller">Idee ${index + 1} van ${totaal}</span>
      </div>
      <nav class="bolletjes" aria-label="Voortgang">${bolletjes}</nav>
      <article class="kaartje">
        <h1>${veilig(idee.kop)}</h1>
        <p class="kernzin">${veilig(idee.kernzin)}</p>
        <p class="uitleg">${veilig(idee.uitleg)}</p>
        <div class="voorbeeld"><strong>Voorbeeld</strong><p>${veilig(idee.voorbeeld)}</p></div>
        <div class="onthoud"><strong>Onthoud</strong><p>${veilig(idee.onthoud)}</p></div>
      </article>
      <div class="lezer-knoppen">
        ${vorigeAdres ? `<a class="knop knop-zacht" href="${vorigeAdres}">Vorige</a>` : "<span></span>"}
        <a class="knop" href="${volgendeAdres}">${isLaatste ? "Klaar met lezen" : "Volgende"}</a>
      </div>
    </div>`;

  // Pijltjestoetsen: bedienen zonder muis.
  if (toetsLuisteraar) document.removeEventListener("keydown", toetsLuisteraar);
  toetsLuisteraar = (e) => {
    if (e.key === "ArrowRight") location.hash = volgendeAdres;
    if (e.key === "ArrowLeft" && vorigeAdres) location.hash = vorigeAdres;
  };
  document.addEventListener("keydown", toetsLuisteraar);
  app.querySelector("h1").setAttribute("tabindex", "-1");
  app.querySelector("h1").focus({ preventScroll: true });
}

// Opruimen als we het leesscherm verlaten.
export function stopLezer() {
  if (toetsLuisteraar) {
    document.removeEventListener("keydown", toetsLuisteraar);
    toetsLuisteraar = null;
  }
}
