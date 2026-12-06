// The Last Light — the world: state, rules and the puzzle chain.
// world.js: no DOM here, so Node can import it and play the whole game
// headless. The renderer only paints what this file decides.
//
// The puzzle, in story order: read the logbook (the clue), take the oil can,
// oil the lamp, wake the cat to find the brass key, unlock the drawer, strike
// the flint on an oiled lamp. Every step is answered from the story, never by
// combining everything with everything. The ship advances one step per action
// the player takes, so dawdling loses the ship.
import { BRAM_START_X, FLOOR_Y, HOTSPOTS, LINES, SHIP_LIMIT, STEP, WALK_SPEED, WORK_SPOTS, shipBells } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_WIN = 1;
export const EVENT_LOSE = 2;

// What a click can do to a hotspot, before the walk.
export function createWorld(random) {
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: random.next() * 1280, y: random.next() * 260, r: 0.6 + random.next() * 1.4, tw: random.next() * Math.PI * 2 });
  }
  const waves = [];
  for (let i = 0; i < 26; i += 1) {
    waves.push({ x: random.next() * 1280, y: 300 + random.next() * 90, len: 30 + random.next() * 70, sp: 0.2 + random.next() * 0.5 });
  }

  const fresh = () => ({
    bramX: BRAM_START_X,
    targetX: BRAM_START_X,
    walking: false,
    pending: null,
    logRead: false,
    hasOil: false,
    hasKey: false,
    lampOiled: false,
    drawerOpen: false,
    lampLit: false,
    catWoken: 0,
    moves: 0,
    over: false,
    won: false,
    line: LINES.start,
    lineSpeaker: 'Bram',
    logOpen: false,
    time: 0,
    stars,
    waves,
  });

  let state = fresh();

  function reset() {
    state = fresh();
  }

  // The hotspot under a point, or null. Used by the cursor and by clicks.
  function hotspotAt(x, y) {
    for (const h of HOTSPOTS) {
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  // The ship is this many actions from the reef.
  function shipLeft() {
    return SHIP_LIMIT - state.moves;
  }

  // Start walking to a hotspot; the action resolves on arrival.
  function clickHotspot(h) {
    if (state.over) return;
    state.pending = h.id;
    state.targetX = WORK_SPOTS[h.id];
    state.walking = true;
    state.logOpen = false;
  }

  // The click's own action, run when Bram arrives. Returns an event flag.
  function resolve(id) {
    state.moves += 1;
    if (id === 'logbook') {
      state.logOpen = true;
      if (!state.logRead) {
        state.logRead = true;
        state.line = LINES.logbook;
      } else {
        state.line = LINES.logbookAgain;
      }
      state.lineSpeaker = 'Bram';
    } else if (id === 'oilcan') {
      // The can is heavy, brass, and full: one take is enough.
      state.hasOil = true;
      state.line = LINES.oilTaken;
      state.lineSpeaker = 'Bram';
    } else if (id === 'lamp') {
      if (state.lampLit) {
        state.line = LINES.win;
      } else if (!state.hasOil) {
        state.line = LINES.lampDry;
      } else if (!state.lampOiled) {
        state.lampOiled = true;
        state.line = LINES.lampOiled;
      } else if (!state.drawerOpen) {
        state.line = LINES.lampOiledAgain;
      } else {
        lightLamp();
        return checkEnd();
      }
      state.lineSpeaker = 'Bram';
    } else if (id === 'drawer') {
      if (state.drawerOpen) {
        state.line = LINES.drawerOpen;
        if (!state.lampOiled) state.line = LINES.flintDry;
        else {
          lightLamp();
          return checkEnd();
        }
      } else if (!state.hasKey) {
        state.line = LINES.drawerLocked;
      } else {
        state.drawerOpen = true;
        state.line = LINES.drawerKey;
      }
      state.lineSpeaker = 'Bram';
    } else if (id === 'cat') {
      if (!state.hasKey) {
        state.catWoken += 1;
        if (state.catWoken === 1) {
          state.line = LINES.catFirst;
        } else {
          state.hasKey = true;
          state.line = LINES.catKey;
        }
      } else {
        state.line = LINES.catAfter;
      }
      state.lineSpeaker = 'Bram';
    } else if (id === 'window') {
      if (state.moves <= 3) state.line = LINES.shipFar;
      else if (state.moves <= 6) state.line = LINES.shipNear;
      else state.line = LINES.shipClose;
      state.lineSpeaker = 'Bram';
    }
    return checkEnd();
  }

  // The flint strikes: the lamp catches only on an oiled wick.
  function lightLamp() {
    if (!state.lampOiled) {
      state.line = LINES.flintDry;
      return;
    }
    state.lampLit = true;
    state.line = LINES.win;
  }

  // The ship arrives after SHIP_LIMIT actions; a lit lamp beats it.
  function checkEnd() {
    if (state.lampLit) {
      state.over = true;
      state.won = true;
      return EVENT_WIN;
    }
    if (state.moves >= SHIP_LIMIT) {
      state.over = true;
      state.won = false;
      state.line = LINES.lose;
      return EVENT_LOSE;
    }
    return EVENT_NONE;
  }

  // One fixed step: walk Bram toward his target, resolve on arrival.
  function step(dt) {
    state.time += dt;
    if (!state.walking) return EVENT_NONE;
    const dx = state.targetX - state.bramX;
    const stride = WALK_SPEED * dt;
    if (Math.abs(dx) <= stride) {
      state.bramX = state.targetX;
      state.walking = false;
      const id = state.pending;
      state.pending = null;
      return resolve(id);
    }
    state.bramX += Math.sign(dx) * stride;
    return EVENT_NONE;
  }

  // Play a whole action at once (used by tests and the screenshot autopilot):
  // click, then step until Bram arrives and the action resolves.
  function doAction(id) {
    const h = HOTSPOTS.find((spot) => spot.id === id);
    clickHotspot(h);
    let event = EVENT_NONE;
    let guard = 0;
    while (state.walking && guard < 600) {
      event = step(STEP);
      guard += 1;
    }
    return event;
  }

  // The inventory, in strip order. Two slots, never more.
  function inventory() {
    const items = [];
    if (state.hasOil) items.push({ id: 'oil', name: 'Oil can' });
    if (state.hasKey) items.push({ id: 'key', name: 'Brass key' });
    return items;
  }

  // The ship's place on the water, 0 (far, at the horizon) to 1 (on the reef).
  function shipProgress() {
    return Math.min(1, state.moves / SHIP_LIMIT);
  }

  return {
    get state() {
      return state;
    },
    reset,
    hotspotAt,
    clickHotspot,
    step,
    doAction,
    inventory,
    shipProgress,
    shipLeft,
    shipBells: () => shipBells(state.moves),
  };
}
