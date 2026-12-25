# lantern-vale-open-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/xtawa/lantern-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/xtawa/lantern-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Lantern Vale** — an open-world lantern quest in the browser. A storm has snuffed the five beacons of a small island on festival eve. Cross the vale on foot, on Pip the horse and by Pell's boat; follow the amber festival route from Emberwick Village to Windmill Hill, the Star Observatory, the Sky Shrine, Gull Lighthouse and the harbour; gather golden motes, read lore stones, hear the villagers out — and light every beacon before the festival.

![Lantern Vale — the festival route, quest card, compass and minimap](screenshots/1-cover.jpg)

## Play

- **W A S D / arrows** — walk the vale (or click to walk there)
- **Shift** — sprint, watching the stamina ribbon
- **E** — talk to villagers, read lore stones, light a beacon
- **F** — ride Pip the horse, or sail the boat across Mirror Lake
- **M** — open the island map (landmarks appear as you discover them)
- **Mouse** — look around; the camera leans toward your cursor
- **N** — skip to dusk or dawn · **P** pause · **R** restart

The island runs on a full day-night cycle with drifting cloud shadows, soft rain showers, fireflies at dusk, deer that shy from a gallop, ducks with right of way, and synthesized WebAudio birdsong, crickets and lantern chimes. Every run with the same seed grows the same island (`?seed=` changes it).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step and no network: `game/` is plain static files (canvas 2D, ES modules split by job — `world.js` simulates, `terrain.js` paints the island, `render.js` draws the living world, `hud.js` is the interface). Screenshots in `screenshots/` are real renders staged through `?shot=cover|title|dusk|map` (see `shots.json`). `main.ts` hands the game and screenshots in with the make.fun dossier library in `vendor/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6jfe075h&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
