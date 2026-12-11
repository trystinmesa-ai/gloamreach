# THE LAST LANTERN — Game Design Document

> A dark-fantasy roguelike deckbuilder for iPhone (installable PWA). Portrait, touch-only, pixel art.

## 1. Pitch

Three hundred years ago the Sun-King's heart was cut out and buried beneath his own kingdom. The sun never
finished setting. The land of **Gloamreach** has hung in a permanent dusk ever since — forests grew strange,
cathedrals sank into black water, and the old capital crumbled into the earth, where something still beats.

Each run you choose one of the **Wayward** — outcasts the dusk has marked — and descend through three acts
to reach the **Gloam Heart**. Death is permanent. What carries over is knowledge, unlocked characters,
new cards and relics, and harder **Vigils** (difficulty levels).

Tone: mysterious, melancholy, strange rather than grimdark. Short lore snippets, never long cutscenes.

## 2. Core loop

```
Title → choose Wayward (+ Vigil, Omens) → Act map → node → (combat | event | shop | rest | treasure)
      → rewards → map … → Act boss → next act … → Gloam Heart → victory / death → unlocks → Title
```

A run is 3 acts × 13 map rows (12 + boss) ≈ 40–50 minutes. The run saves after every action, so it
can be played in 2-minute bursts on a phone.

## 3. Combat

Shared framework (every character uses it):

- **Energy** (3/turn by default), **hand** of 5, draw / discard / exhaust piles, reshuffle when draw runs out.
- **Block** absorbs damage and expires at the start of your turn.
- Enemies show **intents** (attack with the exact damage after modifiers, defend, buff, debuff, summon, curse, unknown).
- Card types: **Attack**, **Skill**, **Power** (persists for the combat), **Curse/Status** (junk).
- Card keywords: *Exhaust*, *Retain*, *Innate*, *Ethereal*, *Unplayable*.
- **Equipment actives**: each equipped item charges from a specific play pattern and can be fired once full.
- **Draughts**: one-shot consumables, up to 3 slots.

### Shared statuses
| Status | Effect |
|---|---|
| Might | +1 attack damage per stack |
| Ward | +1 block from cards per stack |
| Exposed | takes 50% more attack damage (decays) |
| Feeble | deals 25% less attack damage (decays) |
| Brittle | gains 25% less block (decays) |
| Thorns | attackers take damage per hit |
| Bleed | loses HP at end of turn, then decreases by 1 |
| Regrowth | heals at end of turn, then decreases by 1 |
| Hex, Wither, Glyph, Radiance, Penance … | character-specific (below) |

All statuses are data: name, icon, decay rule, and event hooks. New statuses never touch the engine.

## 4. The Wayward (playable characters)

Each has a unique resource or board element, a starter deck of 10, and ~20 class cards supporting 3+ builds.

### 4.1 Mother Bramble, the Hexwife — *curses* (HP 72, unlocked)
A hedge-witch who swallowed a curse meant for her village and has been growing thorns ever since.
- **Hex**: stacking debuff on enemies. Inert alone; *Reap* cards **consume** it for burst.
- **Passive – Rootbound Spite**: when a Hexed enemy dies, its Hex spreads to every other enemy.
- Builds: **Reaper** (stack & consume), **Fester** (Hex ticks like poison every turn), **Thornmantle**
  (Thorns that Hex attackers), **Wither** (shrink enemy attacks).

### 4.2 Brother Orrin, the Bellmonk — *sequencing* (HP 70, unlocked)
The last monk of a bell-tower that rang the sun down. He hears the world in three tones.
- Every Orrin card carries a **glyph**: Root (stone/defence), Gale (wind/tempo), Ember (fire/damage).
- Playing a **different** glyph than the last card → +1 **Cadence**. Playing the **same** glyph → that card's
  **Resonance** bonus fires.
- **Passive – The Triad**: playing Root, Gale and Ember as three consecutive cards rings the **Bell**
  (4 damage to all enemies, draw 1).
- Builds: **Cadence finishers** (alternate, then Toll), **Mono-glyph Resonance** chains, **Bell-ringer** (triad engine).

### 4.3 Sable, the Gravecaller — *minions & sacrifice* (HP 64, unlock: beat Act 1 boss)
A gravedigger's daughter who learned the dead would answer if you paid them in blood.
- **Thralls** (up to 4) stand in front of her. They **attack the marked enemy** at end of turn and **soak**
  enemy attack damage before her Block and HP do, one after another, across every hit of a multi-hit attack.
- Many cards cost **HP** in addition to energy; **Sacrifice** destroys a thrall for an effect.
- Builds: **Legion** (wide board, scale with thrall count), **Ossuary** (death triggers, Wisps),
  **One Big Ghoul** (feed one thrall), **Blood Rite** (HP as a resource with healing).

