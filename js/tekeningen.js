// Eigen lijntekeningen, één per boek. Geen echte omslagfoto's.
const VORMEN = {
  // bergen met een zon
  "comfort-crisis": '<path d="M4 38 18 16l8 12 5-7 13 17z"/><circle cx="35" cy="11" r="4"/>',
  // twee tekstballonnen
  "youre-not-listening": '<path d="M6 9h24v17H17l-7 6v-6H6z"/><path d="M34 18h8v16h-4v6l-7-6H20v-4"/>',
  // een lus die zich herhaalt
  "power-of-habit": '<path d="M38 20a15 15 0 0 0-27-5"/><path d="M10 28a15 15 0 0 0 27 5"/><path d="M10 6v10h10"/><path d="M38 42V32H28"/>',
  // een hart
  "science-of-trust": '<path d="M24 40S7 30 7 18a9 9 0 0 1 17-4 9 9 0 0 1 17 4c0 12-17 22-17 22z"/>',
  // een glimlach
  "how-to-talk-to-anyone": '<circle cx="24" cy="24" r="17"/><path d="M16 29q8 8 16 0"/><path d="M18 19v1M30 19v1"/>',
  // twee mensen
  "how-to-win-friends": '<circle cx="16" cy="15" r="6"/><circle cx="33" cy="17" r="5"/><path d="M5 39c0-15 22-15 22 0M29 28c8-3 14 2 14 11"/>',
  // een hek met een poort
  "boundaries": '<path d="M7 40V14l4-5 4 5v26M33 40V14l4-5 4 5v26M15 20h18M15 33h18M24 20v13"/>',
  // een kompas
  "notes-on-being-a-man": '<circle cx="24" cy="24" r="17"/><path d="M31 17 27 27 17 31l4-10z"/>',
};
const BOEK = '<path d="M8 10c6-3 12-2 16 2 4-4 10-5 16-2v28c-6-3-12-2-16 2-4-4-10-5-16-2z"/><path d="M24 12v28"/>';

export function tekening(boekId) {
  return `<svg class="tekening" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VORMEN[boekId] ?? BOEK}</svg>`;
}
