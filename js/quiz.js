// Quizvragen tonen en nakijken.
import { veilig } from "./hulp.js";

// Scores per idee. Ze blijven enkel bestaan tot je de pagina herlaadt;
// echt bewaren (localStorage) komt in fase 4.
const scores = new Map(); // idee-id -> Map(vraagnummer -> true/false)

// Het eerste antwoord telt. Zo blijft de score eerlijk als je terugscrolt.
function bewaarAntwoord(ideeId, nr, juist) {
  if (!scores.has(ideeId)) scores.set(ideeId, new Map());
  if (!scores.get(ideeId).has(nr)) scores.get(ideeId).set(nr, juist);
}

export function scoreVanIdee(idee) {
  const antwoorden = scores.get(idee.id);
  return {
    juist: antwoorden ? [...antwoorden.values()].filter(Boolean).length : 0,
    beantwoord: antwoorden ? antwoorden.size : 0,
    totaal: idee.quiz.length,
  };
}

// Zet de volgorde van een lijst door elkaar (Fisher-Yates).
function schud(lijst) {
  const kopie = [...lijst];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie;
}

// Vult één scherm met één vraag. naAntwoord() wordt opgeroepen na het kiezen.
export function maakVraag(scherm, idee, nr, naAntwoord) {
  const vraag = idee.quiz[nr];
  // De opties staan telkens in een andere volgorde, zodat je de plaats niet onthoudt.
  const opties = schud(vraag.opties.map((tekst, i) => ({ tekst, juist: i === vraag.juist })));
  const meer = idee.quiz.length > 1 ? ` ${nr + 1} van ${idee.quiz.length}` : "";

  scherm.innerHTML = `
    <article class="kaartje">
      <p class="label">Quiz${meer} · ${veilig(idee.kop)}</p>
      <h2 class="vraag">${veilig(vraag.vraag)}</h2>
      <div class="opties">
        ${opties.map((o, i) => `<button type="button" class="optie" data-i="${i}">${veilig(o.tekst)}</button>`).join("")}
      </div>
      <div class="feedback" role="status"></div>
    </article>`;

  const knoppen = [...scherm.querySelectorAll(".optie")];
  scherm.querySelector(".opties").addEventListener("click", (e) => {
    const knop = e.target.closest("button");
    if (!knop || knop.disabled) return;
    const keuze = opties[Number(knop.dataset.i)];

    knoppen.forEach((k, i) => {
      k.disabled = true;
      if (opties[i].juist) k.classList.add("juist");
    });
    if (!keuze.juist) knop.classList.add("fout");

    scherm.querySelector(".feedback").innerHTML = `
      <p><strong>${keuze.juist ? "✓ Juist." : "✗ Niet juist."}</strong> ${veilig(vraag.feedback)}</p>
      ${keuze.juist ? "" : `<p class="nogeens"><strong>Nog eens:</strong> ${veilig(idee.kernzin)}</p>`}
      <p class="hint">Swipe omhoog om verder te gaan.</p>`;

    bewaarAntwoord(idee.id, nr, keuze.juist);
    naAntwoord();
  });
}
