# mira-lighthouse

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/hellolucyheart/mira-lighthouse/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/hellolucyheart/mira-lighthouse/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**Mira and the Lighthouse** is an original point and click tale: the great lamp has been dark for three nights, Mira's father is away, and the ships are coming in. Walk the cliff, talk to old Barnaby — who remembers everything you have done — find the brass key, open the sea-chest, oil the lamp, and turn the crank before dawn. One painted night scene, a character who walks where you click, a dialogue line for every look and every mistake, and a satchel that fills as the story moves.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no installs, no network — the game is plain static files and runs entirely offline. Node 22 and a browser are all it needs.

## Controls

- **Walk / act:** click a glowing spot — Mira walks there first, then the action fires
- **Look around:** Tab cycles the glowing spots, Enter uses the focused one
- **Use an item:** click it in the satchel (or press 1-4), then click a spot
- **Dismiss:** Esc puts the item away and closes the dialogue · **Mute:** M · **Play again:** R

## The story in four moves

1. **Take the brass key** from the hook by the cottage door.
2. **Open the sea-chest** with it and take the whale-oil can.
3. **Oil the great lamp** — then ask Barnaby for the crank handle he kept warm.
4. **Turn the crank** and watch the beam come back over the black water.

Barnaby's lines change after every step: meet him, open the chest, oil the lamp, light it — he has a different word for each, and remembers them all.

## What is inside

- `game/` — the game itself: `index.html` and one JavaScript file per job under `src/` — `config.js` (field, tuning, palette), `random.js` (seeded RNG), `audio.js` (synthesized WebAudio sounds, no audio files), `input.js` (keyboard + mouse, edge-triggered), `story.js` (every line spoken, and Barnaby's memory), `world.js` (the rules: hotspots, satchel, flags, walking, the puzzle chain), `render.js` (the painted night cliff, lighthouse, cottage, characters, dialogue, satchel, cursor), `shots.js` (the staged scenes the screenshots were taken from) and `main.js` (the frame loop and the screens).
- `main.ts` — the program that hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game running: the title over the night scene, Barnaby's hint mid-game, the oil going into the lamp, and the lit lamp at dawn.

---

<sub>Entered on [make.fun](https://make.fun/?ref=68wvraae&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
