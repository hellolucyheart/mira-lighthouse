// world.js — the rules of Mira and the Lighthouse. One job: the state machine.
// It owns the hotspots, the inventory, the flags Barnaby remembers, Mira's walk
// to a hotspot and the action that fires when she arrives. It draws nothing and
// knows nothing about the canvas: render.js reads this state.

import { ARRIVE_DISTANCE, FIELD, GROUND_Y, WALK_MAX_X, WALK_MIN_X, WALK_SPEED } from './config.js';
import { DENIED_LINES, LOOK_LINES, SUCCESS_LINES, STORY, barnabyLine } from './story.js';

// The items, in the order they enter the game.
export const ITEMS = {
  lantern: { id: 'lantern', name: 'Lantern', blurb: 'Mira\u2019s own lantern, lit and warm.' },
  brassKey: { id: 'brassKey', name: 'Brass Key', blurb: 'The key from the hook by the cottage door.' },
  oilCan: { id: 'oilCan', name: 'Oil Can', blurb: 'Whale oil, full to the brim.' },
  crank: { id: 'crank', name: 'Crank Handle', blurb: 'Barnaby\u2019s crank handle, warm from his stove.' },
};

// Hotspots: where they are on the 1280x720 field, where Mira stands to use them,
// and what the cursor says about them.
export const HOTSPOTS = [
  {
    id: 'lamp',
    name: 'the great lamp',
    x: 1065, y: 150, radius: 64,
    standX: 1010,
    verbs: { look: 'Look at', use: 'Use' },
  },
  {
    id: 'barnaby',
    name: 'Barnaby',
    x: 300, y: 470, radius: 58,
    standX: 400,
    verbs: { look: 'Look at', use: 'Talk to' },
  },
  {
    id: 'chest',
    name: 'the sea-chest',
    x: 185, y: 520, radius: 52,
    standX: 260,
    verbs: { look: 'Look at', use: 'Open' },
  },
  {
    id: 'hook',
    name: 'the brass key',
    x: 560, y: 420, radius: 34,
    standX: 560,
    verbs: { look: 'Look at', use: 'Take' },
  },
  {
    id: 'door',
    name: 'the cottage door',
    x: 655, y: 470, radius: 56,
    standX: 655,
    verbs: { look: 'Look at', use: 'Look at' },
  },
  {
    id: 'boat',
    name: 'the rowboat',
    x: 880, y: 545, radius: 52,
    standX: 880,
    verbs: { look: 'Look at', use: 'Look at' },
  },
];

export function createWorld(seed = 7) {
  const world = {
    seed,
    screen: 'title', // title | play | win
    timeMs: 0,
    miraX: 640,
    miraFacing: 1, // 1 right, -1 left
    miraWalking: false,
    walkTargetX: null,
    pendingAction: null, // { hotspotId, itemId } — fires when Mira arrives
    selectedItemId: null,
    inventory: [ITEMS.lantern.id],
    flags: {
      metBarnaby: false,
      hasKey: false,
      chestOpen: false,
      hasOil: false,
      lampOiled: false,
      hasCrank: false,
      lampLit: false,
    },
    dialogue: null, // { speaker, text, untilMs }
    hoveredHotspotId: null,
    focusedHotspotId: null, // Tab cycling
    actionsTaken: 0,
    startedAtMs: null,
    finishedAtMs: null,
    litAtMs: null,
    playSeconds: 0,
    beamAngle: -0.5,
  };
  return world;
}

export function startGame(world) {
  world.screen = 'play';
  world.startedAtMs = world.timeMs;
  world.dialogue = { ...STORY.intro, untilMs: world.timeMs + 9000 };
}

export function restartGame(world) {
  const fresh = createWorld(world.seed);
  fresh.screen = 'play';
  fresh.startedAtMs = fresh.timeMs;
  Object.assign(world, fresh);
  world.dialogue = { ...STORY.intro, untilMs: world.timeMs + 9000 };
}

function say(world, line, holdMs = 6500) {
  world.dialogue = { speaker: line.speaker, text: line.text, untilMs: world.timeMs + holdMs };
}

