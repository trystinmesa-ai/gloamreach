# Architecture

## Stack (and why)

| Choice | Why |
|---|---|
| **Vanilla ES modules, no build step** | This Mac has no Node/npm (only Ruby). Same proven setup as Pocket Meadow and Forge: edit → reload. Zero dependencies to break. |
| **DOM + CSS for UI, `<canvas>` for every sprite** | Card text must be crisp and readable at any size → real text in DOM. Pixel art is drawn in code into small canvases and scaled with `image-rendering: pixelated`. |
| **Art drawn in code** (`js/art/`) | No image-generation tool is available. A tiny raster library + auto-shader (ramps, outline, dither, rim light) makes a consistent pixel look and lets every sprite animate by redrawing frames. |
| **localStorage, double-slot + checksum** | Run state is small JSON (< 100 KB). Two alternating slots with a sequence number and hash survive a crash mid-write. |
| **Service worker, cache-first** | Offline play from the Home Screen, same pattern as the other apps. |
| **Seeded RNG streams saved in state** | Reloading reproduces the same shuffles and rewards — no save-scumming. |

Serve locally with `.claude/launch.json` → config `gloam` (Ruby httpd, port 8030). Use `?nosw` during dev.

## Layout

```
gloam/
  index.html  manifest.webmanifest  sw.js (cache-first, bump VERSION per release)  css/style.css
  icons/    lantern-180 (home screen), lantern-192, lantern-512, lantern-maskable-512 (from gloam-artlab/icons.html, "The Raised Light")
  js/
    main.js                 boot, background, screen router (run.screen.type -> render fn), SW registration
    core/   rng.js  save.js (2-slot hashed localStorage, test namespace)  meta.js (unlocks, Bond, Vigils, seen)
    engine/ battle.js       combat state machine, damage/block pipeline, piles, events, choices
            registry.js     content lookup (cards, relics, statuses, enemies…)
            text.js         card-text templating + keyword glossary
    content/
      index.js (imports everything)  statuses.js  items.js (neutral relics, equipment, draughts)
      events.js  acts.js (acts, Vigils, Omens)
      heroes/  hexwife.js bellmonk.js gravecaller.js twiceborn.js diviner.js  (character, its cards, relics, powers)
      cards/   neutral.js (neutral cards, curses, statuses)
      enemies/ ai.js act1.js act2.js act3.js (act3 also holds the final boss)
    run/    run.js (run state, node flow, rewards, shop, rest, events, saving)  map.js (generation)
    ui/     dom.js  anim.js (sprite ticker)  cardview.js  combat.js  fx.js (battle effects layer + card→animation mapping)  screens.js  overlays.js
    art/    stage.js (battle ground + scenery)  scenes.js (merchant, spoils, event vignettes)  kit.js (creature drawing helpers, 8-frame timing)  foes1/2/3.js (enemies per act)  heroes.js  px.js (raster + auto-shader)  sprites.js (heroes, thralls, foes)  icons.js (card art, items,
            statuses, map nodes)  bg.js (animated act backgrounds)
  tests/    sim.html + sim.js (headless auto-play, own save namespace)
            uibot.js (drives the real UI through a run; uses the real save, so clear storage after)
            icons.html (renders the PWA icons)
  docs/
```

## Separation of concerns

- **Engine knows no content.** `battle.js` never mentions a specific card, enemy or character. It exposes
  an API (`g.attack`, `g.block`, `g.apply`, `g.consume`, `g.draw`, `g.summon`, …) and an event bus.
- **Content is data + small functions** using that API. One file per character / act.
- **UI reads state, sends actions.** Screens call `battle.play(uid, targetUid)`, `battle.endTurn()` etc.
  The engine returns a list of visual events (`fx`) that the UI animates, then the UI re-renders from state.
- **Save is the state.** `run` (including the in-progress `battle.s`) is plain JSON. No class instances,
  functions or DOM references are ever stored.

## Engine model

```
run   = { v, seed, rng:{map,reward,event,shop}, char, vigil, omens[], act, floor, hp, maxHp, gold,
          deck:[cardInst], relics:[{id,data}], equip:{weapon,armor,charm}, draughts[], map, pos,
          screen:{type,…}, battle?, stats }
card  = { u, id, up, f?, m? }       // uid, def id, upgraded, face (two-faced), permanent mods
battle.s = { turn, phase, p:{hp,block,energy,st,mech}, foes:[…], draw,hand,disc,exh, cnt, eq, rng, pend }
```

### Events & modifiers

`g.emit(name, data)` calls, in order: character hooks → relics → equipment → player statuses →
each foe's statuses → foe definitions. `g.mod(name, value, data)` folds a number through the same listeners'
`mods`. Both are synchronous.

### Choices mid-card

Card `play` functions may be generators. `yield g.pick({from:'hand', n:1, filter, prompt})` suspends the card,
the UI shows a picker, and `battle.answer(uids)` resumes. Saving happens only between complete actions.

### Turn order

```
startCombat → (turnStart: block→0, statuses tick, draw, char mech, foes pick intents) →
player actions … endTurn → (end-of-turn hooks, discard hand, thralls act) → foes act in order →
foes' end-of-turn ticks → next turnStart
```

## Adding content

- **Card**: add an object to the character's card file. `text` uses `{dmg}`/`{blk}` placeholders that show live
  modified numbers in combat, and `[Keyword]` tags for the glossary.
- **Status**: add to `content/statuses.js` with `hooks`/`mods` and a decay rule.
- **Relic/Equipment**: add to the file with `hooks`/`mods`; equipment also has `charge` and `active`.
- **Enemy**: add to an act file with `hp`, `moves`, and `next(g,e)`; add it to an encounter pool in `acts.js`.
- **Event**: add to `events.js` with `pages` and choice functions using the run API.
- **Act**: add an entry to `acts.js` (palette, background, pools, bosses).
