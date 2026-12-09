// What each card looks like when it is played. One line per card: 'heroMove|hit|self|target'
//   hit    — how its attacks land (an FxLayer attack, optionally ':icon'); a trailing '!' means one big effect covers every enemy
//   self   — effects around the hero, comma separated
//   target — effects laid on the target (or on every enemy, for cards that have no single target)
// Two-faced cards use 'id:0' / 'id:1'. Block, healing, draws, energy, summons and blood costs animate by
// themselves from battle events, so they are not listed here. Anything missing gets a sensible default.
import { RAMPS } from '../art/px.js';
import { CHAR_PAL } from '../art/motifs.js';
import { inkMotif } from '../art/ink.js';
import { R, cardDef } from '../engine/registry.js';
import { cardText } from '../engine/text.js';

const TABLE = {
  // neutral
  lantern_swing: 'dash|swing:lantern', rusted_nail: 'dash|stab:dagger', ashen_veil: 'brace||orbit:cloak', grave_coin: 'hop||toss:coin', scavenge: 'hop||toss:bone',
  duskblade: 'dash|swing:blade', pilgrim_step: 'hop||gale', cleave_dark: 'dash|cleave:halberd!', mimic_moth: 'cast||orbit:moth', purge: 'cast||vortex',
  ash_harvest: 'dash|reap:scythe', hunters_mark: 'cast|||mark', second_skin: 'brace||plates', moonlit_forge: 'rise||emblem:moon', stolen_hour: 'rise||emblem:hourglass', thorn_wire: 'rise||orbit:thorns',
  // Hexwife
  thornlash: 'dash|lash', barkskin: 'brace||orbit:root', hex_whisper: 'cast|||gaze', reap: 'dash|reap:scythe', nettle: 'dash|vines', mutter: 'cast|||gaze', hedgewall: 'brace||orbit:thorns',
  sap: 'dash|drain', gnarled_grasp: 'cast|grasp:hand', witherbreath: 'cast|||fog', rootsnare: 'cast|||vines', brambleguard: 'brace||orbit:thorns', pinprick: 'dash|stab:needle', whispering_rot: 'cast|||vortex',
  curse_bloom: 'cast|||bloom:mushroom', harvest: 'dash|cleave:scythe!', spite_tithe: 'cast|||gaze', malediction: 'cast|wave!', grudge: 'cast|grasp:root', wilt: 'cast|||fog', hexbound_hide: 'brace||orbit:shield|gaze',
  final_rite: 'rise|beam:rune', wicker_effigy: 'brace||orbit:doll', mire_kiss: 'cast|bolt:heart',
  // Bellmonk
  ember_palm: 'dash|firefist', stone_stance: 'brace||orbit:rock', gale_step: 'hop||gale', toll: 'dash|toll', iron_hymn: 'brace||orbit:bell', stone_fist: 'dash|drop:rock', rooted: 'brace||orbit:root',
  wind_step: 'hop||gale', feather_fall: 'hop||orbit:feather', gust_flurry: 'dash|punch:fist', cinder_rush: 'dash|firefist', searing_mantra: 'rise|pillar', quiet_toll: 'brace||bell', fire_kata: 'dash|fireball',
  kindle: 'rise||rage', mountain_breath: 'brace||orbit:rock', echo_step: 'hop||gale', turning_wheel: 'hop||emblem:wheel', harmonic_rest: 'hop||bell', thunder_toll: 'rise|thunder', dawn_bell: 'rise|drop:bell',
  // Gravecaller
  grave_strike: 'dash|swing:spade', bone_ward: 'brace||orbit:bone', raise_dead: 'cast', offering: 'cast', blood_rite: 'cast', call_ghoul: 'cast', wisplight: 'cast||orbit:wisp', bone_choir: 'cast|swarm:skull', command: 'cast|||mark',
  corpse_wall: 'brace||orbit:hand', grave_tithe: 'cast||rally', rattle: 'dash|toss2:bone', shovel_swing: 'dash|drop:spade', marrow_feast: 'hop', exhume: 'cast', feed_hungry: 'cast||rally', plague_rats: 'cast|||swarm:rat',
  pact_of_ash: 'hop||rage', soul_harvest: 'dash|reap:scythe', conscription: 'rise', blood_tithe: 'dash|blood', bone_colossus: 'rise||vortex', requiem: 'cast|swarm:skull',
  // Twice-Born: light face / shade face
  'gleam_cut:0': 'dash|slash', 'gleam_cut:1': 'dash|blood', 'halo_ward:0': 'brace||orbit:halo', 'halo_ward:1': 'brace||orbit:moon', 'glance:0': 'hop||orbit:mirror', 'glance:1': 'cast|||gaze', 'judgement:0': 'brace||orbit:scales', 'judgement:1': 'rise|beam:scales',
  'dawnlight:0': 'rise||emblem:sun', 'dawnlight:1': 'cast|beam:moon', 'penitent_lash:0': 'hop', 'penitent_lash:1': 'dash|lash', 'glass_wall:0': 'brace||orbit:mirror', 'glass_wall:1': 'brace||orbit:shard', 'penumbra:0': 'dash|slash', 'penumbra:1': 'rise|eclipse',
  twin_reflection: 'hop||orbit:mirror', 'mirrorstep:0': 'hop||orbit:mirror', 'mirrorstep:1': 'hop||orbit:mirror', 'shatter:0': 'hop||orbit:shard', 'shatter:1': 'cast|shards', 'martyrdom:0': 'rise', 'martyrdom:1': 'dash|blood',
  reliquary_glass: 'hop||orbit:mirror', 'broken_vow:0': 'dash|lash:chain', 'broken_vow:1': 'dash|lash:chain', 'requited:0': 'brace||orbit:shard', 'requited:1': 'hop||rage', 'eclipse:0': 'rise|eclipse', 'eclipse:1': 'rise|eclipse',
  split_soul: 'rise||orbit:shard', 'twofold_prayer:0': 'rise||emblem:halo', 'twofold_prayer:1': 'rise||emblem:rune', 'shard:0': 'brace||orbit:shard', 'shard:1': 'cast|toss2:shard',
  // Diviner
  knuckle_strike: 'dash|punch:fist', bone_shield: 'brace||orbit:ribs', cast_bones: 'cast|dice', read_bones: 'brace||orbit:dice', loaded_toss: 'hop||roll', snake_eyes: 'dash|bite', weighted_bones: 'hop||roll', pair_up: 'hop||roll',
  scatter_shot: 'cast|dice', pocket_bone: 'hop||toss:bone', omen_reader: 'rise||emblem:eye', marked_fate: 'dash|stab:dagger', even_odds: 'cast|dice|toss:coin', jackpot: 'rise|drop:dice', rattlebag: 'hop||roll', tithe_of_bones: 'cast|dice',
  fate_twister: 'hop||roll', double_down: 'hop||roll', lucky_strike: 'dash|dice', bone_avalanche: 'cast|dice', gamblers_ruin: 'hop||roll', straight_flush: 'rise||roll',
};
const STEEL = ['#3a3c48', '#8a90a4', '#d8dce8', '#f2f4fa', '#ffffff'];
const COLS = { // cards whose colour differs from their hero's
  'gleam_cut:0': RAMPS.glowY, 'halo_ward:0': RAMPS.glowY, 'judgement:0': RAMPS.glowY, 'dawnlight:0': RAMPS.glowY, 'twofold_prayer:0': RAMPS.glowY, 'eclipse:0': RAMPS.glowY,
  duskblade: STEEL, grave_strike: STEEL, shovel_swing: STEEL, rusted_nail: STEEL, cleave_dark: STEEL, gust_flurry: RAMPS.glowB, gale_step: RAMPS.glowB, wind_step: RAMPS.glowB, feather_fall: RAMPS.glowB, echo_step: RAMPS.glowB,
  fire_kata: RAMPS.ember, hunters_mark: RAMPS.glowR, stone_fist: RAMPS.sand, thunder_toll: RAMPS.glowY, witherbreath: RAMPS.moss, wilt: RAMPS.bark, mire_kiss: RAMPS.glowP,
};
const parse = (s) => s.split(',').filter(Boolean).map((x) => { const [fn, icon] = x.split(':'); return { fn, icon }; });

