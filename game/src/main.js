// Ember Reliquary — a roguelike deckbuilder of ash and bells.
// You are the keeper of a burning reliquary. Descend three floors, draft a
// deck card by card, read the ash-wardens' intents, and take the ember heart
// from the Reliquary Warden. Pure canvas, no libraries, no network.
import { makeRng, seedFromUrl } from './rng.js';
import { CARD_BY_ID, RELICS, starterDeck, rewardPool } from './cards.js';
import { makeEnemy } from './enemies.js';
import { genRunMap } from './map.js';
import { startCombat, playCard, endTurn, canPlay, hasRelic } from './combat.js';
import { render, W, H } from './render.js';
import { attachInput } from './input.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
}
addEventListener('resize', resize); resize();
const toLogical = (cx, cy) => {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  return { x: (cx * dpr - view.ox) / view.scale, y: (cy * dpr - view.oy) / view.scale };
};

const EVENTS = [
  { title:'The Weeping Censer', text:'A censer swings from a chain, weeping molten wax. Something glints inside the smoke.',
    choices:[{label:'Reach into the smoke (lose 6 HP, gain a relic)', fx:'censer'},
             {label:'Collect the wax (gain 45 gold)', fx:'gold45'}] },
  { title:'A Pilgrim’s Last Page', text:'A scorched journal page describes a shortcut through the coal chutes, in a shaking hand.',
    choices:[{label:'Study the page (upgrade a random card)', fx:'upgradeRandom'},
             {label:'Burn it for warmth (heal 10 HP)', fx:'heal10'}] },
  { title:'The Bell That Rings Itself', text:'No rope, no ringer — yet the great bell tolls once as you approach, and your deck hums in answer.',
    choices:[{label:'Answer the toll (gain a rare card, lose 4 HP)', fx:'rareCard'},
             {label:'Cover your ears and walk on', fx:'nothing'}] },
  { title:'Ashes of a Former Keeper', text:'A keeper’s satchel, half-buried in ash. Their deck is still inside, edges curled by heat.',
    choices:[{label:'Take their best card (gain a random uncommon card)', fx:'uncommonCard'},
             {label:'Take their coin purse (gain 60 gold)', fx:'gold60'}] },
  { title:'The Furnace Confessional', text:'A grate in the wall whispers: “Confess a card, and be lighter for it.”',
    choices:[{label:'Confess (remove a card from your deck)', fx:'removeCard'},
             {label:'Confess nothing (heal 6 HP)', fx:'heal6'}] },
  { title:'Coal-Black Mirror', text:'Your reflection is a half-second slow, and it is holding a card you do not own.',
    choices:[{label:'Trade reflections (lose 8 HP, gain 2 cards)', fx:'mirror'},
             {label:'Shatter the mirror (gain 35 gold)', fx:'gold35'}] },
];

const S = {
  screen: 'title', overlay: null, seed: seedFromUrl(), rng: null,
  act: 1, hp: 80, maxHp: 80, gold: 99, deck: starterDeck(), relics: [],
  maps: [], currentNode: null, available: [], roomsCleared: 0, runSeconds: 0,
  combat: null, reward: null, shop: null, event: null, restHeal: 0,
  selected: null, mouse: { x: -99, y: -99 }, hits: [], hoverHit: null, hoverCard: null,
  floaters: [], shakeAmt: 0, featherUsed: false,
  particles: Array.from({ length: 80 }, () => ({
    x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.4,
    v: 12 + Math.random() * 30, a: 0.25 + Math.random() * 0.55, hue: Math.random(),
  })),
  floater(x, y, text, color) { S.floaters.push({ x, y, text, color, t: 0 }); },
  shake(n) { S.shakeAmt = Math.max(S.shakeAmt, n); },
  onCombatWin() { combatWon(); },
  onDeath() { setTimeout(() => { S.screen = 'gameover'; sfx.death(); }, 900); },
};

