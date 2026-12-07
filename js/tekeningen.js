// Eigen lijntekeningen, één per boek. Geen echte omslagfoto's.
const VORMEN = {
  // bergen met een zon
  "comfort-crisis": '<path d="M4 38 18 16l8 12 5-7 13 17z"/><circle cx="35" cy="11" r="4"/>',
  // twee tekstballonnen
  "youre-not-listening": '<path d="M6 9h24v17H17l-7 6v-6H6z"/><path d="M34 18h8v16h-4v6l-7-6H20v-4"/>',
  // een lus die zich herhaalt
  "power-of-habit": '<path d="M38 20a15 15 0 0 0-27-5"/><path d="M10 28a15 15 0 0 0 27 5"/><path d="M10 6v10h10"/><path d="M38 42V32H28"/>',
};
const BOEK = '<path d="M8 10c6-3 12-2 16 2 4-4 10-5 16-2v28c-6-3-12-2-16 2-4-4-10-5-16-2z"/><path d="M24 12v28"/>';

export function tekening(boekId) {
  return `<svg class="tekening" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VORMEN[boekId] ?? BOEK}</svg>`;
}
