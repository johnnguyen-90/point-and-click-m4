// The Last Light — the screenshot scenes behind ?shot=start|play|end.
// shots.js: each scene plays the real rules forward from a fresh world,
// steered by a fixed script of clicks, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { HOTSPOTS, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// The solution, in story order. Seven actions, well inside the ship's twelve.
export const SOLUTION = ['logbook', 'oilcan', 'lamp', 'cat', 'cat', 'drawer', 'lamp'];

// Run the world forward for `seconds`, stepping at STEP.
function runFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP);
}

// Do one scripted click and wait for Bram to arrive and act.
function playAction(world, id) {
  const event = world.doAction(id);
  return event;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Mid-game: the book read, the oil taken and on the lamp, the cat woken
    // twice so the brass key is taken, the drawer unlocked and open with the
    // flint inside. The shot shows the inventory with two objects in it.
    playAction(world, 'logbook');
    playAction(world, 'oilcan');
    playAction(world, 'lamp');
    playAction(world, 'cat');
    playAction(world, 'cat');
    playAction(world, 'drawer');
    // The cover shot: the cursor rests by the desk, its tag naming the open
    // drawer, so the frame itself says what answers back here.
    const drawer = HOTSPOTS.find((h) => h.id === 'drawer');
    return { screen: SCREEN_PLAY, hover: drawer, mouse: { x: 430, y: 520, inside: true } };
  }
  if (name === 'end') {
    // The full solution: lamp lit, beam out over the sea, the ship saved.
    for (const id of SOLUTION) playAction(world, id);
    return { screen: SCREEN_OVER };
  }
  // Start: a few seconds of dusk settling, title over the dark lamp.
  runFor(world, 3);
  return { screen: SCREEN_TITLE };
}
