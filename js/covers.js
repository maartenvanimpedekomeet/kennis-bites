// Boekomslagen: worden opgezocht bij Open Library en bewaard in de browser.
// Lukt het niet (offline, geen omslag), dan blijft de eigen tekening staan.

const SLEUTEL = "kb-covers-v1";
let cache = {};
try { cache = JSON.parse(localStorage.getItem(SLEUTEL)) ?? {}; } catch { cache = {}; }
const lopend = new Map();

const bewaar = () => { try { localStorage.setItem(SLEUTEL, JSON.stringify(cache)); } catch { /* vol of geblokkeerd */ } };

async function zoek(id, titel, auteur) {
  const eerste = auteur.split(/ en |,/)[0].trim();
  const url = "https://openlibrary.org/search.json?limit=5&fields=cover_i,title&" +
    new URLSearchParams({ title: titel, author: eerste });
  const antwoord = await fetch(url);
  if (!antwoord.ok) throw new Error("zoeken mislukt");
  const { docs = [] } = await antwoord.json();
  const norm = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const treffer = docs.find((d) => d.cover_i && norm(d.title).startsWith(norm(titel).slice(0, 12)));
  cache[id] = treffer ? `https://covers.openlibrary.org/b/id/${treffer.cover_i}-M.jpg` : "";
  bewaar();
  return cache[id];
}

function coverUrl(id, titel, auteur) {
  if (id in cache) return Promise.resolve(cache[id]);
  if (!lopend.has(id)) {
    lopend.set(id, zoek(id, titel, auteur).catch(() => "").finally(() => lopend.delete(id)));
  }
  return lopend.get(id);
}

// Zoekt in `root` alle elementen met data-cover-id en zet er een omslag in.
export function toonCovers(root) {
  root.querySelectorAll("[data-cover-id]").forEach(async (el) => {
    const { coverId, titel, auteur } = el.dataset;
    const url = await coverUrl(coverId, titel, auteur);
    if (!url || !el.isConnected) return;
    const img = new Image();
    img.className = "cover";
    img.alt = `Omslag van ${titel}`;
    img.addEventListener("load", () => {
      if (!el.isConnected || el.querySelector(".cover")) return;
      el.append(img);
      el.classList.add("heeft-cover");
    });
    img.src = url;
  });
}
