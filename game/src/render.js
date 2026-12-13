// Canvas renderer: every screen of Ember Reliquary, drawn with vector shapes
// (no image assets). Each frame rebuilds S.hits, the clickable regions that
// input.js hit-tests. Logical size is fixed at 1280x720 and letterboxed.
import { CARD_BY_ID, RELIC_BY_ID, STATUS_INFO, cardCost } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_INFO } from './map.js';
import { isMuted } from './audio.js';

export const W = 1280, H = 720;
const ACT_NAMES = ['Floor I — The Ashen Nave', 'Floor II — The Coal Vaults', 'Floor III — The Reliquary Heart'];
const ACT_BG = [
  { top:'#2b1418', mid:'#1d0f14', floor:'#170c10', arch:'#3a1d22', glow:'#ff8c42' },
  { top:'#1e1430', mid:'#150f24', floor:'#100a1a', arch:'#2c1e44', glow:'#b388ff' },
  { top:'#0e2226', mid:'#0a181c', floor:'#071214', arch:'#17353b', glow:'#ffd166' },
];
const RARITY = { common:'#b8a88f', uncommon:'#6fc7a8', rare:'#ffd166' };
const TYPE_COLOR = { attack:'#c94f36', skill:'#3e7cb1', power:'#8e5ea2' };

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color = '#f3e9d2', align = 'center', font = 'Georgia, serif', bold = false) {
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, lh, size, color) {
  c.font = `${size}px Verdana, sans-serif`; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + ' ' + w).width > maxW && line) { c.fillText(line, x, yy); yy += lh; line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) c.fillText(line, x, yy);
  return yy;
}
export function glyph(c, kind, x, y, s, color) {
  c.save(); c.translate(x, y); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = Math.max(2, s * 0.14); c.lineCap = 'round';
  const u = s / 2;
  if (kind === 'sword') { c.beginPath(); c.moveTo(-u*0.7,u*0.7); c.lineTo(u*0.8,-u*0.8); c.stroke();
    c.beginPath(); c.moveTo(-u*0.2,u*0.9); c.lineTo(u*0.1,u*0.6); c.moveTo(-u*0.9,u*0.2); c.lineTo(-u*0.6,-u*0.1); c.stroke(); }
  else if (kind === 'shield') { c.beginPath(); c.moveTo(0,-u); c.lineTo(u*0.8,-u*0.6); c.lineTo(u*0.8,u*0.2);
    c.quadraticCurveTo(u*0.8,u*0.8,0,u); c.quadraticCurveTo(-u*0.8,u*0.8,-u*0.8,u*0.2); c.lineTo(-u*0.8,-u*0.6); c.closePath(); c.stroke(); }
  else if (kind === 'flame') { c.beginPath(); c.moveTo(0,-u); c.quadraticCurveTo(u*0.9,-u*0.1,u*0.55,u*0.55);
    c.quadraticCurveTo(u*0.3,u,0,u); c.quadraticCurveTo(-u*0.7,u,-u*0.55,u*0.3); c.quadraticCurveTo(-u*0.45,-u*0.3,0,-u); c.fill(); }
  else if (kind === 'star') { c.beginPath(); for (let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?u*0.45:u;
    c[i?'lineTo':'moveTo'](Math.cos(a)*r, Math.sin(a)*r);} c.closePath(); c.fill(); }
  else if (kind === 'skull') { c.beginPath(); c.arc(0,-u*0.15,u*0.75,Math.PI,0); c.lineTo(u*0.5,u*0.6); c.lineTo(-u*0.5,u*0.6); c.closePath(); c.stroke();
    c.beginPath(); c.arc(-u*0.3,-u*0.1,u*0.16,0,7); c.arc(u*0.3,-u*0.1,u*0.16,0,7); c.fill(); }
  else if (kind === 'coin') { c.beginPath(); c.arc(0,0,u*0.85,0,7); c.stroke(); text(c,'G',0,1,s*0.8,color,'center','Georgia,serif',true); }
  else if (kind === 'door') { rr(c,-u*0.6,-u,u*1.2,u*2,4); c.stroke(); c.beginPath(); c.arc(u*0.35,0,3,0,7); c.fill(); }
  else if (kind === 'crown') { c.beginPath(); c.moveTo(-u,u*0.6); c.lineTo(-u,-u*0.4); c.lineTo(-u*0.35,u*0.1);
    c.lineTo(0,-u*0.8); c.lineTo(u*0.35,u*0.1); c.lineTo(u,-u*0.4); c.lineTo(u,u*0.6); c.closePath(); c.fill(); }
  else if (kind === 'heart') { c.beginPath(); c.moveTo(0,u*0.85); c.bezierCurveTo(-u*1.2,u*0.1,-u*0.7,-u,0,-u*0.35);
    c.bezierCurveTo(u*0.7,-u,u*1.2,u*0.1,0,u*0.85); c.fill(); }
  else if (kind === 'bell') { c.beginPath(); c.arc(0,-u*0.1,u*0.7,Math.PI,0); c.lineTo(u*0.85,u*0.6); c.lineTo(-u*0.85,u*0.6); c.closePath(); c.fill();
    c.beginPath(); c.arc(0,u*0.85,u*0.18,0,7); c.fill(); }
  else if (kind === 'key') { c.beginPath(); c.arc(-u*0.4,-u*0.4,u*0.45,0,7); c.stroke();
    c.beginPath(); c.moveTo(-u*0.1,-u*0.1); c.lineTo(u*0.8,u*0.8); c.moveTo(u*0.45,u*0.45); c.lineTo(u*0.85,u*0.3); c.stroke(); }
  else if (kind === 'eye') { c.beginPath(); c.moveTo(-u,0); c.quadraticCurveTo(0,-u,u,0); c.quadraticCurveTo(0,u,-u,0); c.stroke();
    c.beginPath(); c.arc(0,0,u*0.32,0,7); c.fill(); }
  else if (kind === 'feather') { c.beginPath(); c.moveTo(-u*0.6,u); c.quadraticCurveTo(-u*0.7,-u*0.6,u*0.7,-u);
    c.quadraticCurveTo(u*0.6,u*0.4,-u*0.6,u); c.fill(); }
  else if (kind === 'boot' || kind === 'purse' || kind === 'cloak' || kind === 'wick' || kind === 'chain' || kind === 'shard') {
    c.beginPath(); c.moveTo(0,-u); c.lineTo(u*0.7,u*0.7); c.lineTo(-u*0.7,u*0.7); c.closePath(); c.stroke();
    c.beginPath(); c.arc(0,u*0.15,u*0.2,0,7); c.fill(); }
  else { c.beginPath(); c.arc(0,0,u*0.6,0,7); c.fill(); }
  c.restore();
}