### 4.4 Ysolde, the Twice-Born — *two-faced cards* (HP 66, unlock: reach Act 3)
Born dead, woke at dusk; half of her is still on the other side of the mirror.
- Most of her cards have a **Light** face and a **Shade** face. **Flip** a card in hand by spending
  a **Reflection** (gain 2 per turn).
- **Passive – Mirrorborn**: whenever you flip a card, gain 2 Block.
- Builds: **Radiance** (Light faces stack Radiance → burst), **Penance** (Shade faces hurt you, scale damage),
  **Kaleidoscope** (flip triggers), **Shatter** (exhaust into Shards).

### 4.5 Marrow, the Bone Diviner — *dice* (HP 68, unlock: win a run)
A bog-oracle who reads fortunes in knucklebones and never misses, because she cheats.
- Each turn she rolls **3 Knucklebones** (d6) into a tray. Cards **spend** dice (highest / lowest / pairs)
  and scale with the value. **Omens** (1/turn, max 3) reroll a die.
- **Passive – Fortune**: a roll with a pair grants 4 Block; triples grant 1 energy and draw 2.
- Builds: **High Roller** (raise values), **Pair Hunter** (match dice), **Bone Pile** (extra dice),
  **Snake Eyes** (cards that love 1s).

## 5. Synergy framework

The engine raises events — `combatStart, turnStart, turnEnd, cardPlayed, attack, damaged, blockGained,
statusApplied, statusConsumed, foeDied, exhausted, drawn, shuffled, flipped, summoned, sacrificed, dieSpent, …` —
and runs modifier pipelines — `attackOut, attackIn, blockGain, statusGain, cost, drawCount, heal`.
Cards, relics, equipment, statuses, characters and enemies all subscribe the same way. This is how a relic
like *Blackthorn Rosary* ("whenever Hex is consumed, gain that much Block") works without engine changes.

Design rules for content:
1. Fewer than ~25% of cards are plain numbers; the rest reference a mechanic, sequence, pile or condition.
2. Every relic either enables a build, bends a rule, or creates a decision. Small stat relics are rare.
3. Every character has at least one "build-around" rare per archetype.
4. Neutral cards and relics are designed to cross-pollinate (e.g. *exhaust*, *retain*, *self-damage*, *status count*).

## 6. Run structure

- **Acts**: 1 *The Mirewood* (drowned forest, fungus, teal/green), 2 *The Sunken Cloister* (flooded abbey,
  candlelight, indigo/violet), 3 *The Hollow Crown* (buried capital, embers, gold/crimson), finale
  *The Gloam Heart* fought at the end of Act 3.
- **Map**: 7 columns × 12 rows + boss, 6 starting paths that branch and merge. Campfires appear mid-act but never on every road;
  there is always an elite-free road and a greedy one. Node types:
  Fight, Elite, Event (?), Shop, Rest (campfire), Treasure, Boss, and **Shrine** (character-specific special).
  Rules: row 1 fights; elites from row 5; treasure on row 7; rest on row 12; no rest/shop twice in a row.
- **Rewards**: gold, choice of 3 cards (or skip), sometimes draughts; elites always add a relic (better than a chest's, more so each act) and sometimes equipment;
  bosses offer a choice of 3 boss relics.
- **Rest**: Mend (heal 30%), Hone (upgrade a card), or character-specific/relic-granted options.
- **Shop**: cards, relics, equipment, draughts, card removal (cost rises each use).

## 7. Equipment

Three slots: **Weapon**, **Armor**, **Charm**. Each item has a passive and an **active** that charges from
play patterns (e.g. "charges when you play an Attack") and fires from a button in combat. Finding new
equipment means choosing what to replace — a recurring build decision distinct from relics.

## 8. Progression (no power creep)

- **Unlocks**: characters (see 4.x), extra cards and relics per character (*Bond* tiers earned by playing that
  character), and new events.
- **Vigils 1–10**: each win at Vigil N unlocks N+1 for that character. Each Vigil adds one rule
  on top of all lower ones; the list is `VIGILS` in js/content/acts.js. Target: the base game takes a few tries, Vigil 10 is
  rare but possible for every character, and no card, relic or build wins by itself.
- **Omens**: optional challenge modifiers unlocked by wins, toggled at run start.
- Permadeath: the save is deleted when a run ends. Saves preserve the run; they never offer an undo.

## 9. UX principles (iPhone)

- Portrait only. Touch targets ≥ 44pt. No hover. Tap a card to lift & enlarge it, tap an enemy (or the
  play zone) to play it; drag-to-play also works.
- Long text is never needed in the hand: the lifted card shows full text plus keyword glossary.
- Enemy intent numbers are always final (post-modifier) values.
- Every screen reachable with one thumb; no gameplay behind gestures only.
