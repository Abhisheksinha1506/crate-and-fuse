# Known Issues — Crate and Fuse

- Battle mode supports 2 local players; readme says 1-5.
- No kickable bombs/flamethrower/grenade (v1.0 wishlist).
- No shop, team mode, highscore persistence, or replay.
- Monster AI is simple chase-with-jitter; no pathfinding or
  state machines (v1.0 promised "better AI").
- No audio — v0.5's audio status is undocumented anyway.
- Ghost bonus passes destructible blocks only (per "some
  blocks"); cannot be killed while ghosted.
- Time Bomb bonus arms the *next* bomb with a short fuse —
  approximates "explodes when you release fire".
- Mine hazard mentioned in readme is not implemented as a
  distinct entity (monster/bomb hazards cover the role).