function background(c, S, act) {
  const bg = ACT_BG[act - 1];
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, bg.top); g.addColorStop(0.65, bg.mid); g.addColorStop(1, bg.floor);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // arches + columns
  c.fillStyle = bg.arch;
  for (let i = 0; i < 5; i++) {
    const x = 70 + i * 285;
    c.fillRect(x, 90, 34, 420);
    c.beginPath(); c.arc(x + 142, 150, 128, Math.PI, 0); c.lineWidth = 26; c.strokeStyle = bg.arch; c.stroke();
  }
  // glowing shrine window
  const rg = c.createRadialGradient(640, 210, 10, 640, 210, 330);
  rg.addColorStop(0, bg.glow + '55'); rg.addColorStop(1, 'transparent');
  c.fillStyle = rg; c.fillRect(280, 0, 720, 560);
  c.strokeStyle = bg.glow + '88'; c.lineWidth = 3;
  c.beginPath(); c.arc(640, 215, 86, 0, 7); c.stroke();
  c.beginPath(); c.arc(640, 215, 62, 0, 7); c.stroke();
  glyph(c, 'flame', 640, 215, 74, bg.glow);
  // floor
  c.fillStyle = bg.floor; c.fillRect(0, 505, W, H - 505);
  c.strokeStyle = 'rgba(255,220,170,0.07)'; c.lineWidth = 2;
  for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 170 - 60, 720); c.lineTo(640 + (i - 4) * 95, 505); c.stroke(); }
  c.beginPath(); c.moveTo(0, 560); c.lineTo(W, 560); c.moveTo(0, 640); c.lineTo(W, 640); c.stroke();
  // drifting embers
  for (const p of S.particles) {
    c.fillStyle = `rgba(255,${150 + (p.hue * 60) | 0},70,${p.a})`;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
}

