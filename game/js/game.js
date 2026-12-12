'use strict';
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = RENDER.VW; canvas.height = RENDER.VH;
  const s = SIM.create();
  s.sel = 0; s.modeSel = 0;
  const keys = {};
  let last = 0;

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    if (!keys[k]) {
      if (s.phase === 'title') {
        if (k === 'arrowup') s.sel = (s.sel + DATA.worlds.length - 1) % DATA.worlds.length;
        if (k === 'arrowdown') s.sel = (s.sel + 1) % DATA.worlds.length;
        if (k === 'arrowleft' || k === 'arrowright') s.modeSel = 1 - s.modeSel;
        if (k === 'enter') { s.world = s.sel; s.stage = 0; s.mode = s.modeSel ? 'battle' : 'normal'; s.score = 0; s.lives = 3; SIM.start(s, s.world, s.stage, s.mode); }
      } else if (s.phase === 'world') {
        if (k === 'enter') SIM.start(s, s.world, s.stage, s.mode);
        if (k === 'escape') s.phase = 'title';
      } else if (s.phase === 'play') {
        if (k === 'escape') { s.phase = 'title'; }
      } else if (s.phase === 'over' || s.phase === 'win') {
        if (k === 'enter') { s.phase = 'title'; s.score = 0; }
      } else if (s.phase === 'clear') {
        // auto-advances
      }
    }
    keys[k] = true;
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

  function frame(ts) {
    requestAnimationFrame(frame);
    if (!last) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (s.phase === 'play' || s.phase === 'clear' || s.phase === 'over') {
      SIM.step(s, [{
        u: keys['arrowup'], d: keys['arrowdown'], l: keys['arrowleft'], r: keys['arrowright'],
        fire: keys[' '] || keys['z'],
      }, {
        u: keys['w'], d: keys['s'], l: keys['a'], r: keys['d'],
        fire: keys['e'],
      }], dt);
    }
    RENDER.draw(ctx, s, RENDER.VW, RENDER.VH);
  }
  requestAnimationFrame(frame);
})();