/** {hero, hit:{fn,icon,wide}|null, self:[…], tgt:[…], cols, icon} */
export function cardStyle(c, charId) {
  const d = cardDef(c), base = R.card(c.id), icon = inkMotif(base.art || c.id);
  const key = base.faces ? `${c.id}:${c.f || 0}` : c.id;
  const pal = CHAR_PAL[base.char] || CHAR_PAL[charId] || CHAR_PAL.any;
  const cols = COLS[key] || RAMPS[pal.g] || RAMPS.glowY;
  let line = TABLE[key];
  if (line === undefined) {
    let text = '';
    try { text = cardText(c).replace(/<[^>]+>/g, ''); } catch { /* text is only a hint */ }
    if (d.type === 'attack') line = 'dash|slash';
    else if (d.type === 'power') line = 'rise||emblem:' + icon;
    else if (/Block/.test(text)) line = 'brace||plates';
    else if (d.target === 'enemy') line = 'cast|||rune';
    else line = 'hop||aura';
  }
  const [hero, hit = '', self = '', tgt = ''] = line.split('|');
  const wide = hit.endsWith('!'), hitP = parse(hit.replace('!', ''))[0] || null;
  return { hero, hit: hitP && { icon, ...hitP, icon: hitP.icon || icon, wide }, self: parse(self).map((x) => ({ fn: x.fn, icon: x.icon || icon })), tgt: parse(tgt).map((x) => ({ fn: x.fn, icon: x.icon || icon })), cols, icon };
}
export const SELF_SHIELDS = new Set(['plates', 'orbit']);