function button(c, S, x, y, w, h, label, action, data, opts = {}) {
  const hov = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  c.fillStyle = opts.disabled ? '#3a3236' : hov ? '#7a3b26' : '#55291c';
  rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = opts.disabled ? '#5a4a42' : '#e8a04c'; c.lineWidth = 2; c.stroke();
  text(c, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#8a7a6a' : '#ffe9c4', 'center', 'Georgia, serif', true);
  if (!opts.disabled) S.hits.push({ x, y, w, h, action, data });
  return hov;
}

export function drawCard(c, x, y, w, h, card, opts = {}) {
  const def = CARD_BY_ID[card.id];
  const u = w / 150;
  c.save();
  if (opts.alpha !== undefined) c.globalAlpha = opts.alpha;
  c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = opts.hover ? 22 : 10; c.shadowOffsetY = 5;
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#3d2b33'); g.addColorStop(0.45, '#2c1e28'); g.addColorStop(1, '#211720');
  c.fillStyle = g; rr(c, x, y, w, h, 12 * u); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = opts.selected ? '#ffe27a' : RARITY[def.rarity];
  c.lineWidth = opts.selected ? 4 : 2.5; rr(c, x, y, w, h, 12 * u); c.stroke();
  // art window
  const ag = c.createRadialGradient(x + w/2, y + h*0.36, 4, x + w/2, y + h*0.36, w*0.55);
  ag.addColorStop(0, TYPE_COLOR[def.type] + 'cc'); ag.addColorStop(1, '#191019');
  c.fillStyle = ag; rr(c, x + 9*u, y + 34*u, w - 18*u, h*0.34, 8*u); c.fill();
  glyph(c, def.type === 'attack' ? 'sword' : def.type === 'skill' ? 'shield' : 'star',
        x + w/2, y + 34*u + h*0.17, 52*u, '#ffe9c4');
  // name banner
  c.fillStyle = TYPE_COLOR[def.type]; rr(c, x + 6*u, y + 5*u, w - 12*u, 25*u, 7*u); c.fill();
  text(c, def.name + (card.up ? '+' : ''), x + w/2, y + 18*u, Math.min(15*u, 15), '#fff4e0', 'center', 'Georgia, serif', true);
  // cost orb
  c.fillStyle = '#e8762c'; c.beginPath(); c.arc(x + 17*u, y + 17*u, 15*u, 0, 7); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 2; c.stroke();
  text(c, String(cardCost(card)), x + 17*u, y + 18*u, 19*u, '#fff8ea', 'center', 'Georgia, serif', true);
  // type + rarity
  text(c, `${def.type.toUpperCase()} · ${def.rarity}`, x + w/2, y + 42*u + h*0.34, 11.5*u, RARITY[def.rarity], 'center', 'Verdana, sans-serif', true);
  wrap(c, card.up && def.upText ? def.upText : def.text, x + w/2, y + 62*u + h*0.34, w - 20*u, 17*u, 13.5*u, '#f0e2c8');
  if (opts.dim) { c.fillStyle = 'rgba(10,6,10,0.55)'; rr(c, x, y, w, h, 12*u); c.fill(); }
  if (opts.price !== undefined) {
    c.fillStyle = 'rgba(20,12,8,0.88)'; rr(c, x + w/2 - 42*u, y + h - 4*u, 84*u, 28*u, 8*u); c.fill();
    glyph(c, 'coin', x + w/2 - 24*u, y + h + 10*u, 17*u, '#ffd166');
    text(c, String(opts.price), x + w/2 + 12*u, y + h + 11*u, 17*u, opts.afford ? '#ffd166' : '#ff7a6b', 'center', 'Georgia, serif', true);
  }
  c.restore();
}

function statusChips(c, x, y, ent, alignRight = false) {
  const chips = [];
  if (ent.block > 0) chips.push(['shield', ent.block, '#9fc5e8', 'block']);
  if (ent.strength > 0) chips.push(['sword', '+' + ent.strength, '#ffd166', 'strength']);
  if (ent.burn > 0) chips.push(['flame', ent.burn, '#ff9f43', 'burn']);
  if (ent.brittle > 0) chips.push(['shard', ent.brittle, '#c9a7eb', 'brittle']);
  if (ent.weak > 0) chips.push(['eye', ent.weak, '#8fd0c5', 'weak']);
  let cx = alignRight ? x - chips.length * 52 : x;
  for (const [icon, val, col, key] of chips) {
    c.fillStyle = 'rgba(18,10,14,0.82)'; rr(c, cx, y, 48, 24, 7); c.fill();
    c.strokeStyle = col; c.lineWidth = 1.5; c.stroke();
    glyph(c, icon, cx + 13, y + 12, 15, col);
    text(c, String(val), cx + 33, y + 13, 14, col, 'center', 'Verdana, sans-serif', true);
    cx += 52;
  }
  return chips.map(ch => ch[3]);
}

function figure(c, shape, x, groundY, s, color, flash, t) {
  // s = overall height in px. Silhouettes per enemy shape + the keeper.
  const bob = Math.sin(t * 2 + x * 0.01) * 3;
  const y = groundY + bob;
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,0.4)';
  c.beginPath(); c.ellipse(0, 4, s * 0.34, s * 0.07, 0, 0, 7); c.fill();
  const body = flash > 0.4 ? '#ffffff' : color;
  const dark = flash > 0.4 ? '#ffd9d9' : '#241722';
  c.fillStyle = body; c.strokeStyle = body; c.lineCap = 'round';
  const robe = (wTop, wBot, hgt) => { c.beginPath(); c.moveTo(-wTop, -hgt); c.lineTo(wTop, -hgt);
    c.lineTo(wBot, 0); c.quadraticCurveTo(0, s*0.05, -wBot, 0); c.closePath(); c.fill(); };
  const head = (hy, r) => { c.beginPath(); c.arc(0, hy, r, 0, 7); c.fill(); };
  const eyes = (hy, gap, r = s*0.022) => { c.fillStyle = '#ffe27a';
    c.beginPath(); c.arc(-gap, hy, r, 0, 7); c.arc(gap, hy, r, 0, 7); c.fill(); c.fillStyle = body; };
  switch (shape) {
    case 'keeper': {
      robe(s*0.16, s*0.30, s*0.72); head(-s*0.82, s*0.15);
      c.fillStyle = dark; c.beginPath(); c.arc(0, -s*0.82, s*0.115, 0, 7); c.fill(); eyes(-s*0.82, s*0.05);
      c.strokeStyle = body; c.lineWidth = s*0.07;
      c.beginPath(); c.moveTo(s*0.14, -s*0.6); c.lineTo(s*0.34, -s*0.42); c.stroke();
      const lg = c.createRadialGradient(s*0.38, -s*0.34, 2, s*0.38, -s*0.34, s*0.3);
      lg.addColorStop(0, 'rgba(255,190,90,0.85)'); lg.addColorStop(1, 'transparent');
      c.fillStyle = lg; c.beginPath(); c.arc(s*0.38, -s*0.34, s*0.3, 0, 7); c.fill();
      c.strokeStyle = '#e8a04c'; c.lineWidth = 3; rr(c, s*0.31, -s*0.44, s*0.14, s*0.2, 4); c.stroke();
      glyph(c, 'flame', s*0.38, -s*0.34, s*0.11, '#ffb347');
      c.fillStyle = '#8a5a2b'; rr(c, -s*0.34, -s*0.5, s*0.16, s*0.22, 4); c.fill();
      break; }
    case 'imp': {
      robe(s*0.14, s*0.24, s*0.5); head(-s*0.62, s*0.17); eyes(-s*0.62, s*0.07);
      c.beginPath(); c.moveTo(-s*0.13, -s*0.72); c.lineTo(-s*0.26, -s*0.95); c.lineTo(-s*0.03, -s*0.78); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(s*0.13, -s*0.72); c.lineTo(s*0.26, -s*0.95); c.lineTo(s*0.03, -s*0.78); c.closePath(); c.fill();
      c.lineWidth = s*0.05; c.beginPath(); c.moveTo(s*0.2, -s*0.1); c.quadraticCurveTo(s*0.5, -s*0.2, s*0.42, -s*0.45); c.stroke();
      glyph(c, 'flame', s*0.42, -s*0.52, s*0.16, '#ffb347');
      break; }
    case 'hound': {
      c.beginPath(); c.ellipse(0, -s*0.34, s*0.42, s*0.2, 0, 0, 7); c.fill();
      head(s*0, 0); c.beginPath(); c.ellipse(s*0.44, -s*0.5, s*0.17, s*0.13, 0.3, 0, 7); c.fill();
      c.beginPath(); c.moveTo(s*0.34, -s*0.6); c.lineTo(s*0.3, -s*0.8); c.lineTo(s*0.46, -s*0.62); c.closePath(); c.fill();
      c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(s*0.48, -s*0.53, s*0.025, 0, 7); c.fill(); c.fillStyle = body;
      c.lineWidth = s*0.07; for (const lx of [-0.3, -0.14, 0.2, 0.34]) { c.beginPath(); c.moveTo(s*lx, -s*0.22); c.lineTo(s*lx, 0); c.stroke(); }
      c.lineWidth = s*0.05; c.beginPath(); c.moveTo(-s*0.42, -s*0.42); c.quadraticCurveTo(-s*0.62, -s*0.6, -s*0.55, -s*0.78); c.stroke();
      glyph(c, 'flame', -s*0.55, -s*0.84, s*0.14, '#ffb347');
      break; }
    case 'bat': {
      const flap = Math.sin(t * 7 + x) * s * 0.12;
      c.beginPath(); c.moveTo(0, -s*0.55); c.quadraticCurveTo(-s*0.55, -s*0.85 - flap, -s*0.62, -s*0.35);
      c.quadraticCurveTo(-s*0.35, -s*0.5, 0, -s*0.4); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, -s*0.55); c.quadraticCurveTo(s*0.55, -s*0.85 - flap, s*0.62, -s*0.35);
      c.quadraticCurveTo(s*0.35, -s*0.5, 0, -s*0.4); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(0, -s*0.52, s*0.16, s*0.22, 0, 0, 7); c.fill(); eyes(-s*0.6, s*0.06);
      c.beginPath(); c.moveTo(-s*0.1, -s*0.7); c.lineTo(-s*0.14, -s*0.88); c.lineTo(-s*0.02, -s*0.73); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(s*0.1, -s*0.7); c.lineTo(s*0.14, -s*0.88); c.lineTo(s*0.02, -s*0.73); c.closePath(); c.fill();
      break; }
    case 'golem': case 'sentinel': {
      rr(c, -s*0.3, -s*0.78, s*0.6, s*0.55, s*0.08); c.fill();
      rr(c, -s*0.16, -s*0.98, s*0.32, s*0.24, s*0.05); c.fill(); eyes(-s*0.86, s*0.07, s*0.03);
      c.lineWidth = s*0.13;
      c.beginPath(); c.moveTo(-s*0.34, -s*0.7); c.lineTo(-s*0.44, -s*0.25); c.stroke();
      c.beginPath(); c.moveTo(s*0.34, -s*0.7); c.lineTo(s*0.44, -s*0.25); c.stroke();
      c.lineWidth = s*0.14;
      c.beginPath(); c.moveTo(-s*0.16, -s*0.24); c.lineTo(-s*0.16, 0); c.stroke();
      c.beginPath(); c.moveTo(s*0.16, -s*0.24); c.lineTo(s*0.16, 0); c.stroke();
      glyph(c, 'flame', 0, -s*0.52, s*0.24, '#ffb347');
      if (shape === 'sentinel') { c.strokeStyle = '#c9d4e4'; c.lineWidth = s*0.045;
        c.beginPath(); c.moveTo(s*0.46, -s*1.05); c.lineTo(s*0.46, 0); c.stroke();
        glyph(c, 'shield', -s*0.46, -s*0.45, s*0.42, '#c9d4e4'); }
      break; }
    case 'serpent': {
      c.lineWidth = s*0.17;
      c.beginPath(); c.moveTo(-s*0.4, -s*0.08); c.quadraticCurveTo(s*0.35, -s*0.05, s*0.1, -s*0.32);
      c.quadraticCurveTo(-s*0.15, -s*0.55, s*0.22, -s*0.72); c.stroke();
      c.beginPath(); c.ellipse(s*0.3, -s*0.76, s*0.16, s*0.11, -0.3, 0, 7); c.fill();
      c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(s*0.34, -s*0.8, s*0.025, 0, 7); c.fill(); c.fillStyle = body;
      c.strokeStyle = '#ff6b6b'; c.lineWidth = s*0.03;
      c.beginPath(); c.moveTo(s*0.45, -s*0.74); c.lineTo(s*0.58, -s*0.7); c.stroke();
      break; }
    case 'wraith': {
      robe(s*0.2, s*0.34, s*0.8);
      glyph(c, 'bell', 0, -s*0.88, s*0.4, '#d9b36c'); eyes(-s*0.88, s*0.07);
      c.lineWidth = s*0.06;
      c.beginPath(); c.moveTo(-s*0.18, -s*0.62); c.quadraticCurveTo(-s*0.42, -s*0.5, -s*0.4, -s*0.3); c.stroke();
      c.beginPath(); c.moveTo(s*0.18, -s*0.62); c.quadraticCurveTo(s*0.42, -s*0.5, s*0.4, -s*0.3); c.stroke();
      break; }
    case 'witch': case 'abbot': case 'mother': case 'warden': case 'knight': case 'acolyte':
    case 'revenant': case 'husk': default: {
      const wide = shape === 'mother' || shape === 'warden' ? 0.42 : 0.3;
      robe(s*0.17, s*wide, s*0.74); head(-s*0.86, s*0.14);
      c.fillStyle = dark; c.beginPath(); c.arc(0, -s*0.86, s*0.105, 0, 7); c.fill(); eyes(-s*0.86, s*0.045);
      c.fillStyle = body;
      if (shape === 'witch') { c.beginPath(); c.moveTo(-s*0.3, -s*0.94); c.lineTo(s*0.3, -s*0.94); c.lineTo(s*0.05, -s*1.3); c.closePath(); c.fill(); }
      if (shape === 'abbot') { c.beginPath(); c.moveTo(-s*0.15, -s*0.95); c.lineTo(0, -s*1.28); c.lineTo(s*0.15, -s*0.95); c.closePath(); c.fill();
        glyph(c, 'flame', 0, -s*1.05, s*0.16, '#ffb347'); }
      if (shape === 'mother') glyph(c, 'crown', 0, -s*1.02, s*0.34, '#ffb347');
      if (shape === 'knight' || shape === 'warden') {
        c.beginPath(); c.arc(0, -s*0.88, s*0.16, Math.PI, 0); c.fill();
        c.beginPath(); c.moveTo(0, -s*1.04); c.quadraticCurveTo(s*0.3, -s*1.12, s*0.34, -s*0.92);
        c.quadraticCurveTo(s*0.16, -s*0.98, 0, -s*0.96); c.closePath(); c.fillStyle = '#c94f36'; c.fill(); c.fillStyle = body;
        glyph(c, 'sword', s*0.38, -s*0.45, s*0.32, '#c9d4e4');
        glyph(c, 'shield', -s*0.34, -s*0.42, s*0.3, '#a8b8cc');
      }
      if (shape === 'warden') { c.strokeStyle = '#ffd166'; c.lineWidth = 3; rr(c, -s*0.14, -s*0.66, s*0.28, s*0.34, 6); c.stroke();
        glyph(c, 'flame', 0, -s*0.49, s*0.2, '#ffb347'); }
      if (shape === 'acolyte' || shape === 'husk' || shape === 'witch' || shape === 'abbot') {
        c.strokeStyle = '#8a5a2b'; c.lineWidth = s*0.04;
        c.beginPath(); c.moveTo(s*0.34, -s*0.95); c.lineTo(s*0.34, 0); c.stroke();
        glyph(c, 'flame', s*0.34, -s*1.02, s*0.18, '#ffb347');
      }
      if (shape === 'revenant') glyph(c, 'sword', s*0.36, -s*0.4, s*0.34, '#d8c9a8');
      break; }
  }
  c.restore();
}

