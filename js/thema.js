// Licht of donker. Zolang je niets kiest, volgt de app de instelling van je toestel.
// De allereerste kleurkeuze gebeurt in index.html, zodat het scherm niet eerst wit flitst.
const SLEUTEL = "kennis-bites-thema";
const wortel = document.documentElement;
const toestel = matchMedia("(prefers-color-scheme: dark)");

export const themaKnop = '<button type="button" class="thema-knop"></button>';

export function tekenThemaKnoppen() {
  const donker = wortel.dataset.thema === "donker";
  document.querySelectorAll(".thema-knop").forEach((knop) => {
    knop.textContent = donker ? "☀️" : "🌙";
    knop.setAttribute("aria-label", donker ? "Lichte modus" : "Donkere modus");
  });
  // Kleur van de balk van de browser rond de app.
  document.querySelector('meta[name="theme-color"]').content = donker ? "#141312" : "#f6f2ea";
}

function zet(thema) {
  wortel.dataset.thema = thema;
  tekenThemaKnoppen();
}

function gekozen() {
  try { return localStorage.getItem(SLEUTEL); } catch { return null; }
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".thema-knop")) return;
  const nieuw = wortel.dataset.thema === "donker" ? "licht" : "donker";
  try { localStorage.setItem(SLEUTEL, nieuw); } catch { /* dan geldt de keuze enkel nu */ }
  zet(nieuw);
});

toestel.addEventListener("change", () => {
  if (!gekozen()) zet(toestel.matches ? "donker" : "licht");
});

tekenThemaKnoppen();