function newRun(seed) {
  S.seed = seed; S.rng = makeRng(seed);
  S.act = 1; S.maxHp = 80; S.hp = 80; S.gold = 99;
  S.deck = starterDeck(); S.relics = []; S.featherUsed = false;
  S.maps = genRunMap(S.rng);
  S.currentNode = null;
  S.available = S.maps[0].rows[0].map(n => n.id);
  S.roomsCleared = 0; S.runSeconds = 0; S.combat = null; S.selected = null; S.overlay = null;
  S.screen = 'map';
  statusEl.textContent = 'New run. Choose a room on Floor I.';
}
function nodeById(id) { return S.maps[S.act - 1].nodes.find(n => n.id === id); }
function grantRelic() {
  const pool = RELICS.filter(r => !S.relics.includes(r.id));
  if (!pool.length) return null;
  const r = S.rng.pick(pool);
  S.relics.push(r.id);
  if (r.id === 'ember_heart') { S.maxHp += 12; S.hp = Math.min(S.maxHp, S.hp + 12); }
  return r.id;
}
function enterNode(id) {
  const node = nodeById(id);
  if (!node || !S.available.includes(id)) return;
  S.currentNode = id; S.selected = null;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(S, node.type);
    S.screen = 'combat';
    statusEl.textContent = `Combat: ${S.combat.enemies.map(e => e.name).join(', ')}`;
  } else if (node.type === 'rest') {
    S.restHeal = Math.round(S.maxHp * 0.3 * (hasRelic(S, 'pilgrim_boots') ? 1.15 : 1));
    S.screen = 'rest';
  } else if (node.type === 'shop') {
    openShop(); S.screen = 'shop';
  } else if (node.type === 'event') {
    S.event = S.rng.pick(EVENTS); S.screen = 'event';
  }
}
function completeNode() {
  const node = nodeById(S.currentNode);
  if (node) { node.done = true; S.available = node.next.slice(); }
  S.roomsCleared++;
}
function backToMap() {
  S.combat = null; S.selected = null;
  S.screen = 'map';
}
function combatWon() {
  const kind = S.combat.kind;
  completeNode();
  let gold = kind === 'boss' ? S.rng.int(55, 70) : kind === 'elite' ? S.rng.int(28, 42) : S.rng.int(12, 24);
  if (hasRelic(S, 'wax_key')) gold = Math.round(gold * 1.4);
  S.gold += gold;
  if (hasRelic(S, 'wick_of_saints') && kind !== 'battle') S.hp = Math.min(S.maxHp, S.hp + 6);
  sfx.gold(); sfx.win();
  if (kind === 'boss' && S.act === 3) { S.screen = 'victory'; S.combat = null; return; }
  S.reward = {
    title: kind === 'boss' ? 'Floor boss felled!' : kind === 'elite' ? 'Elite slain!' : 'Victory!',
    gold, cards: rewardPool(S.rng, S.act, kind !== 'battle'),
    relic: kind !== 'battle' ? grantRelic() : null, boss: kind === 'boss',
  };
  S.screen = 'reward';
}
function afterReward() {
  if (S.reward && S.reward.boss) {
    S.act++;
    S.hp = Math.min(S.maxHp, S.hp + Math.round(S.maxHp * 0.25));
    S.currentNode = null;
    S.available = S.maps[S.act - 1].rows[0].map(n => n.id);
    S.floater(640, 200, ACT_HEAL_NOTE, '#7be495');
  }
  S.reward = null;
  backToMap();
}
const ACT_HEAL_NOTE = 'The stairs down are warm. You recover some strength.';
function openShop() {
  const discount = hasRelic(S, 'soot_purse') ? 0.75 : 1;
  const price = (base) => Math.round(base * discount);
  const cards = rewardPool(S.rng, S.act, false).concat(rewardPool(S.rng, S.act, true)[0])
    .map(id => ({ id, sold: false, price: price({ common: 48, uncommon: 78, rare: 135 }[CARD_BY_ID[id].rarity] + S.rng.int(-6, 10)) }));
  const relicPool = RELICS.filter(r => !S.relics.includes(r.id));
  const relics = [];
  while (relics.length < 2 && relicPool.length) {
    const r = S.rng.pick(relicPool);
    if (!relics.some(x => x.id === r.id)) relics.push({ id: r.id, sold: false, price: price(S.rng.int(140, 190)) });
  }
  S.shop = { cards, relics, removePrice: price(75), removed: false };
}
function eventFx(fx) {
  const done = () => { completeNode(); backToMap(); };
  switch (fx) {
    case 'censer': S.hp = Math.max(1, S.hp - 6); grantRelic(); sfx.power(); done(); break;
    case 'gold45': S.gold += 45; sfx.gold(); done(); break;
    case 'gold60': S.gold += 60; sfx.gold(); done(); break;
    case 'gold35': S.gold += 35; sfx.gold(); done(); break;
    case 'heal10': S.hp = Math.min(S.maxHp, S.hp + 10); sfx.heal(); done(); break;
    case 'heal6': S.hp = Math.min(S.maxHp, S.hp + 6); sfx.heal(); done(); break;
    case 'upgradeRandom': {
      const opts = S.deck.filter(c => !c.up);
      if (opts.length) S.rng.pick(opts).up = true;
      sfx.power(); done(); break; }
    case 'rareCard': {
      S.hp = Math.max(1, S.hp - 4);
      S.deck.push({ id: S.rng.pick(Object.values(CARD_BY_ID).filter(c => c.rarity === 'rare')).id, up: false });
      sfx.bell(); done(); break; }
    case 'uncommonCard':
      S.deck.push({ id: S.rng.pick(Object.values(CARD_BY_ID).filter(c => c.rarity === 'uncommon')).id, up: false });
      sfx.card(); done(); break;
    case 'mirror':
      S.hp = Math.max(1, S.hp - 8);
      rewardPool(S.rng, S.act, false).slice(0, 2).forEach(id => S.deck.push({ id, up: false }));
      sfx.power(); done(); break;
    case 'removeCard': S.overlay = 'remove-event'; break;
    default: done();
  }
}

