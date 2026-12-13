// Turn-based combat engine. Pure state transitions on the run state S;
// rendering and input live elsewhere. S provides fx hooks:
//   S.floater(x, y, text, color), S.shake(amount), S.onCombatWin(), S.onDeath()
import { CARD_BY_ID, cardFx, cardCost } from './cards.js';
import { encounterFor, makeEnemy, rollIntent } from './enemies.js';
import { sfx } from './audio.js';

export const hasRelic = (S, id) => S.relics.includes(id);

export function startCombat(S, kind) {
  const ids = encounterFor(S.rng, S.act, kind);
  const C = {
    kind, turn: 1, busy: false, over: false,
    enemies: ids.map(id => makeEnemy(S.rng, id, S.act, kind)),
    drawPile: S.rng.shuffle(S.deck.map(c => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: 0, strength: 0,
    weak: 0, brittle: 0, burn: 0,
    powers: { block: 0, burn: 0, draw: 0 },
    playedAnim: null,
  };
  S.combat = C;
  if (hasRelic(S, 'brass_bell')) C.block += 8;
  if (hasRelic(S, 'relic_shard')) C.strength += 1;
  if (hasRelic(S, 'ashen_cloak')) C.enemies.forEach(e => e.weak += 1);
  if (hasRelic(S, 'glass_eye')) C.energy += 1;
  C.enemies.forEach(e => rollIntent(S.rng, e, S.act));
  drawCards(S, 5 + (hasRelic(S, 'coal_lens') ? 2 : 0));
  sfx.bell();
}

export function drawCards(S, n) {
  const C = S.combat;
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = S.rng.shuffle(C.discard);
      C.discard = [];
    }
    C.hand.push(C.drawPile.pop());
  }
}

