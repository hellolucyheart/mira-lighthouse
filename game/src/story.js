// story.js — every word spoken in the game. One job: the script.
// Barnaby the old sailor remembers what Mira has done: his lines change with
// the flags the world keeps (met, chest opened, lamp oiled, lamp lit), so the
// scene is worth re-reading after each step.

export const STORY = {
  title: 'Mira and the Lighthouse',
  subtitle: 'A point and click tale — light the great lamp before dawn.',
  intro: {
    speaker: 'MIRA',
    text: 'The lamp has been dark for three nights. Father is away, the ships are coming in — and I am the only keeper left on this cliff.',
  },
  win: {
    speaker: 'MIRA',
    text: 'The light is back! Look, Barnaby — the beam is turning, the ships can see us. We did it. Dawn can come now.',
  },
};

// What Mira says when she looks at something (no item selected).
export const LOOK_LINES = {
  lamp: {
    speaker: 'MIRA',
    text: 'The great lamp — dark and cold. It needs whale oil, and the crank has not turned in years. Two jobs, then: oil, then the crank.',
  },
  lampOiled: {
    speaker: 'MIRA',
    text: 'The lamp is oiled and gleaming. Now it only needs the crank handle — Barnaby said he kept one warm all these years.',
  },
  lampLit: {
    speaker: 'MIRA',
    text: 'There it is — the beam, turning slow over the black water. Every ship for twenty miles can see home now.',
  },
  barnaby: {
    speaker: 'MIRA',
    text: 'Old Barnaby, mending his nets by the barrel as always. He has kept this light longer than I have been alive.',
  },
  chest: {
    speaker: 'MIRA',
    text: 'Father\u2019s sea-chest, iron-bound and locked. The oil can should be inside — if I can open it.',
  },
  chestOpen: {
    speaker: 'MIRA',
    text: 'The sea-chest stands open. Salt, rope, and the smell of whale oil — everything a keeper needs.',
  },
  hook: {
    speaker: 'MIRA',
    text: 'A brass key hangs on the hook by the cottage door, catching the moonlight. Father always left it there.',
  },
  hookEmpty: {
    speaker: 'MIRA',
    text: 'The hook by the door is empty now. The brass key is in my pocket, where it belongs.',
  },
  door: {
    speaker: 'MIRA',
    text: 'The cottage door, warm lamplight behind it. Home — but there is no time to go inside tonight.',
  },
  boat: {
    speaker: 'MIRA',
    text: 'Barnaby\u2019s rowboat, pulled up above the tide line. He rowed out to the wreck in worse weather than this, or so he says.',
  },
};

// Barnaby remembers: each visit picks the line that matches what Mira has done.
export function barnabyLine(flags) {
  if (flags.lampLit) {
    return {
      speaker: 'BARNABY',
      text: 'There she goes, love — turning like she did when your father was a boy. You kept the light. That is the whole job, and you did it.',
    };
  }
  if (flags.lampOiled) {
    return {
      speaker: 'BARNABY',
      text: 'You got the oil in, then! Here — take my crank handle. I kept it oiled and warm by the stove all these years, for a night like this. The lamp is waiting.',
    };
  }
  if (flags.chestOpen) {
    return {
      speaker: 'BARNABY',
      text: 'The chest is open, good. Pour that oil into the lamp, slow and steady — then come back to me. The crank handle is mine to give, not yours to find.',
    };
  }
  if (flags.metBarnaby) {
    return {
      speaker: 'BARNABY',
      text: 'Still here, love? The oil can is in your father\u2019s sea-chest, and the chest key hangs on the hook by the cottage door. Go on — the tide waits for no keeper.',
    };
  }
  return {
    speaker: 'BARNABY',
    text: 'Three nights dark, and now it falls to you, Mira. The lamp needs whale oil — the can is locked in your father\u2019s sea-chest, and the key hangs on the hook by the door. Mind the crank after: it has not turned in years.',
  };
}

// What the game says when an action cannot work yet, or the wrong item is used.
export const DENIED_LINES = {
  chestLocked: {
    speaker: 'MIRA',
    text: 'Locked tight. The brass key on the hook by the cottage door should fit — Father always left it there.',
  },
  lampNeedsOil: {
    speaker: 'MIRA',
    text: 'The lamp is dry as bone. Oil first — the can is in the sea-chest. The crank can wait until the lamp can drink.',
  },
  lampNeedsCrank: {
    speaker: 'MIRA',
    text: 'Oiled and ready — but the crank handle is missing. Barnaby said he kept one. I should ask him.',
  },
  wrongItemOnLamp: {
    speaker: 'MIRA',
    text: 'That will not light the lamp. It needs oil first, then the crank.',
  },
  wrongItemOnChest: {
    speaker: 'MIRA',
    text: 'That does not fit the sea-chest. Only the brass key will turn that lock.',
  },
  wrongItemOnBarnaby: {
    speaker: 'BARNABY',
    text: 'Keep that, love — I need nothing but a lit lamp and a mended net.',
  },
  alreadyHave: {
    speaker: 'MIRA',
    text: 'I already have that. No need to take it twice.',
  },
};

// Short lines for the small victories along the chain.
export const SUCCESS_LINES = {
  tookKey: {
    speaker: 'MIRA',
    text: 'The brass key, warm from the cottage wall. This opens Father\u2019s sea-chest.',
  },
  chestUnlocked: {
    speaker: 'MIRA',
    text: 'The key turns! Inside: rope, salt — and the whale-oil can, full to the brim.',
  },
  tookOil: {
    speaker: 'MIRA',
    text: 'The oil can, heavy and sloshing. The lamp has been thirsty for three nights.',
  },
  oilPoured: {
    speaker: 'MIRA',
    text: 'Slow and steady — the lamp drinks the oil, and the wick darkens, ready. Now the crank.',
  },
  gotCrank: {
    speaker: 'MIRA',
    text: 'Barnaby\u2019s crank handle, still warm from his stove. This is the last piece.',
  },
  lampLit: {
    speaker: 'MIRA',
    text: 'The crank turns — the lamp catches — and the whole cliff turns gold. The light is back!',
  },
};