function hud(c, S) {
  c.fillStyle = 'rgba(16,9,13,0.88)'; c.fillRect(0, 0, W, 54);
  c.strokeStyle = 'rgba(232,160,76,0.35)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(0, 54); c.lineTo(W, 54); c.stroke();
  glyph(c, 'heart', 34, 27, 26, '#ff6b6b');
  text(c, `${S.hp} / ${S.maxHp}`, 58, 28, 19, '#ffd9d9', 'left', 'Georgia, serif', true);
  c.fillStyle = '#3a2028'; rr(c, 150, 19, 170, 16, 8); c.fill();
  c.fillStyle = S.hp / S.maxHp > 0.3 ? '#c94f36' : '#ff3b30';
  rr(c, 150, 19, Math.max(0, 170 * S.hp / S.maxHp), 16, 8); c.fill();
  glyph(c, 'coin', 356, 27, 24, '#ffd166');
  text(c, String(S.gold), 378, 28, 19, '#ffd166', 'left', 'Georgia, serif', true);
  // deck count (clickable)
  const dhov = S.mouse.x >= 452 && S.mouse.x <= 560 && S.mouse.y <= 54;
  c.fillStyle = dhov ? 'rgba(232,160,76,0.18)' : 'transparent'; rr(c, 452, 6, 112, 42, 8); c.fill();
  rr(c, 464, 13, 20, 28, 3); c.strokeStyle = '#e8a04c'; c.lineWidth = 2; c.stroke();
  text(c, `Deck ${S.deck.length}`, 492, 28, 17, '#f3e9d2', 'left', 'Georgia, serif', true);
  S.hits.push({ x:452, y:0, w:112, h:54, action:'deck' });
  text(c, ACT_NAMES[S.act - 1], 705, 28, 17, '#e8c87a', 'center', 'Georgia, serif', true);
  // relics
  let rx = 846;
  for (const id of S.relics) {
    const r = RELIC_BY_ID[id];
    c.fillStyle = 'rgba(60,38,24,0.9)'; c.beginPath(); c.arc(rx + 15, 27, 16, 0, 7); c.fill();
    c.strokeStyle = '#e8a04c'; c.lineWidth = 1.5; c.stroke();
    glyph(c, r.icon, rx + 15, 27, 19, '#ffd166');
    S.hits.push({ x:rx - 2, y:8, w:34, h:38, action:'none', tooltip:`${r.name} — ${r.text}` });
    rx += 38;
  }
  button(c, S, 1152, 9, 52, 36, isMuted() ? '♪✕' : '♪', 'mute', null, { size: 17 });
  button(c, S, 1212, 9, 52, 36, '?', 'help', null, { size: 17 });
}

