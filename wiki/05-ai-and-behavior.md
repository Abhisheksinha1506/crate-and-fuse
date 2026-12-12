# AI & Behavior

## AI

The readme lists "Different monster movement (+ better AI)"
as a v1.0 wishlist item — implying v0.5 monsters moved but
with rudimentary AI. No behavior details survive.

## monster AI (invented)

- Each monster picks the nearest alive player as target.
- Moves axis-separated toward the target at its type speed,
  with small per-step jitter to avoid grid-lock.
- Contact within 0.55 cells calls `hurtPlayer` (shield /
  ghost / spawn-protection rules apply).
- Boss: same chase at 1.1 cells/s, HP 8, speed ×1.5 below
  half health.
- Monsters do not avoid bombs or each other — consistent
  with "rudimentary AI" of the era.
