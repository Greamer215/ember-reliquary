// Enemy roster: 12 ash-wardens plus one boss per floor.
// Move kinds: attack {dmg,hits}, block {amt}, buff {str}, debuff {weak|brittle|burn},
// strikeDebuff {dmg, weak|brittle|burn}, summon. Intents are telegraphed in combat.
export const ENEMIES = [
  { id:'ash_imp', name:'Ash Imp', shape:'imp', hp:[20,26], acts:[1,2], color:'#e0653a', moves:[
    {kind:'attack',dmg:6,w:3},{kind:'attack',dmg:3,hits:2,w:2},{kind:'debuff',weak:1,w:1}] },
  { id:'soot_hound', name:'Soot Hound', shape:'hound', hp:[26,33], acts:[1,2], color:'#8a5a44', moves:[
    {kind:'attack',dmg:8,w:3},{kind:'attack',dmg:5,hits:2,w:2},{kind:'buff',str:2,w:1}] },
  { id:'wax_acolyte', name:'Wax Acolyte', shape:'acolyte', hp:[24,30], acts:[1,2,3], color:'#d9b36c', moves:[
    {kind:'attack',dmg:7,w:2},{kind:'block',amt:9,w:2},{kind:'buff',str:2,w:1},{kind:'debuff',brittle:1,w:1}] },
  { id:'cinder_bat', name:'Cinder Bat', shape:'bat', hp:[18,24], acts:[1,2], color:'#b0526b', moves:[
    {kind:'attack',dmg:4,hits:2,w:3},{kind:'debuff',weak:1,w:1},{kind:'attack',dmg:9,w:1}] },
  { id:'rust_revenant', name:'Rust Revenant', shape:'revenant', hp:[38,46], acts:[1,2,3], color:'#9c6b4f', moves:[
    {kind:'attack',dmg:11,w:3},{kind:'block',amt:12,w:2},{kind:'strikeDebuff',dmg:7,brittle:1,w:2}] },
  { id:'bell_wraith', name:'Bell Wraith', shape:'wraith', hp:[30,38], acts:[2,3], color:'#7fb0c9', moves:[
    {kind:'attack',dmg:9,w:2},{kind:'debuff',weak:2,w:2},{kind:'attack',dmg:5,hits:3,w:2}] },
  { id:'coal_golem', name:'Coal Golem', shape:'golem', hp:[52,62], acts:[2,3], color:'#5d5348', moves:[
    {kind:'attack',dmg:14,w:3},{kind:'block',amt:16,w:2},{kind:'buff',str:3,w:1}] },
  { id:'glass_serpent', name:'Glass Serpent', shape:'serpent', hp:[34,42], acts:[2,3], color:'#6fc7a8', moves:[
    {kind:'attack',dmg:6,hits:2,w:3},{kind:'strikeDebuff',dmg:8,burn:2,w:2},{kind:'debuff',brittle:2,w:1}] },
  { id:'pilgrim_husk', name:'Pilgrim Husk', shape:'husk', hp:[40,48], acts:[2,3], color:'#c2b299', moves:[
    {kind:'attack',dmg:12,w:3},{kind:'block',amt:10,w:1},{kind:'buff',str:2,w:2}] },
  { id:'furnace_knight', name:'Furnace Knight', shape:'knight', hp:[58,68], acts:[3], color:'#c94f36', moves:[
    {kind:'attack',dmg:16,w:3},{kind:'attack',dmg:7,hits:2,w:2},{kind:'block',amt:14,w:2},{kind:'buff',str:2,w:1}] },
  { id:'ember_witch', name:'Ember Witch', shape:'witch', hp:[44,52], acts:[3], color:'#a86fd6', moves:[
    {kind:'strikeDebuff',dmg:9,burn:3,w:3},{kind:'debuff',weak:2,w:2},{kind:'attack',dmg:13,w:2}] },
  { id:'vault_sentinel', name:'Vault Sentinel', shape:'sentinel', hp:[66,76], acts:[3], color:'#7d8aa0', moves:[
    {kind:'attack',dmg:15,w:3},{kind:'block',amt:18,w:2},{kind:'strikeDebuff',dmg:10,brittle:2,w:2}] },
];
export const BOSSES = [
  { id:'ashen_abbot', name:'The Ashen Abbot', shape:'abbot', hp:[82,82], color:'#e8c87a', moves:[
    {kind:'attack',dmg:12,w:3},{kind:'attack',dmg:6,hits:2,w:2},{kind:'buff',str:2,w:1},{kind:'debuff',weak:2,w:1},{kind:'block',amt:14,w:1}] },
  { id:'mother_of_coals', name:'Mother of Coals', shape:'mother', hp:[110,110], color:'#e0653a', moves:[
    {kind:'attack',dmg:16,w:3},{kind:'strikeDebuff',dmg:11,burn:3,w:2},{kind:'attack',dmg:7,hits:3,w:2},{kind:'buff',str:2,w:1},{kind:'summon',w:1}] },
  { id:'reliquary_warden', name:'The Reliquary Warden', shape:'warden', hp:[140,140], color:'#f0d9a0', moves:[
    {kind:'attack',dmg:19,w:3},{kind:'attack',dmg:8,hits:3,w:2},{kind:'strikeDebuff',dmg:13,brittle:2,w:2},{kind:'buff',str:2,w:1},{kind:'block',amt:20,w:1},{kind:'summon',w:1}] },
];
export const ELITES = ['coal_golem','furnace_knight','vault_sentinel','bell_wraith','rust_revenant','ember_witch'];
export function encounterFor(rng, act, kind) {
  if (kind === 'boss') return [BOSSES[act - 1].id];
  if (kind === 'elite') {
    const pool = ENEMIES.filter(e => ELITES.includes(e.id) && e.acts.includes(act));
    const main = rng.pick(pool.length ? pool : ENEMIES.filter(e => e.acts.includes(act)));
    return act >= 2 && rng.chance(0.5) ? [main.id, rng.pick(ENEMIES.filter(e => e.acts.includes(act))).id] : [main.id];
  }
  const pool = ENEMIES.filter(e => e.acts.includes(act));
  const n = act === 1 ? rng.weighted([{w:6,v:1},{w:3.5,v:2},{w:0.5,v:3}]).v
                      : rng.weighted([{w:3.5,v:1},{w:5,v:2},{w:1.5,v:3}]).v;
  return Array.from({ length: n }, () => rng.pick(pool).id);
}
export function makeEnemy(rng, id, act, kind) {
  const def = [...ENEMIES, ...BOSSES].find(e => e.id === id);
  const scale = kind === 'elite' ? 1.3 : 1;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale * (1 + (act - 1) * 0.08) * 0.88);
  return { defId:id, name:def.name, shape:def.shape, color:def.color, hp, maxHp:hp,
           block:0, burn:0, brittle:0, weak:0, strength:0, intent:null, lastKind:'', flash:0, dead:false, boss:kind==='boss' };
}
export function rollIntent(rng, enemy, act) {
  const def = [...ENEMIES, ...BOSSES].find(e => e.id === enemy.defId);
  let moves = def.moves;
  // avoid endless buffing / summoning
  if (enemy.lastKind === 'buff' || enemy.lastKind === 'summon')
    moves = moves.filter(m => m.kind !== enemy.lastKind);
  const m = rng.weighted(moves);
  const dmgScale = 1 + (act - 1) * 0.10;
  const intent = { ...m };
  if (intent.dmg) intent.dmg = Math.max(1, Math.round(intent.dmg * dmgScale * 0.85));
  enemy.intent = intent;
  return intent;
}
export function intentLabel(intent, strength) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `${intent.dmg + strength}${intent.hits ? '×' + intent.hits : ''}`;
    case 'strikeDebuff': return `${intent.dmg + strength} + ${intent.weak ? 'Weak' : intent.brittle ? 'Brittle' : 'Burn'}`;
    case 'block': return `Block ${intent.amt}`;
    case 'buff': return `+${intent.str} Strength`;
    case 'debuff': return intent.weak ? `${intent.weak} Weak` : intent.brittle ? `${intent.brittle} Brittle` : `${intent.burn} Burn`;
    case 'summon': return 'Summon';
    default: return '';
  }
}