function dispatch(action, data) {
  ensureAudio();
  if (S.overlay && !['closeOverlay', 'overlayCard', 'escape', 'mute'].includes(action)) return;
  switch (action) {
    case 'newRun': newRun(Math.floor(Math.random() * 1e9)); sfx.bell(); break;
    case 'help': S.overlay = S.overlay === 'help' ? null : 'help'; sfx.click(); break;
    case 'mute': toggleMute(); break;
    case 'deck': if (S.screen !== 'title') S.overlay = S.overlay === 'deck' ? null : 'deck'; break;
    case 'closeOverlay':
      if (S.overlay === 'remove-event') { S.overlay = null; completeNode(); backToMap(); }
      else if (S.overlay === 'upgrade' || S.overlay === 'remove') { S.overlay = null; }
      else S.overlay = null;
      break;
    case 'escape':
      if (S.overlay) dispatch('closeOverlay');
      else S.selected = null;
      break;
    case 'node': sfx.click(); enterNode(data); break;
    case 'card': {
      if (S.screen !== 'combat' || !S.combat || S.combat.busy) break;
      const card = S.combat.hand[data];
      if (!card) break;
      if (!canPlay(S, data)) { S.floater(640, 440, 'Not enough Energy', '#ff7a6b'); S.shake(3); break; }
      const def = CARD_BY_ID[card.id];
      if (def.target === 'enemy' && S.combat.enemies.filter(e => !e.dead).length > 1) {
        S.selected = S.selected === data ? null : data; sfx.click();
      } else {
        const t = S.combat.enemies.findIndex(e => !e.dead);
        if (playCard(S, data, t)) S.selected = null;
      }
      break; }
    case 'enemy':
      if (S.screen === 'combat' && S.selected !== null) {
        if (playCard(S, S.selected, data)) S.selected = null;
      }
      break;
    case 'endTurn':
      if (S.screen === 'combat') { S.selected = null; endTurn(S); }
      break;
    case 'rewardCard':
      S.deck.push({ id: S.reward.cards[data], up: false }); sfx.card(); afterReward(); break;
    case 'rewardSkip': afterReward(); break;
    case 'shopCard': {
      const item = S.shop.cards[data];
      if (item && !item.sold && S.gold >= item.price) {
        S.gold -= item.price; item.sold = true;
        S.deck.push({ id: item.id, up: false }); sfx.gold();
      } else S.floater(640, 430, 'Not enough gold', '#ff7a6b');
      break; }
    case 'shopRelic': {
      const item = S.shop.relics[data];
      if (item && !item.sold && S.gold >= item.price) {
        S.gold -= item.price; item.sold = true;
        S.relics.push(item.id);
        if (item.id === 'ember_heart') { S.maxHp += 12; S.hp = Math.min(S.maxHp, S.hp + 12); }
        sfx.power();
      } else S.floater(640, 430, 'Not enough gold', '#ff7a6b');
      break; }
    case 'shopRemove':
      if (!S.shop.removed && S.gold >= S.shop.removePrice) S.overlay = 'remove';
      break;
    case 'leave': completeNode(); backToMap(); break;
    case 'restHeal':
      S.hp = Math.min(S.maxHp, S.hp + S.restHeal); sfx.heal(); completeNode(); backToMap(); break;
    case 'restUpgrade': S.overlay = 'upgrade'; break;
    case 'eventChoice': eventFx(S.event.choices[data].fx); break;
    case 'overlayCard': {
      if (S.overlay === 'upgrade') {
        S.deck[data].up = true; S.overlay = null; sfx.power(); completeNode(); backToMap();
      } else if (S.overlay === 'remove') {
        S.deck.splice(data, 1); S.gold -= S.shop.removePrice; S.shop.removed = true;
        S.overlay = null; sfx.burn();
      } else if (S.overlay === 'remove-event') {
        S.deck.splice(data, 1); S.overlay = null; sfx.burn(); completeNode(); backToMap();
      }
      break; }
  }
}
attachInput(canvas, S, toLogical, dispatch);

