'use strict';
const RENDER = (() => {
  const VW = 640, VH = 560;
  const HUD_H = 64;

  function draw(ctx, s, vw, vh) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
    if (s.phase === 'title') return drawTitle(ctx, s, vw, vh);
    if (s.phase === 'world') return drawWorld(ctx, s, vw, vh);
    if (s.phase === 'over' || s.phase === 'win') return drawEnd(ctx, s, vw, vh);
    if (!s.grid) return;

    const cell = Math.min((vw - 20) / DATA.physics.gridW, (vh - HUD_H - 10) / DATA.physics.gridH);
    const ox = (vw - cell * DATA.physics.gridW) / 2;
    const oy = HUD_H + (vh - HUD_H - cell * DATA.physics.gridH) / 2;
    const theme = DATA.worlds[s.world].theme;

    // floor + grid
    ctx.fillStyle = theme.floor; ctx.fillRect(ox, oy, cell * DATA.physics.gridW, cell * DATA.physics.gridH);
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 1;
    for (let x = 0; x <= DATA.physics.gridW; x++) { ctx.beginPath(); ctx.moveTo(ox + x * cell, oy); ctx.lineTo(ox + x * cell, oy + cell * DATA.physics.gridH); ctx.stroke(); }
    for (let y = 0; y <= DATA.physics.gridH; y++) { ctx.beginPath(); ctx.moveTo(ox, oy + y * cell); ctx.lineTo(ox + cell * DATA.physics.gridW, oy + y * cell); ctx.stroke(); }

    // tiles
    for (let y = 0; y < DATA.physics.gridH; y++) for (let x = 0; x < DATA.physics.gridW; x++) {
      const t = s.grid[y][x], px = ox + x * cell, py = oy + y * cell;
      if (t === 1) { ctx.fillStyle = theme.wall; ctx.fillRect(px, py, cell, cell); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(px + 2, py + 2, cell - 4, cell * 0.4); }
      else if (t === 2) {
        ctx.fillStyle = ((x + y) % 2 ? theme.block : theme.blockAlt);
        ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
      }
    }

    const px = (cx) => ox + cx * cell, py = (cy) => oy + cy * cell;

    // bonuses
    for (const b of s.bonuses) {
      ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(px(b.x), py(b.y), cell * 0.28, 0, 7); ctx.fill();
      ctx.fillStyle = '#333'; ctx.font = `bold ${cell * 0.3}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.name[0], px(b.x), py(b.y) + 1);
    }

    // bombs
    for (const b of s.bombs) {
      const bx = px(b.x + 0.5), by = py(b.y + 0.5);
      const blink = b.fuse < 0.6 && ((b.fuse * 12) | 0) % 2 === 0;
      ctx.fillStyle = blink ? '#ff5252' : '#263238';
      ctx.beginPath(); ctx.arc(bx, by, cell * 0.32, 0, 7); ctx.fill();
      ctx.strokeStyle = '#78909c'; ctx.stroke();
    }

    // flames
    for (const f of s.flames) {
      const a = Math.min(1, f.t * 3);
      ctx.fillStyle = `rgba(255,140,0,${0.35 + 0.5 * a})`;
      ctx.beginPath(); ctx.arc(px(f.x), py(f.y), cell * 0.45 * a + cell * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,235,59,${0.5 * a})`;
      ctx.beginPath(); ctx.arc(px(f.x), py(f.y), cell * 0.22, 0, 7); ctx.fill();
    }

    // monsters
    for (const m of s.monsters) {
      if (!m.alive) continue;
      const d = DATA.monsters[m.type];
      const scale = d.scale || 1;
      const r = cell * 0.34 * scale;
      const wob = Math.sin(m.anim * 6) * cell * 0.04;
      ctx.fillStyle = m.hitT > 0 ? '#fff' : d.color;
      ctx.beginPath(); ctx.arc(px(m.x) + wob, py(m.y) - wob * 0.5, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(px(m.x) - r * 0.3, py(m.y) - cell * 0.05 - wob * 0.5, r * 0.14, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(px(m.x) + r * 0.3, py(m.y) - cell * 0.05 - wob * 0.5, r * 0.14, 0, 7); ctx.fill();
      if (d.scale) { ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2; ctx.stroke(); }
      if (m.hp < m.maxHp) { ctx.fillStyle = '#333'; ctx.fillRect(px(m.x) - r, py(m.y) - r - 6, r * 2, 3); ctx.fillStyle = '#f44336'; ctx.fillRect(px(m.x) - r, py(m.y) - r - 6, r * 2 * m.hp / m.maxHp, 3); }
    }

    // players
    s.players.forEach((p, i) => {
      if (!p.alive) return;
      const r = cell * 0.3;
      const x = px(p.x), y = py(p.y) + Math.sin(p.anim * 8) * 1.5;
      ctx.globalAlpha = p.ghost ? 0.45 : (p.spawnT > 0 && ((p.spawnT * 8) | 0) % 2 === 0 ? 0.4 : 1);
      ctx.fillStyle = i === 0 ? '#42a5f5' : '#ec407a';
      ctx.beginPath();
      // little kart-ish body
      ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x + p.dir.x * r * 0.4, y + p.dir.y * r * 0.4 - r * 0.15, r * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(x + p.dir.x * r * 0.55, y + p.dir.y * r * 0.4 - r * 0.15, r * 0.12, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      if (p.shield) { ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, 7); ctx.stroke(); }
      if (p.ghost) { ctx.strokeStyle = '#ce93d8'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(x, y, r + 6, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      if (p.spawnT > 0) { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r + 7, 0, 7); ctx.stroke(); }
    });

    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 0, vw, HUD_H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const w = DATA.worlds[s.world];
    ctx.fillStyle = w.theme.accent;
    ctx.fillText(`${w.name} — Stage ${s.stage + 1}${s.stage === 3 ? ' (BOSS)' : ''}`, 12, 20);
    ctx.fillStyle = '#fff';
    ctx.fillText(`SCORE ${s.score}`, 12, 40);
    if (s.mode === 'normal') ctx.fillText(`LIVES ${'♥'.repeat(Math.max(0, s.lives))}`, 12, 56);
    else s.players.forEach((p, i) => ctx.fillText(`P${i + 1} ${p.alive ? (p.shield ? 'SHD ' : '') + (p.ghost ? 'GHO ' : '') + 'UP' : 'DOWN'}`, 200 + i * 110, 20));
    const alive = s.monsters.filter(m => m.alive).length;
    if (s.mode === 'normal') ctx.fillText(`MONSTERS ${alive}`, vw - 130, 20);
    else ctx.fillText('BATTLE — last standing wins', vw - 220, 20);
    const p1 = s.players[0];
    if (p1 && p1.alive) {
      ctx.fillText(`B:${p1.activeBombs}/${p1.maxBombs} F:${p1.maxFlame} SPD:x${p1.speedMul.toFixed(2)}`, 12, 56);
      if (p1.superman) { ctx.fillStyle = '#ffd54f'; ctx.fillText('SUPER', vw - 90, 40); }
    }
    if (s.msgT > 0) { ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillText(s.msg, vw / 2, vh - 14); }
  }

  function drawTitle(ctx, s, vw, vh) {
    ctx.fillStyle = '#0d1b0d'; ctx.fillRect(0, 0, vw, vh);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4caf50'; ctx.font = 'bold 44px monospace';
    ctx.fillText('CRATE AND FUSE', vw / 2, vh / 2 - 80);
    ctx.fillStyle = '#aaa'; ctx.font = '16px monospace';
    ctx.fillText('Light it. Run. Repeat.', vw / 2, vh / 2 - 50);
    ctx.fillText('UP/DOWN select world · ENTER start · ESC quit to title', vw / 2, vh / 2 - 10);
    ctx.fillText('P1: ARROWS + SPACE/Z bomb · P2 (battle): WASD + E', vw / 2, vh / 2 + 14);
    DATA.worlds.forEach((w, i) => {
      ctx.fillStyle = i === s.sel ? w.theme.accent : '#555';
      ctx.font = '20px monospace';
      ctx.fillText(`${i === s.sel ? '▶ ' : '  '}${w.name}`, vw / 2, vh / 2 + 60 + i * 30);
    });
    ctx.fillStyle = '#666'; ctx.font = '13px monospace';
    ctx.fillText(`high score: ${s.score}`, vw / 2, vh - 30);
  }
  function drawWorld(ctx, s, vw, vh) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
    const w = DATA.worlds[s.world];
    ctx.textAlign = 'center'; ctx.fillStyle = w.theme.accent; ctx.font = 'bold 34px monospace';
    ctx.fillText(w.name.toUpperCase(), vw / 2, vh / 2 - 20);
    ctx.fillStyle = '#fff'; ctx.font = '16px monospace';
    ctx.fillText(s.mode === 'battle' ? 'BATTLE MODE — randomized level' : `STAGE ${s.stage + 1} / 4 — ${s.stage === 3 ? 'BOSS' : 'clear all monsters'}`, vw / 2, vh / 2 + 16);
    ctx.fillText('ENTER to begin', vw / 2, vh / 2 + 50);
  }
  function drawEnd(ctx, s, vw, vh) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.phase === 'win' ? '#ffd54f' : '#ef5350';
    ctx.font = 'bold 36px monospace';
    ctx.fillText(s.phase === 'win' ? 'ALL WORLDS CLEARED!' : 'GAME OVER', vw / 2, vh / 2 - 40);
    ctx.fillStyle = '#fff'; ctx.font = '18px monospace';
    ctx.fillText(`SCORE ${s.score}`, vw / 2, vh / 2);
    ctx.fillText('ENTER — title', vw / 2, vh / 2 + 40);
  }

  return { draw, VW, VH };
})();
