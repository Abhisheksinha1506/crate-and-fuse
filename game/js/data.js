'use strict';
const DATA = {
  // readme Bonuses section, verbatim meanings:
  bonuses: {
    'Speed Up':  { desc: 'Increase your speed.' },
    'Iron Skin': { desc: 'Give you the strength to push blocks.' },
    'Shield':    { desc: 'You survive one hit.' },
    'Ghost':     { desc: 'Walk through some blocks, cannot be killed; press fire to reappear.' },
    'Bombs':     { desc: 'Gives you one extra bomb.' },
    'Flames':    { desc: 'Gives you bombs with longer flames.' },
    'Time Bomb': { desc: 'Your bomb explodes when you release fire button.' },
    'Life':      { desc: 'Gives you an extra life.' },
  },
  // readme: five worlds, 20 levels + one big boss each (we ship 3 stages + boss per world)
  worlds: [
    { name: 'Forest World',  theme: { floor: '#1d3a1d', wall: '#0e240e', block: '#6b4a26', blockAlt: '#7d5a30', accent: '#4caf50', monster: '#d84315' } },
    { name: 'Snow World',    theme: { floor: '#dfe9f5', wall: '#9fb6cc', block: '#7d8a99', blockAlt: '#93a1b1', accent: '#42a5f5', monster: '#e65100' } },
    { name: 'Water World',   theme: { floor: '#0d2b45', wall: '#071a2c', block: '#1f5f8b', blockAlt: '#2a739f', accent: '#29b6f6', monster: '#ffca28' } },
    { name: 'Desert World',  theme: { floor: '#6b4f1d', wall: '#3d2f10', block: '#a08040', blockAlt: '#b89450', accent: '#ff9800', monster: '#c62828' } },
    { name: 'Volcano World', theme: { floor: '#2b0f0f', wall: '#140505', block: '#5c2626', blockAlt: '#703030', accent: '#ff5252', monster: '#ff1744' } },
  ],
  monsters: {
    // simple chase AI speeds in cells/sec
    blob:   { hp: 1, speed: 2.2, color: '#d84315', score: 100,  name: 'Blob' },
    imp:    { hp: 1, speed: 3.4, color: '#ffca28', score: 150,  name: 'Imp' },
    brute:  { hp: 3, speed: 1.4, color: '#6a1b9a', score: 300,  name: 'Brute' },
    boss:   { hp: 8, speed: 1.1, color: '#b71c1c', score: 2000, name: 'World Boss', scale: 1.6 },
  },
  physics: {
    cell: 40, gridW: 15, gridH: 13,
    playerSpeed: 3.4,        // cells/sec
    bombFuse: 2.2,           // seconds
    timeBombFuse: 0.9,
    flameBase: 1,            // cells of flame beyond bomb
    maxBombsBase: 1,
    maxFlameBase: 1,
    spawnProtect: 1.5,
  },
};
if (typeof module !== 'undefined') module.exports = DATA;
