# Crate and Fuse

![Concept art: A little bomber sprints from a cross-shaped blast tearing through crates as a brute stomps closer.](docs/concept-art.svg)

Drop bombs, chain blasts, collect eight bonuses and clear five worlds of grid-based monster mazes.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://crate-and-fuse.vercel.app

![crate-and-fuse Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, sim.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["deco, ground, cube, create"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Faithful bonus set** — all eight readme bonuses:
  Speed Up (+15% speed), Iron Skin (push blocks), Shield
  (absorbs one hit), Ghost (walk through destructible
  blocks, untouchable, fire to re-solidify), Bombs (+1
  concurrent bomb), Flames (+1 blast radius), Time Bomb
  (next bomb gets a short fuse), and Life.
- **Bomb & flame engine** — place up to N bombs, each fusing
  for ~2.2 seconds into a cross-shaped blast that stops at
  walls, breaks destructible blocks, and may drop a bonus.
- **Monster AI** — blobs, imps, and brutes chase the player
  with per-type speed/HP; each world's stage 4 spawns a big
  boss with a health bar.
- **Five worlds** — Forest, Snow, Water, Desert, and Volcano
  themes with distinct palettes and escalating monster
  mixes, three stages plus a boss apiece.
- **Two modes** — normal mode (versus monsters, 3 lives) and
  a two-player local battle mode on randomized levels, last
  player standing wins, matching the readme's normal/battle
  split.
- **Headless-testable sim** — `tests/smoke.js` runs 26 checks
  under Node covering level generation, movement, bombs,
  flames, every bonus, shield/ghost/superman rules, battle
  resolution, stage progression, and a long stability run.
- **Zero dependencies** — plain HTML5 canvas and vanilla JS.

## How to play / controls

Open `game/index.html` directly in any modern browser — no
server required.

On the title screen, **arrow up/down** selects a world,
**arrow left/right** toggles Normal/Battle mode, and
**Enter** starts.

| Action | Player 1 | Player 2 (battle) |
|---|---|---|
| Move | Arrow keys | W/A/S/D |
| Place bomb / re-solidify ghost | Space or Z | E |
| Quit to title | Escape | — |

In normal mode you have three lives; monsters touch-kill you
unless you have Shield or Ghost. Clear every monster to
advance — stage 4 of each world is the boss. Clearing the
Volcano boss wins the game. In battle mode both players share
a randomized level with no monsters; the last one standing
takes the win.

## Getting started

1. Clone or download this repository.
2. Open `game/index.html` in a browser, or run
   `python3 -m http.server` inside `game/` and visit
   `http://localhost:8000`.
3. Pick a world and mode, press Enter, and play.

To verify the simulation without a browser:

```
node game/tests/smoke.js
```

To lint all JavaScript:

```
for f in game/js/*.js game/tests/*.js; do node --check "$f"; done
```

## Game content

Each world generates a 15×13-cell arena with border walls,
periodic pillars, and roughly half the interior as
destructible blocks. Stages 1–3 field 3–10 monsters of
escalating mix; stage 4 is the boss. Destroyed blocks drop
bonuses at roughly a 28% rate, feeding the classic
grid-bomber power curve: more bombs, longer flames, more
speed, block-pushing, shielding, and ghosting. The HUD shows
score, lives, remaining monsters, and your current
bomb/flame/speed stats.

## Project structure

```
game/            Playable browser game (static site)
  index.html     Entry point
  css/style.css  Page styling
  js/data.js     Worlds, monsters, bonuses, physics constants
  js/sim.js      Grid sim: bombs, flames, monsters, bonuses, modes
  js/render.js   Canvas renderer: tiles, entities, HUD, screens
  js/game.js     Input shell and animation loop
  tests/smoke.js Headless Node smoke test (26 checks)
wiki/            Documentation wiki (open wiki/index.html)
  01-overview.md … 06-faq.md
docs/            Build plan, playtest notes, known issues
TITLE.txt        Canonical game title
DESCRIPTION.txt  One-line repo description
TOPICS.txt       GitHub topics
LICENSE          MIT license
TODO.md          Future work
BUILD_COMMANDS.txt  Lint/smoke commands used by the build gate
```

## Roadmap / known issues

See `docs/KNOWN_ISSUES.md` and `TODO.md`.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
