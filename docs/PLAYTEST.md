# Playtest Notes — Crate and Fuse

## Verified (headless)

`node game/tests/smoke.js` — 26/26 PASS:

- Data: 8 bonuses, 5 worlds, 4 monster types incl boss.
- Level gen: 13x15 grid, border+pillar walls, ~42 blocks,
  3+ monsters per stage, boss at stage 4.
- Movement, bomb place->fuse->explode, flame damage to
  monsters, all 8 bonuses apply, shield absorbs one hit,
  ghost phasing + fire re-solidify, superman block push,
  2-player battle last-standing, stage progression,
  7,200-frame stability run.

## Manual play notes

- Title: arrows select world, left/right toggles
  Normal/Battle, Enter starts.
- P1: arrow keys move, Space or Z places bomb (also
  re-solidifies ghost). P2 (battle): WASD + E.
- Bombs fuse ~2.2s into a cross of flames; blocks break and
  may drop a bonus; monsters chase and contact-damage.
- Clear all monsters to advance; stage 4 of each world is
  the boss. Lose all 3 lives = game over; clear Volcano
  boss = win.
- HUD shows score, lives, monster count, bomb/flame/speed
  stats, active bonus flags.

## Feel observations

- Corner spawn pockets mean up/left are walls at spawn —
  move down/right first (authentic grid-bomber layout).
- Bonus rarity (~28% per block) keeps builds meaningful
  without flooding.
