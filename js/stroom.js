// Het swipe-kader: schermvullend, één onderdeel per keer.
// Gebruikt door de leesstroom en door het herhaalscherm.

import { themaKnop, tekenThemaKnoppen } from "./thema.js";

// Eén toetsenbordluisteraar tegelijk, anders stapelen ze zich op.
let toetsLuisteraar = null;
let opruimen = [];

// bijScherm(i) wordt opgeroepen telkens een ander scherm in beeld komt.
export function maakStroom(app, bijScherm) {
  stopStroom();
  document.body.classList.add("leest");
  app.innerHTML = `
    <div class="lezer">
      <div class="lezer-boven">
        <a class="terug"></a>
        <span class="lezer-rechts"><span class="teller"></span>${themaKnop}</span>
        <nav class="bolletjes" aria-label="Voortgang"></nav>
      </div>
      <div class="stroom"></div>
      <button type="button" class="verder" aria-label="Volgend scherm">↓</button>
    </div>`;

  tekenThemaKnoppen();
  const lezer = app.querySelector(".lezer");
  const stroom = app.querySelector(".stroom");
  let huidig = -1;

  function nieuwScherm(kleur, klasse = "") {
    const element = document.createElement("section");
    element.className = `scherm ${klasse}`;
    element.style.setProperty("--kleur", kleur);
    stroom.append(element);
    return element;
  }

  // Welk scherm staat in beeld? Het laatste dat boven het midden begint.
  function werkBij() {
    const midden = stroom.scrollTop + stroom.clientHeight / 2;
    let nu = 0;
    [...stroom.children].forEach((el, i) => { if (el.offsetTop <= midden) nu = i; });
    if (nu === huidig) return;
    huidig = nu;
    bijScherm(nu);
  }

  const rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function ga(i) {
    const doel = stroom.children[Math.min(Math.max(i, 0), stroom.children.length - 1)];
    stroom.scrollTo({ top: doel.offsetTop, behavior: rustig ? "auto" : "smooth" });
  }

  // Meteen op een scherm beginnen, zonder animatie.
  function begin(i = 0) {
    stroom.scrollTop = stroom.children[i].offsetTop;
    werkBij();
  }

  stroom.addEventListener("scroll", werkBij, { passive: true });
  lezer.querySelector(".verder").addEventListener("click", () => ga(huidig + 1));
  toetsLuisteraar = (e) => {
    if (["ArrowDown", "ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); ga(huidig + 1); }
    if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); ga(huidig - 1); }
  };
  document.addEventListener("keydown", toetsLuisteraar);

  return { lezer, stroom, nieuwScherm, ga, begin };
}

// Een functie die moet draaien als we de stroom verlaten (bv. een timer stoppen).
export function bijStoppen(functie) {
  opruimen.push(functie);
}

export function stopStroom() {
  opruimen.forEach((f) => f());
  opruimen = [];
  document.body.classList.remove("leest");
  if (toetsLuisteraar) {
    document.removeEventListener("keydown", toetsLuisteraar);
    toetsLuisteraar = null;
  }
}
