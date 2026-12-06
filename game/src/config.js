// config.js — the field, the tuning and the palette of Mira and the Lighthouse.
// One job: every number the rest of the game reads, in one place.

export const FIELD = { width: 1280, height: 720 };

// The ground line the characters walk on, and the walkable span of the cliff top.
export const GROUND_Y = 560;
export const WALK_MIN_X = 90;
export const WALK_MAX_X = 1190;

// How fast Mira walks, in pixels per second, and how close she must stand
// before an action fires.
export const WALK_SPEED = 230;
export const ARRIVE_DISTANCE = 14;

// Dialogue: how long a line stays up before it fades on its own (ms).
export const DIALOGUE_HOLD_MS = 6500;

// The inventory strip: where it sits and how big each slot is.
export const INVENTORY = {
  x: 340,
  y: 636,
  slot: 56,
  gap: 10,
  maxSlots: 4,
};

// Palette — a cold blue night that warms to gold when the lamp is lit.
export const PALETTE = {
  skyTop: '#0a0f1e',
  skyMid: '#16233f',
  skyHorizon: '#2c3f63',
  dawnTop: '#3a2b52',
  dawnMid: '#b4622d',
  dawnHorizon: '#f2b25c',
  sea: '#0e2233',
  seaLight: '#274b63',
  cliff: '#232c3d',
  cliffLight: '#35415a',
  cottageWall: '#8a6f52',
  cottageRoof: '#4a3226',
  windowGlow: '#ffcf7a',
  lampGold: '#ffd97a',
  lampBeam: 'rgba(255, 217, 122, 0.20)',
  cloak: '#b03040',
  cloakDark: '#7e1f2d',
  lanternGlow: 'rgba(255, 190, 90, 0.35)',
  barnabyCoat: '#2e4a6b',
  dialogueBox: 'rgba(8, 12, 24, 0.88)',
  dialogueBorder: '#c9a86a',
  hotspotGlint: '#ffe9a8',
};

// Hotspot marker pulse, in seconds per full cycle.
export const GLINT_PERIOD_S = 1.6;
