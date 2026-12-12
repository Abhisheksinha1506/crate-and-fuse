# Build Plan — Crate and Fuse

## Gold facts (readme)

- 1-5 players; normal mode (vs monsters) or battle mode
  (vs friends, randomized levels).
- Lay bombs, kill opponents, pick up bonuses; hazards:
  monsters, other players' bombs, mines.
- Five worlds — Forest, Snow, Water, Desert, Volcano — 20
  levels + one big boss each.
- Requires 486dx66/VGA/1MB; AdLib/SB sound optional.

## Approach

Original canvas grid-bomber clone, vanilla JS, zero deps:
grid sim with destructible blocks, bomb fuse->cross flames,
8 bonus types, monster chase AI, 5 worlds x (3 stages +
boss), normal + 2-player battle. 26 headless smoke checks.
