# Game Design

## design (readme)

grid-bomber arena combat: players share a grid, place
bombs that explode into cross-shaped flames, break blocks
for bonuses, and kill monsters (normal) or each other
(battle). Five themed worlds escalate through 20 levels to a
boss. Speed, bomb count, flame length, and protection
bonuses create the power curve.

## systems

- **Grid**: 15×13 cells; border walls + even-coordinate
  pillars (indestructible) + ~50% destructible blocks;
  spawn zones kept clear.
- **Bombs**: up to `maxBombs` concurrent, 2.2 s fuse
  (0.9 s for Time Bomb), cross blast = `maxFlame` cells per
  arm, stops at walls, breaks one block layer, ~28% bonus
  drop chance.
- **Flames**: 0.55 s lifetime; damage players (shield
  absorbs one hit, ghost ignores, spawn protection 1.5 s)
  and monsters (1 HP per flame tick).
- **Bonuses**: Speed Up +15% (cap ×1.8), Iron Skin = push
  blocks, Shield, Ghost (phase through blocks, fire to
  re-solidify), Bombs +1 (cap 8), Flames +1 (cap 6),
  Time Bomb arms next bomb, Life +1 (cap 5, normal only).
- **Monsters**: chase nearest player with per-type speed/HP
  and jitter; boss hits harder with a health bar and a
  sub-half-HP speed boost.
- **Modes**: normal = 3 lives, clear-all-monsters advances
  stages, boss at stage 4, win after Volcano; battle =
  2 local players, no monsters, last standing wins.
- **Presentation**: top-down canvas, world palettes,
  HUD (score/lives/monsters/stats), toast messages.
