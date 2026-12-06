// The Last Light — input: mouse, keyboard and the cursor that talks back.
// input.js: the canvas is scaled to the window, so every pointer position is
// mapped back into scene pixels before the world is asked about it.
export const ACTION_CONFIRM = 'confirm';

export function createInput(canvas, world, hooks) {
  let hover = null;
  let mouse = { x: 0, y: 0, inside: false };

  function toScene(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function onMove(event) {
    mouse = { ...toScene(event), inside: true };
    const found = world.hotspotAt(mouse.x, mouse.y);
    if (found !== hover) {
      hover = found;
      // The cursor says what answers back: a hand over anything usable.
      canvas.style.cursor = hover ? 'pointer' : 'default';
      if (hooks.onHover) hooks.onHover(hover);
    }
  }

  function onLeave() {
    mouse.inside = false;
    if (hover !== null) {
      hover = null;
      canvas.style.cursor = 'default';
      if (hooks.onHover) hooks.onHover(null);
    }
  }

  function onClick(event) {
    // The open logbook eats the click: it closes, nothing else happens.
    if (world.state.logOpen) {
      world.state.logOpen = false;
      return;
    }
    // Clicks only play while the game is on the play screen.
    if (hooks.isPlaying && !hooks.isPlaying()) return;
    const at = toScene(event);
    const found = world.hotspotAt(at.x, at.y);
    if (found) {
      world.clickHotspot(found);
      if (hooks.onAction) hooks.onAction(found.id);
      return;
    }
    // A click on empty floor walks Bram there and says nothing.
    if (at.y > 520 && at.y < 585) {
      world.state.targetX = Math.max(140, Math.min(1140, at.x));
      world.state.walking = true;
      world.state.pending = null;
      world.state.logOpen = false;
    }
  }

  function onKey(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      if (hooks.onConfirm) hooks.onConfirm();
      event.preventDefault();
    }
    if (event.key === 'Escape' && hooks.onEscape) hooks.onEscape();
  }

  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);
  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);

  return {
    get hover() {
      return hover;
    },
    get mouse() {
      return mouse;
    },
    destroy() {
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
    },
  };
}