function hasItem(world, itemId) {
  return world.inventory.includes(itemId);
}

function giveItem(world, itemId) {
  if (!hasItem(world, itemId)) world.inventory.push(itemId);
}

function takeItem(world, itemId) {
  world.inventory = world.inventory.filter((id) => id !== itemId);
  if (world.selectedItemId === itemId) world.selectedItemId = null;
}

export function hotspotById(id) {
  return HOTSPOTS.find((h) => h.id === id) || null;
}

// The hotspot under a point, or null. Hotspots are circles on the field.
export function hotspotAt(x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const hotspot of HOTSPOTS) {
    const dx = x - hotspot.x;
    const dy = y - hotspot.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance <= hotspot.radius && distance < bestDistance) {
      best = hotspot;
      bestDistance = distance;
    }
  }
  return best;
}

// What the cursor says over a hotspot: the verb, then the name.
export function cursorLabelFor(world, hotspot) {
  if (!hotspot) return null;
  const item = world.selectedItemId ? ITEMS[world.selectedItemId] : null;
  if (item) return `Use ${item.name} on ${hotspot.name}`;
  if (hotspot.id === 'barnaby') return 'Talk to Barnaby';
  if (hotspot.id === 'hook' && !world.flags.hasKey) return 'Take the brass key';
  if (hotspot.id === 'chest' && !world.flags.chestOpen) return 'Open the sea-chest';
  if (hotspot.id === 'lamp') return 'Look at the great lamp';
  return `Look at ${hotspot.name}`;
}

// Click a hotspot: Mira walks to its stand point, then the action fires.
export function clickHotspot(world, hotspot) {
  if (world.screen !== 'play' || world.flags.lampLit) return;
  const targetX = Math.max(WALK_MIN_X, Math.min(WALK_MAX_X, hotspot.standX));
  world.walkTargetX = targetX;
  world.pendingAction = { hotspotId: hotspot.id, itemId: world.selectedItemId };
  world.miraWalking = true;
}

// Click empty ground: just walk there.
export function clickGround(world, x) {
  if (world.screen !== 'play' || world.flags.lampLit) return;
  world.walkTargetX = Math.max(WALK_MIN_X, Math.min(WALK_MAX_X, x));
  world.pendingAction = null;
  world.miraWalking = true;
}

