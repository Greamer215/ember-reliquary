// Mouse + keyboard input. Hit regions are rebuilt by render.js each frame
// into S.hits; the last region containing the pointer is the topmost.
export function attachInput(canvas, S, toLogical, dispatch) {
  const updateHover = () => {
    S.hoverHit = null; S.hoverCard = null;
    for (let i = S.hits.length - 1; i >= 0; i--) {
      const h = S.hits[i];
      if (S.mouse.x >= h.x && S.mouse.x <= h.x + h.w && S.mouse.y >= h.y && S.mouse.y <= h.y + h.h) {
        S.hoverHit = h;
        if (h.cardIndex !== undefined) S.hoverCard = h.cardIndex;
        break;
      }
    }
    canvas.style.cursor = S.hoverHit && S.hoverHit.action !== 'none' ? 'pointer' : 'default';
  };
  canvas.addEventListener('mousemove', (ev) => {
    const p = toLogical(ev.clientX, ev.clientY);
    S.mouse.x = p.x; S.mouse.y = p.y;
    updateHover();
  });
  canvas.addEventListener('click', (ev) => {
    const p = toLogical(ev.clientX, ev.clientY);
    S.mouse.x = p.x; S.mouse.y = p.y;
    updateHover();
    if (S.hoverHit) dispatch(S.hoverHit.action, S.hoverHit.data);
  });
  canvas.addEventListener('touchstart', (ev) => {
    const t = ev.changedTouches[0];
    const p = toLogical(t.clientX, t.clientY);
    S.mouse.x = p.x; S.mouse.y = p.y;
    updateHover();
    if (S.hoverHit) dispatch(S.hoverHit.action, S.hoverHit.data);
    ev.preventDefault();
  }, { passive: false });
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k >= '1' && k <= '9') dispatch('card', Number(k) - 1);
    else if (k === 'enter' || k === ' ') { dispatch('endTurn'); ev.preventDefault(); }
    else if (k === 'escape') dispatch('escape');
    else if (k === 'd') dispatch('deck');
    else if (k === 'm') dispatch('mute');
    else if (k === 'h' || k === '?') dispatch('help');
  });
}