function floaterAt(S, e, text, color) {
  S.floater(e.x ?? 900, (e.y ?? 300) - 110, text, color);
}
export function damageEnemy(S, e, base, opts = {}) {
  const C = S.combat;
  let dmg = base + (opts.fromAttack ? C.strength : 0);
  if (opts.fromAttack && C.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (opts.fromAttack && e.brittle > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const dealt = dmg - blocked;
  e.hp -= dealt;
  e.flash = 1;
  floaterAt(S, e, dealt > 0 ? `-${dealt}` : 'Blocked', dealt > 0 ? '#ffd166' : '#9fc5e8');
  if (e.hp <= 0 && !e.dead) { e.dead = true; e.hp = 0; sfx.death(); floaterAt(S, e, 'SLAIN', '#ff8c5a'); }
  return dealt;
}
export function damagePlayer(S, base, attacker) {
  const C = S.combat;
  let dmg = base + (attacker ? attacker.strength : 0);
  if (attacker && attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (C.brittle > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(C.block, dmg);
  C.block -= blocked;
  const dealt = dmg - blocked;
  S.hp -= dealt;
  S.shake(dealt > 0 ? Math.min(10, 3 + dealt * 0.4) : 2);
  S.floater(300, 250, dealt > 0 ? `-${dealt} HP` : 'Blocked', dealt > 0 ? '#ff6b6b' : '#9fc5e8');
  if (dealt > 0) sfx.hurt(); else sfx.block();
  if (S.hp <= 0) {
    if (hasRelic(S, 'phoenix_feather') && !S.featherUsed) {
      S.featherUsed = true;
      S.hp = Math.round(S.maxHp * 0.3);
      S.floater(300, 200, 'PHOENIX FEATHER!', '#ffd166');
      sfx.heal();
    } else { S.hp = 0; C.over = true; S.onDeath(); }
  }
  return dealt;
}

export function canPlay(S, idx) {
  const C = S.combat;
  if (!C || C.busy || C.over || !C.hand[idx]) return false;
  return cardCost(C.hand[idx]) <= C.energy;
}

export function playCard(S, idx, targetIdx) {
  const C = S.combat;
  const card = C.hand[idx];
  if (!card || !canPlay(S, idx)) return false;
  const def = CARD_BY_ID[card.id];
  const fx = cardFx(card);
  const alive = C.enemies.filter(e => !e.dead);
  let target = null;
  if (def.target === 'enemy') {
    target = C.enemies[targetIdx];
    if (!target || target.dead) target = alive[0];
    if (!target) return false;
  }
  C.energy -= cardCost(card);
  C.hand.splice(idx, 1);
  C.playedAnim = { card, t: 0, x: 640, y: 330 };
  const burnBonus = hasRelic(S, 'censer_chain') ? 1 : 0;
  const targets = def.target === 'all' ? alive : target ? [target] : [];
  if (fx.dmg) {
    for (const e of targets)
      for (let h = 0; h < (fx.hits || 1); h++) damageEnemy(S, e, fx.dmg, { fromAttack: true });
    sfx.hit();
  }
  for (const e of targets) {
    if (fx.burn) { e.burn += fx.burn + burnBonus; floaterAt(S, e, `Burn ${e.burn}`, '#ff9f43'); }
    if (fx.brittle) { e.brittle += fx.brittle; floaterAt(S, e, `Brittle ${e.brittle}`, '#c9a7eb'); }
    if (fx.weak) { e.weak += fx.weak; floaterAt(S, e, `Weak ${e.weak}`, '#8fd0c5'); }
  }
  if (fx.burn && targets.length) sfx.burn();
  if (fx.block) { C.block += fx.block; S.floater(300, 300, `+${fx.block} Block`, '#9fc5e8'); sfx.block(); }
  if (fx.strength) { C.strength += fx.strength; S.floater(300, 270, `+${fx.strength} Strength`, '#ffd166'); }
  if (fx.heal) { S.hp = Math.min(S.maxHp, S.hp + fx.heal); S.floater(300, 240, `+${fx.heal} HP`, '#7be495'); sfx.heal(); }
  if (fx.selfDmg) { S.hp -= fx.selfDmg; S.floater(300, 240, `-${fx.selfDmg} HP`, '#ff6b6b'); if (S.hp <= 0) { S.hp = 0; C.over = true; S.onDeath(); } }
  if (fx.energy) C.energy += fx.energy;
  if (fx.powerBlock) C.powers.block += fx.powerBlock;
  if (fx.powerBurn) C.powers.burn += fx.powerBurn;
  if (fx.powerDraw) C.powers.draw += fx.powerDraw;
  if (def.type === 'power') sfx.power(); else sfx.card();
  if (fx.draw) drawCards(S, fx.draw);
  if (def.type !== 'power') (fx.exhaust ? C.exhaust : C.discard).push(card);
  checkWin(S);
  return true;
}

export function checkWin(S) {
  const C = S.combat;
  if (C && !C.over && C.enemies.every(e => e.dead)) {
    C.over = true;
    setTimeout(() => S.onCombatWin(), 650);
  }
}

export function endTurn(S) {
  const C = S.combat;
  if (!C || C.busy || C.over) return;
  C.busy = true;
  C.discard.push(...C.hand);
  C.hand = [];
  if (C.weak > 0) C.weak--;
  if (C.brittle > 0) C.brittle--;
  const actors = C.enemies.filter(e => !e.dead);
  let delay = 350;
  for (const e of actors) {
    setTimeout(() => { if (!C.over) enemyAct(S, e); }, delay);
    delay += 620;
  }
  setTimeout(() => { if (!C.over) startPlayerTurn(S); }, delay + 150);
}

function enemyAct(S, e) {
  const C = S.combat;
  if (e.dead) return;
  // burn ticks at the start of the enemy's turn, through block
  if (e.burn > 0) {
    damageEnemy(S, e, e.burn, {});
    e.burn = Math.max(0, e.burn - 1);
    sfx.burn();
    if (e.dead) { checkWin(S); return; }
  }
  e.block = 0;
  const it = e.intent;
  e.lastKind = it ? it.kind : '';
  if (it) {
    if (it.kind === 'attack' || it.kind === 'strikeDebuff') {
      for (let h = 0; h < (it.hits || 1); h++) damagePlayer(S, it.dmg, e);
      if (it.weak) { C.weak += it.weak; S.floater(300, 220, `Weak ${C.weak}`, '#8fd0c5'); }
      if (it.brittle) { C.brittle += it.brittle; S.floater(300, 220, `Brittle ${C.brittle}`, '#c9a7eb'); }
      if (it.burn) { C.burn += it.burn; S.floater(300, 220, `Burn ${C.burn}`, '#ff9f43'); }
    } else if (it.kind === 'block') {
      e.block += it.amt; floaterAt(S, e, `+${it.amt} Block`, '#9fc5e8'); sfx.block();
    } else if (it.kind === 'buff') {
      e.strength += it.str; floaterAt(S, e, `+${it.str} Strength`, '#ffd166'); sfx.power();
    } else if (it.kind === 'debuff') {
      if (it.weak) C.weak += it.weak;
      if (it.brittle) C.brittle += it.brittle;
      if (it.burn) C.burn += it.burn;
      S.floater(300, 220, 'Debuffed!', '#c9a7eb'); sfx.burn();
    } else if (it.kind === 'summon') {
      if (C.enemies.filter(x => !x.dead).length < 3) {
        const minion = makeEnemy(S.rng, S.act >= 3 ? 'cinder_bat' : 'ash_imp', S.act, 'battle');
        rollIntent(S.rng, minion, S.act);
        C.enemies.push(minion);
        floaterAt(S, e, 'SUMMONS!', '#ff8c5a'); sfx.bell();
      } else { e.strength += 2; floaterAt(S, e, '+2 Strength', '#ffd166'); }
    }
  }
  if (e.weak > 0) e.weak--;
  if (e.brittle > 0) e.brittle--;
  rollIntent(S.rng, e, S.act);
}

function startPlayerTurn(S) {
  const C = S.combat;
  C.turn++;
  C.block = 0;
  if (C.burn > 0) {
    S.hp -= C.burn;
    S.floater(300, 240, `Burn -${C.burn}`, '#ff9f43');
    C.burn = Math.max(0, C.burn - 1);
    if (S.hp <= 0) { S.hp = 0; C.over = true; S.onDeath(); return; }
  }
  C.energy = C.maxEnergy + (hasRelic(S, 'bell_of_hours') && C.turn % 3 === 0 ? 1 : 0);
  if (C.powers.block) C.block += C.powers.block;
  if (C.powers.burn) for (const e of C.enemies.filter(x => !x.dead)) e.burn += C.powers.burn;
  drawCards(S, 5 + C.powers.draw);
  C.busy = false;
  sfx.card();
}