// The action itself, fired when Mira arrives at the stand point.
export function performAction(world, action) {
  const { hotspotId, itemId } = action;
  world.actionsTaken += 1;
  const flags = world.flags;

  // Using an item on a hotspot. The item is put away once it is used — a
  // spent selection must never hijack the next thing the player clicks.
  if (itemId) {
    world.selectedItemId = null;
    if (hotspotId === 'lamp') {
      if (itemId === 'oilCan' && !flags.lampOiled) {
        flags.lampOiled = true;
        takeItem(world, 'oilCan');
        say(world, SUCCESS_LINES.oilPoured, 7000);
        return { sound: 'pourOil' };
      }
      if (itemId === 'crank' && flags.lampOiled && !flags.lampLit) {
        flags.lampLit = true;
        world.litAtMs = world.timeMs;
        takeItem(world, 'crank');
        say(world, SUCCESS_LINES.lampLit, 8000);
        return { sound: 'lampLit', lit: true };
      }
      if (itemId === 'crank' && !flags.lampOiled) {
        say(world, DENIED_LINES.lampNeedsOil);
        return { sound: 'denied' };
      }
      say(world, DENIED_LINES.wrongItemOnLamp);
      return { sound: 'denied' };
    }
    if (hotspotId === 'chest') {
      if (itemId === 'brassKey' && !flags.chestOpen) {
        flags.chestOpen = true;
        takeItem(world, 'brassKey');
        giveItem(world, 'oilCan');
        flags.hasOil = true;
        say(world, SUCCESS_LINES.chestUnlocked, 7000);
        return { sound: 'unlockChest' };
      }
      say(world, DENIED_LINES.wrongItemOnChest);
      return { sound: 'denied' };
    }
    if (hotspotId === 'barnaby') {
      say(world, DENIED_LINES.wrongItemOnBarnaby);
      return { sound: 'denied' };
    }
    say(world, DENIED_LINES.wrongItemOnLamp);
    return { sound: 'denied' };
  }

  // No item selected: look, talk, take or open.
  switch (hotspotId) {
    case 'lamp': {
      if (flags.lampLit) say(world, LOOK_LINES.lampLit);
      else if (flags.lampOiled) say(world, LOOK_LINES.lampOiled);
      else say(world, LOOK_LINES.lamp);
      return { sound: 'talk' };
    }
    case 'barnaby': {
      const line = barnabyLine(flags);
      if (!flags.metBarnaby) flags.metBarnaby = true;
      // Barnaby hands over the crank only once the lamp is oiled.
      if (flags.lampOiled && !flags.hasCrank && !flags.lampLit) {
        flags.hasCrank = true;
        giveItem(world, 'crank');
        say(world, { speaker: 'BARNABY', text: line.text }, 8000);
        return { sound: 'pickup', crankGiven: true };
      }
      say(world, line, 8000);
      return { sound: 'talk' };
    }
    case 'chest': {
      if (flags.chestOpen) {
        say(world, LOOK_LINES.chestOpen);
        return { sound: 'talk' };
      }
      say(world, DENIED_LINES.chestLocked);
      return { sound: 'denied' };
    }
    case 'hook': {
      if (flags.hasKey) {
        say(world, LOOK_LINES.hookEmpty);
        return { sound: 'talk' };
      }
      flags.hasKey = true;
      giveItem(world, 'brassKey');
      say(world, SUCCESS_LINES.tookKey, 7000);
      return { sound: 'pickup' };
    }
    case 'door': {
      say(world, LOOK_LINES.door);
      return { sound: 'talk' };
    }
    case 'boat': {
      say(world, LOOK_LINES.boat);
      return { sound: 'talk' };
    }
    default:
      return { sound: 'click' };
  }
}

// Advance the world one frame: walking, arrival, dialogue expiry, the beam.
export function updateWorld(world, dtMs) {
  world.timeMs += dtMs;
  if (world.screen === 'play' && world.startedAtMs !== null && !world.flags.lampLit) {
    world.playSeconds = Math.floor((world.timeMs - world.startedAtMs) / 1000);
  }

  // The beam sweeps slowly once the lamp is lit.
  if (world.flags.lampLit) {
    world.beamAngle += (dtMs / 1000) * 0.35;
  }

  // Dialogue fades on its own.
  if (world.dialogue && world.timeMs > world.dialogue.untilMs) {
    world.dialogue = null;
  }

  // Mira walks toward her target; the pending action fires on arrival.
  if (world.miraWalking && world.walkTargetX !== null) {
    const distance = world.walkTargetX - world.miraX;
    const step = WALK_SPEED * (dtMs / 1000);
    if (Math.abs(distance) <= Math.max(step, ARRIVE_DISTANCE)) {
      world.miraX = world.walkTargetX;
      world.miraWalking = false;
      world.walkTargetX = null;
      if (world.pendingAction) {
        const action = world.pendingAction;
        world.pendingAction = null;
        return performAction(world, action);
      }
      return null;
    }
    world.miraFacing = distance > 0 ? 1 : -1;
    world.miraX += Math.sign(distance) * step;
  }
  return null;
}

// The win: a beat after the lamp lights, the screen turns to dawn.
export function checkWin(world) {
  if (world.flags.lampLit && world.screen === 'play') {
    if (world.finishedAtMs === null) {
      world.finishedAtMs = world.timeMs + 2600;
    }
    if (world.timeMs >= world.finishedAtMs) {
      world.screen = 'win';
      world.dialogue = { ...STORY.win, untilMs: world.timeMs + 12000 };
      return true;
    }
  }
  return false;
}

// Inventory selection: click a slot, or press 1-4.
export function selectInventorySlot(world, index) {
  const itemId = world.inventory[index];
  if (!itemId) return;
  world.selectedItemId = world.selectedItemId === itemId ? null : itemId;
}

export { FIELD, GROUND_Y };