// --- screenshot poses: ?shot=cover|map|reward|title&seed=N -----------------
function shotPose(name) {
  newRun(S.seed);
  if (name === 'title') { S.screen = 'title'; return; }
  // a mid-run keeper: richer deck, relics, some wear
  S.deck.push({id:'ember_rain',up:false},{id:'coal_heart',up:false},{id:'ashen_waltz',up:true},
              {id:'wax_seal',up:false},{id:'stoke',up:false},{id:'brittle_psalm',up:false});
  S.relics = ['brass_bell','coal_lens','relic_shard','wax_key'];
  S.gold = 143; S.hp = 58; S.maxHp = 80; S.roomsCleared = 9;
  if (name === 'map') {
    S.act = 2;
    const map = S.maps[1];
    // walk a plausible path so the map shows progress + choices
    let cur = map.rows[0][0];
    for (let r = 0; r < 3; r++) { cur.done = true; cur = map.nodes.find(n => n.id === cur.next[0]); }
    S.currentNode = map.nodes.find(n => n.done && n.row === 2)?.id || map.rows[2][0].id;
    const here = map.nodes.find(n => n.id === S.currentNode);
    S.available = here.next.slice();
    S.screen = 'map';
  } else if (name === 'reward') {
    S.act = 2;
    S.reward = { title:'Elite slain!', gold: 47, cards: ['melted_crown','prayer_of_coals','ashen_waltz'],
                 relic: 'censer_chain', boss: false };
    S.relics.push('censer_chain');
    S.screen = 'reward';
  } else { // cover: a busy Floor II combat
    S.act = 2;
    S.currentNode = S.maps[1].rows[2][0].id;
    startCombat(S, 'battle');
    const C = S.combat;
    C.enemies = ['coal_golem','bell_wraith','glass_serpent'].map(id => makeEnemy(S.rng, id, 2, 'battle'));
    C.enemies[0].hp = 41; C.enemies[0].block = 12; C.enemies[0].burn = 3;
    C.enemies[0].intent = { kind:'attack', dmg:16 };
    C.enemies[1].hp = 27; C.enemies[1].weak = 1;
    C.enemies[1].intent = { kind:'debuff', weak:2 };
    C.enemies[2].hp = 33; C.enemies[2].brittle = 2; C.enemies[2].strength = 2;
    C.enemies[2].intent = { kind:'attack', dmg:6, hits:2 };
    C.hand = [{id:'ember_rain',up:false},{id:'ash_guard',up:true},{id:'twin_cinders',up:false},
              {id:'coal_heart',up:false},{id:'soot_veil',up:false}];
    C.energy = 3; C.block = 9; C.strength = 1; C.turn = 3;
    S.screen = 'combat';
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotPose(shot);
window.__game = S; // for play-testing

let last = performance.now(), clock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
  if (S.screen !== 'title' && S.screen !== 'victory' && S.screen !== 'gameover') S.runSeconds += dt;
  for (const p of S.particles) {
    p.y -= p.v * dt; p.x += Math.sin(clock + p.hue * 9) * 0.25;
    if (p.y < -6) { p.y = H + 6; p.x = Math.random() * W; }
  }
  S.floaters = S.floaters.filter(f => (f.t += dt) < 1.15);
  S.shakeAmt *= Math.pow(0.001, dt);
  if (S.combat) {
    for (const e of S.combat.enemies) e.flash = Math.max(0, e.flash - dt * 3);
    if (S.combat.playedAnim && (S.combat.playedAnim.t += dt * 1.5) > 0.85) S.combat.playedAnim = null;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#120b0d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  render(ctx, S, clock);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
