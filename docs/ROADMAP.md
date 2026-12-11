# Roadmap & status

Status legend: ✅ done & tested · 🟡 built, needs more testing/tuning · ⬜ not started

## Stage 1 — Design & architecture
- ✅ Design document, architecture, art direction, roadmap, platform limitations

## Stage 2 — Core engine
- ✅ Combat state machine, piles, energy, block, statuses, intents, enemy AI
- ✅ Event bus + modifier pipelines; generator-based mid-card choices
- ✅ Character mechanics: Hex, Glyphs/Cadence, Thralls, Flip faces, Dice
- ⬜ Unit tests (coverage today comes from the auto-play sim and UI bot)

## Stage 3 — Content
- 🟡 5 characters with their cards, relics and powers; neutral cards, curses, statuses
- 🟡 Relics (common / uncommon / rare / boss / shop / character), 14 equipment, 16 draughts
- 🟡 Act I–III enemies, elites, two bosses per act, two-phase final boss; 14 events + 5 shrines
- Built and crash-tested, not balanced yet.

## Stage 4 — Run system
- ✅ Map generation, node flow, rewards, shop, rest, treasure, events, death & victory
- 🟡 Vigils 1–10, Omens, unlocks, Bond tiers (work in the sim; higher Vigils untested by hand)

## Stage 5 — Visual & mobile polish
- ✅ Combat screen: tap-to-select + Play, tap enemy to target, drag-to-play, fx playback, pile viewers
- ✅ All non-combat screens, inspect sheets for enemies/relics/equipment/draughts, settings, compendium
- ✅ Character mechanic UIs (thralls, dice + reroll, flip, glyph track) checked at 375×812
- ✅ PWA manifest, service worker, icons
- 🟡 Card art is motif-based (see ART.md); polish passes still to do
- ✅ v0.7.0 battle stage: hero left, enemies right, all standing on one ground line over per-act scenery (js/art/stage.js)
- ✅ v0.7.0 card animations: each card picks a hero motion (dash/cast/brace/rise/hop) and an effect (slash, bolt, vines, smash, fire, blood, gust, rune, shield, heal, aura) from its type, motif and text (js/ui/fx.js); a card can override with `anim`
- ✅ v0.7.0 scene art: merchant + cloth/shelf shop layout, reward spoils, one vignette per event (js/art/scenes.js)
- ✅ v0.7.0 sprite detail pass for every hero and enemy (material texture, rim light, foot shading); Hollow Stag and Sporemother hand-redrawn
- ✅ v0.8.0 art pass: all 41 enemies and all 5 heroes redrawn (js/art/foes1-3.js, heroes.js) with a shared kit (js/art/kit.js: fur, cloth folds, plates, glowing eyes, halos, tendrils). 8-frame idle cycle at 140ms instead of 4 frames at 260ms. Canvas sizes s36 / m50 / l64 / xl96, hero 56x64.
- ✅ v0.8.0 layered act backdrops behind the fighters (forest depths, stained-glass nave, fallen Sun-King statue, ribbed flesh cavern); one shared enemy scale per fight with slight overlap so every enemy stays on the same pixel grid
- ⬜ Hollow Stag and Sporemother still use their v0.7 drawings (centered in the bigger canvas); redraw at 96px
- `tests/gallery.html?s=3&heroes=1` shows every sprite animated (`&ids=a,b` to filter)
- ✅ v0.7.0 taps: taps during animations are queued, not dropped; tap a selected card again to play it; overlays never swallow taps
- ✅ v0.7.0 keyword boxes list every status a card mentions (bracketed or not) in combat, rewards, shop and deck
- ✅ v0.7.0 digits use the Tiny5 font so 5 and S no longer look alike
- ⬜ Test on a real iPhone (install via Safari → Share → Add to Home Screen)

## Cloud backup (v0.6.0)
- ✅ Optional sign-in (same Supabase account as Tally / Pocket Meadow) backs up long-term progress only
- ✅ Sync = pull → merge (flags OR, Vigils/Bond/stats max, discoveries and history joined) → upload; no conflicts possible
- ✅ `tests/cloud.html`: 26 checks against a fake Supabase
- ✅ `gloam_progress` table created (supabase/schema.sql)
- Known: if two devices play offline at the same time, counters keep the higher value rather than the sum

