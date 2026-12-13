// Branching node map: 3 floors (acts), each 6 rows of rooms ending in a boss.
// Node types: battle, elite, rest, shop, event, boss. Edges only go forward.
export const NODE_INFO = {
  battle: { label:'Battle', glyph:'sword' },
  elite:  { label:'Elite', glyph:'skull' },
  rest:   { label:'Rest shrine', glyph:'flame' },
  shop:   { label:'Candle shop', glyph:'coin' },
  event:  { label:'Strange door', glyph:'door' },
  boss:   { label:'Floor boss', glyph:'crown' },
};
export function genActMap(rng, act) {
  const rows = [];
  const ROWS = 6;
  for (let r = 0; r < ROWS; r++) {
    const count = r === 0 ? 2 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      let type = 'battle';
      if (r === 0) type = 'battle';
      else if (r === ROWS - 1) type = rng.weighted([{w:5,v:'rest'},{w:3,v:'shop'},{w:2,v:'battle'}]).v;
      else type = rng.weighted([
        {w:44,v:'battle'},{w:13,v:'elite'},{w:12,v:'event'},{w:10,v:'shop'},{w:9,v:'rest'},
      ]).v;
      row.push({ id:`a${act}r${r}n${i}`, act, row:r, col:i, cols:count, type, next:[], done:false });
    }
    rows.push(row);
  }
  // guarantee at least one elite and one shop per floor
  const flat = rows.slice(1, ROWS - 1).flat();
  if (!flat.some(n => n.type === 'elite')) rng.pick(flat).type = 'elite';
  if (!flat.some(n => n.type === 'shop')) rng.pick(flat.filter(n => n.type === 'battle')).type = 'shop';
  const boss = { id:`a${act}boss`, act, row:ROWS, col:0, cols:1, type:'boss', next:[], done:false };
  // edges: each node links to 1-2 nearest nodes in the next row; ensure reachability
  for (let r = 0; r < ROWS; r++) {
    const cur = rows[r], nxt = r === ROWS - 1 ? [boss] : rows[r + 1];
    for (const node of cur) {
      const x = (node.col + 0.5) / node.cols;
      const sorted = nxt.slice().sort((a, b) =>
        Math.abs((a.col + 0.5) / a.cols - x) - Math.abs((b.col + 0.5) / b.cols - x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const n of nxt) { // every next-row node reachable from someone
      if (!cur.some(c => c.next.includes(n.id))) {
        const x = (n.col + 0.5) / n.cols;
        const from = cur.slice().sort((a, b) =>
          Math.abs((a.col + 0.5) / a.cols - x) - Math.abs((b.col + 0.5) / b.cols - x))[0];
        from.next.push(n.id);
      }
    }
  }
  return { act, rows, boss, nodes:[...rows.flat(), boss] };
}
export function genRunMap(rng) { return [genActMap(rng,1), genActMap(rng,2), genActMap(rng,3)]; }
