// Card and relic definitions for Ember Reliquary.
// Effect keys: dmg (per hit), hits, block, draw, energy, burn, brittle,
// weak, strength, heal, selfDmg, exhaust. target: enemy | all | self.
// `up` overrides effect numbers when the card is upgraded at a rest site.
export const CARDS = [
  // --- starter / common attacks ---
  { id:'cinder_jab', name:'Cinder Jab', cost:1, type:'attack', rarity:'common', target:'enemy', fx:{dmg:7}, up:{dmg:10}, text:'Deal 7 damage.', upText:'Deal 10 damage.' },
  { id:'ember_bolt', name:'Ember Bolt', cost:1, type:'attack', rarity:'common', target:'enemy', fx:{dmg:7,burn:2}, up:{dmg:9,burn:3}, text:'Deal 7 damage. Apply 2 Burn.', upText:'Deal 9 damage. Apply 3 Burn.' },
  { id:'kindling_strike', name:'Kindling Strike', cost:1, type:'attack', rarity:'common', target:'enemy', fx:{dmg:8}, up:{dmg:11}, text:'Deal 8 damage.', upText:'Deal 11 damage.' },
  { id:'glass_shard', name:'Glass Shard', cost:0, type:'attack', rarity:'common', target:'enemy', fx:{dmg:4}, up:{dmg:6}, text:'Deal 4 damage.', upText:'Deal 6 damage.' },
  { id:'twin_cinders', name:'Twin Cinders', cost:1, type:'attack', rarity:'common', target:'enemy', fx:{dmg:4,hits:2}, up:{dmg:5,hits:2}, text:'Deal 4 damage twice.', upText:'Deal 5 damage twice.' },
  { id:'censer_swing', name:'Censer Swing', cost:2, type:'attack', rarity:'common', target:'all', fx:{dmg:7}, up:{dmg:10}, text:'Deal 7 damage to ALL enemies.', upText:'Deal 10 damage to ALL enemies.' },
  { id:'furnace_kick', name:'Furnace Kick', cost:2, type:'attack', rarity:'common', target:'enemy', fx:{dmg:13}, up:{dmg:17}, text:'Deal 13 damage.', upText:'Deal 17 damage.' },
  { id:'pyre_brand', name:'Pyre Brand', cost:1, type:'attack', rarity:'common', target:'enemy', fx:{dmg:5,burn:4}, up:{dmg:7,burn:6}, text:'Deal 5 damage. Apply 4 Burn.', upText:'Deal 7 damage. Apply 6 Burn.' },
  { id:'brittle_psalm', name:'Brittle Psalm', cost:1, type:'attack', rarity:'common', target:'enemy', fx:{dmg:6,brittle:2}, up:{dmg:8,brittle:3}, text:'Deal 6 damage. Apply 2 Brittle.', upText:'Deal 8 damage. Apply 3 Brittle.' },
  { id:'obsidian_edge', name:'Obsidian Edge', cost:1, type:'attack', rarity:'uncommon', target:'enemy', fx:{dmg:10,brittle:1}, up:{dmg:13,brittle:2}, text:'Deal 10 damage. Apply 1 Brittle.', upText:'Deal 13 damage. Apply 2 Brittle.' },
  { id:'ashen_waltz', name:'Ashen Waltz', cost:2, type:'attack', rarity:'uncommon', target:'enemy', fx:{dmg:4,hits:3}, up:{dmg:5,hits:3}, text:'Deal 4 damage 3 times.', upText:'Deal 5 damage 3 times.' },
  { id:'lantern_flare', name:'Lantern Flare', cost:1, type:'attack', rarity:'uncommon', target:'all', fx:{dmg:5,burn:2}, up:{dmg:7,burn:3}, text:'Deal 5 damage and 2 Burn to ALL enemies.', upText:'Deal 7 damage and 3 Burn to ALL enemies.' },
  { id:'shatter_relic', name:'Shatter the Relic', cost:2, type:'attack', rarity:'uncommon', target:'enemy', fx:{dmg:16,brittle:2}, up:{dmg:21,brittle:3}, text:'Deal 16 damage. Apply 2 Brittle.', upText:'Deal 21 damage. Apply 3 Brittle.' },
  { id:'ember_rain', name:'Ember Rain', cost:2, type:'attack', rarity:'uncommon', target:'all', fx:{dmg:6,burn:3}, up:{dmg:8,burn:4}, text:'Deal 6 damage and 3 Burn to ALL enemies.', upText:'Deal 8 damage and 4 Burn to ALL enemies.' },
  { id:'bell_toll', name:'Bell Toll', cost:2, type:'attack', rarity:'uncommon', target:'all', fx:{dmg:11,weak:1}, up:{dmg:14,weak:2}, text:'Deal 11 damage to ALL enemies. Apply 1 Weak.', upText:'Deal 14 damage to ALL enemies. Apply 2 Weak.' },
  { id:'melted_crown', name:'Melted Crown', cost:3, type:'attack', rarity:'rare', target:'enemy', fx:{dmg:26,burn:4}, up:{dmg:34,burn:6}, text:'Deal 26 damage. Apply 4 Burn.', upText:'Deal 34 damage. Apply 6 Burn.' },
  { id:'final_bell', name:'The Final Bell', cost:3, type:'attack', rarity:'rare', target:'all', fx:{dmg:22,exhaust:1}, up:{dmg:30,exhaust:1}, text:'Deal 22 damage to ALL enemies. Exhaust.', upText:'Deal 30 damage to ALL enemies. Exhaust.' },
  { id:'relic_spark', name:'Relic Spark', cost:0, type:'attack', rarity:'uncommon', target:'enemy', fx:{dmg:3,draw:1}, up:{dmg:5,draw:1}, text:'Deal 3 damage. Draw 1 card.', upText:'Deal 5 damage. Draw 1 card.' },
  // --- skills ---
  { id:'ash_guard', name:'Ash Guard', cost:1, type:'skill', rarity:'common', target:'self', fx:{block:6}, up:{block:9}, text:'Gain 6 Block.', upText:'Gain 9 Block.' },
  { id:'soot_veil', name:'Soot Veil', cost:1, type:'skill', rarity:'common', target:'enemy', fx:{block:6,weak:1}, up:{block:9,weak:2}, text:'Gain 6 Block. Apply 1 Weak.', upText:'Gain 9 Block. Apply 2 Weak.' },
  { id:'wax_seal', name:'Wax Seal', cost:1, type:'skill', rarity:'common', target:'self', fx:{block:9}, up:{block:13}, text:'Gain 9 Block.', upText:'Gain 13 Block.' },
  { id:'stone_mantle', name:'Stone Mantle', cost:2, type:'skill', rarity:'common', target:'self', fx:{block:14}, up:{block:19}, text:'Gain 14 Block.', upText:'Gain 19 Block.' },
  { id:'smoke_step', name:'Smoke Step', cost:1, type:'skill', rarity:'common', target:'self', fx:{block:4,draw:1}, up:{block:6,draw:2}, text:'Gain 4 Block. Draw 1 card.', upText:'Gain 6 Block. Draw 2 cards.' },
  { id:'flicker', name:'Flicker', cost:0, type:'skill', rarity:'common', target:'self', fx:{draw:1}, up:{draw:2}, text:'Draw 1 card.', upText:'Draw 2 cards.' },
  { id:'stoke', name:'Stoke the Coals', cost:0, type:'skill', rarity:'uncommon', target:'self', fx:{energy:1,exhaust:1}, up:{energy:2,exhaust:1}, text:'Gain 1 Energy. Exhaust.', upText:'Gain 2 Energy. Exhaust.' },
  { id:'weakening_hymn', name:'Weakening Hymn', cost:1, type:'skill', rarity:'common', target:'all', fx:{weak:2}, up:{weak:3}, text:'Apply 2 Weak to ALL enemies.', upText:'Apply 3 Weak to ALL enemies.' },
  { id:'grave_wax', name:'Grave Wax', cost:1, type:'skill', rarity:'uncommon', target:'self', fx:{block:7,heal:3}, up:{block:10,heal:5}, text:'Gain 7 Block. Heal 3 HP.', upText:'Gain 10 Block. Heal 5 HP.' },
  { id:'pilgrims_guard', name:"Pilgrim's Guard", cost:1, type:'skill', rarity:'uncommon', target:'self', fx:{block:6,strength:1}, up:{block:9,strength:1}, text:'Gain 6 Block and 1 Strength.', upText:'Gain 9 Block and 1 Strength.' },
  { id:'soul_kindling', name:'Soul Kindling', cost:0, type:'skill', rarity:'uncommon', target:'self', fx:{selfDmg:3,energy:2,draw:1,exhaust:1}, up:{selfDmg:3,energy:2,draw:2,exhaust:1}, text:'Lose 3 HP. Gain 2 Energy. Draw 1. Exhaust.', upText:'Lose 3 HP. Gain 2 Energy. Draw 2. Exhaust.' },
  { id:'phoenix_prayer', name:'Phoenix Prayer', cost:2, type:'skill', rarity:'rare', target:'self', fx:{heal:12,exhaust:1}, up:{heal:18,exhaust:1}, text:'Heal 12 HP. Exhaust.', upText:'Heal 18 HP. Exhaust.' },
  { id:'ember_tithe', name:'Ember Tithe', cost:1, type:'skill', rarity:'uncommon', target:'self', fx:{draw:3}, up:{draw:4}, text:'Draw 3 cards.', upText:'Draw 4 cards.' },
  { id:'quick_wick', name:'Quick Wick', cost:0, type:'skill', rarity:'common', target:'self', fx:{block:3}, up:{block:5}, text:'Gain 3 Block.', upText:'Gain 5 Block.' },
  // --- powers ---
  { id:'coal_heart', name:'Coal Heart', cost:1, type:'power', rarity:'uncommon', target:'self', fx:{strength:2}, up:{strength:3}, text:'Gain 2 Strength.', upText:'Gain 3 Strength.' },
  { id:'wardens_oath', name:"Warden's Oath", cost:2, type:'power', rarity:'rare', target:'self', fx:{powerBlock:4}, up:{powerBlock:6}, text:'At the start of your turn, gain 4 Block.', upText:'At the start of your turn, gain 6 Block.' },
  { id:'prayer_of_coals', name:'Prayer of Coals', cost:2, type:'power', rarity:'rare', target:'self', fx:{powerBurn:2}, up:{powerBurn:3}, text:'At the start of your turn, apply 2 Burn to ALL enemies.', upText:'At the start of your turn, apply 3 Burn to ALL enemies.' },
  { id:'iron_bell', name:'Iron Bell', cost:1, type:'power', rarity:'uncommon', target:'self', fx:{powerDraw:1}, up:{powerDraw:1,costDown:1}, text:'At the start of your turn, draw 1 extra card.', upText:'At the start of your turn, draw 1 extra card. (0 cost)' },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export function starterDeck() {
  return ['cinder_jab','cinder_jab','cinder_jab','cinder_jab','ash_guard','ash_guard','ash_guard','ash_guard','ember_bolt','soot_veil']
    .map(id => ({ id, up:false }));
}
export function cardFx(card) { // card = {id, up}
  const def = CARD_BY_ID[card.id];
  return card.up && def.up ? { ...def.fx, ...def.up } : def.fx;
}
export function cardCost(card) {
  const def = CARD_BY_ID[card.id];
  return Math.max(0, def.cost - (card.up && def.up && def.up.costDown ? def.up.costDown : 0));
}
export function rewardPool(rng, act, elite) {
  const pool = CARDS.filter(c => !['cinder_jab','ash_guard'].includes(c.id));
  const out = [];
  while (out.length < 3) {
    const roll = rng.next();
    const rarity = elite ? (roll < 0.35 ? 'rare' : roll < 0.8 ? 'uncommon' : 'common')
                         : (roll < 0.08 + act * 0.03 ? 'rare' : roll < 0.45 ? 'uncommon' : 'common');
    const opts = pool.filter(c => c.rarity === rarity && !out.includes(c.id));
    if (opts.length) out.push(rng.pick(opts).id);
  }
  return out;
}
export const RELICS = [
  { id:'ember_heart', name:'Ember Heart', icon:'heart', text:'+12 Max HP. Heal 12 now.' },
  { id:'brass_bell', name:'Brass Bell', icon:'bell', text:'Start each combat with 8 Block.' },
  { id:'wax_key', name:'Wax Key', icon:'key', text:'Gain 40% more gold from battles.' },
  { id:'coal_lens', name:'Coal Lens', icon:'eye', text:'Draw 2 extra cards on turn 1.' },
  { id:'glass_eye', name:'Glass Eye', icon:'eye', text:'Gain 1 extra Energy on turn 1.' },
  { id:'relic_shard', name:'Relic Shard', icon:'shard', text:'Start each combat with 1 Strength.' },
  { id:'censer_chain', name:'Censer Chain', icon:'chain', text:'Your Burn applies +1 extra stack.' },
  { id:'ashen_cloak', name:'Ashen Cloak', icon:'cloak', text:'Enemies start combat with 1 Weak.' },
  { id:'pilgrim_boots', name:'Pilgrim Boots', icon:'boot', text:'Resting heals 15% more HP.' },
  { id:'soot_purse', name:'Soot Purse', icon:'purse', text:'Shop prices are 25% lower.' },
  { id:'wick_of_saints', name:'Wick of Saints', icon:'wick', text:'Heal 6 HP after elite and boss fights.' },
  { id:'phoenix_feather', name:'Phoenix Feather', icon:'feather', text:'Once per run, revive at 30% HP instead of dying.' },
  { id:'bell_of_hours', name:'Bell of Hours', icon:'bell', text:'Every 3rd turn, gain 1 extra Energy.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));
export const STATUS_INFO = {
  burn: 'Burn: takes this much damage at the start of its turn, then Burn drops by 1.',
  brittle: 'Brittle: takes 50% more damage from attacks.',
  weak: 'Weak: deals 25% less attack damage.',
  strength: 'Strength: attacks deal this much extra damage per hit.',
  block: 'Block: absorbs damage. Enemy Block resets on its turn; yours at the start of your turn.',
};
