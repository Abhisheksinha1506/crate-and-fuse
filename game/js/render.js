'use strict';
// Crate and Fuse — canvas renderer. Reads the simulation and draws it.
const RENDER = (() => {
  const VW = 640, VH = 560, TAU = FX.TAU;
  const GW = DATA.physics.gridW, GH = DATA.physics.gridH, C = 36, RISE = 13; // grid, cell size, block height
  const OX = (VW - GW * C) / 2, OY = 76;
  const FONT = "Futura,'Avenir Next Condensed','Trebuchet MS',sans-serif", INK = '#1a1420';
  // One look per world: floor pair, wall top and front, crate colours, surroundings.
  const LOOK = [
    { floor: ['#9ccf62', '#8cc255'], wall: ['#8a94a0', '#4e5866'], crate: ['#d89a52', '#8e5628'], out: ['#2f7a44', '#1c5234'], deco: 'tree', glow: '#d8ff9a' },
    { floor: ['#eef8ff', '#dcecfa'], wall: ['#b8e4fa', '#5a9cc8'], crate: ['#c8a890', '#7a5c58'], out: ['#a8cce4', '#7aa8cc'], deco: 'pine', glow: '#ffffff' },
    { floor: ['#3a9ab4', '#328ca8'], wall: ['#ff9a8a', '#b84a6a'], crate: ['#e0c48a', '#8a6a48'], out: ['#15567e', '#0c3658'], deco: 'weed', glow: '#8af4ff' },
    { floor: ['#f0cc80', '#e8c072'], wall: ['#e0a05a', '#9a5a34'], crate: ['#c87848', '#7a3e28'], out: ['#d89a50', '#b87038'], deco: 'cactus', glow: '#fff0b0' },
    { floor: ['#5c4450', '#523c48'], wall: ['#3c3440', '#1c161e'], crate: ['#a0665a', '#542c30'], out: ['#2a161e', '#14090e'], deco: 'lava', glow: '#ff8a3a' },
  ];
  let prev = null, shake = 0;

  // ---------- arena ----------
  function deco(g, kind, x, y, s, q) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(0,0,0,.2)'; FX.disc(g, 0, 2, 20, 7); g.fill();
    if (kind === 'tree') { FX.box(g, -4, -16, 8, 18, 2); FX.ink(g, '#8a5a34', 2, INK); g.beginPath(); for (const [a, b, r] of [[-12, -26, 14], [12, -26, 14], [0, -40, 16]]) { g.moveTo(a + r, b); g.arc(a, b, r, 0, TAU); } g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = q > 0.5 ? '#4cb050' : '#68c04c'; g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; FX.disc(g, -4, -44, 7, 5); g.fill(); }
    else if (kind === 'pine') { FX.box(g, -3, -8, 6, 10, 1); FX.ink(g, '#7a5a48', 2, INK); for (let i = 0; i < 3; i++) { FX.poly(g, [-18 + i * 4, -6 - i * 14, 0, -30 - i * 14, 18 - i * 4, -6 - i * 14]); FX.ink(g, '#3a8a7a', 2, INK); FX.poly(g, [-7 + i, -21 - i * 14, 0, -30 - i * 14, 7 - i, -21 - i * 14, 0, -18 - i * 14]); g.fillStyle = '#fff'; g.fill(); } }
    else if (kind === 'weed') for (let i = -2; i < 3; i++) { for (const [c, w] of [[INK, 9], [i % 2 ? '#3ac08a' : '#ff7aa0', 5.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(i * 6, 2); g.bezierCurveTo(i * 8 - 10, -16, i * 8 + 10, -26, i * 10, -38 + Math.abs(i) * 8); g.stroke(); } }
    else if (kind === 'cactus') for (const [c, w] of [[INK, 14], ['#4ca85a', 10], ['#8ad07a', 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -40); g.moveTo(0, -14); g.lineTo(14, -16); g.lineTo(14, -28); g.moveTo(0, -20); g.lineTo(-13, -22); g.lineTo(-13, -32); g.stroke(); }
    else { FX.poly(g, [-20, 2, -12, -22, -2, -14, 6, -34, 20, 2]); FX.ink(g, '#453440', 2, INK); g.strokeStyle = '#ff7a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(6, -30); g.lineTo(2, -14); g.lineTo(8, 0); g.stroke(); FX.glow(g, 4, -14, 34, '#ff6a1a', 0.5); } g.restore();
  }
  function ground(g, w, h, v, L, k) {
    g.fillStyle = FX.fade(g, 0, 0, 0, h, L.out); g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; FX.disc(g, FX.rnd(i + k) * w, FX.rnd(i + 50) * h, 14 + FX.rnd(i) * 40, 8 + FX.rnd(i) * 18); g.fill(); }
    if (L.deco === 'lava') for (let i = 0; i < 9; i++) { const x = FX.rnd(i) * w, y = FX.rnd(i + 8) * h; g.strokeStyle = '#ff6a1a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 50, y + 30, x + 90, y - 10); g.stroke(); FX.glow(g, x + 45, y + 8, 90, '#ff4a10', 0.4); }
    g.translate(-v.x, -v.y); const ds = []; for (let i = 0; i < 64; i++) { const x = v.x + FX.rnd(i * 3 + k) * v.w, y = v.y + 30 + FX.rnd(i * 7 + k) * v.h; if (x > OX - 34 && x < VW - OX + 34 && y > OY - 34 && y < OY + GH * C + 62) continue; ds.push([x, y, i]); } ds.sort((a, b) => a[1] - b[1]).forEach(([x, y, i]) => deco(g, L.deco, x, y, 0.8 + FX.rnd(i) * 0.5, FX.rnd(i + 2)));
    g.fillStyle = 'rgba(0,0,0,.3)'; FX.box(g, OX - 9, OY - RISE - 2, GW * C + 18, GH * C + RISE + 24, 10); g.fill();
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const X = OX + x * C, Y = OY + y * C, q = FX.rnd(x * 7 + y * 13 + k); g.fillStyle = L.floor[(x + y) % 2]; g.fillRect(X, Y, C + 0.5, C + 0.5); if (q > 0.6) { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X + 8 + q * 10, Y + 12); g.lineTo(X + 12 + q * 10, Y + 18); g.moveTo(X + 16 + q * 10, Y + 22); g.lineTo(X + 19 + q * 8, Y + 17); g.stroke(); } if (q < 0.1) { g.fillStyle = L.glow; g.globalAlpha = 0.6; for (let i = 0; i < 4; i++) { FX.disc(g, X + 18 + Math.cos(i * 1.57) * 4, Y + 18 + Math.sin(i * 1.57) * 4, 2.4); g.fill(); } g.globalAlpha = 1; } }
  }
  function cube(ctx, x, y, top, front, r) { // solid block standing on cell corner x, y
    FX.box(ctx, x + 0.5, y - RISE + 6, C - 1, C + RISE - 6, r); FX.ink(ctx, front, 2, INK); FX.box(ctx, x + 0.5, y - RISE, C - 1, C, r); FX.ink(ctx, top, 2, INK); ctx.fillStyle = 'rgba(255,255,255,.3)'; FX.box(ctx, x + 4, y - RISE + 3, C - 8, 4, 2); ctx.fill();
  }
  function wall(ctx, x, y, L, q) { cube(ctx, x, y, L.wall[0], L.wall[1], 5); ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 8 + q * 12, y - RISE + 10); ctx.lineTo(x + 13 + q * 9, y - RISE + 19); ctx.lineTo(x + 9 + q * 12, y - RISE + 27); ctx.stroke(); if (L.deco === 'lava') { ctx.strokeStyle = '#ff7a2a'; ctx.beginPath(); ctx.moveTo(x + 24, y + C - 12); ctx.lineTo(x + 20, y + C - 5); ctx.lineTo(x + 26, y + C - 1); ctx.stroke(); } }
  function crate(ctx, x, y, L) {
    cube(ctx, x + 1, y, L.crate[0], L.crate[1], 3); const t = y - RISE; ctx.strokeStyle = L.crate[1]; ctx.lineWidth = 2.4; FX.box(ctx, x + 6, t + 5, C - 11, C - 11, 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 8, t + 7); ctx.lineTo(x + C - 7, t + C - 8); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(x + 4, y + C - 10, C - 8, 3); ctx.fillStyle = '#ffe9b0'; for (const [a, b] of [[4, 3], [C - 4, 3], [4, C - 5], [C - 4, C - 5]]) { FX.disc(ctx, x + a, t + b, 1.5); ctx.fill(); }
  }

  // ---------- pieces, drawn on the origin ----------
  function bomb(ctx, t, left, total) {
    const p = 1 + Math.sin(t * (left < 0.7 ? 26 : 9)) * 0.07, hot = left < 0.7 && Math.sin(t * 34) > 0; FX.shadow(ctx, 0, 11, 13, 5, 0.4); ctx.save(); ctx.scale(p, p); FX.disc(ctx, 0, 0, 13); FX.ink(ctx, hot ? '#ff5a3a' : FX.fade(ctx, -8, -12, 8, 12, ['#6a7390', '#232838']), 2, INK); FX.disc(ctx, -5, -5, 3.6, 2.6); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
    ctx.save(); ctx.rotate(0.5); FX.box(ctx, -4, -17, 8, 6, 2); FX.ink(ctx, '#d8a848', 1.8, INK); ctx.restore(); const l = 6 + 12 * FX.clamp(left / total, 0, 1), x = 9 + l * 0.6, y = -17 - l * 0.5; ctx.strokeStyle = '#f0e0b8'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(8, -14); ctx.quadraticCurveTo(10, -20, x, y); ctx.stroke(); FX.glow(ctx, x, y, 17 + Math.sin(t * 40) * 4, '#ffb030', 1); FX.disc(ctx, x, y, 2.6); ctx.fillStyle = '#fff8d0'; ctx.fill(); ctx.restore();
  }
  function bonus(ctx, n, t) {
    const c = { 'Speed Up': '#3ab8ff', 'Iron Skin': '#9aa8bc', Shield: '#ffc42e', Ghost: '#b87aff', Bombs: '#505a78', Flames: '#ff6a2a', 'Time Bomb': '#ff4a7a', Life: '#ff4a5a' }[n] || '#ffc42e'; FX.glow(ctx, 0, 0, 27, c, 0.8); FX.box(ctx, -13, -13, 26, 26, 7); FX.ink(ctx, FX.fade(ctx, 0, -13, 0, 13, ['#fff', c]), 2, INK); FX.box(ctx, -10, -10, 20, 20, 5); ctx.fillStyle = c; ctx.fill();
    ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; const P = (...a) => { FX.poly(ctx, a); ctx.fill(); };
    if (n === 'Speed Up') { P(-7, -6, -1, 0, -7, 6); P(0, -6, 6, 0, 0, 6); } else if (n === 'Iron Skin') { P(-7, 3, -7, -3, -2, -6, 6, -5, 7, 1, 3, 6, -4, 6); ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(-1, -4); ctx.lineTo(-1, 0); ctx.moveTo(3, -4); ctx.lineTo(3, 0); ctx.stroke(); } else if (n === 'Shield') P(0, -8, 7, -5, 6, 3, 0, 8, -6, 3, -7, -5);
    else if (n === 'Ghost') { ctx.beginPath(); ctx.arc(0, -1, 6.5, Math.PI, 0); ctx.lineTo(6.5, 7); ctx.lineTo(3, 4); ctx.lineTo(0, 7); ctx.lineTo(-3, 4); ctx.lineTo(-6.5, 7); ctx.fill(); ctx.fillStyle = c; for (const d of [-2.5, 2.5]) { FX.disc(ctx, d, -1.5, 1.5); ctx.fill(); } } else if (n === 'Bombs') { FX.disc(ctx, -1, 1.5, 6); ctx.fill(); ctx.beginPath(); ctx.moveTo(3, -3); ctx.lineTo(6, -7); ctx.stroke(); } else if (n === 'Flames') { ctx.beginPath(); ctx.moveTo(0, -8); ctx.bezierCurveTo(9, -1, 6, 8, 0, 8); ctx.bezierCurveTo(-7, 8, -8, 0, -3, -2); ctx.quadraticCurveTo(0, -3, 0, -8); ctx.fill(); }
    else if (n === 'Time Bomb') { FX.disc(ctx, 0, 0, 6.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 0); ctx.lineTo(3, 2); ctx.stroke(); } else { ctx.beginPath(); ctx.moveTo(0, 7); ctx.bezierCurveTo(-12, -2, -6, -9, 0, -3); ctx.bezierCurveTo(6, -9, 12, -2, 0, 7); ctx.fill(); }
  }
  function eyes(ctx, gap, y, r, lx, ly, angry) { for (const d of [-1, 1]) { FX.disc(ctx, d * gap + lx, y + ly, r, r * 1.15); FX.ink(ctx, '#fff', 1.3, INK); FX.disc(ctx, d * gap + lx * 1.8, y + ly * 1.8, r * 0.48); ctx.fillStyle = INK; ctx.fill(); if (angry) { ctx.strokeStyle = INK; ctx.lineWidth = r * 0.6; ctx.beginPath(); ctx.moveTo(d * (gap + r) + lx, y - r * 1.7 + ly); ctx.lineTo(d * (gap - r * 0.7) + lx, y - r * 0.8 + ly); ctx.stroke(); } } }

  /** Fuse kid: hard hat, goggles and satchel. Feet at y = 0. */
  function kid(ctx, t, dir, moving, second) {
    const s = moving ? Math.sin(t * 16) : 0, suit = second ? '#e84a8a' : '#2f86e8', dark = second ? '#a02460' : '#1c58a8', hat = second ? '#7ae0c8' : '#ffc02a', bob = Math.abs(s) * 2, lx = dir.x * 2.4, back = dir.y < -0.5; FX.shadow(ctx, 0, 0, 11, 4.4, 0.4);
    for (const d of [-1, 1]) { const up = Math.max(0, s * d) * 4; FX.box(ctx, d * 4.6 - 3.6 + lx * 0.4, -7 - up, 7.4, 8, 3); FX.ink(ctx, '#5a3a2c', 1.7, INK); } ctx.save(); ctx.translate(0, -bob);
    if (!back) { FX.box(ctx, -dir.x * 7 - 5, -19, 10, 11, 3); FX.ink(ctx, '#a06a3a', 1.7, INK); } FX.box(ctx, -8.5, -20, 17, 15, 6); FX.ink(ctx, FX.fade(ctx, -8, 0, 8, 0, [suit, dark]), 1.9, INK); if (back) { FX.box(ctx, -6, -19, 12, 11, 3); FX.ink(ctx, '#a06a3a', 1.7, INK); } else { ctx.fillStyle = '#ffe07a'; FX.disc(ctx, -3 + lx, -13, 1.3); ctx.fill(); FX.disc(ctx, 3 + lx, -13, 1.3); ctx.fill(); }
    for (const d of [-1, 1]) { FX.disc(ctx, d * 10, -12 + s * d * 2.4, 3.6); FX.ink(ctx, '#fff3dc', 1.6, INK); } FX.disc(ctx, lx * 0.4, -27, 10.4, 9.6); FX.ink(ctx, '#ffd0a0', 1.9, INK);
    if (!back) { for (const d of [-1, 1]) { FX.disc(ctx, d * 3.8 + lx * 1.5, -25.4, 1.7, 2.5); ctx.fillStyle = INK; ctx.fill(); FX.disc(ctx, d * 6.8 + lx, -21.6, 1.9, 1.2); ctx.fillStyle = 'rgba(255,90,80,.5)'; ctx.fill(); } ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(lx * 1.5, -22.4, 2.2, 0.2, 2.9); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(lx * 0.4, -29, 10.8, Math.PI, 0); ctx.closePath(); FX.ink(ctx, FX.fade(ctx, 0, -40, 0, -28, ['#fff', hat]), 1.9, INK); FX.box(ctx, -12.5 + lx * 0.8, -31, 25, 4, 2); FX.ink(ctx, hat, 1.7, INK); if (!back) { FX.disc(ctx, lx * 1.4, -34.5, 3.2); FX.ink(ctx, '#fffbe0', 1.5, INK); } ctx.restore();
  }
  function monster(ctx, m, t, lx, ly) {
    const w = Math.sin(t * 7); FX.shadow(ctx, 0, 0, m.type === 'brute' ? 14 : 11, 4.6, 0.4);
    if (m.type === 'blob') { const q = 1 + w * 0.09; ctx.save(); ctx.scale(q, 2 - q); ctx.beginPath(); ctx.moveTo(-14, 0); ctx.bezierCurveTo(-16, -15, -8, -23, 0, -23); ctx.bezierCurveTo(8, -23, 16, -15, 14, 0); ctx.quadraticCurveTo(7, 4, 0, 1); ctx.quadraticCurveTo(-7, 4, -14, 0); FX.ink(ctx, FX.fade(ctx, 0, -23, 0, 2, ['#ffa07a', '#d83a3a']), 2, INK); ctx.fillStyle = 'rgba(255,255,255,.6)'; FX.disc(ctx, -6, -17, 3.4, 2.2); ctx.fill(); eyes(ctx, 4.8, -11, 3.8, lx, ly, true); ctx.restore(); }
    else if (m.type === 'imp') { ctx.save(); ctx.translate(0, -6 + Math.sin(t * 5) * 2); for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 8, -12); ctx.quadraticCurveTo(d * 20, -26 - w * 6, d * 24, -12 - w * 8); ctx.quadraticCurveTo(d * 16, -11, d * 9, -5); ctx.closePath(); FX.ink(ctx, '#e88a1a', 1.8, INK); FX.poly(ctx, [d * 3, -19, d * 10, -28, d * 9, -17]); FX.ink(ctx, '#fff0d0', 1.7, INK); } FX.disc(ctx, 0, -10, 11); FX.ink(ctx, FX.fade(ctx, 0, -21, 0, 0, ['#ffe86a', '#ff9a2a']), 2, INK); eyes(ctx, 4.2, -12, 3.6, lx, ly, true); ctx.beginPath(); ctx.arc(lx, -6, 4, 0, Math.PI); ctx.closePath(); FX.ink(ctx, '#7a1a20', 1.3, INK); ctx.restore(); }
    else { const boss = m.type === 'boss', a = boss ? ['#ff7a6a', '#a01830'] : ['#b88aff', '#5a2aa8']; for (const d of [-1, 1]) { FX.box(ctx, d * 7 - 5, -8 - Math.max(0, w * d) * 3, 10, 9, 3); FX.ink(ctx, a[1], 2, INK); FX.disc(ctx, d * 15, -11 + w * d * 2, 5.6, 7); FX.ink(ctx, a[1], 2, INK); } FX.box(ctx, -14, -30, 28, 26, 9); FX.ink(ctx, FX.fade(ctx, 0, -30, 0, -4, a), 2, INK); FX.disc(ctx, 0, -10, 8, 5); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 10, -26); ctx.quadraticCurveTo(d * 20, -28, d * 19, -38); ctx.quadraticCurveTo(d * 12, -35, d * 5, -30); ctx.closePath(); FX.ink(ctx, '#fff0d0', 1.8, INK); } eyes(ctx, 5.4, -20, 4.2, lx, ly, true); ctx.beginPath(); ctx.moveTo(-7 + lx, -11); ctx.lineTo(7 + lx, -11); ctx.lineTo(4 + lx, -7); ctx.lineTo(-4 + lx, -7); ctx.closePath(); FX.ink(ctx, '#3a0a18', 1.2, INK); ctx.fillStyle = '#fff'; for (const d of [-4, 4]) { FX.poly(ctx, [d - 2 + lx, -11, d + 2 + lx, -11, d + lx, -15]); ctx.fill(); } if (boss) { FX.poly(ctx, [-9, -30, -10, -40, -4, -35, 0, -43, 4, -35, 10, -40, 9, -30]); FX.ink(ctx, '#ffd040', 1.9, INK); } }
  }
  function flames(ctx, s, t) {
    const lit = new Map(); for (const f of s.flames) lit.set(Math.floor(f.x) + ',' + Math.floor(f.y), Math.max(f.t, lit.get(Math.floor(f.x) + ',' + Math.floor(f.y)) || 0));
    for (const [c, w, j] of [['#ff5a1a', 27, 3], ['#ffb02a', 18, 2.4], ['#fff6c8', 9, 1.5]]) { ctx.fillStyle = ctx.strokeStyle = c; for (const [k, left] of lit) { const [x, y] = k.split(',').map(Number), a = FX.clamp(left / 0.4, 0, 1), X = OX + (x + 0.5) * C, Y = OY + (y + 0.5) * C - 3; ctx.lineWidth = w * a * (1 + Math.sin(t * 40 + x + y) * 0.06 * j); for (const [dx, dy] of [[1, 0], [0, 1]]) if (lit.has((x + dx) + ',' + (y + dy))) { ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + dx * C, Y + dy * C); ctx.stroke(); } FX.disc(ctx, X, Y, w * 0.56 * a + Math.sin(t * 30 + x * 3) * j * a); ctx.fill(); } }
    for (const [k, left] of lit) { const [x, y] = k.split(',').map(Number); FX.glow(ctx, OX + (x + 0.5) * C, OY + (y + 0.5) * C, 54, '#ff7a1a', 0.6 * FX.clamp(left / 0.4, 0, 1)); }
  }

  // ---------- play view ----------
  function react(s) {
    if (!prev || prev.grid !== s.grid) { prev = { grid: s.grid, cells: s.grid.map(r => r.slice()), bombs: [], foes: [], picks: [], up: s.players.map(p => p.alive) }; FX.clear(); shake = 0; }
    const L = LOOK[s.world], at = (x, y) => [OX + x * C, OY + y * C];
    s.grid.forEach((r, y) => r.forEach((c, x) => { if (prev.cells[y][x] === 2 && c === 0) { const [X, Y] = at(x + 0.5, y + 0.5); FX.burst(9, 150, { kind: 'chunk', x: X, y: Y, life: 0.6, size: 4, color: L.crate[x % 2], g: 340 }); } prev.cells[y][x] = c; }));
    for (const b of prev.bombs) if (!s.bombs.includes(b)) { const [X, Y] = at(b.x + 0.5, b.y + 0.5); shake = 7; FX.burst(14, 240, { kind: 'spark', x: X, y: Y, life: 0.45, size: 4, color: '#ffd060' }); FX.burst(6, 60, { kind: 'smoke', x: X, y: Y, life: 0.8, size: 10, grow: 26, color: '#4a4650', alpha: 0.4 }); FX.emit({ kind: 'ring', x: X, y: Y, life: 0.35, size: 10, grow: 230, color: '#fff0c0' }); }
    for (const m of prev.foes) if (!m.alive) { const [X, Y] = at(m.x, m.y); FX.burst(16, 170, { kind: 'chunk', x: X, y: Y, life: 0.6, size: 4, color: DATA.monsters[m.type].color, g: 260 }); FX.emit({ kind: 'text', str: '+' + DATA.monsters[m.type].score, x: X, y: Y - 14, vx: 0, vy: -40, life: 0.9, size: 17, color: '#ffe27a' }); }
    for (const b of prev.picks) if (!s.bonuses.includes(b) && b.t > 0.1) { const [X, Y] = at(b.x, b.y); FX.burst(12, 130, { kind: 'spark', x: X, y: Y, life: 0.45, size: 3, color: '#ffe27a' }); }
    s.players.forEach((p, i) => { if (prev.up[i] && !p.alive) { const [X, Y] = at(p.x, p.y); shake = 10; FX.burst(18, 190, { kind: 'chunk', x: X, y: Y, life: 0.7, size: 4, color: i ? '#e84a8a' : '#2f86e8', g: 300 }); } prev.up[i] = p.alive; });
    prev.bombs = s.bombs.slice(); prev.foes = s.monsters.filter(m => m.alive); prev.picks = s.bonuses.slice();
  }

  function arena(ctx, v, s) {
    react(s); const L = LOOK[s.world]; shake = Math.max(0, shake - v.dt * 26); ctx.save(); if (!v.calm) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    ctx.drawImage(FX.layer('ground' + s.world, v.w, v.h, (g, w, h) => ground(g, w, h, v, L, s.world * 9)), v.x, v.y, v.w, v.h);
    const rows = Array.from({ length: GH }, () => []), add = (y, f) => rows[FX.clamp(Math.floor(y), 0, GH - 1)].push({ y, f }), put = (x, y, f) => { ctx.save(); ctx.translate(OX + x * C, OY + y * C); f(); ctx.restore(); };
    for (const b of s.bonuses) if (!(b.t < 4 && Math.floor(b.t * 6) % 2)) add(b.y, () => put(b.x, b.y, () => { FX.shadow(ctx, 0, 13, 10, 4, 0.3); ctx.translate(0, -3 + Math.sin(v.t * 4 + b.x) * 2); bonus(ctx, b.name, v.t); }));
    for (const b of s.bombs) add(b.y + 0.5, () => put(b.x + 0.5, b.y + 0.5, () => bomb(ctx, v.t, b.fuse, b.timeBomb ? DATA.physics.timeBombFuse : DATA.physics.bombFuse)));
    for (const m of s.monsters) if (m.alive) add(m.y, () => { const p = s.players[0], d = Math.hypot(p.x - m.x, p.y - m.y) || 1, k = m.type === 'boss' ? 1.55 : 1; put(m.x, m.y + 0.36, () => { if (m.type === 'boss') FX.glow(ctx, 0, -20, 60, '#ff3a30', 0.4); ctx.scale(k, k); monster(ctx, m, v.t, (p.x - m.x) / d * 1.6, (p.y - m.y) / d * 1.2); if (m.hitT > 0) FX.glow(ctx, 0, -14, 30, '#ffffff', 1); if (m.hp < m.maxHp) FX.bar(ctx, -14, -48, 28, 6, m.hp / m.maxHp, ['#ffb060', '#d8301c']); }); });
    s.players.forEach((p, i) => { if (p.alive) add(p.y, () => put(p.x, p.y + 0.38, () => {
      const o = FX.mem(p), mv = o.x !== undefined && Math.hypot(p.x - o.x, p.y - o.y) > 0.004; o.x = p.x; o.y = p.y; ctx.globalAlpha = p.ghost ? 0.5 : p.spawnT > 0 && Math.floor(p.spawnT * 8) % 2 ? 0.45 : 1; if (p.ghost) FX.glow(ctx, 0, -16, 40, '#b87aff', 0.9); kid(ctx, v.t, p.dir, mv, i === 1); ctx.globalAlpha = 1;
      if (p.shield) { FX.disc(ctx, 0, -17, 21, 25); ctx.fillStyle = 'rgba(255,220,100,.2)'; ctx.fill(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.6; ctx.stroke(); } if (s.mode === 'battle') FX.text(ctx, 'P' + (i + 1), 0, -50, { size: 13, font: FONT, line: INK, width: 4 });
    })); });
    for (let y = 0; y < GH; y++) { for (let x = 0; x < GW; x++) { const c = s.grid[y][x]; if (!c) continue; const X = OX + x * C, Y = OY + y * C; if (c === 1) wall(ctx, X, Y, L, FX.rnd(x * 3 + y * 5)); else crate(ctx, X, Y, L); } if (y === GH - 1) flames(ctx, s, v.t); rows[y].sort((a, b) => a.y - b.y).forEach(o => o.f()); }
    FX.particles(ctx); ctx.restore(); if (!v.calm && s.world !== 0) for (let i = 0; i < 26; i++) { const up = s.world === 4 || s.world === 2, q = (FX.rnd(i) + v.t * (0.03 + FX.rnd(i + 4) * 0.05)) % 1, x = v.x + ((FX.rnd(i + 9) * v.w + Math.sin(v.t + i) * 14) % v.w), y = v.y + (up ? 1 - q : q) * v.h; FX.disc(ctx, x, y, 1.4 + FX.rnd(i) * 2.2); ctx.fillStyle = ['', '#ffffff', 'rgba(190,245,255,.55)', 'rgba(255,236,180,.6)', '#ff9a4a'][s.world]; ctx.fill(); } FX.vignette(ctx, 0.45, '#0a0612');
  }

  // ---------- screens ----------
  const say = (ctx, str, x, y, o) => FX.text(ctx, str, x, y, Object.assign({ font: FONT, line: INK, width: 5 }, o));
  function hud(ctx, v, s) {
    const L = v.x + 14, R = v.x + v.w - 14, T = v.y + 10, p = s.players[0]; FX.box(ctx, v.x - 6, v.y - 6, v.w + 12, 56, 6); ctx.fillStyle = 'rgba(22,16,32,.72)'; ctx.fill();
    say(ctx, DATA.worlds[s.world].name, VW / 2, T + 10, { size: 19 }); say(ctx, s.mode === 'battle' ? 'Last one standing wins' : s.stage === 3 ? 'Boss stage' : `Stage ${s.stage + 1} of 4`, VW / 2, T + 29, { size: 12, width: 3, color: '#ffe27a' });
    if (s.mode === 'normal') { for (let i = 0; i < Math.min(5, s.lives); i++) { ctx.save(); ctx.translate(L + 10 + i * 21, T + 33); ctx.scale(0.68, 0.68); kid(ctx, 0, { x: 0, y: 1 }, false, false); ctx.restore(); } } say(ctx, String(s.score), R, T + 11, { size: 22, align: 'right', color: '#ffe27a' }); if (s.mode === 'normal') say(ctx, s.monsters.filter(m => m.alive).length + ' monsters', R, T + 30, { size: 12, align: 'right', width: 3 });
    const y = v.y + v.h - 18, chips = [['Bombs', `${p.maxBombs - p.activeBombs}/${p.maxBombs}`], ['Flames', p.maxFlame], ['Speed Up', '×' + p.speedMul.toFixed(1)]].concat(p.superman ? [['Iron Skin', '']] : [], p.shield ? [['Shield', '']] : [], p.timeBombReady ? [['Time Bomb', '']] : []);
    let x = L + 12; for (const [n, q] of chips) { ctx.save(); ctx.translate(x, y); ctx.scale(0.72, 0.72); bonus(ctx, n, v.t); ctx.restore(); if (q !== '') say(ctx, String(q), x + 14, y, { size: 14, align: 'left', width: 4 }); x += q === '' ? 28 : 58; }
    if (s.msgT > 0 && s.phase === 'play') say(ctx, s.msg, VW / 2, OY + GH * C - 12, { size: 18, color: '#ffe27a', fit: 260 }); if (s.phase === 'clear') { ctx.save(); ctx.translate(VW / 2, VH / 2); ctx.rotate(-0.05); const k = 1 + Math.max(0, 0.25 - s.clearT) * 3; ctx.scale(k, k); say(ctx, 'STAGE CLEAR!', 0, 0, { size: 60, color: '#ffe27a', width: 14 }); ctx.restore(); }
  }
  function logo(ctx, x, y, k) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.04); const big = (str, py, size, cols) => { FX.text(ctx, str, 0, py + 6, { font: FONT, weight: 800, size, color: INK, line: INK, width: 22 }); FX.text(ctx, str, 0, py, { font: FONT, weight: 800, size, color: FX.fade(ctx, 0, py - size / 2, 0, py + size / 2, cols), line: '#5a1c18', width: 9 }); }; big('CRATE', -42, 80, ['#ffe6a0', '#e08a3a']); big('AND FUSE', 34, 72, ['#fff3a0', '#ff7a1a', '#e82a2a']); ctx.restore(); }
  function title(ctx, v, s) {
    const i = s.sel || 0, L = LOOK[i], t = v.t; ctx.drawImage(FX.layer('title' + i, v.w, v.h, (g, w, h) => { g.save(); g.fillStyle = FX.fade(g, 0, 0, 0, h, L.out); g.fillRect(0, 0, w, h); g.restore(); const gr = g.createRadialGradient(w / 2, h * 0.42, 20, w / 2, h * 0.42, 420); gr.addColorStop(0, L.glow); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = 0.5; g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.translate(-v.x, -v.y); for (let k = 0; k < 26; k++) deco(g, L.deco, v.x + k / 25 * v.w, 300 + FX.rnd(k) * 16, 1.3 + FX.rnd(k + 3) * 0.7, FX.rnd(k)); g.fillStyle = L.floor[0]; g.beginPath(); g.ellipse(VW / 2, 560, v.w * 0.75, 262, 0, 0, TAU); g.fill(); g.fillStyle = L.floor[1]; g.beginPath(); g.ellipse(VW / 2, 590, v.w * 0.7, 262, 0, 0, TAU); g.fill(); }), v.x, v.y, v.w, v.h);
    const at = (x, y, k, f) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); f(); ctx.restore(); }; at(58, 330, 1.7, () => crate(ctx, 0, 0, L)); at(112, 338, 1.5, () => crate(ctx, 0, 0, L)); at(86, 286, 1.4, () => crate(ctx, 0, 0, L)); at(512, 332, 1.7, () => crate(ctx, 0, 0, L)); at(220, 368, 2.2, () => bomb(ctx, t, 1.2 + Math.sin(t), 2.2));
    at(320, 388, 2.9, () => kid(ctx, t, { x: 0.3, y: 1 }, false, false)); at(432, 384, 2.5, () => monster(ctx, { type: 'imp' }, t, -1.5, 0)); at(542, 326, 1.9, () => monster(ctx, { type: 'blob' }, t, -1.5, 0.5)); if (s.modeSel) at(378, 396, 2.4, () => kid(ctx, t + 1, { x: -0.5, y: 1 }, false, true)); FX.vignette(ctx, 0.55, '#0a0612'); logo(ctx, VW / 2, 112, 1); say(ctx, 'Light it. Run. Repeat.', VW / 2, 198, { size: 18 });
    DATA.worlds.forEach((w, k) => { const x = 24 + k * 119, on = k === i; FX.box(ctx, x, 414 - (on ? 5 : 0), 113, 44, 10); FX.ink(ctx, on ? FX.fade(ctx, 0, 410, 0, 458, ['#ffd04a', '#f0801a']) : 'rgba(22,16,32,.82)', on ? 3 : 2, on ? '#fff' : 'rgba(255,255,255,.35)'); say(ctx, w.name, x + 56.5, 436 - (on ? 5 : 0), { size: 14, width: 4, fit: 100 }); });
    ['Solo', 'Battle for two'].forEach((n, k) => { const x = VW / 2 - 150 + k * 154, on = k === (s.modeSel || 0); FX.box(ctx, x, 468, 146, 30, 15); FX.ink(ctx, on ? '#e83a4a' : 'rgba(22,16,32,.82)', 2, on ? '#fff' : 'rgba(255,255,255,.35)'); say(ctx, n, x + 73, 483, { size: 15, width: 3 }); });
    say(ctx, 'Press Enter to start', VW / 2, 518, { size: 20, color: '#ffe27a' }); say(ctx, 'Up/Down: world   Left/Right: mode   Player 1: arrows + Space   Player 2: WASD + E', VW / 2, 543, { size: 12, width: 3, fit: 610 });
  }
  function panel(ctx, v, head, color, rows) { ctx.fillStyle = 'rgba(14,8,22,.66)'; ctx.fillRect(v.x, v.y, v.w, v.h); ctx.save(); ctx.translate(VW / 2 - 190, VH / 2 - 110); FX.box(ctx, 0, 0, 380, 220, 10); FX.ink(ctx, '#c88a48', 5, INK); for (let i = 0; i < 4; i++) { FX.box(ctx, 8, 8 + i * 51, 364, 48, 5); FX.ink(ctx, i % 2 ? '#b87a3c' : '#c4863f', 2, '#7a4a24'); } ctx.restore(); say(ctx, head, VW / 2, VH / 2 - 54, { size: 40, color, width: 9, fit: 340 }); rows.forEach((r, i) => say(ctx, r, VW / 2, VH / 2 + 8 + i * 44, { size: i ? 18 : 26 })); }

  function draw(ctx, s) {
    const v = FX.begin(ctx, VW, VH); if (s.phase === 'title' || !s.grid) { prev = null; title(ctx, v, s); return; } arena(ctx, v, s); if (s.phase === 'play' || s.phase === 'clear') { hud(ctx, v, s); return; }
    if (s.phase === 'world') panel(ctx, v, DATA.worlds[s.world].name, '#ffe27a', [s.mode === 'battle' ? 'Battle for two' : `Stage ${s.stage + 1} of 4`, 'Enter to begin']); else panel(ctx, v, s.phase === 'win' ? 'All worlds cleared!' : s.mode === 'battle' ? (s.players[0].alive ? 'Player 1 wins!' : 'Player 2 wins!') : 'Game over', s.phase === 'win' || s.mode === 'battle' ? '#ffe27a' : '#ff9a8a', ['Score ' + s.score, 'Enter for title']);
  }
  return { draw, VW, VH };
})();
