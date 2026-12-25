// Lantern Vale — boot, camera and the fixed-step loop. The world simulates
// in world.js, the island is painted by terrain.js + render.js, and the
// interface lives in hud.js. Offline, deterministic, no build step.

import { WORLD, STEP } from './config.js';
import { createWorld, stepWorld, interact, toggleMount, dayPhase, toast } from './world.js';
import { paintTerrain } from './terrain.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { clamp, lerp } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || WORLD.seed;
const shotName = params.get('shot');

let world = createWorld(seed);
const terrain = paintTerrain(seed);
const audio = createAudio();
const ui = {
  screen: 'title', mapOpen: false, paused: false, terrain,
  camX: 1180, camY: 1180, camZoom: 0.92, playButton: null,
};
world.input = null;

const view = { w: 1280, h: 720 };
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  view.w = window.innerWidth; view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function startQuest() {
  if (ui.screen !== 'title') return;
  ui.screen = 'play'; audio.unlock(); audio.chime();
  toast(world, 'The Festival of Five Lights',
    'Light the Windmill Hill beacon first — follow the amber route west.');
  status.textContent = 'Quest started. Light the Windmill Hill beacon.';
}
function restart() {
  world = createWorld(seed);
  world.input = input;
  ui.screen = 'play'; ui.mapOpen = false; ui.paused = false;
  ui.camX = world.player.x; ui.camY = world.player.y;
  toast(world, 'A new festival eve', 'Five beacons wait in the dusk.');
}

const input = createInput(canvas, {
  onInteract() {
    if (ui.screen === 'title') { startQuest(); return; }
    if (!ui.mapOpen && !ui.paused && interact(world, audio)) {
      status.textContent = world.speech?.text || world.toast?.title || '';
    }
  },
  onMount() { if (ui.screen === 'play' && !ui.mapOpen) toggleMount(world, audio); },
  onMap() { if (ui.screen === 'play') { ui.mapOpen = !ui.mapOpen; audio.blip(); } },
  onEscape() { ui.mapOpen = false; },
  onSkipTime() {
    if (ui.screen !== 'play') return;
    world.dayT = world.dayT > 0.28 && world.dayT < 0.62 ? 0.52 : 0.3;
    toast(world, world.dayT > 0.5 ? 'Dusk settles over the vale' : 'Morning, keeper',
      'The lanterns answer the light.');
  },
  onPause() { if (ui.screen === 'play') ui.paused = !ui.paused; },
  onRestart() { if (ui.screen === 'play') restart(); },
  onConfirm() { startQuest(); },
  onPointer(px, py) {
    audio.unlock();
    if (ui.screen === 'title') {
      const b = ui.playButton;
      if (b && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) startQuest();
      return;
    }
    if (ui.mapOpen || ui.paused) return;
    // Click-to-walk: screen point back into world space.
    const wx = ui.camX + (px - view.w / 2) / ui.camZoom;
    const wy = ui.camY + (py - view.h / 2) / ui.camZoom;
    input.clickTarget = { x: clamp(wx, 60, WORLD.width - 60), y: clamp(wy, 60, WORLD.height - 60) };
  },
});
world.input = input;

if (shotName) {
  stageShot(shotName, world, ui);
  // Advance the simulation so creatures, water and sails settle naturally.
  for (let i = 0; i < 150; i++) stepWorld(world, { x: 0, y: 0, sprint: false }, STEP, null);
  world.toastT = 0; world.speechT = 0;
  if (shotName === 'cover') {
    toast(world, 'Windmill Hill beacon lit', '1 of 5 — next, the Star Observatory. Follow the amber route.');
    world.toastT = 4.6;
  }
}

let last = performance.now(), accumulator = 0, ambienceClock = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!ui.paused && !ui.mapOpen) {
    accumulator += dt;
    while (accumulator >= STEP) {
      const idle = ui.screen === 'title';
      stepWorld(world, idle ? { x: 0, y: 0, sprint: false } : input, STEP, audio);
      accumulator -= STEP;
    }
  }
  ambienceClock += dt;
  if (ambienceClock > 1) {
    ambienceClock = 0;
    audio.ambience(dayPhase(world).daylight, world.weather === 'rain');
  }

  // Camera: follows the keeper with a look-ahead toward the mouse; on the
  // title screen it drifts in a slow panorama over the village.
  let targetX, targetY, targetZoom;
  if (ui.screen === 'title') {
    targetX = 1180 + Math.sin(world.time * 0.05) * 190;
    targetY = 1130 + Math.cos(world.time * 0.037) * 90;
    targetZoom = clamp(Math.min(view.w / 1420, view.h / 800), 0.55, 1.05);
  } else {
    const speed = Math.hypot(world.player.vx, world.player.vy);
    targetX = world.player.x + world.player.vx * 0.32 + input.lookX * 130;
    targetY = world.player.y + world.player.vy * 0.32 + input.lookY * 90;
    targetZoom = clamp(Math.min(view.w / 1240, view.h / 700), 0.6, 1.12) *
      (world.player.mode === 'foot' ? 1 : 0.9) * (speed > 320 ? 0.94 : 1);
  }
  if (shotName) { targetX = ui.camX; targetY = ui.camY; targetZoom = ui.camZoom; }
  const ease = shotName ? 1 : 1 - Math.pow(0.0018, dt);
  ui.camX = lerp(ui.camX, targetX, ease);
  ui.camY = lerp(ui.camY, targetY, ease);
  ui.camZoom = lerp(ui.camZoom, targetZoom, shotName ? 1 : 1 - Math.pow(0.01, dt));
  const halfW = view.w / ui.camZoom / 2, halfH = view.h / ui.camZoom / 2;
  ui.camX = clamp(ui.camX, Math.min(halfW - 130, WORLD.width / 2), Math.max(WORLD.width - halfW + 130, WORLD.width / 2));
  ui.camY = clamp(ui.camY, Math.min(halfH - 110, WORLD.height / 2), Math.max(WORLD.height - halfH + 110, WORLD.height / 2));

  drawWorld(ctx, world, terrain, { x: ui.camX, y: ui.camY, zoom: ui.camZoom }, view);
  if (ui.screen === 'title') drawTitle(ctx, world, view, ui);
  else drawHud(ctx, world, view, ui);

  frames++;
  if (shotName && frames === 3) window.__shotReady = true;
}
requestAnimationFrame(frame);

// A small handle for automated playtests (read-only state + the same actions
// the keyboard triggers). Harmless in normal play.
window.__lanternVale = {
  get world() { return world; },
  ui, startQuest,
  interact: () => interact(world, audio),
  toggleMount: () => toggleMount(world, audio),
  step: (n, inputOverride) => {
    for (let i = 0; i < n; i++) stepWorld(world, inputOverride || input, STEP, null);
  },
};
