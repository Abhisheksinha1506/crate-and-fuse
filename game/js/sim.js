'use strict';
// grid-bomber: grid arena, bombs/flames, bonuses, monster AI,
// 5 worlds x (3 stages + boss), normal & 2-player battle modes.
const SIM = (() => {
  const PH = () => DATA.physics;
  const T = { FLOOR: 0, WALL: 1, BLOCK: 2 };

  function create() {
    return { phase: 'title', world: 0, stage: 0, mode: 'normal',
      grid: null, players: [], monsters: [], bombs: [], flames: [],
      bonuses: [], time: 0, msg: '', msgT: 0, score: 0, lives: 3,
      clearT: 0, overT: 0, rng: 12345, timers: [] };
  }
  function rnd(s) { s.rng = (s.rng * 1103515245 + 12345) & 0x7fffffff; return s.rng / 0x7fffffff; }

  // ---- level generation ----
  function genLevel(s, worldIdx, stageIdx, mode) {
    const { gridW: W, gridH: H } = PH();
    const g = [];
    for (let y = 0; y < H; y++) {
      g.push([]);
      for (let x = 0; x < W; x++) {
        const border = x === 0 || y === 0 || x === W - 1 || y === H - 1;
        const pillar = (x % 2 === 0 && y % 2 === 0) && !border;
        g[y].push(border || pillar ? T.WALL : T.FLOOR);
      }
    }
    // destructible blocks ~52%, keep spawn zones clear
    const density = mode === 'battle' ? 0.42 : 0.5 + stageIdx * 0.03;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (g[y][x] !== T.FLOOR) continue;
      const nearSpawn = (x < 4 && y < 4) || (x > W - 5 && y > H - 5) || (x > W - 5 && y < 4) || (x < 4 && y > H - 5);
      if (!nearSpawn && rnd(s) < density) g[y][x] = T.BLOCK;
    }
    s.grid = g;
    s.players = []; s.monsters = []; s.bombs = []; s.flames = []; s.bonuses = [];
    s.time = 0; s.msg = ''; s.msgT = 0; s.clearT = 0; s.timers = [];

    const mkPlayer = (cx, cy, isP2) => ({
      x: cx + 0.5, y: cy + 0.5, dir: { x: 0, y: 0 },
      speedMul: 1, maxBombs: PH().maxBombsBase, maxFlame: PH().maxFlameBase,
      shield: false, ghost: false, alive: true, isP2,
      spawnT: PH().spawnProtect, activeBombs: 0, anim: 0,
    });
    s.players.push(mkPlayer(1, 1, false));
    if (mode === 'battle') s.players.push(mkPlayer(W - 2, H - 2, true));

    // monsters per stage (boss stage = 1 boss + adds)
    const isBoss = stageIdx === 3;
    const mdefs = DATA.monsters;
    const count = mode === 'battle' ? 0 : (isBoss ? 1 : 3 + stageIdx * 2 + worldIdx);
    const types = isBoss ? ['boss'] : (worldIdx >= 3 ? ['blob','imp','brute'] : ['blob','imp']);
    let placed = 0, guard = 0;
    while (placed < count && guard++ < 500) {
      const x = 1 + ((rnd(s) * (W - 2)) | 0), y = 1 + ((rnd(s) * (H - 2)) | 0);
      if (g[y][x] !== T.FLOOR) continue;
      if (Math.hypot(x - 1.5, y - 1.5) < 5 || Math.hypot(x - (W - 1.5), y - (H - 1.5)) < 5) continue;
      const type = isBoss ? 'boss' : types[(rnd(s) * types.length) | 0];
      const d = mdefs[type];
      s.monsters.push({ x: x + 0.5, y: y + 0.5, type, hp: d.hp, maxHp: d.hp,
        speed: d.speed * (0.9 + rnd(s) * 0.2), alive: true, anim: rnd(s) * 6, hitT: 0 });
      placed++;
    }
    s.phase = 'play';
  }

  function start(s, world, stage, mode) { s.mode = mode || 'normal'; s.world = world; s.stage = stage; genLevel(s, world, stage, s.mode); }

  // ---- helpers ----
  const cellOf = (v) => Math.floor(v);
  function tileAt(s, x, y) {
    if (x < 0 || y < 0 || x >= PH().gridW || y >= PH().gridH) return T.WALL;
    return s.grid[y][x];
  }
  function solidFor(s, who, tx, ty) {
    const t = tileAt(s, tx, ty);
    if (t === T.WALL) return true;
    if (t === T.BLOCK && !(who && who.ghost)) return true;
    // bombs are solid too
    for (const b of s.bombs) if (b.x === tx && b.y === ty) return true;
    return false;
  }
  function moveEntity(s, e, dx, dy) {
    // axis-separated move in cell units
    const nx = e.x + dx, ny = e.y;
    if (!hitsWall(s, e, nx, ny)) e.x = nx;
    const nx2 = e.x, ny2 = e.y + dy;
    if (!hitsWall(s, e, nx2, ny2)) e.y = ny2;
  }
  function hitsWall(s, e, nx, ny) {
    // check the four corners of the entity box (radius ~0.32)
    const r = 0.32;
    const pts = [[nx - r, ny - r], [nx + r, ny - r], [nx - r, ny + r], [nx + r, ny + r]];
    for (const [px, py] of pts) {
      const tx = Math.floor(px), ty = Math.floor(py);
      if (solidFor(s, e, tx, ty)) return true;
    }
    return false;
  }

  function placeBomb(s, p) {
    if (!p.alive || p.activeBombs >= p.maxBombs || p.spawnT > 0) return;
    const tx = Math.floor(p.x), ty = Math.floor(p.y);
    if (tileAt(s, tx, ty) !== T.FLOOR) return;
    for (const b of s.bombs) if (b.x === tx && b.y === ty) return;
    const timeBomb = p.timeBombReady; // set by bonus? see below
    s.bombs.push({ x: tx, y: ty, fuse: timeBomb ? PH().timeBombFuse : PH().bombFuse,
      owner: p, timeBomb: !!timeBomb });
    p.activeBombs++;
    p.timeBombReady = false;
  }

  function explode(s, b) {
    const R = b.owner ? b.owner.maxFlame : PH().maxFlameBase;
    const cells = [[b.x, b.y]];
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (const [dx, dy] of dirs) {
      for (let i = 1; i <= R; i++) {
        const tx = b.x + dx * i, ty = b.y + dy * i;
        const t = tileAt(s, tx, ty);
        if (t === T.WALL) break;
        cells.push([tx, ty]);
        if (t === T.BLOCK) {
          s.grid[ty][tx] = T.FLOOR;
          if (rnd(s) < 0.28) {
            const names = Object.keys(DATA.bonuses);
            s.bonuses.push({ x: tx + 0.5, y: ty + 0.5, name: names[(rnd(s) * names.length) | 0], t: 20 });
          }
          s.score += 50; toast(s, '+50 block');
          break; // flame stops at destroyed block
        }
      }
    }
    for (const [cx, cy] of cells) s.flames.push({ x: cx + 0.5, y: cy + 0.5, t: 0.55 });
    // bomb owner may have died already; decrement activeBombs
    if (b.owner) b.owner.activeBombs = Math.max(0, b.owner.activeBombs - 1);
  }

  function hurtPlayer(s, p, silent) {
    if (!p.alive || p.spawnT > 0 || p.ghost) return;
    if (p.shield) { p.shield = false; toast(s, 'SHIELD BLOCKED'); return; }
    p.alive = false;
    if (s.mode === 'battle') {
      const other = s.players.find(q => q !== p);
      if (other && other.alive) { endBattle(s, other); return; }
    } else {
      s.lives--;
      toast(s, 'PLAYER DOWN');
      if (s.lives <= 0) { s.phase = 'over'; s.overT = 0; return; }
      // respawn at start after delay
      setTimeoutSafe(s, () => respawn(s, p));
    }
  }
  function setTimeoutSafe(s, fn) { s.timers.push({ t: 0.8, fn }); }
  function respawn(s, p) {
    if (s.phase !== 'play' || !p) return;
    p.alive = true; p.x = 1.5; p.y = 1.5; p.spawnT = PH().spawnProtect;
    p.shield = false; p.ghost = false;
  }

  function toast(s, m) { s.msg = m; s.msgT = 1.4; }

  function applyBonus(s, p, name) {
    s.score += 100;
    if (name === 'Speed Up') p.speedMul = Math.min(1.8, p.speedMul + 0.15);
    else if (name === 'Iron Skin') p.superman = true;
    else if (name === 'Shield') p.shield = true;
    else if (name === 'Ghost') { p.ghost = true; }
    else if (name === 'Bombs') p.maxBombs = Math.min(8, p.maxBombs + 1);
    else if (name === 'Flames') p.maxFlame = Math.min(6, p.maxFlame + 1);
    else if (name === 'Time Bomb') p.timeBombReady = true;
    else if (name === 'Life') { if (s.mode !== 'battle') s.lives = Math.min(5, s.lives + 1); }
    toast(s, name.toUpperCase() + ' +100');
  }

  function killMonster(s, m) {
    m.alive = false;
    s.score += DATA.monsters[m.type].score;
    toast(s, `${DATA.monsters[m.type].name} +${DATA.monsters[m.type].score}`);
    if (s.mode === 'battle') return;
    if (!s.monsters.some(q => q.alive)) {
      s.phase = 'clear'; s.clearT = 0;
      const bonus = 500 + s.stage * 200;
      s.score += bonus; toast(s, `STAGE CLEAR +${bonus}`);
    }
  }
  function endBattle(s, winner) {
    s.phase = 'over'; s.overT = 0;
    winner === s.players[0] ? (s.score += 1000, toast(s, 'PLAYER 1 WINS +1000')) : (s.score += 500, toast(s, 'PLAYER 2 WINS +500'));
  }

  // ---- monster AI ----
  function stepMonster(s, m, dt) {
    if (!m.alive) return;
    m.anim += dt;
    if (m.hitT > 0) m.hitT -= dt;
    // target: nearest alive player (or player 1 in normal)
    let tgt = null, bd = 1e9;
    for (const p of s.players) {
      if (!p.alive) continue;
      const d = (p.x - m.x) ** 2 + (p.y - m.y) ** 2;
      if (d < bd) { bd = d; tgt = p; }
    }
    if (!tgt) return;
    const dx = tgt.x - m.x, dy = tgt.y - m.y;
    const d = Math.hypot(dx, dy) || 1;
    const sp = m.speed * (m.type === 'boss' ? (m.hp < m.maxHp / 2 ? 1.5 : 1) : 1);
    // axis-separated chase with jitter
    const jx = (rnd(s) - 0.5) * 0.3, jy = (rnd(s) - 0.5) * 0.3;
    moveEntity(s, m, (dx / d + jx) * sp * dt, 0);
    moveEntity(s, m, 0, (dy / d + jy) * sp * dt);
    // contact damage
    for (const p of s.players) {
      if (p.alive && Math.hypot(p.x - m.x, p.y - m.y) < 0.55) hurtPlayer(s, p);
    }
  }

  function step(s, inputs, dt) {
    s.time += dt;
    if (s.msgT > 0) s.msgT -= dt;
    for (let i = s.timers.length - 1; i >= 0; i--) { s.timers[i].t -= dt; if (s.timers[i].t <= 0) { const f = s.timers[i].fn; s.timers.splice(i, 1); f(); } }
    if (s.phase === 'clear') { s.clearT += dt; if (s.clearT > 2.2) advance(s); return; }
    if (s.phase === 'over') { s.overT += dt; return; }
    if (s.phase !== 'play') return;

    // ---- players ----
    for (let i = 0; i < s.players.length; i++) {
      const p = s.players[i];
      if (!p.alive) continue;
      if (p.spawnT > 0) p.spawnT -= dt;
      p.anim += dt;
      const inp = inputs[i] || {};
      const spd = PH().playerSpeed * p.speedMul;
      const mx = ((inp.r ? 1 : 0) - (inp.l ? 1 : 0));
      const my = ((inp.d ? 1 : 0) - (inp.u ? 1 : 0));
      // normalize diagonal
      const ml = Math.hypot(mx, my) || 1;
      if (mx || my) p.dir = { x: mx / ml, y: my / ml };
      moveEntity(s, p, p.dir.x * spd * dt, p.dir.y * spd * dt);
      // superman block pushing: try move into block
      if (p.superman && (mx || my)) {
        const tx = Math.floor(p.x + p.dir.x * 0.6), ty = Math.floor(p.y + p.dir.y * 0.6);
        if (tileAt(s, tx, ty) === T.BLOCK) {
          const bx = tx + Math.round(p.dir.x), by = ty + Math.round(p.dir.y);
          if (tileAt(s, bx, by) === T.FLOOR && !solidFor(s, p, bx, by)) {
            s.grid[ty][tx] = T.FLOOR; s.grid[by][bx] = T.BLOCK;
          }
        }
      }
      // fire: ghost un-ghost takes priority
      if (inp.fire) {
        if (p.ghost) { p.ghost = false; toast(s, 'SOLID AGAIN'); }
        else placeBomb(s, p);
      }
      // pickup bonuses
      for (let j = s.bonuses.length - 1; j >= 0; j--) {
        const b = s.bonuses[j];
        b.t -= dt;
        if (Math.hypot(p.x - b.x, p.y - b.y) < 0.5) {
          applyBonus(s, p, b.name);
          s.bonuses.splice(j, 1);
        } else if (b.t <= 0) s.bonuses.splice(j, 1);
      }
    }

    // ---- bombs ----
    for (let i = s.bombs.length - 1; i >= 0; i--) {
      const b = s.bombs[i];
      b.fuse -= dt;
      if (b.fuse <= 0) { explode(s, b); s.bombs.splice(i, 1); }
    }
    // ---- flames ----
    for (let i = s.flames.length - 1; i >= 0; i--) {
      const f = s.flames[i];
      f.t -= dt;
      if (f.t <= 0) { s.flames.splice(i, 1); continue; }
      for (const p of s.players) {
        if (!p.alive || p.spawnT > 0 || p.ghost) continue;
        if (Math.floor(p.x) === Math.floor(f.x) && Math.floor(p.y) === Math.floor(f.y)) hurtPlayer(s, p);
      }
      for (const m of s.monsters) {
        if (!m.alive) continue;
        if (Math.floor(m.x) === Math.floor(f.x) && Math.floor(m.y) === Math.floor(f.y)) {
          m.hp -= 1; m.hitT = 0.2;
          if (m.hp <= 0) killMonster(s, m);
        }
      }
    }
    // ---- monsters ----
    for (const m of s.monsters) stepMonster(s, m, dt);
  }

  function advance(s) {
    // stage cleared -> next stage or next world or win
    if (s.stage < 3) { s.stage++; genLevel(s, s.world, s.stage, s.mode); }
    else if (s.world < DATA.worlds.length - 1) { s.world++; s.stage = 0; genLevel(s, s.world, 0, s.mode); }
    else { s.phase = 'win'; s.overT = 0; s.score += 5000; }
  }

  return { create, start, step, genLevel, advance, tileAt, PH: () => PH() };
})();
if (typeof module !== 'undefined') module.exports = SIM;
