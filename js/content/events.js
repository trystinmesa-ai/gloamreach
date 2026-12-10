// Narrative events. Each page: { text, choices: [{ label, desc, cond(run, api), go(run, api) -> pageKey | undefined }] }
// api: gold(n), hp(n), maxHp(n), heal(n), addCard(id), addCurse(), relic(rarity|id), equip(), draught(), pick(mode, n),
//      fight(foes or null for a fight from this act, { elite, bonus: relic rarity }), loseCard(), loseRelic(), rnd(), ri(a,b), classCards(rarity, n), offerCards(list)
import { R } from '../engine/registry.js';

const E = (o) => o;
// Every event is one of four kinds, so a ? is never a sure thing:
//   gift (all good), trade (pay for power), gamble (odds are always printed), trap (no way out free).
const hale = (n) => (r) => r.hp > n; // you cannot pay with blood you do not have
const rich = (n) => (r) => r.gold >= n;
const end = (text) => ({ text, choices: [{ label: 'Continue', go() {} }] });

R.add('event', [
  E({ id: 'weeping_shrine', acts: [1, 2, 3], title: 'The Weeping Shrine', art: 'shrine',
    pages: {
      start: { text: 'A roadside shrine to a saint nobody remembers. Black wax weeps from her eyes and pools at her feet, still warm.',
        choices: [
          { label: 'Pray', desc: 'Lose 5 HP. Remove a card from your deck.', cond: hale(5), go(r, a) { a.hp(-5); a.pick('remove', 1); return 'prayed'; } },
          { label: 'Collect the wax', desc: 'Gain a random draught.', go(r, a) { a.draught(); return 'wax'; } },
          { label: 'Steal the offerings', desc: 'Gain 75 gold. Gain a random Curse.', go(r, a) { a.gold(75); a.addCurse(); return 'stole'; } },
          { label: 'Leave', desc: '', go() {} },
        ] },
      prayed: { text: 'Something you were carrying is gone. You feel lighter, and a little emptier.', choices: [{ label: 'Continue', go() {} }] },
      stole: end('The coins are warm. Her head has turned to watch you go.'),
      wax: { text: 'The wax hardens into a little vial in your palm. The saint does not seem to mind.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'lantern_peddler', acts: [1], title: 'The Lantern Peddler', art: 'peddler',
    pages: {
      start: { text: 'A peddler with lanterns where his eyes should be. "Everything has a price," he says, "and I take it in light."',
        choices: [
          { label: 'Buy an eye', desc: 'Lose 7 Max HP. Gain a random uncommon relic.', go(r, a) { a.maxHp(-7); a.relic('uncommon'); return 'bought'; } },
          { label: 'Buy both eyes', desc: 'Lose 14 Max HP. Gain a random rare relic.', go(r, a) { a.maxHp(-14); a.relic('rare'); return 'bought'; } },
          { label: 'Buy a lantern', desc: 'Pay 45 gold. Gain 2 draughts.', cond: (r) => r.gold >= 45, go(r, a) { a.gold(-45); a.draught(); a.draught(); return 'bought'; } },
          { label: 'Leave', go() {} },
        ] },
      bought: { text: '"Pleasure," he says, and walks into the trees. The lanterns stay behind for a while after he is gone.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'fungal_feast', acts: [1], title: 'A Fungal Feast', art: 'mushrooms',
    pages: {
      start: { text: 'A ring of mushrooms glows a gentle, inviting pink. Your stomach growls. Something under the soil purrs back.',
        choices: [
          { label: 'Eat your fill', desc: 'Heal to full. Become cursed with Gnawing Rot.', go(r, a) { a.heal(999); a.addCard('gnawing_rot'); return 'ate'; } },
          { label: 'Nibble one', desc: '65%: gain 7 Max HP. Otherwise lose 9 HP.', go(r, a) { if (a.rnd() < 0.65) { a.maxHp(7); return 'nibble'; } a.hp(-9); return 'sick'; } },
          { label: 'Leave', go() {} },
        ] },
      ate: { text: 'Delicious. Something in your gut keeps eating after you have stopped.', choices: [{ label: 'Continue', go() {} }] },
      sick: end('It was the other kind. You spend an hour on your knees, and the soil laughs.'),
      nibble: { text: 'Warmth spreads to your fingertips. You feel sturdier, and only slightly spotted.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'starving_pilgrim', acts: [1, 2], title: 'The Starving Pilgrim', art: 'pilgrim',
    pages: {
      start: { text: 'A pilgrim sits by the road, ribs like a birdcage. "Alms," she whispers. "Alms for the road."',
        choices: [
          { label: 'Give 50 gold', desc: 'Gain a random common relic.', cond: rich(50), go(r, a) { a.gold(-50); a.relic('common'); return 'gave'; } },
          { label: 'Share your blood', desc: 'Lose 8 HP. Upgrade 2 random cards.', cond: hale(8), go(r, a) { a.hp(-8); a.upgradeRandom(2); return 'blood'; } },
          { label: 'Walk past', go() {} },
        ] },
      gave: { text: 'She presses a trinket into your hand. "It was my husband\'s. He would want it walking."', choices: [{ label: 'Continue', go() {} }] },
      blood: { text: 'She drinks. Her eyes clear. She tells you things about your own techniques you did not know.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'bone_dice', acts: [1, 2, 3], title: 'Bones at the Crossroads', art: 'dice',
    pages: {
      start: { text: 'Three skeletons play knucklebones on a tombstone. One gestures at the empty seat.',
        choices: [
          { label: 'Wager 40 gold', desc: 'Roll against the dead. 45%: win 110 gold. Otherwise lose your stake.', cond: (r) => r.gold >= 40, go(r, a) { a.gold(-40); if (a.rnd() < 0.45) { a.gold(110); return 'won'; } return 'lost'; } },
          { label: 'Wager your blood', desc: 'Lose 8 HP. 55%: gain a rare card of your choice.', cond: hale(8), go(r, a) { a.hp(-8); if (a.rnd() < 0.55) { a.offerCards(a.classCards('rare', 3)); return 'won2'; } return 'lost'; } },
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
          { label: 'Drink', desc: 'Heal 12 HP.', go(r, a) { a.heal(12); return 'done'; } },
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
          { label: 'Reach in', desc: '65%: gain a relic. Otherwise lose 12 HP and gain Doubt.', go(r, a) { if (a.rnd() < 0.65) { a.relic(); return 'got'; } a.hp(-12); a.addCard('doubt'); return 'bit'; } },
          { label: 'Fish with a card', desc: 'Remove a card from your deck.', go(r, a) { a.pick('remove', 1); return 'fished'; } },
          { label: 'Leave', go() {} },
        ] },
      got: { text: 'Your fingers close around it. The water lets go, reluctantly. There is something bigger underneath.', choices: [
        { label: 'Reach deeper', desc: '40%: gain a rare relic. Otherwise lose 16 HP and gain Doubt.', go(r, a) { if (a.rnd() < 0.4) { a.relic('rare'); return 'deep'; } a.hp(-16); a.addCard('doubt'); return 'bit'; } },
        { label: 'Take what you have and go', go() {} },
      ] },
      deep: end('It comes up streaming black water, heavy as a child. The thing that was moving has gone very still.'),
      bit: { text: 'Teeth. So many teeth. You pull back empty and bleeding, and suddenly unsure of everything.', choices: [{ label: 'Continue', go() {} }] },
      fished: { text: 'The water takes your offering and gives up a long, slow breath in exchange.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'sunken_library', acts: [2], title: 'The Sunken Library', art: 'library',
    pages: {
      start: { text: 'Shelves of drowned books, their ink floating in the water like smoke. One tome is still dry.',
        choices: [
          { label: 'Read the tome', desc: 'Lose 7 HP. Choose 1 of 3 uncommon or rare cards.', cond: hale(7), go(r, a) { a.hp(-7); a.offerCards(a.classCards('uncommon+', 3)); return 'read'; } },
          { label: 'Rest among the shelves', desc: 'Heal 12 HP.', go(r, a) { a.heal(12); return 'rest'; } },
        ] },
      read: { text: 'The words crawl off the page and into your hands.', choices: [{ label: 'Continue', go() {} }] },
      rest: { text: 'You sleep. You dream in someone else\'s handwriting.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'choir_of_bells', acts: [2], title: 'The Choir of Bells', art: 'bells',
    pages: {
      start: { text: 'A hundred tiny bells hang from a dead tree, ringing though there is no wind. One of them is ringing for you.',
        choices: [
          { label: 'Take your bell', desc: 'Lose 8 HP. Gain a random equipment.', cond: hale(8), go(r, a) { a.hp(-8); a.equip(); return 'took'; } },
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
          { label: 'Kneel', desc: 'Remove a Curse from your deck (if any). Heal 14 HP.', go(r, a) { a.heal(14); a.pick('removeCurse', 1); return 'knelt'; } },
          { label: 'Leave', go() {} },
        ] },
      pried: { text: 'The statue does not react. You feel watched for the rest of the day anyway.', choices: [{ label: 'Continue', go() {} }] },
      knelt: { text: 'A warmth like late afternoon sun touches your neck, just for a moment.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'forge_of_ash', acts: [3], title: 'The Forge of Ash', art: 'forge',
    pages: {
      start: { text: 'An abandoned forge still burns with grey fire. The anvil is warm and the hammer fits your hand.',
        choices: [
          { label: 'Temper', desc: 'Lose 6 HP. Upgrade 2 cards.', cond: hale(6), go(r, a) { a.hp(-6); a.pick('upgrade', 2); return 'done'; } },
          { label: 'Burn', desc: 'Remove a card from your deck.', go(r, a) { a.pick('remove', 1); return 'done'; } },
        ] },
      done: { text: 'The grey fire dims, satisfied.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'wandering_knight', acts: [1, 2, 3], title: 'The Wandering Knight', art: 'knight',
    pages: {
      start: { text: 'A knight in drowned armour blocks the path. "Prove yourself," he says, "or share my fire."',
        choices: [
          { label: 'Duel him', desc: 'Fight an elite from this act, for elite rewards.', go(r, a) { a.fight(r.act === 1 ? ['mire_knight'] : null, { elite: true }); } },
          { label: 'Share his fire', desc: 'Heal 12 HP.', go(r, a) { a.heal(12); return 'fire'; } },
        ] },
      fire: { text: 'He tells you about the road before it flooded. You both pretend he is still alive.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  E({ id: 'whispering_well', acts: [1, 2, 3], title: 'The Whispering Well', art: 'well',
    pages: {
      start: { text: 'The well whispers your name, then a number. It seems to be asking for coins.',
        choices: [
          { label: 'Throw 20 gold', desc: '35%: a draught. 35%: a random card is upgraded. 15%: a common relic. 15%: nothing.', cond: rich(20), go(r, a) { a.gold(-20); const x = a.rnd(); if (x < 0.35) { a.draught(); return 'vial'; } if (x < 0.7) { a.upgradeRandom(1); return 'learn'; } if (x < 0.85) { a.relic('common'); return 'thrown'; } return 'none'; } },
          { label: 'Shout back', desc: 'Gain 2 Max HP.', go(r, a) { a.maxHp(2); return 'shout'; } },
        ] },
      vial: end('A stoppered vial bobs up on water that was not there before.'),
      learn: end('The well explains, at length, what you have been doing wrong. One of your cards feels sharper.'),
      none: end('You wait a long time. There is no splash. Nothing comes back up this time.'),
      thrown: { text: 'Something rattles up out of the dark, and it is yours now.', choices: [{ label: 'Continue', go() {} }] },
      shout: { text: 'The well is quiet for a long time. Then it says your name again, more respectfully.', choices: [{ label: 'Continue', go() {} }] },
    } }),
  // ---------------- gifts ----------------
  E({ id: 'lamplighters_cache', acts: [1, 2, 3], title: "The Lamplighter's Cache", prop: 'loot', size: 0.5, art: 'peddler',
    pages: {
      start: { text: 'A lamplighter\'s pack, tucked under a root. A note is pinned to it: "Too heavy. Take one thing. Leave the rest for whoever is behind you."',
        choices: [
          { label: 'Take the purse', desc: 'Gain 80 gold.', go(r, a) { a.gold(80); return 'done'; } },
          { label: 'Take the keepsake', desc: 'Gain a random common relic.', go(r, a) { a.relic('common'); return 'done'; } },
          { label: 'Take the manual', desc: 'Upgrade 2 cards.', go(r, a) { a.pick('upgrade', 2); return 'done'; } },
        ] },
      done: end('You leave the rest. Somewhere behind you, much later, somebody will be glad.'),
    } }),
  E({ id: 'warm_hearth', acts: [1, 2, 3], title: 'A Fire Left Burning', prop: 'campfire', size: 0.75, art: 'forge',
    pages: {
      start: { text: 'A good fire and nobody at it. There is soup. It is, against all odds, just soup.',
        choices: [
          { label: 'Eat and sleep', desc: 'Heal 25 HP.', go(r, a) { a.heal(25); return 'done'; } },
          { label: 'Eat twice', desc: 'Gain 5 Max HP.', go(r, a) { a.maxHp(5); return 'done'; } },
          { label: 'Feed the fire', desc: 'Remove a card from your deck.', go(r, a) { a.pick('remove', 1); return 'done'; } },
        ] },
      done: end('You bank the coals for the next one, whoever they are.'),
    } }),
  E({ id: 'last_spring', acts: [3], title: 'The Last Spring', prop: 'ev_pool', art: 'pool',
    pages: {
      start: { text: 'Clean water, bubbling up out of the dead city\'s bones. It has no business being here. Neither do you.',
        choices: [
          { label: 'Drink', desc: 'Heal to full.', go(r, a) { a.heal(999); return 'done'; } },
          { label: 'Wash', desc: 'Remove 2 cards from your deck.', go(r, a) { a.pick('remove', 2); return 'done'; } },
          { label: 'Temper your steel', desc: 'Upgrade 2 cards.', go(r, a) { a.pick('upgrade', 2); return 'done'; } },
        ] },
      done: end('When you look back, the spring is dry stone. Perhaps it only had the one mouthful left.'),
    } }),
  // ---------------- trades ----------------
  E({ id: 'blind_broker', acts: [2, 3], title: 'The Blind Broker', prop: 'hollow_pilgrim', art: 'peddler',
    pages: {
      start: { text: '"I deal in things people have stopped needing," says the broker, running cold fingers over your pack. "You have a few."',
        choices: [
          { label: 'Trade a relic', desc: 'Lose a random common or uncommon relic. Gain a random rare relic.', cond: (r) => r.relics.some((x) => ['common', 'uncommon'].includes(R.relic(x.id).rarity)), go(r, a) { a.loseRelic(); a.relic('rare'); return 'done'; } },
          { label: 'Sell your draughts', desc: 'Lose all draughts. Gain 40 gold for each.', cond: (r) => r.draughts.length > 0, go(r, a) { a.gold(40 * r.draughts.length); r.draughts.length = 0; return 'done'; } },
          { label: 'Keep walking', go() {} },
        ] },
      done: end('"You will not miss it," the broker says. You have already forgotten what it was.'),
    } }),
  E({ id: 'pale_bargain', acts: [3], title: 'A Pale Bargain', prop: 'pale_shadow', art: 'statue',
    pages: {
      start: { text: 'A shadow in a crown sits on a throne far too big for it. It cannot stand. "Take it," it begs. "Take it off me. I will give you anything."',
        choices: [
          { label: 'Take the crown', desc: 'Gain a random rare relic. Gain 2 random Curses.', go(r, a) { a.relic('rare'); a.addCurse(); a.addCurse(); return 'took'; } },
          { label: 'Take its hand', desc: 'Lose 10 Max HP. Choose a rare card, then upgrade 2 cards.', go(r, a) { a.maxHp(-10); a.offerCards(a.classCards('rare', 3)); a.pick('upgrade', 2); return 'hand'; } },
          { label: 'Walk around it', go() {} },
        ] },
      took: end('It is so much heavier than it looks. Behind you, something laughs with relief.'),
      hand: end('Its fingers are cold. For a moment you remember every war it ever won.'),
    } }),
  // ---------------- gambles ----------------
  E({ id: 'hungry_altar', acts: [2, 3], title: 'The Hungry Altar', prop: 'ev_altar', art: 'altar_thorn',
    pages: {
      start: { text: 'The altar has a mouth. It is open, and it is patient. "A little," it says. "Only a little."',
        choices: [
          { label: 'Feed it a little', desc: 'Lose 5 HP. Gain 45 gold. It may ask again.', cond: hale(5), go(r, a) { a.hp(-5); a.gold(45); return 'two'; } },
          { label: 'Back away', go() {} },
        ] },
      two: { text: 'Coins spill from between its teeth. "A little more," it says.',
        choices: [
          { label: 'Feed it more', desc: 'Lose 8 HP. Upgrade a card. It may ask again.', cond: hale(8), go(r, a) { a.hp(-8); a.pick('upgrade', 1); return 'three'; } },
          { label: 'Back away', go() {} },
        ] },
      three: { text: 'It has stopped pretending to be an altar. "All of it," it says. "And I will give you what the last one left."',
        choices: [
          { label: 'Give it everything', desc: 'Lose 13 HP. 70%: gain a rare relic. Otherwise gain an uncommon relic and a random Curse.', cond: hale(13), go(r, a) { a.hp(-13); if (a.rnd() < 0.7) { a.relic('rare'); return 'fed'; } a.relic('uncommon'); a.addCurse(); return 'bitten'; } },
          { label: 'Back away', go() {} },
        ] },
      fed: end('It swallows, sighs, and spits out something that shines. Then it goes to sleep.'),
      bitten: end('It gives you what it promised. It also keeps a small piece of you, for later.'),
    } }),
  E({ id: 'chest_in_the_road', acts: [1, 2, 3], title: 'A Chest in the Road', prop: 'chest', size: 0.6, art: 'reliquary',
    pages: {
      start: { text: 'A chest, in the middle of the road, with the key still in the lock. There are scratches around it. They all point inward.',
        choices: [
          { label: 'Open it', desc: '50%: gain a common or uncommon relic. Otherwise fight whatever put it there, for an uncommon relic.', go(r, a) { if (a.rnd() < 0.5) { a.relicBetween(['common', 60], ['uncommon', 40]); return 'safe'; } a.fight(null, { bonus: 'uncommon' }); } },
          { label: 'Leave it alone', go() {} },
        ] },
      safe: end('Nothing happens. You stand there for a while, feeling foolish, holding treasure.'),
    } }),
  E({ id: 'caged_moth', acts: [1, 2], title: 'The Caged Moth', prop: 'gloom_moth', art: 'bells',
    pages: {
      start: { text: 'A huge moth beats itself against a cage of bone. Vials hang from the bars. It sees you and goes quiet, which is worse.',
        choices: [
          { label: 'Open the cage', desc: '60%: upgrade a card of your choice and gain a draught. Otherwise lose 10 HP.', go(r, a) { if (a.rnd() < 0.6) { a.draught(); a.pick('upgrade', 1); return 'free'; } a.hp(-10); return 'bit'; } },
          { label: 'Steal a vial', desc: 'Gain a draught.', go(r, a) { a.draught(); return 'stole'; } },
        ] },
      free: end('It lands on your shoulder, whispers something true, and is gone.'),
      bit: end('It did not understand. Or it did.'),
      stole: end('It watches you go. It will remember.'),
    } }),
  // ---------------- traps ----------------
  E({ id: 'toll_gate', acts: [1, 2, 3], title: 'The Toll Gate', prop: 'crown_sentinel', art: 'knight',
    pages: {
      start: { text: 'A gate across the road, and a thing in armour that has not been told the kingdom is over. It holds out a gauntlet. There is no way around.',
        choices: [
          { label: 'Pay the toll', desc: 'Lose 60 gold.', cond: rich(60), go(r, a) { a.gold(-60); return 'paid'; } },
          { label: 'Force the gate', desc: 'Lose 10 HP.', go(r, a) { a.hp(-10); return 'forced'; } },
          { label: 'Swear fealty', desc: 'Gain Vow of Silence, a Curse.', go(r, a) { a.addCard('vow_of_silence'); return 'swore'; } },
        ] },
      paid: end('It counts every coin. Twice. The gate opens on a field of other people\'s bones.'),
      forced: end('You get through. So does most of its axe.'),
      swore: end('"Good," it says, in a voice like a drawer closing. The word stays in your throat.'),
    } }),
  E({ id: 'sinking_road', acts: [1, 2], title: 'The Sinking Road', prop: 'ev_mushrooms', art: 'mushrooms',
    pages: {
      start: { text: 'The road gives way. You are in to the waist before you can swear. Whatever you are carrying is carrying you down.',
        choices: [
          { label: 'Drop your purse', desc: (r) => `Lose half your gold (${Math.floor(r.gold / 2)}).`, go(r, a) { a.gold(-Math.floor(r.gold / 2)); return 'out'; } },
          { label: 'Cut your pack loose', desc: 'Lose a random upgraded, uncommon or rare card.', go(r, a) { a.loseCard(); return 'out'; } },
          { label: 'Fight the mud', desc: 'Lose 9 HP.', go(r, a) { a.hp(-9); return 'out'; } },
        ] },
      out: end('You lie on solid ground and breathe. The road closes over, smooth as a lid.'),
    } }),
  E({ id: 'falling_gallery', acts: [2, 3], title: 'The Falling Gallery', prop: 'ev_statue', art: 'statue',
    pages: {
      start: { text: 'The ceiling speaks first: one long crack, the whole length of the hall. A hundred stone kings lean down to look at you.',
        choices: [
          { label: 'Run for it', desc: '50%: escape unharmed. Otherwise lose 18 HP.', go(r, a) { if (a.rnd() < 0.5) return 'clear'; a.hp(-18); return 'hit'; } },
          { label: 'Hold it up', desc: 'Lose 4 Max HP.', go(r, a) { a.maxHp(-4); return 'held'; } },
          { label: 'Drink something brave', desc: 'Lose a draught. Escape unharmed.', cond: (r) => r.draughts.length > 0, go(r) { r.draughts.pop(); return 'clear'; } },
        ] },
      clear: end('You skid out the far door in a cloud of royal dust. Not a scratch.'),
      hit: end('A king lands on you. You have had worse kings.'),
      held: end('Your back will never be quite right again, but it holds.'),
    } }),
]);

// Character shrines (map node "Shrine") — one per character.
R.add('event', [
  E({ id: 'shrine_hexwife', shrine: 'hexwife', title: 'The Thorn Altar', art: 'altar_thorn',
    pages: { start: { text: 'Brambles have grown into the shape of an altar. They lean toward you, the way flowers lean toward light.',
      choices: [
        { label: 'Bleed on it', desc: 'Lose 6 HP. Choose a rare Hexwife card.', cond: hale(6), go(r, a) { a.hp(-6); a.offerCards(a.classCards('rare', 3)); } },
        { label: 'Weave a charm', desc: 'Gain the Crow Skull relic (or a random uncommon relic).', go(r, a) { a.relic(r.relics.some((x) => x.id === 'crow_skull') ? 'uncommon' : 'crow_skull'); } },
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
        { label: 'Raise what is in it', desc: 'Lose 6 HP. Choose a rare Gravecaller card.', cond: hale(6), go(r, a) { a.hp(-6); a.offerCards(a.classCards('rare', 3)); } },
      ] } } }),
  E({ id: 'shrine_twiceborn', shrine: 'twiceborn', title: 'The Glass Chapel', art: 'chapel',
    pages: { start: { text: 'A chapel of mirrors. In every one, Ysolde\'s other half waves.',
      choices: [
        { label: 'Wave back', desc: 'Gain 9 Max HP.', go(r, a) { a.maxHp(9); } },
        { label: 'Step through', desc: 'Lose 6 HP. Choose a rare Twice-Born card.', cond: hale(6), go(r, a) { a.hp(-6); a.offerCards(a.classCards('rare', 3)); } },
      ] } } }),
  E({ id: 'shrine_diviner', shrine: 'diviner', title: 'The Augur\'s Table', art: 'augur',
    pages: { start: { text: 'An oracle\'s table, set for one. The bones on it are already arranged in your favour.',
      choices: [
        { label: 'Read them', desc: 'Choose a rare Diviner card.', go(r, a) { a.offerCards(a.classCards('rare', 3)); } },
        { label: 'Pocket them', desc: 'Gain 60 gold and a draught.', go(r, a) { a.gold(60); a.draught(); } },
      ] } } }),
]);
