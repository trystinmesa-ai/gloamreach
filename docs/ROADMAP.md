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
- 🟡 Card art and event art are motif-based (see ART.md); polish passes still to do
- ⬜ Test on a real iPhone (install via Safari → Share → Add to Home Screen)

## Cloud backup (v0.6.0)
- ✅ Optional sign-in (same Supabase account as Tally / Pocket Meadow) backs up long-term progress only
- ✅ Sync = pull → merge (flags OR, Vigils/Bond/stats max, discoveries and history joined) → upload; no conflicts possible
- ✅ `tests/cloud.html`: 26 checks against a fake Supabase
- ⬜ Needs the `gloam_progress` table: run `supabase/schema.sql` once in the Supabase SQL editor
- Known: if two devices play offline at the same time, counters keep the higher value rather than the sum

## Stage 6 — Testing & balance
- ✅ Headless sim: 15 god-mode runs (3 per character) reach victory with no errors
- ✅ UI bot drove a full run through the real UI to the final boss; win and unlock flow verified
- ⬜ Balance: the random sim bot dies in Act I at normal HP, so it can't measure balance; needs a smarter bot and real play
- Known: closing the app during a mid-card choice reverts to the save from before that card was played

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
