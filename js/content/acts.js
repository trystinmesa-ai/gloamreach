// Acts: environment, encounter pools, bosses. Plus Vigils (difficulty) and Omens (challenge modifiers).
export const ACTS = [
  { n: 1, id: 'mirewood', name: 'The Mirewood', sub: 'Act I', rows: 12,
    intro: 'The road into Gloamreach drowns in a forest that never dries. Lanterns float between the trees. None of them are held by anyone.',
    easy: [['mossling', 'mossling'], ['gloom_moth', 'gloom_moth'], ['thornhound'], ['bog_wretch']],
    hard: [['lanternjaw'], ['rotcap'], ['thornhound', 'thornhound'], ['hollow_pilgrim'], ['mossling', 'mossling', 'mossling'], ['gloom_moth', 'gloom_moth', 'gloom_moth'], ['bog_wretch', 'mossling'], ['hollow_pilgrim', 'gloom_moth']],
    elites: [['antlered_thing'], ['mire_knight'], ['willow_wight']],
    bosses: ['sporemother', 'hollow_stag'] },
  { n: 2, id: 'cloister', name: 'The Sunken Cloister', sub: 'Act II', rows: 12,
    intro: 'Beneath the forest lies the abbey that sank with the sun. Candles still burn underwater. The choir is still singing.',
    easy: [['chorister', 'chorister'], ['candle_wraith'], ['ink_eel', 'ink_eel'], ['bellmite', 'bellmite', 'bellmite']],
    hard: [['barnacle_monk'], ['salt_saint', 'chorister'], ['candle_wraith', 'ink_eel'], ['bellmite', 'bellmite', 'bellmite', 'bellmite'], ['barnacle_monk', 'bellmite'], ['salt_saint', 'candle_wraith'], ['chorister', 'chorister', 'chorister']],
    elites: [['abbot_of_salt'], ['gargoyle_l', 'gargoyle_r'], ['reliquary_golem']],
    bosses: ['drowned_bell', 'mother_leech'] },
  { n: 3, id: 'crown', name: 'The Hollow Crown', sub: 'Act III', rows: 12,
    intro: 'Below the water, the old capital sleeps in the earth, warm as an ember. Somewhere beneath the throne, something is beating.',
    easy: [['ember_imp', 'ember_imp', 'ember_imp'], ['shadow_courtier', 'shadow_courtier'], ['mole_priest', 'ember_imp']],
    hard: [['crown_sentinel'], ['gilded_husk'], ['root_wyrm'], ['crown_sentinel', 'mole_priest'], ['shadow_courtier', 'gilded_husk'], ['root_wyrm', 'ember_imp'], ['mole_priest', 'mole_priest', 'ember_imp']],
    elites: [['faceless_herald'], ['ossuary_knight'], ['gloamhound_alpha']],
    bosses: ['pale_shadow', 'ashen_colossus'] },
  { n: 4, id: 'heart', name: 'The Gloam Heart', sub: 'Finale', rows: 2, final: true,
    intro: 'The throne room is gone. In its place: a cavern, red and pulsing. The Heart is waiting.',
    easy: [], hard: [], elites: [], bosses: ['gloam_heart'] },
];

// Each Vigil adds one rule on top of all the ones before it.
export const VIGILS = [
  { n: 1, name: 'Hunted', text: 'More elites roam the map.' },
  { n: 2, name: 'Sharper Teeth', text: 'Normal enemies deal 10% more damage.' },
  { n: 3, name: 'Proud Champions', text: 'Elites have 12% more HP and deal 10% more damage.' },
  { n: 4, name: 'Heavy Crowns', text: 'Bosses have 10% more HP and deal 10% more damage.' },
  { n: 5, name: 'Restless Road', text: 'You heal much less between acts (40% of missing HP instead of 70%).' },
  { n: 6, name: 'Heavy Heart', text: 'Start each run with a Doubt curse and no draught.' },
  { n: 7, name: 'Thick Hides', text: 'Normal enemies have 12% more HP.' },
  { n: 8, name: 'Lean Times', text: 'Gain 25% less gold. Reward cards are upgraded half as often.' },
  { n: 9, name: 'The Dark Learns', text: 'Elites and bosses start each fight with 15 Block and 1 Sigil.' },
  { n: 10, name: 'The Longest Night', text: 'There is no last campfire, and the Gloam Heart has 10% more HP.' },
];

export const OMENS = [
  { id: 'glass_soul', name: 'Glass Soul', text: 'Your Max HP is halved. Start with a random rare relic.' },
  { id: 'hoarder', name: "Hoarder's Curse", text: 'Every card you take from a reward is added 3 times.' },
  { id: 'cursed_start', name: 'Cursed Birth', text: 'Start with 3 random curses and a random boss relic.' },
  { id: 'elite_hunt', name: 'Elite Hunt', text: 'Many more elites appear. Elites drop an extra relic.' },
];