/** Runs one attack effect; returns ms until it lands. */
export function runHit(F, hit, cols, from, to, k = 0) {
  if (hit.wide) {
    if (k) { F.burst(to.x, to.y, cols, 12); F.star(to.x, to.y, 28, cols, 200); return 40; }
    return hit.fn === 'cleave' ? F.cleave(to, hit.icon, cols) : F[hit.fn](from, to, hit.icon, cols, 0);
  }
  if (hit.fn === 'slash') { F.slash(to.x, to.y, Math.max(40, to.w * 0.34), cols, k % 2 ? 0.7 : -0.7); return 60; }
  if (hit.fn === 'dice') return F.dice(from, to, cols, k);
  if (hit.fn === 'smash') { F.smash(to.x, to.y, cols); return 60; }
  const icon = hit.fn === 'bolt' && hit.icon !== 'heart' ? null : hit.icon;
  return F[hit.fn](from, to, icon, cols, k);
}
export function runSelf(F, e, cols, p) {
  switch (e.fn) {
    case 'orbit': F.orbit(p, e.icon, cols); break;
    case 'emblem': F.emblem(p, e.icon, cols); break;
    case 'toss': F.toss(p, e.icon, cols); break;
    case 'bell': F.bell(p, cols); break;
    case 'plates': F.plates(p); break;
    case 'roll': F.roll(p); break;
    case 'rage': F.rage(p); break;
    case 'rally': break; // handled by the combat screen: the Thralls glow
    default: F[e.fn](p, cols);
  }
}
export function runTarget(F, e, cols, from, to) {
  switch (e.fn) {
    case 'bloom': return F.bloom(to, e.icon, cols);
    case 'fog': return F.fog(from, to, cols);
    case 'vines': return F.vines(from, to, e.icon, cols);
    case 'swarm': return F.swarm(from, to, e.icon, cols, 0, 4);
    case 'vortex': F.vortex(to, cols); return 200;
    default: return F[e.fn](to, cols);
  }
}

// enemies: pick an attack look from the name of the move
const FOE = [
  [/bite|gnaw|maw|chomp|jaw|gulp|nibble|devour|feed|leech|drain|suck|latch/i, 'bite', 'glowR'],
  [/fire|ember|flame|burn|cinder|sear|blaze|ash|scorch/i, 'fireball', 'ember'],
  [/toll|bell|song|hymn|knell|chord|choir|wail|scream|chime|psalm|sermon|shriek/i, 'sonic', 'glowY'],
  [/lash|whip|tongue|root|vine|chain|coil|tail/i, 'lash', 'leaf'],
  [/spore|ink|spit|dust|rain|bolt|gloom|shadow|light|ray|gaze|salt|brine|wave|drown|soul|ghost|beam|choking/i, 'bolt', 'glowV'],
  [/slam|crush|smash|charge|gore|pound|bump|stomp|fist|ram|hammer|topple|quake|collapse|shove/i, 'smash', 'sand'],
  [/swing|sunder|slash|cleave|blade|cut|sweep|strike|stab|thrust|halberd|lance/i, 'slash', null],
];
export function foeHit(move) {
  for (const [re, fn, ramp] of FOE) if (re.test(move || '')) return { hit: { fn, icon: null }, cols: ramp ? RAMPS[ramp] : STEEL };
  return { hit: { fn: 'claw', icon: null }, cols: RAMPS.glowR };
}