function tooltip(c, S, title, body) {
  const w = 320, lines = Math.ceil(body.length / 42) + 1;
  const h = 34 + lines * 19;
  let x = Math.min(S.mouse.x + 18, W - w - 10), y = Math.min(S.mouse.y + 18, H - h - 10);
  c.fillStyle = 'rgba(22,13,18,0.96)'; rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = '#e8a04c'; c.lineWidth = 1.5; c.stroke();
  text(c, title, x + 14, y + 20, 16, '#ffd166', 'left', 'Georgia, serif', true);
  c.font = '14px Verdana, sans-serif'; c.fillStyle = '#f0e2c8'; c.textAlign = 'left';
  const words = body.split(' '); let line = '', yy = y + 46;
  for (const wd of words) {
    if (c.measureText(line + ' ' + wd).width > w - 28 && line) { c.fillText(line, x + 14, yy); yy += 19; line = wd; }
    else line = line ? line + ' ' + wd : wd;
  }
  if (line) c.fillText(line, x + 14, yy);
}

const ENEMY_SLOTS = { 1:[880], 2:[745, 1035], 3:[655, 880, 1105] };
function drawCombat(c, S, t) {
  const C = S.combat;
  background(c, S, S.act);
  hud(c, S);
  text(c, C.kind === 'boss' ? '⚔ FLOOR BOSS' : C.kind === 'elite' ? '⚔ ELITE FIGHT' : `Turn ${C.turn}`,
       640, 84, 20, C.kind === 'battle' ? '#cbb894' : '#ff9f43', 'center', 'Georgia, serif', true);
  // player
  figure(c, 'keeper', 300, 468, 215, '#4a6b8a', 0, t);
  text(c, 'The Keeper', 300, 494, 17, '#cfe3f5', 'center', 'Georgia, serif', true);
  statusChips(c, 205, 508, C);
  if (C.powers.block || C.powers.burn || C.powers.draw) {
    const pw = [C.powers.block && `Oath ${C.powers.block}`, C.powers.burn && `Prayer ${C.powers.burn}`, C.powers.draw && `Bell +draw`].filter(Boolean).join(' · ');
    text(c, 'Powers: ' + pw, 300, 548, 14, '#c9a7eb', 'center', 'Verdana, sans-serif');
  }
  // enemies
  const alive = C.enemies.filter(e => !e.dead);
  const slots = ENEMY_SLOTS[Math.min(3, Math.max(1, C.enemies.length))] || ENEMY_SLOTS[3];
  C.enemies.forEach((e, i) => {
    e.x = slots[i] ?? 880; e.y = 468;
    if (e.dead) return;
    const size = e.boss ? 300 : 195;
    const targeted = S.selected !== null && CARD_BY_ID[C.hand[S.selected]?.id]?.target === 'enemy';
    if (targeted) {
      c.strokeStyle = `rgba(255,226,122,${0.6 + 0.4 * Math.sin(t * 6)})`; c.lineWidth = 3;
      c.beginPath(); c.ellipse(e.x, 463, 95, 22, 0, 0, 7); c.stroke();
    }
    figure(c, e.shape, e.x, 468, size, e.color, e.flash, t + i);
    // intent bubble
    const label = intentLabel(e.intent, e.strength);
    const icon = !e.intent ? 'eye' : e.intent.kind === 'attack' || e.intent.kind === 'strikeDebuff' ? 'sword'
      : e.intent.kind === 'block' ? 'shield' : e.intent.kind === 'buff' ? 'star'
      : e.intent.kind === 'summon' ? 'skull' : 'flame';
    const iw = Math.max(96, label.length * 10 + 44);
    const iy = 468 - size - 58;
    c.fillStyle = 'rgba(22,13,18,0.92)'; rr(c, e.x - iw/2, iy, iw, 38, 12); c.fill();
    c.strokeStyle = icon === 'sword' ? '#ff6b6b' : '#e8a04c'; c.lineWidth = 2; c.stroke();
    glyph(c, icon, e.x - iw/2 + 22, iy + 19, 24, icon === 'sword' ? '#ff6b6b' : '#ffd166');
    text(c, label, e.x + 14, iy + 20, 17, '#ffe9c4', 'center', 'Verdana, sans-serif', true);
    text(c, e.name, e.x, 494, 17, '#f3e9d2', 'center', 'Georgia, serif', true);
    // hp bar
    c.fillStyle = '#3a2028'; rr(c, e.x - 75, 508, 150, 15, 7); c.fill();
    c.fillStyle = '#c94f36'; rr(c, e.x - 75, 508, Math.max(0, 150 * e.hp / e.maxHp), 15, 7); c.fill();
    text(c, `${e.hp} / ${e.maxHp}`, e.x, 516, 12.5, '#fff', 'center', 'Verdana, sans-serif', true);
    statusChips(c, e.x - 78, 528, e);
    S.hits.push({ x:e.x - 95, y:iy, w:190, h:468 - iy + 60, action:'enemy', data:i,
      tooltip:`${e.name} — intends: ${label}. ${[e.burn && STATUS_INFO.burn, e.brittle && STATUS_INFO.brittle, e.weak && STATUS_INFO.weak, e.strength && STATUS_INFO.strength].filter(Boolean).join(' ')}` });
  });
  // played-card animation
  if (C.playedAnim) {
    const a = C.playedAnim;
    drawCard(c, a.x - 75, a.y - 105 - a.t * 60, 150, 210, a.card, { alpha: Math.max(0, 1 - a.t * 1.4) });
  }
  // energy orb
  const eg = c.createRadialGradient(105, 612, 6, 105, 612, 52);
  eg.addColorStop(0, '#ffb347'); eg.addColorStop(0.7, '#e8762c'); eg.addColorStop(1, '#9c4416');
  c.fillStyle = eg; c.beginPath(); c.arc(105, 612, 50, 0, 7); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 3; c.stroke();
  glyph(c, 'flame', 105, 592, 30, '#fff3d6');
  text(c, `${C.energy} / ${C.maxEnergy}`, 105, 632, 24, '#fff8ea', 'center', 'Georgia, serif', true);
  text(c, 'ENERGY', 105, 676, 12, '#e8c87a', 'center', 'Verdana, sans-serif', true);
  // piles
  text(c, `Draw ${C.drawPile.length}`, 205, 668, 15, '#cbb894', 'center', 'Verdana, sans-serif', true);
  text(c, `Discard ${C.discard.length}`, 1085, 668, 15, '#cbb894', 'center', 'Verdana, sans-serif', true);
  if (C.exhaust.length) text(c, `Exhaust ${C.exhaust.length}`, 1085, 692, 13, '#9a8a7a', 'center', 'Verdana, sans-serif');
  button(c, S, 1118, 548, 140, 54, C.busy ? 'Enemy turn…' : 'End Turn ⏎', 'endTurn', null, { disabled: C.busy || C.over });
  if (S.selected !== null && C.hand[S.selected]) {
    const def = CARD_BY_ID[C.hand[S.selected].id];
    text(c, def.target === 'enemy' ? 'Choose a target (Esc to cancel)' : 'Click the card again to play it',
         640, 452, 18, '#ffe27a', 'center', 'Georgia, serif', true);
  }
  // hand
  const n = C.hand.length, cw = 150, chh = 210;
  const spacing = n > 1 ? Math.min(130, 800 / (n - 1)) : 0;
  const startX = 640 - (spacing * (n - 1)) / 2 - cw / 2;
  C.hand.forEach((card, i) => {
    const hov = S.hoverCard === i;
    const sel = S.selected === i;
    const x = startX + i * spacing, y = 720 - chh + 42 - (hov || sel ? 44 : 0) - (sel ? 14 : 0);
    drawCard(c, x, y, cw, chh, card, { hover: hov, selected: sel, dim: cardCost(card) > C.energy });
    text(c, String(i + 1), x + cw - 16, y + 18, 13, 'rgba(255,233,196,0.75)', 'center', 'Verdana, sans-serif', true);
    S.hits.push({ x, y, w:cw, h:chh, action:'card', data:i, cardIndex:i });
  });
}

