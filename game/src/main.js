// The Last Light — boot and the one loop.
// main.js: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between three
// screens: title, play and over.
//
// ?seed=N fixes the stars and the sea. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_LOSE, EVENT_WIN } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  const ui = {
    hover: scene.hover ?? null,
    mouse: scene.mouse ?? { x: 0, y: 0, inside: false },
    cursor: Boolean(scene.mouse),
  };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  // Paint only once the room and seascape paintings are in, so a staged
  // frame never catches the flat fallback paint.
  renderer.ready.then(() => requestAnimationFrame(paint));
}

function runGame() {
  const input = createInput(canvas, world, {
    onHover() {},
    onAction() {},
    isPlaying() {
      return screen === SCREEN_PLAY;
    },
    onConfirm() {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) startGame();
    },
  });
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Light the lamp before the Meridian reaches the reef.');
  }

  canvas.addEventListener('click', () => {
    if (screen === SCREEN_TITLE) startGame();
    else if (screen === SCREEN_OVER) startGame();
  });

  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const event = world.step(STEP);
      if (event === EVENT_WIN || event === EVENT_LOSE) {
        screen = SCREEN_OVER;
        announce(event === EVENT_WIN ? 'The ship sees the light. You win.' : 'The Meridian struck the reef. Try again.');
      }
    }
    renderer.draw(world.state, screen, { hover: input.hover, mouse: input.mouse });
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
