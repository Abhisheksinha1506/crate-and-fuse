'use strict';
// Crate and Fuse — canvas renderer. Bomberman-style arena:
// themed floors, beveled destructible blocks, monster sprites,
// sparking bombs, layered flames, power-up badges, styled HUD
// and menus. Same grid/state contract as before.
const RENDER = (() => {
  const VW = 640, VH = 560;
  const HUD_H = 64;
  const FX = (typeof window !== 'undefined' ? window.FX : require('./fx.js'));
  let T = 0;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function txt(ctx, str, x, y, size, color, align, bold) {
    ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px monospace`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  // ---------- monster sprites ----------
  function monster(ctx, m, d, px, py, r, cell) {
    const wob = Math.sin(m.anim * 6) * cell * 0.04;
    ctx.save(); ctx.translate(px + wob, py - wob * 0.5);
    if (m.type === 'blob') {
      // goo blob with drips
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
      g.addColorStop(0, '#ff7043'); g.addColorStop(1, '#bf360c');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-r * 0.7, r * 0.3, r * 0.35, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.7, r * 0.35, r * 0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7f2a08'; ctx.lineWidth = 1.5; ctx.stroke();
    } else if (m.type === 'imp') {
      // horned imp
      ctx.fillStyle = '#ffca28';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e65100'; ctx.lineWidth = 2; ctx.stroke();
      // horns
      ctx.fillStyle = '#e65100';
      ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.6); ctx.lineTo(-r * 1.0, -r * 1.3); ctx.lineTo(-r * 0.2, -r * 0.85); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r * 0.6, -r * 0.6); ctx.lineTo(r * 1.0, -r * 1.3); ctx.lineTo(r * 0.2, -r * 0.85); ctx.fill();
    } else if (m.type === 'brute') {
      // hulking brute with spikes
      ctx.fillStyle = '#6a1b9a';
      ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, 7); ctx.fill();
      ctx.strokeStyle = '#3c0962'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ab47bc';
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.15) * r * 1.1, Math.sin(a - 0.15) * r * 1.1);
        ctx.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5);
        ctx.lineTo(Math.cos(a + 0.15) * r * 1.1, Math.sin(a + 0.15) * r * 1.1);
        ctx.fill();
      }
    } else { // boss
      ctx.fillStyle = '#b71c1c';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ff1744'; ctx.lineWidth = 3; ctx.stroke();
      // crown spikes
      ctx.fillStyle = '#ff1744';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.12) * r * 0.9, Math.sin(a - 0.12) * r * 0.9);
        ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
        ctx.lineTo(Math.cos(a + 0.12) * r * 0.9, Math.sin(a + 0.12) * r * 0.9);
        ctx.fill();
      }
    }
    // eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-r * 0.32, -r * 0.15, r * 0.22, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.32, -r * 0.15, r * 0.22, 0, 7); ctx.fill();
    ctx.fillStyle = '#000';
    const look = 1.5;
    ctx.beginPath(); ctx.arc(-r * 0.32, -r * 0.15, r * 0.11, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.32, -r * 0.15, r * 0.11, 0, 7); ctx.fill();
    // angry brows
    ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.5); ctx.lineTo(-r * 0.1, -r * 0.38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.55, -r * 0.5); ctx.lineTo(r * 0.1, -r * 0.38); ctx.stroke();
    // hit flash
    if (m.hitT > 0) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
  }

  // ---------- player ----------
  function player(ctx, p, i, px, py, cell) {
    const r = cell * 0.3;
    const y = py + Math.sin(p.anim * 8) * 1.5;
    ctx.save(); ctx.translate(px, y);
    ctx.globalAlpha = p.ghost ? 0.5 : (p.spawnT > 0 && ((p.spawnT * 8) | 0) % 2 === 0 ? 0.45 : 1);
    const col = i === 0 ? '#42a5f5' : '#ec407a';
    const dirAng = Math.atan2(p.dir.y, p.dir.x);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(1.5, 2, r * 1.05, r * 0.9, 0, 0, 7); ctx.fill();
    // body — round bomber with directional nose
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
    g.addColorStop(0, lighten(col, 60)); g.addColorStop(1, col);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    // nose direction indicator
    ctx.save(); ctx.rotate(dirAng);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(r * 0.95, 0); ctx.lineTo(r * 0.45, -r * 0.3); ctx.lineTo(r * 0.45, r * 0.3); ctx.closePath(); ctx.fill();
    ctx.restore();
    // eyes
    const ex = p.dir.x * r * 0.35, ey = p.dir.y * r * 0.35 - r * 0.1;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex - r * 0.25, ey - r * 0.15, r * 0.18, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(ex + r * 0.25, ey - r * 0.15, r * 0.18, 0, 7); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(ex - r * 0.25 + p.dir.x * 1.5, ey - r * 0.15 + p.dir.y * 1.5, r * 0.09, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(ex + r * 0.25 + p.dir.x * 1.5, ey - r * 0.15 + p.dir.y * 1.5, r * 0.09, 0, 7); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    // auras
    if (p.shield) { ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, y, r + 5, 0, 7); ctx.stroke(); }
    if (p.ghost) { ctx.strokeStyle = '#ce93d8'; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, y, r + 7, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (p.spawnT > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, y, r + 8, 0, 7); ctx.stroke(); }
  }
  function lighten(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, (n >> 16) + amt), g = Math.min(255, ((n >> 8) & 255) + amt), b = Math.min(255, (n & 255) + amt);
    return `rgb(${r},${g},${b})`;
  }

  function draw(ctx, s, vw, vh) {
    T += 1 / 60;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
    if (s.phase === 'title') return drawTitle(ctx, s, vw, vh);
    if (s.phase === 'world') return drawWorld(ctx, s, vw, vh);
    if (s.phase === 'over' || s.phase === 'win') return drawEnd(ctx, s, vw, vh);
    if (!s.grid) return;

    const cell = Math.min((vw - 20) / DATA.physics.gridW, (vh - HUD_H - 10) / DATA.physics.gridH);
    const ox = (vw - cell * DATA.physics.gridW) / 2;
    const oy = HUD_H + (vh - HUD_H - cell * DATA.physics.gridH) / 2;
    const theme = DATA.worlds[s.world].theme;
    const GW = DATA.physics.gridW, GH = DATA.physics.gridH;
    const px = (cx) => ox + cx * cell, py = (cy) => oy + cy * cell;

    // floor: base + checker texture + vignette
    ctx.fillStyle = theme.floor; ctx.fillRect(ox, oy, cell * GW, cell * GH);
    ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, cell * GW, cell * GH); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < GH; y += 2) for (let x = (y % 4 === 0 ? 0 : 1); x < GW; x += 2)
      ctx.fillRect(ox + x * cell, oy + y * cell, cell * 2, cell * 2);
    // scattered floor detail per theme
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let i = 0; i < 24; i++) {
      const fx = ox + ((i * 97) % GW) * cell + cell / 2, fy = oy + ((i * 61) % GH) * cell + cell / 2;
      ctx.beginPath(); ctx.arc(fx, fy, cell * 0.12, 0, 7); ctx.fill();
    }
    ctx.restore();
    // border frame
    ctx.strokeStyle = theme.accent; ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, cell * GW, cell * GH);

    // walls (indestructible border blocks)
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      if (s.grid[y][x] !== 1) continue;
      const bx = px(x), by = py(y);
      ctx.fillStyle = theme.wall;
      rr(ctx, bx + 1, by + 1, cell - 2, cell - 2, 4); ctx.fill();
      const wg = ctx.createLinearGradient(bx, by, bx, by + cell);
      wg.addColorStop(0, 'rgba(255,255,255,0.12)'); wg.addColorStop(0.5, 'rgba(255,255,255,0)'); wg.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = wg; rr(ctx, bx + 1, by + 1, cell - 2, cell - 2, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5;
      rr(ctx, bx + 1, by + 1, cell - 2, cell - 2, 4); ctx.stroke();
    }
    // destructible blocks — wooden crates with bevel
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      if (s.grid[y][x] !== 2) continue;
      const bx = px(x), by = py(y);
      const alt = ((x + y) % 2 === 0) ? theme.block : theme.blockAlt;
      ctx.fillStyle = alt;
      rr(ctx, bx + 2, by + 2, cell - 4, cell - 4, 5); ctx.fill();
      const bg2 = ctx.createLinearGradient(bx, by, bx, by + cell);
      bg2.addColorStop(0, 'rgba(255,255,255,0.22)'); bg2.addColorStop(0.4, 'rgba(255,255,255,0.02)'); bg2.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = bg2; rr(ctx, bx + 2, by + 2, cell - 4, cell - 4, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
      rr(ctx, bx + 2, by + 2, cell - 4, cell - 4, 5); ctx.stroke();
      // plank lines
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(bx + 4, by + cell * 0.5); ctx.lineTo(bx + cell - 4, by + cell * 0.5); ctx.stroke();
      // corner bolts
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for (const [cx2, cy2] of [[bx + 7, by + 7], [bx + cell - 7, by + 7], [bx + 7, by + cell - 7], [bx + cell - 7, by + cell - 7]]) {
        ctx.beginPath(); ctx.arc(cx2, cy2, 1.6, 0, 7); ctx.fill();
      }
    }

    // bonuses — glowing badges
    for (const b of s.bonuses) {
      const bx = px(b.x + 0.5), by = py(b.y + 0.5);
      const pulse = 1 + Math.sin(T * 5 + b.x) * 0.08;
      FX.glow(ctx, bx, by, cell * 0.5, '#ffd54f', 0.45);
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.arc(bx, by, cell * 0.26 * pulse, 0, 7); ctx.fill();
      const gg = ctx.createRadialGradient(bx - 3, by - 4, 1, bx, by, cell * 0.26);
      gg.addColorStop(0, 'rgba(255,255,255,0.8)'); gg.addColorStop(1, 'rgba(0,0,0,0.2)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(bx, by, cell * 0.26 * pulse, 0, 7); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.5; ctx.stroke();
      txt(ctx, b.name[0], bx, by + 1, cell * 0.26, '#5d4037', 'center', true);
    }

    // bombs — dark sphere + sparking fuse
    for (const b of s.bombs) {
      const bx = px(b.x + 0.5), by = py(b.y + 0.5);
      const blink = b.fuse < 0.6 && ((b.fuse * 12) | 0) % 2 === 0;
      const g = ctx.createRadialGradient(bx - 3, by - 4, 2, bx, by, cell * 0.34);
      g.addColorStop(0, blink ? '#ff8a80' : '#546e7a'); g.addColorStop(1, '#263238');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by, cell * 0.32, 0, 7); ctx.fill();
      ctx.strokeStyle = '#102027'; ctx.lineWidth = 1.5; ctx.stroke();
      // fuse spark
      const spark = 2 + Math.random() * 3;
      ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bx, by - cell * 0.3); ctx.quadraticCurveTo(bx + 4, by - cell * 0.45, bx + 7, by - cell * 0.5); ctx.stroke();
      FX.glow(ctx, bx + 7, by - cell * 0.5, spark * 3, blink ? '#ff5252' : '#ffd54f', 0.8);
      ctx.fillStyle = blink ? '#ff5252' : '#ffd54f';
      ctx.beginPath(); ctx.arc(bx + 7, by - cell * 0.5, spark * 0.6, 0, 7); ctx.fill();
    }

    // flames — layered fire tongues
    for (const f of s.flames) {
      const a = Math.min(1, f.t * 3);
      const bx = px(f.x + 0.5), by = py(f.y + 0.5);
      const R = cell * (0.3 + 0.2 * a);
      const fg = ctx.createRadialGradient(bx, by, 1, bx, by, R * 1.6);
      fg.addColorStop(0, `rgba(255,245,180,${0.85 * a})`);
      fg.addColorStop(0.4, `rgba(255,140,0,${0.6 * a})`);
      fg.addColorStop(1, 'rgba(200,40,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(bx, by, R * 1.6, 0, 7); ctx.fill();
      // flame tongues
      for (let i = 0; i < 5; i++) {
        const ang = i * Math.PI * 2 / 5 + f.x;
        const fl = R * (0.6 + 0.4 * Math.sin(T * 20 + i * 2 + f.x));
        ctx.fillStyle = `rgba(255,${140 + (i % 3) * 40},30,${0.5 * a})`;
        ctx.beginPath();
        ctx.ellipse(bx + Math.cos(ang) * R * 0.5, by + Math.sin(ang) * R * 0.5 - fl * 0.3, R * 0.28, fl * 0.5, ang, 0, 7);
        ctx.fill();
      }
    }

    // monsters
    for (const m of s.monsters) {
      if (!m.alive) continue;
      const d = DATA.monsters[m.type];
      const scale = d.scale || 1;
      const r = cell * 0.34 * scale;
      if (m.hp < m.maxHp) {
        const bw = r * 2.2;
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(px(m.x) - bw / 2, py(m.y) - r - 12, bw, 4);
        ctx.fillStyle = '#f44336'; ctx.fillRect(px(m.x) - bw / 2, py(m.y) - r - 12, bw * m.hp / m.maxHp, 4);
      }
      monster(ctx, m, d, px(m.x), py(m.y), r, cell);
    }

    // players
    s.players.forEach((p, i) => {
      if (!p.alive) return;
      player(ctx, p, i, px(p.x), py(p.y), cell);
      if (p.superman) { txt(ctx, '★', px(p.x), py(p.y) - cell * 0.55, cell * 0.3, '#ffd54f'); }
    });

    // HUD
    ctx.fillStyle = 'rgba(8,12,8,0.85)'; ctx.fillRect(0, 0, vw, HUD_H);
    ctx.fillStyle = theme.accent; ctx.fillRect(0, HUD_H - 3, vw, 3);
    txt(ctx, `${DATA.worlds[s.world].name} — Stage ${s.stage + 1}${s.stage === 3 ? ' (BOSS)' : ''}`, 12, 20, 14, theme.accent, 'left', true);
    txt(ctx, `SCORE ${s.score}`, 12, 42, 15, '#fff', 'left', true);
    if (s.mode === 'normal') txt(ctx, `LIVES ${'♥'.repeat(Math.max(0, s.lives))}`, 12, 58, 13, '#ef5350', 'left');
    else s.players.forEach((p, i) => txt(ctx, `P${i + 1} ${p.alive ? (p.shield ? 'SHD ' : '') + (p.ghost ? 'GHO ' : '') + 'UP' : 'DOWN'}`, 210 + i * 120, 20, 13, p.alive ? '#a5d6a7' : '#ef5350', 'left', true));
    const alive = s.monsters.filter(m => m.alive).length;
    if (s.mode === 'normal') txt(ctx, `MONSTERS ${alive}`, vw - 130, 20, 13, '#ffd54f', 'right', true);
    else txt(ctx, 'BATTLE — last standing wins', vw - 230, 20, 12, '#ce93d8', 'right');
    const p1 = s.players[0];
    if (p1 && p1.alive) {
      txt(ctx, `B:${p1.activeBombs}/${p1.maxBombs} F:${p1.maxFlame} SPD:x${p1.speedMul.toFixed(2)}`, 12, 58, 11, '#b0bec5', 'left');
      if (p1.superman) txt(ctx, 'SUPER ★', vw - 90, 42, 13, '#ffd54f', 'right', true);
    }
    if (s.msgT > 0) {
      FX.panel(ctx, vw / 2 - 260, vh - 42, 520, 32, { radius: 10, fill: 'rgba(10,14,8,0.9)', border: '#ffd54f' });
      txt(ctx, s.msg, vw / 2, vh - 26, 16, '#ffd54f', 'center', true);
    }
  }

  function drawTitle(ctx, s, vw, vh) {
    // dark forest-glow backdrop
    const g = ctx.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, '#0a1f0a'); g.addColorStop(1, '#12300f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    // glow blobs per world accent
    DATA.worlds.forEach((w, i) => {
      FX.glow(ctx, vw / 2 + (i - 2) * 110, vh * 0.62, 60, w.theme.accent, 0.10);
    });
    // floating crates
    for (let i = 0; i < 8; i++) {
      const cx = 60 + ((i * 173 + T * 12) % (vw - 120));
      const cy = vh * 0.55 + Math.sin(T * 1.5 + i * 1.7) * 14 + (i % 3) * 20;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(T + i) * 0.1);
      ctx.fillStyle = ['#6b4a26', '#7d8a99', '#1f5f8b', '#a08040'][i % 4];
      ctx.fillRect(-9, -9, 18, 18);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(-9, -9, 18, 18);
      ctx.restore();
    }
    txt(ctx, 'CRATE AND FUSE', vw / 2, vh / 2 - 120, 46, '#4caf50', 'center', true);
    txt(ctx, 'Light it. Run. Repeat.', vw / 2, vh / 2 - 88, 17, '#a5d6a7', 'center', false);
    txt(ctx, 'UP/DOWN select world · ENTER start · ESC quit to title', vw / 2, vh / 2 - 48, 14, '#c8e6c9', 'center');
    txt(ctx, 'P1: ARROWS + SPACE/Z bomb · P2 (battle): WASD + E', vw / 2, vh / 2 - 24, 13, '#81c784', 'center');
    DATA.worlds.forEach((w, i) => {
      const sel = i === s.sel;
      if (sel) { FX.glow(ctx, vw / 2, vh / 2 + 60 + i * 32, 80, w.theme.accent, 0.3); }
      txt(ctx, `${sel ? '▶ ' : '  '}${w.name}`, vw / 2, vh / 2 + 60 + i * 32, 20, sel ? w.theme.accent : '#5a7a5a', 'center', sel);
    });
    txt(ctx, `high score: ${s.score}`, vw / 2, vh - 36, 13, '#8d9b8d', 'center');
  }

  function drawWorld(ctx, s, vw, vh) {
    const w = DATA.worlds[s.world];
    const g = ctx.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, '#0a140a'); g.addColorStop(1, w.theme.floor);
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    FX.glow(ctx, vw / 2, vh / 2 - 40, 200, w.theme.accent, 0.15);
    txt(ctx, w.name.toUpperCase(), vw / 2, vh / 2 - 40, 36, w.theme.accent, 'center', true);
    txt(ctx, s.mode === 'battle' ? 'BATTLE MODE — randomized level' : `STAGE ${s.stage + 1} / 4 — ${s.stage === 3 ? 'BOSS' : 'clear all monsters'}`, vw / 2, vh / 2 + 4, 16, '#fff', 'center');
    const pulse = 0.6 + 0.4 * Math.sin(T * 4);
    txt(ctx, 'ENTER to begin', vw / 2, vh / 2 + 44, 18, `rgba(255,213,79,${pulse})`, 'center', true);
  }

  function drawEnd(ctx, s, vw, vh) {
    const win = s.phase === 'win';
    const g = ctx.createRadialGradient(vw / 2, vh / 2, 40, vw / 2, vh / 2, vh * 0.7);
    g.addColorStop(0, win ? '#2a1f08' : '#2a0f0f'); g.addColorStop(1, '#000');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    FX.panel(ctx, vw / 2 - 240, vh / 2 - 110, 480, 220, { radius: 18, fill: 'rgba(10,14,8,0.92)', border: win ? '#ffd54f' : '#ef5350' });
    txt(ctx, win ? 'ALL WORLDS CLEARED!' : 'GAME OVER', vw / 2, vh / 2 - 60, 36, win ? '#ffd54f' : '#ef5350', 'center', true);
    txt(ctx, `SCORE ${s.score}`, vw / 2, vh / 2 - 6, 20, '#fff', 'center', true);
    txt(ctx, win ? 'Every fuse lit. Champion bomber!' : 'The monsters got you this time.', vw / 2, vh / 2 + 26, 13, '#a5b8a5', 'center');
    const pulse = 0.6 + 0.4 * Math.sin(T * 4);
    txt(ctx, 'ENTER — title', vw / 2, vh / 2 + 66, 15, `rgba(255,213,79,${pulse})`, 'center', true);
  }

  return { draw, VW, VH };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