## Stage 6 — Testing & balance
- ✅ Headless sim: 15 god-mode runs (3 per character) reach victory with no errors
- ✅ UI bot drove a full run through the real UI to the final boss; win and unlock flow verified
- ✅ Smart sim bot (tests/sim.js): beam search over each turn's play sequences, each line judged after the enemy turn runs on a cloned battle. `sim.balance(n)` prints loss rate per act and fight type.
- ✅ First balance pass (v0.7.0): Act I bosses were a wall (86% of boss fights lost). Hollow Stag 214→160 HP with softer Might/attacks, Sporemother 196→150 HP, Sporelings 9–11 HP. Hexwife: Hex Whisper 4 Hex (6 upgraded), Reap 4/Hex (5 upgraded).
  - After (80 bot runs): A1 normal 1% lost, A1 elite 15%, A1 boss 23%, A2 boss 30%, A3 boss 40%; about 2/3 of runs clear Act I.
- ⬜ Next balance pass: Bellmonk is strongest (never dies in Act I), Diviner weakest; Antlered Thing and the triple Chorister pull are the top non-boss killers
- Known: closing the app during a mid-card choice reverts to the save from before that card was played

## Stage 7 — Lantern-Lit Ink (v0.9.0)
- ✅ All art redrawn: heroes, foes, thralls, props, icons, 8 scenes, 4 maps (baked in ../gloam-artlab, shipped in assets/)
- ✅ Every screen rebuilt to match; crowds of 3+ foes stand in two ranks
- ✅ UI bot: 2 full god-mode runs to victory, no errors
- ⬜ Card-specific effect animations
- ⬜ Balance (hard, escalating)
- ⬜ Frame rate not yet measured on a real phone

## iPhone PWA limitations (known)
1. **Install is manual**: Safari → Share → *Add to Home Screen*. There is no install prompt on iOS.
2. **Safari and the Home Screen app have separate storage.** A run started in Safari does not appear in the
   installed app (and vice versa). Play from the installed icon.
3. **Storage eviction**: Safari may clear site data for sites not used in 7 days; Home Screen apps are
   treated as used when opened. The game requests persistent storage and keeps saves tiny.
4. **Orientation lock is not honoured** in iOS standalone mode — the game shows a "rotate your phone" panel
   in landscape instead.
5. **No vibration API** on iOS Safari, so no haptics.
6. **Audio** needs a user gesture to start (not used yet).
7. Safe areas (notch / home indicator) are handled with `env(safe-area-inset-*)` and `100dvh`.

## Stage 8 — Card animations (v0.10.0)
- ✅ Sable's Thralls stand in their own front rank; enemies and bars are never covered; taps pick the nearest enemy
- ✅ Hits on a Thrall now play on the Thrall (they used to show "Blocked" on the hero)
- ✅ Every card has its own animation (js/ui/cardanim.js is the table, js/ui/fx.js the effects); enemy attacks are picked from the move name
- ✅ Checks: tests/dbg.js (`AA()` battle overlaps, `auditScreens()`, `playAll()`), tests/fx.html (effect contact sheet)
- ⬜ Next: balance pass

## Stage 9 — Living rooms (v0.11.0)
- ✅ 10 more painted rooms: two ordinary rooms per act plus one kept for its boss; a camp and a vault per act
- ✅ Backdrops are alive (js/art/backdrop.js): flickering lamps, mist, leaves/ash/drips/pages, crows, watching eyes
- ✅ Moving between rooms: the hero walks the map path, the dark closes and opens; chest bursts, Mend and Hone scenes, merchant talks, gold and relics fly to the top bar (js/ui/juice.js)
- ✅ Played cards leave the screen at once and are sucked into the discard pile; attack cards aim with an arrow
- ✅ Sable's Thralls soak hits front to back, spilling leftover damage to the next
- ✅ UI bot: full god-mode runs with all five heroes, no errors (Twiceborn died on floor 39 of random play)
- ✅ v0.11.2 final check: all five heroes won full test runs; every fight, event choice and save point tested (tests/finalcheck.js); dawn ending and boss deaths added; lost card-chooser freeze fixed

