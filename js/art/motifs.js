// Classifies card art names into motifs and hero palettes; used to choose battle effects.
const MAP = [
  [/scythe|reap|harvest/, 'scythe'], [/skull|death|grave|bone_shield|ossuary|requiem|legion|conscript/, 'skull'], [/bell|toll|chord|hymn/, 'bell'],
  [/fire|flame|ember|cinder|kindle|kata|immolat|sixes|forge|ash_|heart_ember|crown_cinder/, 'flame'], [/feather|wind|gale|whirl|flurry|echo|wing/, 'wind'],
  [/stone|mountain|rock|fist_stone|stance/, 'rock'], [/dice|die|knuckle|jackpot|bones|pair|straight|avalanche|snake|weights|double|twist|ruin|pouch|crooked|clover|pile/, 'dice'],
  [/mirror|glass|shard|shatter|kaleido|reliquary|saint|split|twin/, 'mirror'], [/halo|sun|radiance|dawn|corona|eclipse|sunray|sunstone/, 'sun'],
  [/blood|lash|tithe|vial_red|drain|feast|feed|offering|martyr|leech/, 'drop'], [/thorn|bramble|nettle|needle|briar|snare|wire|crown_thorn|hedge/, 'thorns'],
  [/moth/, 'moth'], [/lantern/, 'lantern'], [/wisp|soul/, 'wisp'], [/rat/, 'rat'], [/ghoul|raise|exhume|hand|grasp|command/, 'hand'],
  [/coin|purse|gold/, 'coin'], [/hourglass|hour/, 'hourglass'], [/root|bark|grudge|wilt|effigy/, 'root'], [/mushroom|spore|fester|bloom|rot/, 'mushroom'],
  [/chain|bond|vow/, 'chain'], [/heart|requit|kiss/, 'heart'], [/crown/, 'crown'], [/jar|urn/, 'jar'], [/ring|charm|amulet|locket|beads|rosary/, 'ring'],
  [/eye|stare|glance|mark|whisper|lens|omen|newt/, 'eye'], [/candle|tallow|censer/, 'candle'], [/wave|tide|water|brine/, 'wave'],
  [/fist|palm|strike|swing|knuckle_|spade/, 'fist'], [/scales|judge/, 'scales'], [/spiral|curse_wave|spread|whisper_all|hex/, 'spiral'], [/leaf|regrow/, 'leaf'],
  [/door|other/, 'door'], [/book|tome|library|tapestry/, 'book'], [/blade|cut|slash|dagger|nail|sickle|halberd|cleave|flail/, 'blade'],
  [/shield|ward|wall|plate|mail|carapace|skin|hide|cloak|veil/, 'shield'], [/flask/, 'flask'], [/bargain|maw|rite|prayer|curse|sigil|seal|idol/, 'rune'],
];
export function motifFor(name) { for (const [re, m] of MAP) if (re.test(name)) return m; return 'star'; }

export const CHAR_PAL = {
  hexwife: { a: 'moss', b: 'leaf', g: 'glowG', bg: ['#0e1a12', '#1d3322'] },
  bellmonk: { a: 'rust', b: 'brass', g: 'glowY', bg: ['#1c120a', '#3a2412'] },
  gravecaller: { a: 'slate', b: 'bone', g: 'glowB', bg: ['#0a1020', '#18263d'] },
  twiceborn: { a: 'violet', b: 'gold', g: 'glowV', bg: ['#140e22', '#2b2140'] },
  diviner: { a: 'plum', b: 'bone', g: 'glowP', bg: ['#1a0c18', '#36192f'] },
  any: { a: 'ash', b: 'iron', g: 'glowY', bg: ['#121014', '#2a2428'] },
  curse: { a: 'blood', b: 'ink', g: 'glowR', bg: ['#14060a', '#2e0c14'] },
  status: { a: 'ash', b: 'ink', g: 'glowR', bg: ['#101010', '#22201e'] },
};

