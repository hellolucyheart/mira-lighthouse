// shots.js — the staged scenes the screenshots are taken from. One job: put the
// world into a fixed, deterministic state for each shot, so a screenshot is a
// real render of the game's own code at a moment worth showing.
// The URL carries ?shot=<name>&seed=<n>; main.js calls stageShot before the
// first frame. Every shot is seeded, so the same URL draws the same picture.

import { STORY, SUCCESS_LINES, barnabyLine } from './story.js';

// The shots the entry ships, in the order screenshots/ lists them.
export const SHOTS = [
  { name: '1-title.jpg', query: '?shot=title&seed=7' },
  { name: '2-play.jpg', query: '?shot=play&seed=7' },
  { name: '3-puzzle.jpg', query: '?shot=puzzle&seed=7' },
  { name: '4-win.jpg', query: '?shot=win&seed=7' },
];

function setDialogue(world, line, holdMs = 9000) {
  world.dialogue = { speaker: line.speaker, text: line.text, untilMs: world.timeMs + holdMs };
}

// Put the world in the state a shot needs. Called once, before the first frame,
// with the world's clock already running so the glints and the sea are alive.
export function stageShot(world, shotName) {
  switch (shotName) {
    case 'title': {
      // The title over the night scene: Mira by her lantern, Barnaby on his
      // barrel, the dark lighthouse waiting.
      world.screen = 'title';
      world.miraX = 640;
      world.miraFacing = 1;
      break;
    }
    case 'play': {
      // Mid-game, at the story's hinge: the brass key is taken, the chest is
      // open, and Barnaby is telling Mira where the oil is. Two objects in
      // the satchel, a dialogue line up, every hotspot glinting.
      world.screen = 'play';
      world.startedAtMs = 0;
      world.miraX = 420;
      world.miraFacing = -1;
      world.flags.metBarnaby = true;
      world.flags.hasKey = true;
      world.flags.chestOpen = true;
      world.flags.hasOil = true;
      world.inventory = ['lantern', 'oilCan'];
      world.hoveredHotspotId = 'barnaby';
      setDialogue(world, barnabyLine(world.flags));
      break;
    }
    case 'puzzle': {
      // The oil going in: Mira stands at the lighthouse foot, the lamp about
      // to drink, the crank still to come.
      world.screen = 'play';
      world.startedAtMs = 0;
      world.miraX = 1010;
      world.miraFacing = 1;
      world.flags.metBarnaby = true;
      world.flags.hasKey = true;
      world.flags.chestOpen = true;
      world.flags.hasOil = true;
      world.inventory = ['lantern', 'oilCan'];
      world.selectedItemId = 'oilCan';
      world.hoveredHotspotId = 'lamp';
      setDialogue(world, SUCCESS_LINES.oilPoured);
      break;
    }
    case 'win': {
      // The lamp lit, the beam turning, dawn breaking over the sea.
      world.screen = 'win';
      world.miraX = 1010;
      world.miraFacing = 1;
      world.flags.metBarnaby = true;
      world.flags.hasKey = true;
      world.flags.chestOpen = true;
      world.flags.hasOil = true;
      world.flags.lampOiled = true;
      world.flags.hasCrank = true;
      world.flags.lampLit = true;
      world.litAtMs = 0;
      world.timeMs = 2600;
      world.playSeconds = 187;
      world.actionsTaken = 9;
      world.inventory = ['lantern'];
      setDialogue(world, STORY.win, 12000);
      break;
    }
    default:
      break;
  }
}