## Stage 10 — Balance (v0.12.0)
- ✅ Balance lab (tests/lab.html + tests/lab.js): a look-ahead player runs whole games across worker threads; `lab.jobs(n, {vigil, draft})`, `lab.go`, `lab.report`, `lab.learn`
- ✅ Map: campfires spread through each act, safe and greedy roads, forks that differ; 60 drafts are scored and the best kept (js/run/map.js `judge`)
- ✅ Vigils rebuilt: ten named rules. Strong-bot win rate ≈ 43% base → 17% at Vigil 7 → 5% at Vigil 10; picking cards at random roughly a third as good
- ✅ Heroes, enemies, Veil/Exposed timing, boss relics tuned
- ⬜ Next: play-test feedback from real people

## v0.13.0 — The Last Lantern
- ✅ Renamed from Gloamreach to **The Last Lantern** (home-screen name "Last Lantern"). "Gloamreach" stays as the name of the land; the repo, URL and `gloam.*` save keys are unchanged.
- ✅ Compendium → History: tap a run for its deck, relics, equipment and floor-by-floor journey (`runSheet` in overlays.js; saved by `runDetails` in meta.js from `run.hist`). Runs finished before this version have no details.
- ✅ New app icon (v0.13.1): "The Raised Light", a hand holding up the lantern

## v0.14.0 — Risk and reward
- ✅ Loot follows risk, and the act: relic odds (common/uncommon/rare) are chest 60/33/7 → 50/38/12 and elite 35/45/20 → 15/45/40 for Acts I → III. Elites always drop a relic, plus 20% equipment on top and more gold each act. Act III elites have ~7% more HP.
- ✅ Shop relics cost by rarity (about 150 / 225 / 300); equipment is priced by strength (130–175)
- ✅ Boss relics: always one energy relic (with a price), one with no drawback, and one wild card. New: Beast's Heart, The King's Hoard, Ember of the Sun
- ✅ New relics: The Last Lantern, Headsman's Coin, Gravestone Buckler, Victor's Cup, Lamplighter's Wick
- ✅ ? rooms: 11 new events (gifts, trades, gambles, traps), odds always printed; a ? can also be an ambush, merchant or cache, likelier each time it isn't
- ✅ Fixes: the Wandering Knight now sends an elite from the current act; events no longer overwrite equipment or waste draughts; Block gained at the start of combat (Bark Mail) survives into turn 1
- Lab, same bot before → after: 28% → 32% base, 7% → 9% Vigil 7

## v0.15.0 — Clear choices
- ✅ Events list exactly what they gave or took (the well always paid out; it just never said what)
- ✅ Nothing is paid until you commit: burning a card, event card pickers and combat card choices all have Back. Leaving a reward behind asks first.
- ✅ Real damage preview over each enemy (`Battle.forecast`), counting Block, debuffs, Hex and kills; random cards show a range
- ✅ Rarity named on every card (Starter / Common / Uncommon / Rare) and on shop relics
- ✅ Long relic collections fold into a drop-down; the merchant's words no longer sit under them
- ✅ Balance: Reap 3+4/Hex → 4+2/Hex (Reap+ 4+6 → 6+3); Harvest and Grudge trimmed; Bramble's passive now gives 1 Block per Hex consumed. Bell of False Dawn trimmed. Sable's Skeletons, Ghouls and weaker attacks raised. Mutter and Thornmantle raised.
- Lab (smart bot): 33% base (n300), 3% Vigil 7 (n120; was 9% of 200)

## v0.16.0 — A picture for every card
- ✅ All 185 card pictures redrawn, one composition per card (both faces of two-faced cards). Baked to assets/cards/ by gloam-artlab/forge (cardobj.js, cards.js, cards.html); index in `CARD_SHEETS` (js/art/atlas.js)
- ✅ Character select spells out every rule the chosen Vigil adds
- ✅ Omens (Glass Soul, Hoarder's Curse, Cursed Birth, Elite Hunt) removed

## v0.16.1 — Thralls always fall first
- ✅ Enemy damage order is now Thralls (front to back, carrying over, across every hit) → Block → HP. Before, Sable's Block was spent ahead of her Thralls
