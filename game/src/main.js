// main.js — the frame loop and the screens. One job: run the game.
// It wires input to the world, advances the world, renders each frame, and
// honours ?shot= for the staged screenshots. No rules live here: the world
// decides, this file only drives.

import { FIELD, INVENTORY } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import {
  HOTSPOTS,
  checkWin,
  clickGround,
  clickHotspot,
  createWorld,
  hotspotAt,
  hotspotById,
  restartGame,
  selectInventorySlot,
  startGame,
  updateWorld,
} from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed')) || 7;

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();

// A read handle for play-testing (and for the maker): the live world, so an
// automated playthrough can ask what happened instead of guessing from pixels.
window.__miraWorld = world;

if (shotName) {
  // A staged screenshot: pose the world at a lively moment and hold it. The
  // sea still shimmers and the glints still pulse, but nothing can change
  // state — the shot is a render of the game's own code, frozen in place.
  world.timeMs = 2400;
  stageShot(world, shotName);
} else {
  world.dialogue = null;
}

function playSound(name) {
  if (!name) return;
  if (name === 'click') audio.click();
  else if (name === 'hover') audio.hover();
  else if (name === 'pickup') audio.pickup();
  else if (name === 'talk') audio.talk();
  else if (name === 'unlockChest') audio.unlockChest();
  else if (name === 'pourOil') audio.pourOil();
  else if (name === 'crank') audio.crank();
  else if (name === 'lampLit') audio.lampLit();
  else if (name === 'denied') audio.denied();
  else if (name === 'win') audio.win();
}

function announce(text) {
  if (status) status.textContent = text;
}

// Was the click on an inventory slot? Slots live along the bottom strip.
function inventorySlotAt(x, y) {
  const slot = INVENTORY.slot;
  const gap = INVENTORY.gap;
  if (y < INVENTORY.y || y > INVENTORY.y + slot) return -1;
  for (let i = 0; i < INVENTORY.maxSlots; i++) {
    const slotX = INVENTORY.x + i * (slot + gap);
    if (x >= slotX && x <= slotX + slot) return i;
  }
  return -1;
}

// Tab order: the hotspots left to right, skipping the spent ones.
function cycleFocus() {
  const available = HOTSPOTS.filter((hotspot) => {
    if (hotspot.id === 'hook' && world.flags.hasKey) return false;
    if (hotspot.id === 'chest' && world.flags.chestOpen) return false;
    return true;
  });
  if (available.length === 0) return;
  const current = available.findIndex((h) => h.id === world.focusedHotspotId);
  const next = available[(current + 1) % available.length];
  world.focusedHotspotId = next.id;
  world.hoveredHotspotId = next.id;
  announce(`Looking at ${next.name}. Press Enter to use it.`);
}

let lastTime = performance.now();
let lastHoverId = null;

function frame(now) {
  const dtMs = Math.min(100, now - lastTime);
  lastTime = now;
  const inputFrame = input.consume();

  if (inputFrame.anyGesture) {
    audio.unlock();
    audio.startPad();
  }
  if (inputFrame.mutePressed) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }

  // Staged shots take no input: the pose stageShot set is the picture.
  if (!shotName) {
    if (world.screen === 'title') {
      if (inputFrame.clicks.length > 0 || inputFrame.activatePressed) {
        audio.click();
        startGame(world);
        announce('The night begins. Light the great lamp before dawn.');
      }
    } else if (world.screen === 'win') {
      if (inputFrame.restartPressed) {
        audio.click();
        restartGame(world);
        announce('A new night. Light the great lamp before dawn.');
      }
    } else if (world.screen === 'play') {
      const mouse = { x: inputFrame.mouseX, y: inputFrame.mouseY, inside: inputFrame.mouseInside };
      const hovered = mouse.inside ? hotspotAt(mouse.x, mouse.y) : null;
      const hoveredId = hovered ? hovered.id : null;
      if (hoveredId !== lastHoverId) {
        if (hoveredId) playSound('hover');
        lastHoverId = hoveredId;
      }
      world.hoveredHotspotId = hoveredId;

      if (inputFrame.tabPressed) cycleFocus();
      if (inputFrame.activatePressed && world.focusedHotspotId) {
        const hotspot = hotspotById(world.focusedHotspotId);
        if (hotspot) {
          audio.click();
          clickHotspot(world, hotspot);
        }
      }
      if (inputFrame.inventoryKey !== null) {
        selectInventorySlot(world, inputFrame.inventoryKey);
        audio.click();
      }
      if (inputFrame.dismissPressed) {
        world.selectedItemId = null;
        world.dialogue = null;
      }
      // Every queued click, in order: a slot click selects, a hotspot click
      // walks and acts, a ground click just walks.
      for (const click of inputFrame.clicks) {
        const slot = inventorySlotAt(click.x, click.y);
        const hoveredNow = hotspotAt(click.x, click.y);
        if (slot >= 0 && slot < world.inventory.length) {
          selectInventorySlot(world, slot);
          audio.click();
        } else if (hoveredNow) {
          audio.click();
          clickHotspot(world, hoveredNow);
        } else {
          clickGround(world, click.x);
        }
      }
    }
  }

  // --- advance and render ---------------------------------------------------
  const result = updateWorld(world, shotName ? 0 : dtMs);
  if (result && result.sound) playSound(result.sound);
  if (result && result.lit) {
    announce('The lamp is lit. The light is back.');
  }
  if (checkWin(world)) {
    playSound('win');
    announce('The light is back. You kept the light.');
  }

  const mouse = { x: inputFrame.mouseX, y: inputFrame.mouseY, inside: inputFrame.mouseInside };
  render(ctx, world, mouse);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
