// render.js — the painted scene of Mira and the Lighthouse. One job: draw the
// world on the canvas. It owns no rules: it reads the world's state and paints
// the night cliff, the lighthouse, the cottage, Mira, Barnaby, the hotspots,
// the dialogue box, the inventory strip, the cursor, the title and the win.

import { FIELD, GROUND_Y, INVENTORY, PALETTE } from './config.js';
import { HOTSPOTS, ITEMS, hotspotById } from './world.js';
import { makeRng, range } from './random.js';

// --- colour helpers ---------------------------------------------------------

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function dawnFactor(world) {
  if (!world.flags.lampLit || world.litAtMs === null) return 0;
  return Math.max(0, Math.min(1, (world.timeMs - world.litAtMs) / 2600));
}

// --- deterministic stars ----------------------------------------------------

let starCache = { seed: null, stars: [] };

function starsFor(seed) {
  if (starCache.seed === seed) return starCache.stars;
  const rng = makeRng(seed * 1013 + 77);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: range(rng, 10, FIELD.width - 10),
      y: range(rng, 8, 400),
      r: range(rng, 0.6, 2.1),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }
  starCache = { seed, stars };
  return stars;
}

// --- text -------------------------------------------------------------------

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// --- the scene --------------------------------------------------------------

function drawSky(ctx, world, dawn) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 470);
  gradient.addColorStop(0, mixHex(PALETTE.skyTop, PALETTE.dawnTop, dawn));
  gradient.addColorStop(0.6, mixHex(PALETTE.skyMid, PALETTE.dawnMid, dawn));
  gradient.addColorStop(1, mixHex(PALETTE.skyHorizon, PALETTE.dawnHorizon, dawn));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, 480);

  // Stars, fading out as dawn comes.
  if (dawn < 0.9) {
    for (const star of starsFor(world.seed)) {
      const alpha = (0.35 + 0.65 * Math.abs(Math.sin(world.timeMs / 900 + star.twinkle))) * (1 - dawn);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The moon, low and bright over the sea.
  const moonX = 175;
  const moonY = 105;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 90);
  moonGlow.addColorStop(0, `rgba(255, 244, 200, ${0.5 * (1 - dawn)})`);
  moonGlow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(moonX - 90, moonY - 90, 180, 180);
  ctx.fillStyle = '#fdf3cf';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210, 190, 150, 0.5)';
  ctx.beginPath();
  ctx.arc(moonX - 10, moonY - 6, 7, 0, Math.PI * 2);
  ctx.arc(moonX + 12, moonY + 10, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSea(ctx, world, dawn) {
  ctx.fillStyle = mixHex(PALETTE.sea, '#7a5a44', dawn * 0.7);
  ctx.fillRect(0, 430, FIELD.width, 100);
  // Moonlight path on the water.
  ctx.fillStyle = `rgba(255, 220, 140, ${0.16 * (1 - dawn * 0.5)})`;
  for (let i = 0; i < 7; i++) {
    const y = 445 + i * 9;
    const w = 60 + i * 26;
    ctx.fillRect(175 - w / 2 + Math.sin(world.timeMs / 700 + i) * 6, y, w, 3);
  }
  // Slow wave lines.
  ctx.strokeStyle = mixHex(PALETTE.seaLight, '#c98a4e', dawn * 0.6);
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = 448 + i * 16;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const waveY = y + Math.sin(x / 90 + world.timeMs / 1100 + i * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();
  }
  // The horizon glow where the sea meets the sky.
  ctx.fillStyle = `rgba(255, 190, 110, ${0.10 + dawn * 0.25})`;
  ctx.fillRect(0, 428, FIELD.width, 4);
}

function drawGround(ctx, world, dawn) {
  const gradient = ctx.createLinearGradient(0, 520, 0, FIELD.height);
  gradient.addColorStop(0, mixHex(PALETTE.cliffLight, '#6b4a3a', dawn));
  gradient.addColorStop(1, mixHex(PALETTE.cliff, '#3a2a26', dawn));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, 532);
  ctx.quadraticCurveTo(320, 512, 640, 528);
  ctx.quadraticCurveTo(960, 544, FIELD.width, 526);
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();
  // Tufts of cliff grass, catching the light.
  ctx.strokeStyle = mixHex('#4a5a3a', '#8a6a3a', dawn);
  ctx.lineWidth = 2;
  const rng = makeRng(world.seed * 7 + 3);
  for (let i = 0; i < 26; i++) {
    const x = range(rng, 20, FIELD.width - 20);
    const y = range(rng, 536, 600);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y - 9);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 5, y - 8);
    ctx.stroke();
  }
  // The cliff edge, falling away to the sea on the right.
  ctx.fillStyle = mixHex('#1a2233', '#4a3226', dawn);
  ctx.beginPath();
  ctx.moveTo(1150, 560);
  ctx.lineTo(FIELD.width, 540);
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.lineTo(1150, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

function drawLighthouse(ctx, world, dawn) {
  const baseX = 1000;
  const baseY = 560;
  const towerTop = 168;
  // Tower: warm stone bands, narrowing toward the lamp.
  ctx.fillStyle = mixHex('#d8cbb2', '#e8b98a', dawn);
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.lineTo(baseX + 26, towerTop);
  ctx.lineTo(baseX + 104, towerTop);
  ctx.lineTo(baseX + 130, baseY);
  ctx.closePath();
  ctx.fill();
  // Red bands, the lighthouse's own stripes.
  ctx.fillStyle = mixHex('#a83a3a', '#c85a3a', dawn);
  ctx.beginPath();
  ctx.moveTo(baseX + 8, 470);
  ctx.lineTo(baseX + 34, 290);
  ctx.lineTo(baseX + 96, 290);
  ctx.lineTo(baseX + 122, 470);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(baseX + 22, 220);
  ctx.lineTo(baseX + 30, 168);
  ctx.lineTo(baseX + 100, 168);
  ctx.lineTo(baseX + 108, 220);
  ctx.closePath();
  ctx.fill();
  // Gallery railing under the lamp room.
  ctx.fillStyle = '#2a2f3a';
  ctx.fillRect(baseX + 14, 158, 102, 10);
  // Lamp room: dark glass while unlit, gold fire once lit.
  const lampX = baseX + 65;
  const lampY = 128;
  if (world.flags.lampLit) {
    const glow = ctx.createRadialGradient(lampX, lampY, 6, lampX, lampY, 130);
    glow.addColorStop(0, 'rgba(255, 220, 130, 0.9)');
    glow.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 130, lampY - 130, 260, 260);
  }
  ctx.fillStyle = world.flags.lampLit ? '#ffe9a8' : '#1c2733';
  ctx.beginPath();
  ctx.arc(lampX, lampY, 26, 0, Math.PI * 2);
  ctx.fill();
  if (world.flags.lampLit) {
    // A white-hot heart, so the lit lamp reads lit even under the vignette.
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(lampX, lampY, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2a2f3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(lampX, lampY, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lampX - 26, lampY);
  ctx.lineTo(lampX + 26, lampY);
  ctx.moveTo(lampX, lampY - 26);
  ctx.lineTo(lampX, lampY + 26);
  ctx.stroke();
  // Roof cap.
  ctx.fillStyle = '#2a2f3a';
  ctx.beginPath();
  ctx.moveTo(lampX - 34, 100);
  ctx.lineTo(lampX, 78);
  ctx.lineTo(lampX + 34, 100);
  ctx.closePath();
  ctx.fill();
  // The beam, sweeping over the sea once the lamp is lit.
  if (world.flags.lampLit) {
    const sweep = Math.sin(world.beamAngle) * 0.55;
    drawBeam(ctx, lampX, lampY, Math.PI + sweep, 620);
    drawBeam(ctx, lampX, lampY, 0 - sweep, 420);
  }
}

function drawBeam(ctx, x, y, angle, length) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const gradient = ctx.createLinearGradient(0, 0, length, 0);
  gradient.addColorStop(0, 'rgba(255, 220, 130, 0.34)');
  gradient.addColorStop(1, 'rgba(255, 220, 130, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(length, -64);
  ctx.lineTo(length, 64);
  ctx.lineTo(0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCottage(ctx, world, dawn) {
  // Walls and roof, left of centre, lamplight in the window.
  ctx.fillStyle = mixHex(PALETTE.cottageWall, '#a8805a', dawn);
  ctx.fillRect(470, 400, 310, 160);
  ctx.fillStyle = mixHex(PALETTE.cottageRoof, '#6b4530', dawn);
  ctx.beginPath();
  ctx.moveTo(450, 402);
  ctx.lineTo(625, 306);
  ctx.lineTo(800, 402);
  ctx.closePath();
  ctx.fill();
  // Chimney with a curl of smoke.
  ctx.fillStyle = '#5a4636';
  ctx.fillRect(730, 320, 26, 70);
  ctx.strokeStyle = `rgba(220, 220, 220, ${0.35 * (1 - dawn)})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(743, 316);
  ctx.quadraticCurveTo(760, 280 + Math.sin(world.timeMs / 900) * 6, 745, 250);
  ctx.stroke();
  // Door.
  ctx.fillStyle = '#4a3226';
  ctx.fillRect(628, 452, 56, 108);
  ctx.strokeStyle = '#2e1f16';
  ctx.lineWidth = 3;
  ctx.strokeRect(628, 452, 56, 108);
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(674, 508, 4, 0, Math.PI * 2);
  ctx.fill();
  // Warm window.
  ctx.fillStyle = PALETTE.windowGlow;
  ctx.fillRect(500, 440, 64, 56);
  ctx.strokeStyle = '#2e1f16';
  ctx.lineWidth = 4;
  ctx.strokeRect(500, 440, 64, 56);
  ctx.beginPath();
  ctx.moveTo(532, 440);
  ctx.lineTo(532, 496);
  ctx.moveTo(500, 468);
  ctx.lineTo(564, 468);
  ctx.stroke();
  const windowGlow = ctx.createRadialGradient(532, 468, 6, 532, 468, 90);
  windowGlow.addColorStop(0, 'rgba(255, 200, 110, 0.30)');
  windowGlow.addColorStop(1, 'rgba(255, 200, 110, 0)');
  ctx.fillStyle = windowGlow;
  ctx.fillRect(442, 378, 180, 180);
  // The hook by the door, and the brass key while it still hangs there.
  ctx.strokeStyle = '#2e1f16';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(566, 418);
  ctx.lineTo(566, 432);
  ctx.arc(566, 436, 5, Math.PI, 0);
  ctx.stroke();
  if (!world.flags.hasKey) {
    drawKeyIcon(ctx, 566, 442, 1, true);
  }
}

function drawChest(ctx, world) {
  const x = 150;
  const y = 500;
  // Iron-bound sea-chest.
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x, y, 74, 52);
  ctx.fillStyle = '#5a3d22';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 10, y - 16);
  ctx.lineTo(x + 64, y - 16);
  ctx.lineTo(x + 74, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, 74, 52);
  ctx.beginPath();
  ctx.moveTo(x + 14, y);
  ctx.lineTo(x + 14, y + 52);
  ctx.moveTo(x + 60, y);
  ctx.lineTo(x + 60, y + 52);
  ctx.stroke();
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(x + 30, y + 20, 14, 12);
  if (world.flags.chestOpen) {
    // Lid swung open, oil can gone or still inside.
    ctx.fillStyle = '#5a3d22';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 26, y - 44);
    ctx.lineTo(x - 10, y - 52);
    ctx.lineTo(x + 12, y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 120, 0.25)';
    ctx.fillRect(x + 6, y + 4, 62, 44);
  }
}

function drawBarnaby(ctx, world) {
  // Barrel.
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.ellipse(300, 540, 34, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(266, 500, 68, 42);
  ctx.fillStyle = '#8a6a3e';
  ctx.beginPath();
  ctx.ellipse(300, 500, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(266, 512);
  ctx.lineTo(334, 512);
  ctx.moveTo(266, 530);
  ctx.lineTo(334, 530);
  ctx.stroke();
  // Barnaby, seated on the barrel: blue coat, white beard, flat cap.
  const bob = Math.sin(world.timeMs / 800) * 1.5;
  const cx = 300;
  const cy = 492 + bob;
  ctx.fillStyle = PALETTE.barnabyCoat;
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy + 12);
  ctx.quadraticCurveTo(cx - 30, cy - 26, cx, cy - 30);
  ctx.quadraticCurveTo(cx + 30, cy - 26, cx + 26, cy + 12);
  ctx.closePath();
  ctx.fill();
  // Head and beard.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(cx, cy - 38, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2f2ee';
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy - 32);
  ctx.quadraticCurveTo(cx, cy - 8, cx + 13, cy - 32);
  ctx.quadraticCurveTo(cx + 8, cy - 18, cx, cy - 16);
  ctx.quadraticCurveTo(cx - 8, cy - 18, cx - 13, cy - 32);
  ctx.closePath();
  ctx.fill();
  // Flat cap.
  ctx.fillStyle = '#2e4a6b';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 48, 17, 7, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(cx - 17, cy - 52, 34, 6);
  // Mending net in his lap.
  ctx.strokeStyle = '#c9b98a';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - 18 + i * 10, cy + 8);
    ctx.lineTo(cx - 10 + i * 10, cy + 26);
    ctx.stroke();
  }
}

function drawBoat(ctx) {
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.moveTo(830, 548);
  ctx.quadraticCurveTo(880, 576, 940, 548);
  ctx.lineTo(928, 566);
  ctx.quadraticCurveTo(880, 590, 842, 566);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(830, 548);
  ctx.quadraticCurveTo(880, 576, 940, 548);
  ctx.stroke();
  // Oar leaning on the boat.
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(920, 540);
  ctx.lineTo(960, 500);
  ctx.stroke();
}

function drawMira(ctx, world) {
  const x = world.miraX;
  const feetY = GROUND_Y;
  const walking = world.miraWalking;
  const bob = walking ? Math.abs(Math.sin(world.timeMs / 110)) * 4 : Math.sin(world.timeMs / 900) * 1.5;
  const facing = world.miraFacing;
  const topY = feetY - 108 + bob;

  // Lantern glow, carried in her hand.
  const lanternX = x + facing * 26;
  const lanternY = feetY - 52 + bob;
  const glow = ctx.createRadialGradient(lanternX, lanternY, 4, lanternX, lanternY, 70);
  glow.addColorStop(0, PALETTE.lanternGlow);
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lanternX - 70, lanternY - 70, 140, 140);

  // Cloak: a red silhouette that reads at a glance.
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.quadraticCurveTo(x - 26, topY + 46, x - 22, feetY - 6);
  ctx.lineTo(x + 22, feetY - 6);
  ctx.quadraticCurveTo(x + 26, topY + 46, x, topY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cloakDark;
  ctx.beginPath();
  ctx.moveTo(x - 22, feetY - 6);
  ctx.lineTo(x - 12, feetY - 6);
  ctx.lineTo(x - 16, topY + 60);
  ctx.lineTo(x - 24, topY + 52);
  ctx.closePath();
  ctx.fill();
  // Hood and face in shadow, one warm cheek catching the lantern.
  ctx.fillStyle = PALETTE.cloakDark;
  ctx.beginPath();
  ctx.arc(x, topY + 12, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x + facing * 5, topY + 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a20';
  ctx.beginPath();
  ctx.arc(x + facing * 9, topY + 12, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Boots stepping when she walks.
  ctx.fillStyle = '#2e1f16';
  const step = walking ? Math.sin(world.timeMs / 110) * 7 : 0;
  ctx.fillRect(x - 12 + step, feetY - 10, 10, 10);
  ctx.fillRect(x + 2 - step, feetY - 10, 10, 10);
  // Her lantern, brass and bright.
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 3;
  ctx.strokeRect(lanternX - 7, lanternY - 10, 14, 20);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(lanternX - 5, lanternY - 7, 10, 14);
  ctx.beginPath();
  ctx.moveTo(lanternX - 7, lanternY - 10);
  ctx.quadraticCurveTo(lanternX, lanternY - 18, lanternX + 7, lanternY - 10);
  ctx.stroke();
}

// --- hotspot markers ----------------------------------------------------------

function drawGlints(ctx, world) {
  const pulse = 0.55 + 0.45 * Math.sin((world.timeMs / 1000) * ((Math.PI * 2) / 1.6));
  for (const hotspot of HOTSPOTS) {
    // The key is gone once taken; the chest stops glinting once open.
    if (hotspot.id === 'hook' && world.flags.hasKey) continue;
    if (hotspot.id === 'chest' && world.flags.chestOpen) continue;
    const hovered = world.hoveredHotspotId === hotspot.id || world.focusedHotspotId === hotspot.id;
    const alpha = hovered ? 1 : 0.35 + pulse * 0.45;
    const size = hovered ? 12 : 8;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE.hotspotGlint;
    ctx.translate(hotspot.x, hotspot.y - hotspot.radius - 14);
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.45, -size * 0.45);
    ctx.lineTo(size, 0);
    ctx.lineTo(size * 0.45, size * 0.45);
    ctx.lineTo(0, size);
    ctx.lineTo(-size * 0.45, size * 0.45);
    ctx.lineTo(-size, 0);
    ctx.lineTo(-size * 0.45, -size * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (hovered) {
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = PALETTE.hotspotGlint;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(hotspot.x, hotspot.y, hotspot.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// --- inventory icons ----------------------------------------------------------

function drawKeyIcon(ctx, x, y, scale, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (glow) {
    ctx.fillStyle = 'rgba(255, 220, 130, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#c9a86a';
  ctx.fillStyle = '#e8c97a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-6, -4, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(14, 10);
  ctx.moveTo(10, 6);
  ctx.lineTo(12, 12);
  ctx.moveTo(14, 10);
  ctx.lineTo(16, 15);
  ctx.stroke();
  ctx.restore();
}

function drawItemIcon(ctx, itemId, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (itemId === 'lantern') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    glow.addColorStop(0, 'rgba(255, 210, 120, 0.8)');
    glow.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-22, -22, 44, 44);
    ctx.strokeStyle = '#8a6a2a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-8, -10, 16, 22);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(-5, -7, 10, 16);
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.quadraticCurveTo(0, -18, 8, -10);
    ctx.stroke();
  } else if (itemId === 'brassKey') {
    drawKeyIcon(ctx, 0, 0, 1.1, false);
  } else if (itemId === 'oilCan') {
    ctx.fillStyle = '#5a6a7a';
    ctx.fillRect(-12, -8, 24, 22);
    ctx.fillStyle = '#42505e';
    ctx.fillRect(-12, -8, 24, 6);
    ctx.strokeStyle = '#2e3a46';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.lineTo(20, -12);
    ctx.moveTo(-6, -8);
    ctx.lineTo(-6, -16);
    ctx.lineTo(4, -16);
    ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(16, 6, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'crank') {
    ctx.strokeStyle = '#b8b0a0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.moveTo(10, 0);
    ctx.lineTo(18, -12);
    ctx.moveTo(18, -12);
    ctx.lineTo(24, -6);
    ctx.stroke();
    ctx.fillStyle = '#8a6a2a';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawInventory(ctx, world) {
  const stripY = INVENTORY.y;
  const stripX = INVENTORY.x;
  const slot = INVENTORY.slot;
  const gap = INVENTORY.gap;
  ctx.save();
  ctx.font = '600 13px Georgia, serif';
  ctx.fillStyle = '#c9b98a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Satchel', stripX - 78, stripY + slot / 2);
  world.inventory.forEach((itemId, index) => {
    const x = stripX + index * (slot + gap);
    const selected = world.selectedItemId === itemId;
    ctx.fillStyle = selected ? 'rgba(255, 217, 122, 0.28)' : 'rgba(10, 16, 32, 0.75)';
    roundRect(ctx, x, stripY, slot, slot, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd97a' : '#6a5a3a';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.stroke();
    drawItemIcon(ctx, itemId, x + slot / 2, stripY + slot / 2);
    ctx.fillStyle = '#e8dcb8';
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(ITEMS[itemId].name, x + slot / 2, stripY + slot + 14);
  });
  // Empty slots, so the strip reads as a strip even with one item.
  for (let i = world.inventory.length; i < INVENTORY.maxSlots; i++) {
    const x = stripX + i * (slot + gap);
    ctx.fillStyle = 'rgba(10, 16, 32, 0.35)';
    roundRect(ctx, x, stripY, slot, slot, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(106, 90, 58, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

// --- dialogue -----------------------------------------------------------------

function drawDialogue(ctx, world) {
  if (!world.dialogue) return;
  const boxX = 60;
  const boxY = 564;
  const boxW = FIELD.width - 120;
  const boxH = 60;
  ctx.save();
  ctx.fillStyle = PALETTE.dialogueBox;
  roundRect(ctx, boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.dialogueBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(world.dialogue.speaker, boxX + 18, boxY + 10);
  ctx.fillStyle = '#f2ead0';
  ctx.font = '16px Georgia, serif';
  const lines = wrapText(ctx, world.dialogue.text, boxW - 36);
  lines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, boxX + 18, boxY + 30 + i * 20);
  });
  ctx.restore();
}

// --- cursor -------------------------------------------------------------------

function drawCursor(ctx, world, mouse) {
  if (!mouse.inside) return;
  const hotspot = world.hoveredHotspotId ? hotspotById(world.hoveredHotspotId) : null;
  const label = hotspot ? cursorLabel(world, hotspot) : null;
  ctx.save();
  // The pointer itself: a small brass arrow.
  ctx.fillStyle = '#ffe9a8';
  ctx.strokeStyle = '#2a2f3a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(mouse.x, mouse.y);
  ctx.lineTo(mouse.x + 14, mouse.y + 14);
  ctx.lineTo(mouse.x + 8, mouse.y + 15);
  ctx.lineTo(mouse.x + 4, mouse.y + 22);
  ctx.lineTo(mouse.x + 1, mouse.y + 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (label) {
    ctx.font = '600 14px Georgia, serif';
    const width = ctx.measureText(label).width + 20;
    const x = Math.min(mouse.x + 18, FIELD.width - width - 8);
    const y = Math.max(mouse.y - 34, 8);
    ctx.fillStyle = 'rgba(8, 12, 24, 0.88)';
    roundRect(ctx, x, y, width, 26, 6);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 10, y + 14);
  }
  ctx.restore();
}

function cursorLabel(world, hotspot) {
  const item = world.selectedItemId ? ITEMS[world.selectedItemId] : null;
  if (item) return `Use ${item.name} on ${hotspot.name}`;
  if (hotspot.id === 'barnaby') return 'Talk to Barnaby';
  if (hotspot.id === 'hook' && !world.flags.hasKey) return 'Take the brass key';
  if (hotspot.id === 'chest' && !world.flags.chestOpen) return 'Open the sea-chest';
  if (hotspot.id === 'lamp') return 'Look at the great lamp';
  return `Look at ${hotspot.name}`;
}

// --- screens ------------------------------------------------------------------

function drawHintBar(ctx, world) {
  ctx.save();
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = 'rgba(232, 220, 184, 0.75)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const hint = world.selectedItemId
    ? `${ITEMS[world.selectedItemId].name} selected — click a spot to use it, or click it again to put it away · Tab: look around · M: mute`
    : 'Click a glowing spot to walk there · Tab: look around · 1-4: pick an item · M: mute';
  ctx.fillText(hint, 16, 12);
  ctx.textAlign = 'right';
  ctx.fillText(`Night ${world.playSeconds}s`, FIELD.width - 16, 12);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 20, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('Mira and the Lighthouse', FIELD.width / 2, 250);
  ctx.fillStyle = '#f2ead0';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A point and click tale — light the great lamp before dawn.', FIELD.width / 2, 296);
  const pulse = 0.6 + 0.4 * Math.sin(world.timeMs / 400);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('— Click to begin —', FIELD.width / 2, 380);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(232, 220, 184, 0.85)';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Mouse to walk and act · Tab cycles the glowing spots · 1-4 selects an item · M mutes', FIELD.width / 2, 430);
  ctx.restore();
}

function drawWin(ctx, world) {
  ctx.save();
  // A band behind the words only: the lit lamp, the beam and the dawn stay
  // bright, so the win shot shows the light, not a dimmed scene.
  ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
  ctx.fillRect(0, 170, FIELD.width, 270);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('The Light Is Back', FIELD.width / 2, 240);
  ctx.fillStyle = '#f2ead0';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('The beam turns over the black water, and every ship can see home.', FIELD.width / 2, 288);
  ctx.font = '18px Georgia, serif';
  const minutes = Math.floor(world.playSeconds / 60);
  const seconds = world.playSeconds % 60;
  const timeText = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
  ctx.fillText(`Finished in ${timeText} · ${world.actionsTaken} actions · Barnaby remembers everything`, FIELD.width / 2, 340);
  const pulse = 0.6 + 0.4 * Math.sin(world.timeMs / 400);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('Press R to play again', FIELD.width / 2, 400);
  ctx.globalAlpha = 1;
  ctx.restore();
}

// --- the frame ------------------------------------------------------------------

export function render(ctx, world, mouse) {
  const dawn = dawnFactor(world);
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, world, dawn);
  drawSea(ctx, world, dawn);
  drawGround(ctx, world, dawn);
  drawLighthouse(ctx, world, dawn);
  drawCottage(ctx, world, dawn);
  drawChest(ctx, world);
  drawBarnaby(ctx, world);
  drawBoat(ctx);
  drawMira(ctx, world);
  if (world.screen === 'play') {
    drawGlints(ctx, world);
    drawHintBar(ctx, world);
  }
  drawDialogue(ctx, world);
  if (world.screen !== 'title') drawInventory(ctx, world);
  // Vignette: the painted frame.
  const vignette = ctx.createRadialGradient(
    FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.45,
    FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.95,
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'win') drawWin(ctx, world);
  if (world.screen === 'play') drawCursor(ctx, world, mouse);
}
