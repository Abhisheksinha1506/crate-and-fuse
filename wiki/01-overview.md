# Crate and Fuse — Overview

The executable and data files are gone; the readme is the design document.

## What the readme documents

- 1–5 players, **normal mode** (vs monsters) or **battle
  mode** (players vs players, randomized levels).
- Core loop: lay bombs, kill opponents, grab bonuses; dodge
  monsters, enemy bombs, mines.
- Eight bonuses: Speed Up, Iron Skin (push blocks), Shield,
  Ghost (intangible until fire), Bombs, Flames, Time Bomb.
- Five worlds — Forest, Snow, Water, Desert, Volcano — 20
  levels + one big boss each.
- v1.0 wishlist: shop, team mode, bosses, kickable bombs,
  flamethrower, hand grenade, better monster AI, highscore,
  replay rounds.
- 486dx66 / VGA / 1 MB requirements.

## The

`game/` is an original canvas grid-bomber clone: 15×13 arenas,
destructible blocks, fuse→cross flames, all eight bonuses,
monster chase AI, five worlds × (3 stages + boss), and a
two-player local battle mode. 26 headless smoke checks.
