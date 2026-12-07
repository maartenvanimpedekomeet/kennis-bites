// Opstart en schermwissel.
// De app is één pagina. Het stuk na # in de URL (bv. #/boek/comfort-crisis)
// bepaalt welk scherm getoond wordt. Dat heet "hash-routing".
import { toonBibliotheek, toonBoek } from "./bibliotheek.js";
import { toonIdee } from "./lezer.js";
import { stopStroom } from "./stroom.js";
import { toonHerhaling } from "./herhaalscherm.js";
import { setVanVandaag } from "./herhaling.js";
import { toonStash } from "./stash.js";
import "./thema.js";

const app = document.getElementById("app");

// Het getal bij "Herhalen" bovenaan.
function tekenTeller() {
  const aantal = setVanVandaag().length;
  document.getElementById("herhaal-link").textContent = aantal ? `↻ Herhalen (${aantal})` : "↻ Herhalen";
}

async function toonScherm() {
  const delen = location.hash.replace(/^#\/?/, "").split("/");
  try {
    stopStroom();
    if (delen[0] === "lees" && delen[1]) {
      await toonIdee(app, delen[1], delen[2]);
    } else if (delen[0] === "boek" && delen[1]) {
      await toonBoek(app, delen[1]);
    } else if (delen[0] === "herhalen") {
      await toonHerhaling(app);
    } else if (delen[0] === "bewaard") {
      await toonStash(app);
    } else {
      await toonBibliotheek(app);
    }
  } catch (fout) {
    console.error(fout);
    app.innerHTML = "<p>Er ging iets mis bij het laden. Probeer de pagina te verversen.</p>";
  }
  tekenTeller();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", toonScherm);
toonScherm();
