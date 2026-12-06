// The Last Light — the renderer: one painted scene, drawn fresh every frame.
// render.js: canvas only. Every shape is drawn from the world state, so the
// screenshots are the game itself, never a picture of it.
import { FLOOR_Y, HOTSPOTS, PALETTE, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  // Two gouache paintings carry the room: a stone-and-timber room texture
  // and the dusk seascape in the window. They live in game/assets/ (binary,
  // outside the source byte cap) and the renderer falls back to the flat
  // procedural paint until each one has loaded, so the game never waits.
  const roomImg = new Image();
  roomImg.src = 'assets/room.jpg';
  const seaImg = new Image();
  seaImg.src = 'assets/seascape.jpg';
  const ready = Promise.all([roomImg, seaImg].map((img) => new Promise((resolve) => {
    if (img.complete && img.naturalWidth > 0) resolve();
    else {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    }
  })));
  const roomReady = () => roomImg.complete && roomImg.naturalWidth > 0;
  const seaReady = () => seaImg.complete && seaImg.naturalWidth > 0;

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, font = 'Georgia, serif', align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  // The same, in a bold face: for the numbers the player steers by.
  function textBold(str, x, y, size, color, align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px Georgia, serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  // Word-wrap a line into the panel width, at most two lines.
  function wrap(str, maxWidth, size) {
    ctx.font = `${size}px Georgia, serif`;
    const words = str.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const trial = line === '' ? word : `${line} ${word}`;
      if (ctx.measureText(trial).width > maxWidth && line !== '') {
        lines.push(line);
        line = word;
      } else {
        line = trial;
      }
    }
    if (line !== '') lines.push(line);
    return lines.slice(0, 2);
  }

  function drawSky(state) {
    if (seaReady()) {
      // The painted dusk: indigo sky, amber horizon, the moon riding high.
      // Mapped so its horizon lands on the sea line the ship sails on and
      // the moon sits inside the arch's right shoulder; the flat sky colour
      // stands behind it wherever the arch outruns the canvas.
      ctx.fillStyle = PALETTE.skyTop;
      ctx.fillRect(860, 90, 340, 290);
      ctx.drawImage(seaImg, 862, 142, 336, 262);
      return;
    }
    const g = ctx.createLinearGradient(0, 0, 0, 330);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, 330);
    // Stars, twinkling on the seeded clock.
    for (const s of state.stars) {
      const a = 0.35 + 0.45 * Math.abs(Math.sin(state.time * 0.7 + s.tw));
      ctx.fillStyle = `rgba(235, 230, 255, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // The moon, low and amber, with a halo.
    const mg = ctx.createRadialGradient(1120, 92, 8, 1120, 92, 90);
    mg.addColorStop(0, 'rgba(255, 226, 160, 0.85)');
    mg.addColorStop(0.35, 'rgba(255, 226, 160, 0.18)');
    mg.addColorStop(1, 'rgba(255, 226, 160, 0)');
    ctx.fillStyle = mg;
    ctx.fillRect(1020, 0, 200, 190);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(1120, 92, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(214, 164, 90, 0.5)';
    ctx.beginPath();
    ctx.arc(1108, 84, 7, 0, Math.PI * 2);
    ctx.arc(1132, 100, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSea(state) {
    if (seaReady()) {
      // The painting already carries the water; only a breath of moving
      // sparkle rides over it, so the sea still feels alive.
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.strokeStyle = '#cfe4ea';
      ctx.lineWidth = 2;
      for (const w of state.waves) {
        const x = (w.x + state.time * w.sp * 12) % 1320 - 20;
        ctx.beginPath();
        ctx.moveTo(x, w.y);
        ctx.lineTo(x + w.len, w.y);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = PALETTE.seaDeep;
      ctx.fillRect(0, 300, VIEW.width, 110);
      ctx.strokeStyle = PALETTE.seaLine;
      ctx.lineWidth = 2;
      for (const w of state.waves) {
        const x = (w.x + state.time * w.sp * 12) % 1320 - 20;
        ctx.beginPath();
        ctx.moveTo(x, w.y);
        ctx.lineTo(x + w.len, w.y);
        ctx.stroke();
      }
    }
    // The Meridian, sailing in from the right as the moves tick by.
    // She stays inside the window, closing on the reef at its left edge.
    const p = Math.min(1, state.moves / 12);
    const sx = 1150 - p * 220;
    const sy = 322;
    ctx.fillStyle = '#0d1522';
    ctx.beginPath();
    ctx.moveTo(sx - 52, sy + 26);
    ctx.lineTo(sx + 52, sy + 26);
    ctx.lineTo(sx + 40, sy + 40);
    ctx.lineTo(sx - 40, sy + 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(sx - 6, sy - 26, 4, 52);
    ctx.fillRect(sx + 14, sy - 14, 4, 40);
    ctx.fillStyle = '#ffdf8f';
    ctx.beginPath();
    ctx.arc(sx - 30, sy + 14, 3, 0, Math.PI * 2);
    ctx.arc(sx + 28, sy + 14, 3, 0, Math.PI * 2);
    ctx.fill();
    // The reef: black teeth at the window's left edge, waiting.
    ctx.fillStyle = '#0a0f1a';
    ctx.beginPath();
    ctx.moveTo(900, 362);
    ctx.lineTo(922, 330);
    ctx.lineTo(946, 362);
    ctx.lineTo(970, 336);
    ctx.lineTo(996, 362);
    ctx.closePath();
    ctx.fill();
  }

  function drawRoom(state) {
    // Back wall and floor: the gouache room painting when it has loaded —
    // its stone courses above, its plank floor below, the seam laid exactly
    // on FLOOR_Y — and the flat procedural paint as the standing fallback.
    if (roomReady()) {
      const iw = roomImg.naturalWidth;
      const ih = roomImg.naturalHeight;
      const seam = Math.round(ih * 0.8125);
      ctx.drawImage(roomImg, 0, 0, iw, seam, 0, 0, VIEW.width, FLOOR_Y);
      ctx.drawImage(roomImg, 0, seam, iw, ih - seam, 0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
    } else {
      ctx.fillStyle = PALETTE.stone;
      ctx.fillRect(0, 0, VIEW.width, FLOOR_Y);
      ctx.fillStyle = PALETTE.stoneDark;
      ctx.fillRect(0, 470, VIEW.width, 90);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(0, 466, VIEW.width, 4);
    }
    // The sea window: an arched opening in the wall, sea and ship through it.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(880, 360);
    ctx.lineTo(880, 190);
    ctx.quadraticCurveTo(1030, 90, 1180, 190);
    ctx.lineTo(1180, 360);
    ctx.closePath();
    ctx.clip();
    drawSky(state);
    drawSea(state);
    ctx.restore();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(880, 360);
    ctx.lineTo(880, 190);
    ctx.quadraticCurveTo(1030, 90, 1180, 190);
    ctx.lineTo(1180, 360);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1030, 108);
    ctx.lineTo(1030, 360);
    ctx.moveTo(880, 250);
    ctx.lineTo(1180, 250);
    ctx.stroke();
    // A framed chart of the coast, and a shelf of oil jars: the wall's own
    // story, filling the room's middle so the scene never feels empty.
    ctx.fillStyle = '#2e2a24';
    ctx.fillRect(424, 148, 150, 176);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(434, 158, 130, 156);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(434, 290);
    ctx.quadraticCurveTo(480, 220, 470, 190);
    ctx.quadraticCurveTo(520, 210, 564, 180);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(540, 260, 22, 0, Math.PI * 2);
    ctx.moveTo(540, 232);
    ctx.lineTo(540, 288);
    ctx.moveTo(512, 260);
    ctx.lineTo(568, 260);
    ctx.stroke();
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath();
    ctx.arc(452, 268, 4, 0, Math.PI * 2);
    ctx.fill();
    text('X', 448, 240, 13, PALETTE.danger, 'Georgia, serif');
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(764, 246, 96, 10);
    ctx.fillStyle = '#5a6b7a';
    ctx.fillRect(772, 214, 22, 32);
    ctx.fillStyle = '#7a5a3a';
    ctx.fillRect(800, 208, 22, 38);
    ctx.fillStyle = '#4a5a3a';
    ctx.fillRect(828, 218, 22, 28);
    // Floorboards (fallback paint only — the room painting brings its own
    // planks), then the seam shadow that grounds the wall in both paints.
    if (!roomReady()) {
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      for (let y = FLOOR_Y + 28; y < VIEW.height; y += 30) ctx.fillRect(0, y, VIEW.width, 2);
      for (let x = 90; x < VIEW.width; x += 170) ctx.fillRect(x, FLOOR_Y, 2, VIEW.height - FLOOR_Y);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, FLOOR_Y, VIEW.width, 3);
  }

  // Light on the floor: a cool shaft spilling from the window across the
  // boards, and the warm pool the hanging lamp throws beneath itself —
  // stronger once the great lamp burns.
  function drawFloorLight(state) {
    const shaft = ctx.createLinearGradient(880, FLOOR_Y, 420, VIEW.height);
    shaft.addColorStop(0, 'rgba(150, 180, 220, 0.13)');
    shaft.addColorStop(1, 'rgba(150, 180, 220, 0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(900, FLOOR_Y);
    ctx.lineTo(1180, FLOOR_Y);
    ctx.lineTo(900, VIEW.height);
    ctx.lineTo(560, VIEW.height);
    ctx.closePath();
    ctx.fill();
    const pool = ctx.createRadialGradient(670, 650, 20, 670, 650, 300);
    pool.addColorStop(0, state.lampLit ? 'rgba(255, 196, 110, 0.30)' : 'rgba(255, 196, 110, 0.15)');
    pool.addColorStop(1, 'rgba(255, 196, 110, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(370, FLOOR_Y, 600, VIEW.height - FLOOR_Y);
  }

  function drawLamp(state) {
    const cx = 670;
    const lit = state.lampLit;
    const flicker = lit ? 0.85 + 0.15 * Math.sin(state.time * 6) : 1;
    // Chain and cap.
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, 96);
    ctx.stroke();
    // The beam, when lit: out through the window, over the sea.
    if (lit) {
      const beam = ctx.createLinearGradient(cx, 190, 1180, 250);
      beam.addColorStop(0, `rgba(255, 223, 143, ${0.55 * flicker})`);
      beam.addColorStop(1, 'rgba(255, 223, 143, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(cx - 20, 170);
      ctx.lineTo(1180, 150);
      ctx.lineTo(1180, 330);
      ctx.lineTo(cx - 20, 215);
      ctx.closePath();
      ctx.fill();
      const glow = ctx.createRadialGradient(cx, 190, 10, cx, 190, 190);
      glow.addColorStop(0, `rgba(255, 214, 120, ${0.5 * flicker})`);
      glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 190, 0, 380, 380);
    }
    // Brass frame and glass.
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.moveTo(cx - 74, 116);
    ctx.lineTo(cx + 74, 116);
    ctx.lineTo(cx + 58, 96);
    ctx.lineTo(cx - 58, 96);
    ctx.closePath();
    ctx.fill();
    if (lit) {
      ctx.fillStyle = `rgba(255, 217, 138, ${flicker})`;
    } else {
      const glass = ctx.createLinearGradient(0, 116, 0, 224);
      glass.addColorStop(0, '#3d4a6b');
      glass.addColorStop(0.5, '#232a44');
      glass.addColorStop(1, '#171c30');
      ctx.fillStyle = glass;
    }
    ctx.fillRect(cx - 62, 116, 124, 108);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 6;
    ctx.strokeRect(cx - 62, 116, 124, 108);
    ctx.beginPath();
    ctx.moveTo(cx, 116);
    ctx.lineTo(cx, 224);
    ctx.moveTo(cx - 62, 170);
    ctx.lineTo(cx + 62, 170);
    ctx.stroke();
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.moveTo(cx - 74, 224);
    ctx.lineTo(cx + 74, 224);
    ctx.lineTo(cx + 58, 244);
    ctx.lineTo(cx - 58, 244);
    ctx.closePath();
    ctx.fill();
    // The wick: trimmed when oiled, a stub when dry.
    ctx.fillStyle = state.lampOiled ? '#e8d9b0' : '#1c1a16';
    ctx.fillRect(cx - 4, 214, 8, 14);
    if (lit) {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(cx, 200, 7, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDesk(state) {
    // The desk, the open logbook, the drawer with its brass knob.
    // Soft shadows first, so the furniture sits in the room, not on it.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
    ctx.beginPath();
    ctx.ellipse(275, FLOOR_Y + 2, 185, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(171, FLOOR_Y + 2, 84, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!state.hasOil) {
      ctx.beginPath();
      ctx.ellipse(1058, FLOOR_Y + 3, 54, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(110, 440, 330, 18);
    ctx.fillRect(122, 458, 14, 102);
    ctx.fillRect(414, 458, 14, 102);
    // Logbook: two open pages.
    ctx.fillStyle = PALETTE.paper;
    ctx.beginPath();
    ctx.moveTo(128, 430);
    ctx.lineTo(203, 430);
    ctx.lineTo(203, 452);
    ctx.lineTo(128, 452);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(203, 430);
    ctx.lineTo(278, 430);
    ctx.lineTo(278, 452);
    ctx.lineTo(203, 452);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(136, 436 + i * 5);
      ctx.lineTo(196, 436 + i * 5);
      ctx.moveTo(211, 436 + i * 5);
      ctx.lineTo(270, 436 + i * 5);
      ctx.stroke();
    }
    // Drawer: shut, or open with the flint inside.
    ctx.fillStyle = state.drawerOpen ? '#241a10' : PALETTE.wood;
    ctx.fillRect(300, 452, 120, 62);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(300, 452, 120, 62);
    if (state.drawerOpen) {
      ctx.fillStyle = '#c8ccd4';
      ctx.beginPath();
      ctx.moveTo(330, 470);
      ctx.lineTo(356, 470);
      ctx.lineTo(348, 496);
      ctx.lineTo(338, 496);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      text('FLINT', 343, 512, 11, PALETTE.text, 'Georgia, serif', 'center');
    } else {
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(360, 483, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Oil can on the floor, gone once taken.
    if (!state.hasOil) {
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.moveTo(1010, 562);
      ctx.lineTo(1010, 500);
      ctx.quadraticCurveTo(1010, 478, 1032, 478);
      ctx.lineTo(1084, 478);
      ctx.quadraticCurveTo(1106, 478, 1106, 500);
      ctx.lineTo(1106, 562);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.brassDark;
      ctx.fillRect(1040, 462, 34, 18);
      ctx.beginPath();
      ctx.moveTo(1074, 470);
      ctx.lineTo(1108, 492);
      ctx.lineTo(1108, 506);
      ctx.lineTo(1074, 486);
      ctx.closePath();
      ctx.fill();
    }
    // The cat's cushion, and Miri curled on it.
    ctx.fillStyle = '#7a3b2e';
    roundRect(96, 528, 150, 34, 14);
    ctx.fill();
    ctx.fillStyle = '#2b2622';
    ctx.beginPath();
    ctx.ellipse(171, 522, 58, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(128, 512, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(118, 500);
    ctx.lineTo(122, 484);
    ctx.lineTo(130, 498);
    ctx.closePath();
    ctx.moveTo(136, 500);
    ctx.lineTo(140, 484);
    ctx.lineTo(146, 498);
    ctx.closePath();
    ctx.fill();
    // Her tail, curled around the cushion's edge.
    ctx.strokeStyle = '#2b2622';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(222, 528);
    ctx.quadraticCurveTo(246, 524, 242, 506);
    ctx.stroke();
    // Her eye opens once woken; the key glints once she gives it up.
    if (state.catWoken >= 1 && !state.hasKey) {
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.arc(196, 528, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b34a';
      ctx.beginPath();
      ctx.arc(134, 510, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.catWoken >= 2 && !state.hasKey) {
      ctx.fillStyle = '#e8b34a';
      ctx.beginPath();
      ctx.arc(134, 510, 3, 0, Math.PI * 2);
      ctx.arc(146, 510, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bram: tall, dark-coated, flat-capped — readable by silhouette alone.
  // He carries a small lantern; it swings as he walks.
  function drawBram(state) {
    const x = state.bramX;
    const bob = state.walking ? Math.sin(state.time * 14) * 3 : 0;
    const feet = FLOOR_Y;
    // His shadow pools at his boots.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, feet + 4, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10141f';
    // Coat.
    ctx.beginPath();
    ctx.moveTo(x - 26, feet);
    ctx.lineTo(x - 18, feet - 118);
    ctx.lineTo(x + 18, feet - 118);
    ctx.lineTo(x + 26, feet);
    ctx.closePath();
    ctx.fill();
    // Head and cap.
    ctx.fillStyle = '#e8c9a0';
    ctx.beginPath();
    ctx.arc(x, feet - 138, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10141f';
    ctx.beginPath();
    ctx.arc(x, feet - 146, 18, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 20, feet - 148, 40, 5);
    // Beard.
    ctx.fillStyle = '#d8d2c4';
    ctx.beginPath();
    ctx.moveTo(x - 10, feet - 128);
    ctx.lineTo(x + 10, feet - 128);
    ctx.lineTo(x, feet - 112);
    ctx.closePath();
    ctx.fill();
    // Arm out to the lantern, swinging with the walk.
    const swing = state.walking ? Math.sin(state.time * 14) * 6 : 0;
    ctx.strokeStyle = '#10141f';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x + 14, feet - 96);
    ctx.lineTo(x + 44, feet - 66 + swing);
    ctx.stroke();
    // The hand lantern.
    const lx = x + 48;
    const ly = feet - 58 + swing;
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(lx - 8, ly - 12, 16, 24);
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34);
    lg.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
    lg.addColorStop(1, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 34, ly - 34, 68, 68);
    ctx.fillStyle = '#ffe6a8';
    ctx.fillRect(lx - 5, ly - 8, 10, 16);
    // A warm rim of lantern light along his coat's lantern-side edge.
    ctx.strokeStyle = 'rgba(255, 205, 120, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 18, feet - 116);
    ctx.lineTo(x + 25, feet - 6);
    ctx.stroke();
  }

  // The sparkle that says "this can be used", pulsing gently on each hotspot.
  function drawSparkles(state) {
    for (const h of HOTSPOTS) {
      const pulse = 0.45 + 0.35 * Math.sin(state.time * 2.4 + h.x);
      const sx = h.x + h.w - 6;
      const sy = h.y + 4;
      ctx.fillStyle = `rgba(255, 223, 143, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7);
      ctx.lineTo(sx + 2.5, sy - 2.5);
      ctx.lineTo(sx + 7, sy);
      ctx.lineTo(sx + 2.5, sy + 2.5);
      ctx.lineTo(sx, sy + 7);
      ctx.lineTo(sx - 2.5, sy + 2.5);
      ctx.lineTo(sx - 7, sy);
      ctx.lineTo(sx - 2.5, sy - 2.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawObjective(state) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(16, 14, 640, 64, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    roundRect(16, 14, 640, 64, 8);
    ctx.stroke();
    text('Light the lamp before the Meridian reaches the reef.', 30, 38, 16, PALETTE.text);
    text(`Ship: ${state.moves < 4 ? 'far' : state.moves < 7 ? 'closing' : state.moves < 10 ? 'near' : 'on the reef'}`, 642, 38, 13, PALETTE.textDim, 'Georgia, serif', 'right');
    // Twelve pips: one fills per action, the ship's clock made visible.
    for (let i = 0; i < 12; i += 1) {
      ctx.fillStyle = i < state.moves ? PALETTE.danger : 'rgba(242, 232, 208, 0.25)';
      ctx.beginPath();
      ctx.arc(32 + i * 16, 60, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The count itself, big and bold: how much of the ship's patience is
    // spent, and how much is left. It reddens as the reef road nears.
    const left = 12 - state.moves;
    textBold(`MOVES ${state.moves} OF 12 — ${left} LEFT`, 232, 66, 20, left <= 3 ? PALETTE.danger : PALETTE.brass);
  }

  function drawDialogue(state) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(16, 666, 1248, 76, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    roundRect(16, 666, 1248, 76, 8);
    ctx.stroke();
    text('BRAM', 34, 690, 14, PALETTE.brass, 'Georgia, serif');
    const lines = wrap(state.line, 1150, 19);
    lines.forEach((ln, i) => text(ln, 34, 716 + i * 21, 19, PALETTE.text));
  }

  // The inventory strip: two slots, never more, at the very bottom.
  function drawInventory(state) {
    ctx.fillStyle = 'rgba(8, 10, 18, 0.92)';
    ctx.fillRect(0, 748, VIEW.width, 52);
    ctx.fillStyle = PALETTE.textDim;
    text('PACK', 24, 780, 14, PALETTE.textDim, 'Georgia, serif');
    const items = [];
    if (state.hasOil) items.push({ name: 'Oil can', kind: 'oil' });
    if (state.hasKey) items.push({ name: 'Brass key', kind: 'key' });
    for (let slot = 0; slot < 2; slot += 1) {
      const x = 92 + slot * 150;
      ctx.strokeStyle = items[slot] ? PALETTE.brass : 'rgba(242, 232, 208, 0.3)';
      ctx.setLineDash(items[slot] ? [] : [5, 4]);
      ctx.lineWidth = 2;
      roundRect(x, 754, 138, 38, 6);
      ctx.stroke();
      ctx.setLineDash([]);
      if (items[slot]) {
        if (items[slot].kind === 'oil') {
          ctx.fillStyle = PALETTE.brass;
          ctx.fillRect(x + 12, 763, 18, 19);
          ctx.fillRect(x + 26, 757, 8, 7);
        } else {
          ctx.strokeStyle = PALETTE.brass;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x + 20, 773, 8, 0, Math.PI * 2);
          ctx.moveTo(x + 27, 773);
          ctx.lineTo(x + 38, 773);
          ctx.moveTo(x + 34, 773);
          ctx.lineTo(x + 34, 779);
          ctx.stroke();
        }
        text(items[slot].name, x + 48, 778, 15, PALETTE.text);
      }
    }
    text(state.over ? (state.won ? 'The light is lit.' : 'Too late.') : `Moves used: ${state.moves} of 12`, 1050, 780, 14, PALETTE.textDim, 'Georgia, serif', 'left');
  }

  // The logbook's own page, opened over the scene.
  function drawLogbook(state) {
    ctx.fillStyle = 'rgba(8, 10, 18, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.paper;
    roundRect(390, 130, 500, 330, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    roundRect(390, 130, 500, 330, 10);
    ctx.stroke();
    text("KEEPER'S LOG — LAST NIGHT", 640, 176, 20, PALETTE.ink, 'Georgia, serif', 'center');
    const logLines = [
      'The great lamp is dark. The Meridian',
      'makes the reef road tonight.',
      '',
      'Oil first. Then trim the wick.',
      'The flint is in the drawer —',
      "and the key is where Miri sleeps.",
      '',
      'Do it in that order. The sea',
      'does not forgive a muddle.',
    ];
    logLines.forEach((ln, i) => text(ln, 640, 214 + i * 28, 18, PALETTE.ink, 'Georgia, serif', 'center'));
    text('Click anywhere to close the book.', 640, 438, 14, '#7a6a4a', 'Georgia, serif', 'center');
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(8, 10, 18, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text('THE LAST LIGHT', 640, 250, 64, '#f2e8d0', 'Georgia, serif', 'center');
    text('A point-and-click tale in one room', 640, 292, 22, PALETTE.brass, 'Georgia, serif', 'center');
    text('Bram the keeper has one night left. The lamp is dark,', 640, 350, 19, PALETTE.text, 'Georgia, serif', 'center');
    text('and the Meridian is making for the reef.', 640, 378, 19, PALETTE.text, 'Georgia, serif', 'center');
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    text('Click to begin', 640, 450, 22, `rgba(242, 232, 208, ${pulse.toFixed(2)})`, 'Georgia, serif', 'center');
  }

  function drawOver(state) {
    ctx.fillStyle = state.won ? 'rgba(20, 16, 4, 0.55)' : 'rgba(8, 6, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (state.won) {
      text('THE SHIP SEES THE LIGHT', 640, 300, 52, '#ffe6a8', 'Georgia, serif', 'center');
      text(`Bram hangs up his cap. Thirty years, one more night — done right. (${state.moves} moves.)`, 640, 350, 20, PALETTE.text, 'Georgia, serif', 'center');
    } else {
      text('THE MERIDIAN STRUCK THE REEF', 640, 300, 46, '#e8a49a', 'Georgia, serif', 'center');
      text('The light came too late. The sea does not forgive a muddle.', 640, 350, 20, PALETTE.text, 'Georgia, serif', 'center');
    }
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    text('Click to play again', 640, 430, 22, `rgba(242, 232, 208, ${pulse.toFixed(2)})`, 'Georgia, serif', 'center');
  }

  // A vignette over the finished scene: the room's corners fall away into
  // the dark, the way a painting's edges do.
  function drawVignette() {
    const v = ctx.createRadialGradient(640, 400, 430, 640, 400, 920);
    v.addColorStop(0, 'rgba(4, 5, 10, 0)');
    v.addColorStop(1, 'rgba(4, 5, 10, 0.42)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  // The staged cursor: in a screenshot there is no pointer of the viewer's
  // own, so the scene draws the one that was there.
  function drawCursorArrow(mouse) {
    ctx.fillStyle = '#f2e8d0';
    ctx.strokeStyle = 'rgba(10, 10, 16, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mouse.x, mouse.y);
    ctx.lineTo(mouse.x + 15, mouse.y + 15);
    ctx.lineTo(mouse.x + 6, mouse.y + 16);
    ctx.lineTo(mouse.x + 9, mouse.y + 24);
    ctx.lineTo(mouse.x + 5, mouse.y + 25);
    ctx.lineTo(mouse.x + 2, mouse.y + 17);
    ctx.lineTo(mouse.x, mouse.y + 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // The hover tag: the cursor's own words, next to the pointer.
  function drawHoverTag(hover, mouse) {
    if (!hover || !mouse.inside) return;
    const label = `${hover.label} — ${hover.verb}`;
    ctx.font = '15px Georgia, serif';
    const w = ctx.measureText(label).width + 20;
    const x = Math.min(mouse.x + 16, VIEW.width - w - 8);
    const y = Math.max(mouse.y - 34, 8);
    ctx.fillStyle = 'rgba(12, 14, 26, 0.92)';
    roundRect(x, y, w, 26, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 1;
    roundRect(x, y, w, 26, 6);
    ctx.stroke();
    text(label, x + 10, y + 18, 15, PALETTE.text);
  }

  function draw(state, screen, ui) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawRoom(state);
    drawFloorLight(state);
    drawLamp(state);
    drawDesk(state);
    drawBram(state);
    if (screen === SCREEN_PLAY) drawSparkles(state);
    drawVignette();
    drawObjective(state);
    drawDialogue(state);
    drawInventory(state);
    if (state.logOpen && screen === SCREEN_PLAY) drawLogbook(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    if (screen === SCREEN_OVER) drawOver(state);
    if (screen === SCREEN_PLAY && ui) {
      drawHoverTag(ui.hover, ui.mouse);
      if (ui.cursor) drawCursorArrow(ui.mouse);
    }
  }

  return { draw, ready };
}
