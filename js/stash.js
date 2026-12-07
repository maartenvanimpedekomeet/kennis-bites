// Overzicht van wat je bewaarde ("stash").
import { veilig, laadJson } from "./hulp.js";
import { isBewaard, wisselBewaard, isBoekBewaard, wisselBoekBewaard } from "./opslag.js";
import { volgBewaard } from "./herhaling.js";

export async function toonStash(app) {
  const { boeken } = await laadJson("data/boeken.json");
  const alle = await Promise.all(
    boeken.filter((b) => b.gecontroleerd).map((b) => laadJson(`data/${b.id}.json`)));

  function teken() {
    const mijnBoeken = alle.filter((b) => isBoekBewaard(b.id));
    const mijnIdeeen = alle.flatMap((boek) => boek.ideeen
      .map((idee, i) => ({ boek, idee, nummer: i + 1 }))
      .filter((x) => isBewaard(x.idee.id)));

    const boekRegels = mijnBoeken.map((b) => `
      <li><a class="idee-link" href="#/boek/${b.id}">
            <span class="idee-kop">${veilig(b.titel)}</span>
            <span class="idee-kern">${veilig(b.auteur)}</span></a>
          <button type="button" class="chip" data-boek="${b.id}">Verwijder</button></li>`).join("");
    const ideeRegels = mijnIdeeen.map(({ boek, idee, nummer }) => `
      <li><a class="idee-link" href="#/lees/${boek.id}/${nummer}">
            <span class="idee-kop">${veilig(idee.kop)}</span>
            <span class="idee-kern">${veilig(idee.kernzin)}</span>
            <span class="klein">${veilig(boek.titel)}</span></a>
          <button type="button" class="chip" data-idee="${idee.id}">Verwijder</button></li>`).join("");

    app.innerHTML = `
      <h1>Bewaard</h1>
      <h2>Ideeën (${mijnIdeeen.length})</h2>
      ${ideeRegels ? `<ul class="bewaardlijst">${ideeRegels}</ul>`
        : "<p>Nog niets. Tik tijdens het lezen op de ster van een idee.</p>"}
      <h2>Boeken (${mijnBoeken.length})</h2>
      ${boekRegels ? `<ul class="bewaardlijst">${boekRegels}</ul>`
        : "<p>Nog niets. Je kan een boek bewaren op zijn pagina.</p>"}`;

    app.querySelectorAll("button[data-idee]").forEach((knop) =>
      knop.addEventListener("click", () => { wisselBewaard(knop.dataset.idee); volgBewaard(knop.dataset.idee); teken(); }));
    app.querySelectorAll("button[data-boek]").forEach((knop) =>
      knop.addEventListener("click", () => { wisselBoekBewaard(knop.dataset.boek); teken(); }));
  }

  teken();
}
