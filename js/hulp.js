// Kleine hulpfuncties die meerdere bestanden nodig hebben.

// Maakt tekst veilig om in HTML te plaatsen.
export function veilig(tekst) {
  const d = document.createElement("div");
  d.textContent = tekst;
  return d.innerHTML;
}

export async function laadJson(pad) {
  const antwoord = await fetch(pad);
  if (!antwoord.ok) throw new Error(`Kon ${pad} niet laden`);
  return antwoord.json();
}