function drawMap(c, S, t) {
  background(c, S, S.act);
  hud(c, S);
  text(c, 'Choose your path through the reliquary', 640, 88, 27, '#ffe9c4', 'center', 'Georgia, serif', true);
  text(c, 'Every floor ends at its boss. Death ends the run — your deck is all you keep building.', 640, 118, 15, '#cbb894', 'center', 'Verdana, sans-serif');
  const avail = new Set(S.available);
  S.maps.forEach((map, mi) => {
    const px = 46 + mi * 408, pw = 380;
    const isCur = mi + 1 === S.act;
    c.fillStyle = isCur ? 'rgba(43,26,30,0.92)' : 'rgba(24,16,22,0.78)';
    rr(c, px, 140, pw, 478, 14); c.fill();
    c.strokeStyle = isCur ? '#e8a04c' : 'rgba(232,160,76,0.3)'; c.lineWidth = isCur ? 2.5 : 1.5; c.stroke();
    text(c, ACT_NAMES[mi], px + pw/2, 166, 17, isCur ? '#ffd166' : '#9a8a7a', 'center', 'Georgia, serif', true);
    const pos = (node) => ({
      x: px + 44 + (pw - 88) * (node.cols === 1 ? 0.5 : node.col / (node.cols - 1)),
      y: 566 - node.row * 62,
    });
    c.lineWidth = 2;
    for (const node of map.nodes) {
      const a = pos(node);
      for (const nid of node.next) {
        const b = pos(map.nodes.find(n => n.id === nid));
        const hot = isCur && node.id === S.currentNode && avail.has(nid);
        c.strokeStyle = hot ? 'rgba(255,209,102,0.95)' : 'rgba(203,184,148,0.28)';
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
    }
    for (const node of map.nodes) {
      const p = pos(node);
      const isAvail = isCur && avail.has(node.id);
      const isHere = isCur && node.id === S.currentNode;
      const r = node.type === 'boss' ? 27 : 21;
      if (isAvail) {
        c.fillStyle = `rgba(255,209,102,${0.25 + 0.18 * Math.sin(t * 5)})`;
        c.beginPath(); c.arc(p.x, p.y, r + 9, 0, 7); c.fill();
      }
      c.fillStyle = node.done ? '#4a3b33' : node.type === 'boss' ? '#7a2e22' : node.type === 'elite' ? '#5e2a3a' : '#33232c';
      c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill();
      c.strokeStyle = isHere ? '#7be495' : isAvail ? '#ffd166' : 'rgba(232,160,76,0.55)';
      c.lineWidth = isHere || isAvail ? 3 : 1.5; c.stroke();
      glyph(c, NODE_INFO[node.type].glyph, p.x, p.y, r * 1.05,
            node.done ? '#8a7a6a' : node.type === 'boss' ? '#ffd166' : '#f3e9d2');
      if (node.done) text(c, '✓', p.x + r - 2, p.y - r + 4, 16, '#7be495', 'center', 'Verdana, sans-serif', true);
      if (isHere) text(c, 'YOU', p.x, p.y + r + 13, 11, '#7be495', 'center', 'Verdana, sans-serif', true);
      if (isAvail) S.hits.push({ x:p.x - r - 6, y:p.y - r - 6, w:(r+6)*2, h:(r+6)*2, action:'node', data:node.id,
        tooltip:`${NODE_INFO[node.type].label} — ${{battle:'Fight ash-wardens for gold and a card.',elite:'A harder fight. Win a relic.',rest:'Heal, or upgrade a card.',shop:'Buy cards and relics, or remove a card.',event:'Something strange waits behind this door.',boss:'Defeat the floor boss to descend.'}[node.type]}` });
    }
  });
  // legend
  let lx = 250;
  for (const [type, info] of Object.entries(NODE_INFO)) {
    glyph(c, info.glyph, lx, 656, 22, '#e8c87a');
    text(c, info.label, lx + 18, 657, 14, '#f3e9d2', 'left', 'Verdana, sans-serif');
    lx += info.label.length * 8.4 + 64;
  }
  text(c, `Seed ${S.seed} · Rooms cleared ${S.roomsCleared}`, 640, 692, 13, '#9a8a7a', 'center', 'Verdana, sans-serif');
}

function panel(c, x, y, w, h) {
  c.fillStyle = 'rgba(30,19,26,0.95)'; rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = '#e8a04c'; c.lineWidth = 2; c.stroke();
}

function drawReward(c, S) {
  background(c, S, S.act); hud(c, S);
  const R = S.reward;
  panel(c, 190, 96, 900, 540);
  text(c, R.title, 640, 150, 34, '#ffd166', 'center', 'Georgia, serif', true);
  glyph(c, 'coin', 560, 196, 26, '#ffd166');
  text(c, `+${R.gold} gold`, 592, 197, 21, '#ffd166', 'left', 'Georgia, serif', true);
  if (R.relic) {
    const r = RELIC_BY_ID[R.relic];
    text(c, `Relic claimed: ${r.name} — ${r.text}`, 640, 240, 17, '#ffe9c4', 'center', 'Verdana, sans-serif');
  }
  text(c, 'Choose a card for your deck', 640, R.relic ? 288 : 262, 20, '#f3e9d2', 'center', 'Georgia, serif', true);
  const cy = R.relic ? 312 : 290;
  R.cards.forEach((id, i) => {
    const x = 330 + i * 225;
    const hov = S.mouse.x >= x && S.mouse.x <= x + 170 && S.mouse.y >= cy && S.mouse.y <= cy + 238;
    drawCard(c, x, cy - (hov ? 10 : 0), 170, 238, { id, up:false }, { hover: hov });
    S.hits.push({ x, y:cy - 10, w:170, h:248, action:'rewardCard', data:i });
  });
  button(c, S, 565, 576, 150, 44, 'Skip card', 'rewardSkip');
}

function drawShop(c, S) {
  background(c, S, S.act); hud(c, S);
  const SH = S.shop;
  text(c, 'The Candle Shop', 640, 92, 32, '#ffd166', 'center', 'Georgia, serif', true);
  text(c, '“Everything burns, keeper. Spend before it does.”', 640, 124, 15, '#cbb894', 'center', 'Georgia, serif');
  SH.cards.forEach((item, i) => {
    const x = 120 + i * 215;
    if (item.sold) { text(c, 'SOLD', x + 80, 250, 22, '#8a7a6a', 'center', 'Georgia, serif', true); return; }
    drawCard(c, x, 150, 160, 224, { id:item.id, up:false }, { price:item.price, afford:S.gold >= item.price });
    S.hits.push({ x, y:150, w:160, h:256, action:'shopCard', data:i });
  });
  SH.relics.forEach((item, i) => {
    const x = 170 + i * 330, y = 452;
    const r = RELIC_BY_ID[item.id];
    panel(c, x, y, 300, 96);
    if (item.sold) { text(c, 'SOLD', x + 150, y + 48, 22, '#8a7a6a', 'center', 'Georgia, serif', true); return; }
    glyph(c, r.icon, x + 40, y + 40, 40, '#ffd166');
    text(c, r.name, x + 74, y + 30, 18, '#ffe9c4', 'left', 'Georgia, serif', true);
    wrap(c, r.text, x + 168, y + 62, 240, 17, 13.5, '#cbb894');
    glyph(c, 'coin', x + 238, y + 26, 20, '#ffd166');
    text(c, String(item.price), x + 262, y + 27, 18, S.gold >= item.price ? '#ffd166' : '#ff7a6b', 'left', 'Georgia, serif', true);
    S.hits.push({ x, y, w:300, h:96, action:'shopRelic', data:i });
  });
  const rm = SH.removePrice;
  button(c, S, 880, 452, 300, 96, '', 'shopRemove', null, { disabled: SH.removed || S.gold < rm });
  text(c, SH.removed ? 'Card removed' : 'Burn a card from your deck', 1030, 486, 18, '#ffe9c4', 'center', 'Georgia, serif', true);
  if (!SH.removed) text(c, `Remove 1 card · ${rm} gold`, 1030, 518, 16, S.gold >= rm ? '#ffd166' : '#ff7a6b', 'center', 'Verdana, sans-serif', true);
  button(c, S, 565, 600, 150, 48, 'Leave shop', 'leave');
}

function drawRest(c, S, t) {
  background(c, S, S.act); hud(c, S);
  figure(c, 'keeper', 640, 470, 190, '#4a6b8a', 0, t);
  glyph(c, 'flame', 640, 300, 90, '#ffb347');
  text(c, 'Rest Shrine', 640, 120, 34, '#ffd166', 'center', 'Georgia, serif', true);
  text(c, 'The coals here still remember being a hearth.', 640, 156, 16, '#cbb894', 'center', 'Georgia, serif');
  const healAmt = S.restHeal;
  panel(c, 250, 500, 340, 130);
  glyph(c, 'heart', 320, 548, 44, '#ff6b6b');
  text(c, 'Rest', 420, 540, 24, '#ffe9c4', 'center', 'Georgia, serif', true);
  text(c, `Heal ${healAmt} HP`, 420, 578, 17, '#7be495', 'center', 'Verdana, sans-serif', true);
  S.hits.push({ x:250, y:500, w:340, h:130, action:'restHeal' });
  panel(c, 690, 500, 340, 130);
  glyph(c, 'sword', 760, 548, 44, '#ffd166');
  text(c, 'Temper', 860, 540, 24, '#ffe9c4', 'center', 'Georgia, serif', true);
  text(c, 'Upgrade a card', 860, 578, 17, '#ffd166', 'center', 'Verdana, sans-serif', true);
  S.hits.push({ x:690, y:500, w:340, h:130, action:'restUpgrade' });
}

function drawEvent(c, S) {
  background(c, S, S.act); hud(c, S);
  const ev = S.event;
  panel(c, 290, 130, 700, 460);
  glyph(c, 'door', 640, 205, 64, '#e8a04c');
  text(c, ev.title, 640, 268, 30, '#ffd166', 'center', 'Georgia, serif', true);
  wrap(c, ev.text, 640, 316, 600, 24, 17, '#f0e2c8');
  ev.choices.forEach((ch, i) => {
    button(c, S, 390, 400 + i * 78, 500, 60, ch.label, 'eventChoice', i, { size: 17 });
  });
}

function drawTitle(c, S, t) {
  background(c, S, 1);
  // shrine silhouette
  c.fillStyle = '#170c10';
  c.fillRect(490, 470, 300, 60); c.fillRect(530, 410, 220, 60); c.fillRect(575, 350, 130, 60);
  figure(c, 'keeper', 430, 530, 200, '#4a6b8a', 0, t);
  figure(c, 'warden', 865, 530, 240, '#8a6b4a', 0, t + 2);
  text(c, 'EMBER RELIQUARY', 640, 128, 64, '#ffd166', 'center', 'Georgia, serif', true);
  text(c, 'a roguelike deckbuilder of ash and bells', 640, 176, 21, '#f3e9d2', 'center', 'Georgia, serif');
  wrap(c, 'Descend three floors of a burning reliquary. Build your deck card by card, read the ash-wardens’ intents, and take the ember heart from the Reliquary Warden — or burn trying.',
       640, 560, 820, 24, 16.5, '#e6d7ba');
  button(c, S, 490, 612, 300, 56, '▶  Begin the descent', 'newRun', null, { size: 21 });
  button(c, S, 810, 612, 180, 56, 'How to play', 'help', null, { size: 18 });
  text(c, `Seed ${S.seed} · keyboard + mouse · M mute · D deck`, 300, 640, 13.5, '#9a8a7a', 'center', 'Verdana, sans-serif');
}

function drawEnd(c, S, t, won) {
  background(c, S, won ? 3 : S.act); hud(c, S);
  if (won) { glyph(c, 'flame', 640, 240, 130, '#ffd166'); figure(c, 'keeper', 640, 520, 220, '#4a6b8a', 0, t); }
  else figure(c, 'keeper', 640, 520, 190, '#5a4a52', 0, t);
  text(c, won ? 'THE EMBER HEART IS YOURS' : 'THE ASHES CLAIM ANOTHER KEEPER', 640, 130, won ? 44 : 38,
       won ? '#ffd166' : '#ff8c5a', 'center', 'Georgia, serif', true);
  text(c, won ? 'Three floors descended, three bosses felled. The reliquary sleeps — for now.'
              : `You fell on ${ACT_NAMES[S.act - 1]}. The deck you built burns with you.`,
       640, 178, 18, '#f3e9d2', 'center', 'Georgia, serif');
  const mins = Math.floor(S.runSeconds / 60), secs = String(S.runSeconds % 60).padStart(2, '0');
  text(c, `Rooms cleared ${S.roomsCleared} · Cards in deck ${S.deck.length} · Relics ${S.relics.length} · Gold ${S.gold} · Time ${mins}:${secs} · Seed ${S.seed}`,
       640, 566, 17, '#e8c87a', 'center', 'Verdana, sans-serif', true);
  button(c, S, 490, 606, 300, 54, won ? 'Descend again' : 'Try another descent', 'newRun', null, { size: 20 });
}

function drawDeckOverlay(c, S) {
  c.fillStyle = 'rgba(8,5,9,0.86)'; c.fillRect(0, 0, W, H);
  const title = S.overlay === 'deck' ? `Your deck (${S.deck.length} cards)`
    : S.overlay === 'upgrade' ? 'Choose a card to upgrade' : 'Choose a card to burn away';
  text(c, title, 640, 52, 28, '#ffd166', 'center', 'Georgia, serif', true);
  const sorted = S.deck.map((card, i) => ({ card, i }))
    .sort((a, b) => CARD_BY_ID[a.card.id].name.localeCompare(CARD_BY_ID[b.card.id].name));
  const cols = 8, cw = 138, chh = 193;
  sorted.forEach(({ card, i }, k) => {
    const x = 640 - (cols * (cw + 12)) / 2 + (k % cols) * (cw + 12);
    const y = 92 + Math.floor(k / cols) * (chh + 14);
    if (y + chh > 660) return;
    const pickable = S.overlay === 'remove' || S.overlay === 'remove-event' || (S.overlay === 'upgrade' && !card.up);
    drawCard(c, x, y, cw, chh, card, { dim: S.overlay === 'upgrade' && card.up });
    if (pickable && S.overlay !== 'deck')
      S.hits.push({ x, y, w:cw, h:chh, action:'overlayCard', data:i });
  });
  button(c, S, 565, 660, 150, 44, S.overlay === 'deck' ? 'Close (D)' : 'Back', 'closeOverlay');
}

function drawHelp(c, S) {
  c.fillStyle = 'rgba(8,5,9,0.88)'; c.fillRect(0, 0, W, H);
  panel(c, 240, 70, 800, 580);
  text(c, 'How to play', 640, 116, 32, '#ffd166', 'center', 'Georgia, serif', true);
  const lines = [
    'Descend 3 floors. Each floor is a branching map of rooms ending in a boss.',
    'In combat you draw 5 cards and have 3 Energy each turn. Click a card, then',
    'click an enemy to aim it (keys 1–9 also select; Enter ends your turn).',
    'The bubble above each enemy is its intent — plan your Block around it.',
    'Burn ticks at the start of a turn. Brittle takes +50% attack damage.',
    'Weak deals 25% less. Strength adds damage to every hit.',
    'Win fights to draft 1 of 3 cards. Elites and bosses grant relics.',
    'Rest shrines heal or upgrade a card. Shops sell cards, relics, card removal.',
    'D opens your deck · M mutes · Esc cancels targeting / closes panels.',
    'Death is permanent: every run builds a new deck from the same ten cards.',
  ];
  lines.forEach((l, i) => text(c, l, 640, 172 + i * 34, 17.5, '#f0e2c8', 'center', 'Verdana, sans-serif'));
  button(c, S, 565, 566, 150, 46, 'Close', 'closeOverlay');
}

export function render(c, S, t) {
  S.hits = [];
  c.save();
  if (S.shakeAmt > 0.2) c.translate((Math.random() - 0.5) * S.shakeAmt, (Math.random() - 0.5) * S.shakeAmt);
  if (S.screen === 'title') drawTitle(c, S, t);
  else if (S.screen === 'map') drawMap(c, S, t);
  else if (S.screen === 'combat') drawCombat(c, S, t);
  else if (S.screen === 'reward') drawReward(c, S);
  else if (S.screen === 'shop') drawShop(c, S);
  else if (S.screen === 'rest') drawRest(c, S, t);
  else if (S.screen === 'event') drawEvent(c, S);
  else if (S.screen === 'gameover') drawEnd(c, S, t, false);
  else if (S.screen === 'victory') drawEnd(c, S, t, true);
  // floaters
  for (const f of S.floaters) {
    c.globalAlpha = Math.max(0, 1 - f.t / 1.15);
    text(c, f.text, f.x, f.y - f.t * 46, 22, f.color, 'center', 'Georgia, serif', true);
  }
  c.globalAlpha = 1;
  if (S.overlay === 'help') drawHelp(c, S);
  else if (S.overlay) drawDeckOverlay(c, S);
  c.restore();
  // tooltip from hovered hit (drawn unshaken, on top)
  const hov = S.hoverHit;
  if (hov && hov.tooltip) {
    const [title, ...rest] = hov.tooltip.split(' — ');
    tooltip(c, S, title, rest.join(' — ') || title);
  } else if (hov && hov.cardIndex !== undefined && S.combat && S.screen === 'combat') {
    const card = S.combat.hand[hov.cardIndex];
    if (card) {
      const def = CARD_BY_ID[card.id];
      const statuses = ['burn','brittle','weak','strength','block']
        .filter(k => (card.up && def.upText ? def.upText : def.text).toLowerCase().includes(k))
        .map(k => STATUS_INFO[k]).join(' ');
      tooltip(c, S, `${def.name}${card.up ? '+' : ''} · ${cardCost(card)} energy · ${def.type}`,
              (card.up && def.upText ? def.upText : def.text) + (statuses ? ' ' + statuses : ''));
    }
  }
}
