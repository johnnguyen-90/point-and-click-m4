// The Last Light — a point-and-click tale in one room.
// config.js: every number, colour, hotspot and line of dialogue in one place,
// so the world, the renderer and the screenshots all read the same truth.
export const VIEW = { width: 1280, height: 720 };

// Fixed step, seconds per world tick. The loop and the screenshot autopilot
// both advance the world in these steps, so a staged scene is reproducible.
export const STEP = 1 / 60;

// How many player actions the ship allows before it reaches the reef.
// The solution takes seven actions; a player who clicks at random runs out.
export const SHIP_LIMIT = 12;

// Bram walks this fast, pixels per second. A click across the room takes
// well under a second, so the game never leaves you waiting.
export const WALK_SPEED = 520;

// Bram's standing spot and the floor he walks on.
export const FLOOR_Y = 560;
export const BRAM_START_X = 330;

// The palette: dusk over a cold sea, one warm lamp against it.
export const PALETTE = {
  skyTop: '#1b2340',
  skyMid: '#3a3f66',
  skyLow: '#c97e4a',
  seaDeep: '#16283a',
  seaLine: '#2e4a63',
  cliff: '#232838',
  cliffEdge: '#39415e',
  stone: '#4a4238',
  stoneDark: '#33291f',
  wood: '#6b4a2f',
  woodDark: '#4a321f',
  brass: '#d9a441',
  brassDark: '#9c7327',
  lampGlass: '#ffd98a',
  beam: '#ffdf8f',
  paper: '#efe3c2',
  ink: '#3a2f22',
  panel: 'rgba(12, 14, 26, 0.88)',
  panelEdge: '#8a6f3f',
  text: '#f2e8d0',
  textDim: '#b8ab8d',
  danger: '#d95f4b',
};

// Hotspots: id, rect in the scene, the verb the cursor shows, and the label
// the cursor tag prints. Geometry is in scene pixels (1280x720).
export const HOTSPOTS = [
  { id: 'lamp', x: 596, y: 96, w: 148, h: 190, verb: 'Light the lamp', label: 'The great lamp' },
  { id: 'logbook', x: 128, y: 430, w: 150, h: 84, verb: 'Read the logbook', label: 'The logbook' },
  { id: 'oilcan', x: 1010, y: 470, w: 96, h: 92, verb: 'Take the oil can', label: 'The oil can' },
  { id: 'drawer', x: 300, y: 452, w: 120, h: 62, verb: 'Open the drawer', label: 'The desk drawer' },
  { id: 'cat', x: 96, y: 508, w: 150, h: 60, verb: 'Wake the cat', label: 'Miri the cat' },
  { id: 'window', x: 880, y: 130, w: 300, h: 220, verb: 'Watch the ship', label: 'The sea window' },
];

// Where Bram stands to work each hotspot (his feet, scene pixels).
export const WORK_SPOTS = {
  lamp: 670,
  logbook: 205,
  oilcan: 1058,
  drawer: 360,
  cat: 175,
  window: 1020,
};

// Bram's lines. He remembers what you did: each line is chosen from the
// state, never from a fixed script, so the same click says something new
// after the room changes.
export const LINES = {
  start: "Thirty years I've kept this light. One more night — then the sea keeps itself.",
  logbook: 'The book says it plain: oil first, then trim the wick. The flint is in the drawer.',
  logbookAgain: 'Oil first, then the wick. The book has never lied to me yet.',
  oilTaken: 'Mind the cat. She sleeps on the brass key, and she knows it.',
  lampDry: 'Dry as a bone. She needs oil before she will burn.',
  lampOiled: 'She drinks. Now the wick — the drawer, the key, the flint.',
  lampOiledAgain: 'Oiled and waiting. The drawer holds the flint.',
  drawerLocked: "Locked. The key's where Miri sleeps — and Miri does not give up her pillow.",
  drawerKey: 'The key turns. Inside: the flint, wrapped in oilcloth.',
  drawerOpen: 'The drawer stands open. The flint is right there.',
  flintDry: 'The flint sparks — but a dry wick will not catch. Oil first.',
  catFirst: "Miri stretches. Something brass glints under her paw — the key. She knows.",
  catKey: 'The cat gives up the key with a sigh. She will want fish for that.',
  catAfter: 'Miri flicks an ear. She remembers the fish you owe her.',
  shipFar: 'The Meridian, three bells out. She cannot see the rocks yet — nor the light.',
  shipNear: 'Closer. Her lanterns are out on the water. We have little time.',
  shipClose: 'She is on the reef road now. Light the lamp, or she is lost.',
  win: 'There she burns! The ship sees us. One more night — done right.',
  lose: 'The Meridian struck the reef in the dark. The light came too late.',
};

// The ship's distance, in bells, as the player's actions tick by.
export function shipBells(moves) {
  if (moves <= 3) return 'three bells out';
  if (moves <= 6) return 'two bells out';
  if (moves <= 9) return 'one bell out';
  return 'on the reef road';
}
