// Narrative events. Each page: { text, choices: [{ label, desc, cond(run, api), go(run, api) -> pageKey | undefined }] }
// api: gold(n), hp(n), maxHp(n), heal(n), addCard(id), addCurse(), relic(rarity|id), equip(), draught(), pick(mode, n),
//      fight(foes, opts), rnd(), ri(a,b), classCards(rarity, n), offerCards(list)
import { R } from '../engine/registry.js';

const E = (o) => o;

R.add('event', [
  E({ id: 'weeping_shrine', acts: [1, 2, 3], title: 'The Weeping Shrine', art: 'shrine',
    pages: {
      start: { text: 'A roadside shrine to a saint nobody remembers. Black wax weeps from her eyes and pools at her feet, still warm.',
        choices: [
          { label: 'Pray', desc: 'Lose 5 HP. Remove a card from your deck.', go(r, a) { a.hp(-5); a.pick('remove', 1); return 'prayed'; } },
          { label: 'Collect the wax', desc: 'Gain a random draught.', go(r, a) { a.draught(); return 'wax'; } },
          { label: 'Leave', desc: '', go() {} },
        ] },
      prayed: { text: 'Something you were carrying is gone. You feel lighter, and a little emptier.', choices: [{ label: 'Continue', go() {} }] },
      wax: { text: 'The wax hardens into a little vial in your palm. The saint does not seem to mind.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'lantern_peddler', acts: [1], title: 'The Lantern Peddler', art: 'peddler',
    pages: {
      start: { text: 'A peddler with lanterns where his eyes should be. "Everything has a price," he says, "and I take it in light."',
        choices: [
          { label: 'Buy an eye', desc: 'Lose 7 Max HP. Gain a random uncommon relic.', go(r, a) { a.maxHp(-7); a.relic('uncommon'); return 'bought'; } },
          { label: 'Buy a lantern', desc: 'Pay 45 gold. Gain 2 draughts.', cond: (r) => r.gold >= 45, go(r, a) { a.gold(-45); a.draught(); a.draught(); return 'bought'; } },
          { label: 'Leave', go() {} },
        ] },
      bought: { text: '"Pleasure," he says, and walks into the trees. The lanterns stay behind for a while after he is gone.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'fungal_feast', acts: [1], title: 'A Fungal Feast', art: 'mushrooms',
    pages: {
      start: { text: 'A ring of mushrooms glows a gentle, inviting pink. Your stomach growls. Something under the soil purrs back.',
        choices: [
          { label: 'Eat your fill', desc: 'Heal 20 HP. Become cursed with Gnawing Rot.', go(r, a) { a.heal(20); a.addCard('gnawing_rot'); return 'ate'; } },
          { label: 'Nibble one', desc: 'Gain 4 Max HP.', go(r, a) { a.maxHp(4); return 'nibble'; } },
          { label: 'Leave', go() {} },
        ] },
      ate: { text: 'Delicious. Something in your gut keeps eating after you have stopped.', choices: [{ label: 'Continue', go() {} }] },
      nibble: { text: 'Warmth spreads to your fingertips. You feel sturdier, and only slightly spotted.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'starving_pilgrim', acts: [1, 2], title: 'The Starving Pilgrim', art: 'pilgrim',
    pages: {
      start: { text: 'A pilgrim sits by the road, ribs like a birdcage. "Alms," she whispers. "Alms for the road."',
        choices: [
          { label: 'Give 30 gold', desc: 'Gain a random relic.', cond: (r) => r.gold >= 30, go(r, a) { a.gold(-30); a.relic('common'); return 'gave'; } },
          { label: 'Share your blood', desc: 'Lose 6 HP. Upgrade 2 random cards.', go(r, a) { a.hp(-6); a.upgradeRandom(2); return 'blood'; } },
          { label: 'Walk past', go() {} },
        ] },
      gave: { text: 'She presses a trinket into your hand. "It was my husband\'s. He would want it walking."', choices: [{ label: 'Continue', go() {} }] },
      blood: { text: 'She drinks. Her eyes clear. She tells you things about your own techniques you did not know.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'bone_dice', acts: [1, 2, 3], title: 'Bones at the Crossroads', art: 'dice',
    pages: {
      start: { text: 'Three skeletons play knucklebones on a tombstone. One gestures at the empty seat.',
        choices: [
          { label: 'Wager 40 gold', desc: 'Roll against the dead. Win 100 gold or lose your stake.', cond: (r) => r.gold >= 40, go(r, a) { a.gold(-40); if (a.rnd() < 0.45) { a.gold(100); return 'won'; } return 'lost'; } },
          { label: 'Wager your blood', desc: 'Lose 10 HP. 50%: gain a rare card of your choice.', go(r, a) { a.hp(-10); if (a.rnd() < 0.5) { a.offerCards(a.classCards('rare', 3)); return 'won2'; } return 'lost'; } },
          { label: 'Decline', go() {} },
        ] },
      won: { text: 'The skeletons clatter in what you hope is applause.', choices: [{ label: 'Continue', go() {} }] },
      won2: { text: 'The dead pay their debts. They always have.', choices: [{ label: 'Continue', go() {} }] },
      lost: { text: 'The bones roll snake eyes. The skeletons laugh without lungs.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'mirror_pool', acts: [1, 2, 3], title: 'The Mirror Pool', art: 'pool',
    pages: {
      start: { text: 'A still pool shows your reflection, but it is holding something you are not.',
        choices: [
          { label: 'Reach in', desc: 'Duplicate a card in your deck.', go(r, a) { a.pick('duplicate', 1); return 'done'; } },
          { label: 'Drink', desc: 'Heal 8 HP.', go(r, a) { a.heal(8); return 'done'; } },
        ] },
      done: { text: 'The surface stills. Your reflection smiles a moment after you do.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'crossroads_hag', acts: [1, 2, 3], title: 'The Crossroads Hag', art: 'hag',
    pages: {
      start: { text: '"Change is a gift," croaks a hag in a coat of crow feathers. "Give me two of yours and I\'ll give you two of mine."',
        choices: [
          { label: 'Accept', desc: 'Transform 2 cards into random cards of your class.', go(r, a) { a.pick('transform', 2); return 'done'; } },
          { label: 'Ask for a blessing', desc: 'Upgrade 3 random cards. Gain Regret.', go(r, a) { a.upgradeRandom(3); a.addCard('regret'); return 'done'; } },
          { label: 'Refuse', go() {} },
        ] },
      done: { text: 'She cackles and folds herself into a crow. Your deck feels unfamiliar in your hands.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'drowned_reliquary', acts: [2], title: 'The Drowned Reliquary', art: 'reliquary',
    pages: {
      start: { text: 'A reliquary lies under black water. Something gold glints inside. Something else moves around it.',
        choices: [
          { label: 'Reach in', desc: '60%: gain a relic. Otherwise lose 12 HP and gain Doubt.', go(r, a) { if (a.rnd() < 0.6) { a.relic(); return 'got'; } a.hp(-12); a.addCard('doubt'); return 'bit'; } },
          { label: 'Fish with a card', desc: 'Remove a card from your deck. Gain 40 gold.', go(r, a) { a.pick('remove', 1); a.gold(40); return 'fished'; } },
          { label: 'Leave', go() {} },
        ] },
      got: { text: 'Your fingers close around it. The water lets go, reluctantly.', choices: [{ label: 'Continue', go() {} }] },
      bit: { text: 'Teeth. So many teeth. You pull back empty and bleeding, and suddenly unsure of everything.', choices: [{ label: 'Continue', go() {} }] },
      fished: { text: 'The water takes your offering and gives up a few coins in exchange.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'sunken_library', acts: [2], title: 'The Sunken Library', art: 'library',
    pages: {
      start: { text: 'Shelves of drowned books, their ink floating in the water like smoke. One tome is still dry.',
        choices: [
          { label: 'Read the tome', desc: 'Lose 8 HP. Choose 1 of 3 cards of your class.', go(r, a) { a.hp(-8); a.offerCards(a.classCards('uncommon+', 3)); return 'read'; } },
          { label: 'Rest among the shelves', desc: 'Heal 12 HP.', go(r, a) { a.heal(12); return 'rest'; } },
        ] },
      read: { text: 'The words crawl off the page and into your hands.', choices: [{ label: 'Continue', go() {} }] },
      rest: { text: 'You sleep. You dream in someone else\'s handwriting.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'choir_of_bells', acts: [2], title: 'The Choir of Bells', art: 'bells',
    pages: {
      start: { text: 'A hundred tiny bells hang from a dead tree, ringing though there is no wind. One of them is ringing for you.',
        choices: [
          { label: 'Take your bell', desc: 'Lose 8 HP. Gain a random equipment.', go(r, a) { a.hp(-8); a.equip(); return 'took'; } },
          { label: 'Listen', desc: 'Upgrade a card.', go(r, a) { a.pick('upgrade', 1); return 'listened'; } },
        ] },
      took: { text: 'The tree screams. The bell in your hand turns into something heavier.', choices: [{ label: 'Continue', go() {} }] },
      listened: { text: 'The song teaches you something. You will forget the melody but not the lesson.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'kings_statue', acts: [3], title: "The King's Statue", art: 'statue',
    pages: {
      start: { text: 'A colossal statue of the Sun-King, half sunk in earth. One eye is a fist-sized gold coin.',
        choices: [
          { label: 'Pry out the eye', desc: 'Gain 130 gold. Gain Leaden Dread.', go(r, a) { a.gold(130); a.addCard('leaden_dread'); return 'pried'; } },
          { label: 'Kneel', desc: 'Remove a Curse from your deck (if any). Heal 10.', go(r, a) { a.heal(10); a.pick('removeCurse', 1); return 'knelt'; } },
          { label: 'Leave', go() {} },
        ] },
      pried: { text: 'The statue does not react. You feel watched for the rest of the day anyway.', choices: [{ label: 'Continue', go() {} }] },
      knelt: { text: 'A warmth like late afternoon sun touches your neck, just for a moment.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'forge_of_ash', acts: [3], title: 'The Forge of Ash', art: 'forge',
    pages: {
      start: { text: 'An abandoned forge still burns with grey fire. The anvil is warm and the hammer fits your hand.',
        choices: [
          { label: 'Temper', desc: 'Lose 6 HP. Upgrade 2 cards.', go(r, a) { a.hp(-6); a.pick('upgrade', 2); return 'done'; } },
          { label: 'Burn', desc: 'Remove a card from your deck.', go(r, a) { a.pick('remove', 1); return 'done'; } },
        ] },
      done: { text: 'The grey fire dims, satisfied.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'wandering_knight', acts: [1, 2, 3], title: 'The Wandering Knight', art: 'knight',
    pages: {
      start: { text: 'A knight in drowned armour blocks the path. "Prove yourself," he says, "or share my fire."',
        choices: [
          { label: 'Duel him', desc: 'Fight an elite. Win a relic.', go(r, a) { a.fight(['mire_knight'], { elite: true }); } },
          { label: 'Share his fire', desc: 'Heal 15 HP.', go(r, a) { a.heal(15); return 'fire'; } },
        ] },
      fire: { text: 'He tells you about the road before it flooded. You both pretend he is still alive.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'whispering_well', acts: [1, 2, 3], title: 'The Whispering Well', art: 'well',
    pages: {
      start: { text: 'The well whispers your name, then a number. It seems to be asking for coins.',
        choices: [
          { label: 'Throw 20 gold', desc: 'Something will come back up.', cond: (r) => r.gold >= 20, go(r, a) { a.gold(-20); const x = a.rnd(); if (x < 0.35) { a.draught(); } else if (x < 0.7) { a.upgradeRandom(1); } else if (x < 0.85) { a.relic('common'); } return 'thrown'; } },
          { label: 'Shout back', desc: 'Gain 1 Max HP.', go(r, a) { a.maxHp(1); return 'shout'; } },
        ] },
      thrown: { text: 'Something rattles up out of the dark.', choices: [{ label: 'Continue', go() {} }] },
      shout: { text: 'The well is quiet for a long time. Then it says your name again, more respectfully.', choices: [{ label: 'Continue', go() {} }] },
    } }),
]);

// Character shrines (map node "Shrine") — one per character.
R.add('event', [
  E({ id: 'shrine_hexwife', shrine: 'hexwife', title: 'The Thorn Altar', art: 'altar_thorn',
    pages: { start: { text: 'Brambles have grown into the shape of an altar. They lean toward you, the way flowers lean toward light.',
      choices: [
        { label: 'Bleed on it', desc: 'Lose 6 HP. Choose a rare Hexwife card.', go(r, a) { a.hp(-6); a.offerCards(a.classCards('rare', 3)); } },
        { label: 'Weave a charm', desc: 'Gain the Crow Skull relic (or a random relic).', go(r, a) { a.relic(r.relics.some((x) => x.id === 'crow_skull') ? 'common' : 'crow_skull'); } },
      ] } } }),
  E({ id: 'shrine_bellmonk', shrine: 'bellmonk', title: 'The Silent Belfry', art: 'belfry',
    pages: { start: { text: 'A ruined belfry with no bell. Orrin\'s bell hums in sympathy.',
      choices: [
        { label: 'Ring your bell', desc: 'Upgrade all Ember Palms and Stone Stances.', go(r, a) { for (const c of r.deck) if (c.id === 'ember_palm' || c.id === 'stone_stance') c.up = 1; } },
        { label: 'Meditate', desc: 'Choose a rare Bellmonk card.', go(r, a) { a.offerCards(a.classCards('rare', 3)); } },
      ] } } }),
  E({ id: 'shrine_gravecaller', shrine: 'gravecaller', title: 'The Open Grave', art: 'grave',
    pages: { start: { text: 'A fresh grave, dug for someone who has not died yet. The headstone is blank. Sable knows what that means.',
      choices: [
        { label: 'Fill it', desc: 'Remove 2 cards from your deck.', go(r, a) { a.pick('remove', 2); } },
        { label: 'Raise what is in it', desc: 'Lose 8 HP. Choose a rare Gravecaller card.', go(r, a) { a.hp(-8); a.offerCards(a.classCards('rare', 3)); } },
      ] } } }),
  E({ id: 'shrine_twiceborn', shrine: 'twiceborn', title: 'The Glass Chapel', art: 'chapel',
    pages: { start: { text: 'A chapel of mirrors. In every one, Ysolde\'s other half waves.',
      choices: [
        { label: 'Wave back', desc: 'Gain 6 Max HP.', go(r, a) { a.maxHp(6); } },
        { label: 'Step through', desc: 'Lose 7 HP. Choose a rare Twice-Born card.', go(r, a) { a.hp(-7); a.offerCards(a.classCards('rare', 3)); } },
      ] } } }),
  E({ id: 'shrine_diviner', shrine: 'diviner', title: 'The Augur\'s Table', art: 'augur',
    pages: { start: { text: 'An oracle\'s table, set for one. The bones on it are already arranged in your favour.',
      choices: [
        { label: 'Read them', desc: 'Choose a rare Diviner card.', go(r, a) { a.offerCards(a.classCards('rare', 3)); } },
        { label: 'Pocket them', desc: 'Gain 60 gold and a draught.', go(r, a) { a.gold(60); a.draught(); } },
      ] } } }),
]);
