// The island's ground, painted once into an offscreen canvas: sea, shore,
// meadows, fields, the river and lake, the festival route as a worn path,
// the northern ridge and the village plaza. Dynamic things draw over it.

import { WORLD, PALETTE } from './config.js';
import { LAKE, RIVER, ROUTE, landFactor } from './world.js';
import { makeRng, makeNoise, range, clamp } from './random.js';

function blob(ctx, x, y, rx, ry, wobble, rng) {
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = 1 + wobble * Math.sin(a * 3 + rng() * 0.6);
    const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function paintTerrain(seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const noise = makeNoise(seed ^ 0x51ab);
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.width; canvas.height = WORLD.height;
  const ctx = canvas.getContext('2d');

  // Sea, deepening toward the edges, with soft current bands.
  const sea = ctx.createRadialGradient(WORLD.width / 2, WORLD.height / 2, 300,
    WORLD.width / 2, WORLD.height / 2, 1700);
  sea.addColorStop(0, '#4fb0c4'); sea.addColorStop(0.55, '#2e7f9e'); sea.addColorStop(1, '#175a7c');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    const x = range(rng, 0, WORLD.width), y = range(rng, 0, WORLD.height);
    if (landFactor(x, y) > -0.05) continue;
    ctx.beginPath(); ctx.arc(x, y, range(rng, 14, 42), 0.15, Math.PI - 0.4); ctx.stroke();
  }

  // Island body: sand rim, then grass in layered meadow tones.
  const islandPath = (scale) => {
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const wob = 1 + 0.055 * Math.sin(a * 5 + 1.3) + 0.03 * Math.sin(a * 9);
      const x = WORLD.width / 2 + Math.cos(a) * WORLD.width * 0.52 * scale * wob;
      const y = WORLD.height / 2 + Math.sin(a) * WORLD.height * 0.55 * scale * wob;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };
  islandPath(1.015); ctx.fillStyle = PALETTE.sand; ctx.fill();
  islandPath(0.985);
  const grass = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  grass.addColorStop(0, '#6fae5c'); grass.addColorStop(0.45, PALETTE.grass); grass.addColorStop(1, '#8fc46a');
  ctx.fillStyle = grass; ctx.fill();
  ctx.save(); islandPath(0.985); ctx.clip();

  // Meadow mottling from value noise.
  for (let i = 0; i < 2600; i++) {
    const x = range(rng, 0, WORLD.width), y = range(rng, 0, WORLD.height);
    const n = noise(x / 260, y / 260);
    ctx.fillStyle = n > 0.55 ? 'rgba(190,225,140,0.16)' : 'rgba(46,107,79,0.13)';
    blob(ctx, x, y, range(rng, 26, 86), range(rng, 16, 50), 0.25, rng); ctx.fill();
  }
  // Forest floor, fern grove and shepherd meadow washes.
  const wash = (x, y, r, color) => { blob(ctx, x, y, r, r * 0.72, 0.2, rng); ctx.fillStyle = color; ctx.fill(); };
  wash(800, 380, 620, 'rgba(31,77,58,0.30)');
  wash(520, 1520, 360, 'rgba(23,110,80,0.34)');
  wash(900, 1620, 380, 'rgba(205,232,150,0.35)');
  wash(1700, 500, 300, 'rgba(31,77,58,0.24)');
  wash(430, 980, 300, 'rgba(240,220,150,0.30)');

  // Wheat fields west of the village, striped and golden.
  ctx.save(); ctx.translate(640, 1120); ctx.rotate(-0.16);
  for (let row = 0; row < 7; row++) {
    ctx.fillStyle = row % 2 ? '#e3c46a' : '#d9b453';
    ctx.fillRect(-210, -120 + row * 36, 420, 34);
  }
  ctx.strokeStyle = 'rgba(150,110,40,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 160; i++) {
    const x = range(rng, -205, 205), y = range(rng, -115, 125);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 9); ctx.stroke();
  }
  ctx.restore();

  // Northern ridge: faceted rock with snow caps, the shrine pass cut through.
  const peaks = [[300, 250, 300], [700, 190, 360], [1050, 230, 330], [1560, 210, 350], [1880, 260, 300]];
  for (const [x, y, r] of peaks) {
    for (const [dx, shade] of [[-0.45, '#7d8b99'], [0, '#93a3b1'], [0.45, '#6b7a89']]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * r - r * 0.55, y + r * 0.62);
      ctx.lineTo(x + dx * r, y - r * 0.72);
      ctx.lineTo(x + dx * r + r * 0.55, y + r * 0.62);
      ctx.closePath(); ctx.fillStyle = shade; ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(x - r * 0.20, y - r * 0.40); ctx.lineTo(x, y - r * 0.72); ctx.lineTo(x + r * 0.20, y - r * 0.40);
    ctx.lineTo(x + r * 0.07, y - r * 0.30); ctx.lineTo(x - r * 0.05, y - r * 0.38);
    ctx.closePath(); ctx.fillStyle = '#f4f9fb'; ctx.fill();
  }
  // Shrine pass: a pale stair of switchbacks up to the gate.
  ctx.strokeStyle = 'rgba(240,230,205,0.9)'; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1180, 560); ctx.quadraticCurveTo(1360, 470, 1300, 360); ctx.stroke();

  // River then lake, with a bright rim and deeper heart.
  const waterPath = () => {
    ctx.beginPath(); ctx.moveTo(RIVER[0][0], RIVER[0][1]);
    for (let i = 1; i < RIVER.length - 1; i++) {
      const [x, y] = RIVER[i], [nx, ny] = RIVER[i + 1];
      ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    ctx.lineTo(LAKE.x - LAKE.rx + 60, LAKE.y + 60);
  };
  ctx.lineCap = 'round';
  waterPath(); ctx.strokeStyle = PALETTE.sand; ctx.lineWidth = 92; ctx.stroke();
  waterPath(); ctx.strokeStyle = PALETTE.water; ctx.lineWidth = 68; ctx.stroke();
  waterPath(); ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 20; ctx.stroke();
  blob(ctx, LAKE.x, LAKE.y, LAKE.rx + 26, LAKE.ry + 22, 0.03, rng);
  ctx.fillStyle = PALETTE.sand; ctx.fill();
  const lakeGrad = ctx.createRadialGradient(LAKE.x - 90, LAKE.y - 80, 60, LAKE.x, LAKE.y, LAKE.rx);
  lakeGrad.addColorStop(0, '#63c3d4'); lakeGrad.addColorStop(0.6, PALETTE.water); lakeGrad.addColorStop(1, PALETTE.waterDeep);
  blob(ctx, LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0.03, rng);
  ctx.fillStyle = lakeGrad; ctx.fill();
  // Lily pads and sparkle flecks on the lake.
  for (let i = 0; i < 46; i++) {
    const a = range(rng, 0, Math.PI * 2), r = Math.sqrt(rng()) * 0.86;
    const x = LAKE.x + Math.cos(a) * LAKE.rx * r, y = LAKE.y + Math.sin(a) * LAKE.ry * r;
    ctx.fillStyle = 'rgba(46,125,80,0.8)';
    ctx.beginPath(); ctx.arc(x, y, range(rng, 7, 15), 0.4, Math.PI * 1.85); ctx.lineTo(x, y); ctx.fill();
    if (chancePink(rng)) { ctx.fillStyle = '#ffb7c9'; ctx.beginPath(); ctx.arc(x, y - 3, 3.4, 0, 7); ctx.fill(); }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 60; i++) {
    const a = range(rng, 0, Math.PI * 2), r = Math.sqrt(rng()) * 0.9;
    const x = LAKE.x + Math.cos(a) * LAKE.rx * r, y = LAKE.y + Math.sin(a) * LAKE.ry * r;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + range(rng, 12, 30), y); ctx.stroke();
  }

  // Stone bridge where the route crosses the river.
  ctx.save(); ctx.translate(1335, 1072); ctx.rotate(0.32);
  ctx.fillStyle = 'rgba(20,45,40,0.25)'; roundRect(ctx, -78, -18, 156, 52, 14); ctx.fill();
  ctx.fillStyle = '#a9763f'; roundRect(ctx, -80, -26, 160, 52, 12); ctx.fill();
  ctx.fillStyle = '#c08b4e'; roundRect(ctx, -80, -26, 160, 16, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.55)'; ctx.lineWidth = 2.4;
  for (let x = -64; x <= 64; x += 16) { ctx.beginPath(); ctx.moveTo(x, -24); ctx.lineTo(x, 24); ctx.stroke(); }
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-80, -26); ctx.lineTo(80, -26); ctx.moveTo(-80, 26); ctx.lineTo(80, 26); ctx.stroke();
  ctx.fillStyle = '#6e4525';
  for (let x = -72; x <= 72; x += 24) { ctx.beginPath(); ctx.arc(x, -26, 4.4, 0, 7); ctx.arc(x, 26, 4.4, 0, 7); ctx.fill(); }
  ctx.restore();

  // The festival route: a worn amber path joining every landmark.
  const routePath = () => {
    ctx.beginPath(); ctx.moveTo(ROUTE[0][0], ROUTE[0][1]);
    for (let i = 1; i < ROUTE.length - 1; i++) {
      const [x, y] = ROUTE[i], [nx, ny] = ROUTE[i + 1];
      ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    ctx.lineTo(ROUTE[ROUTE.length - 1][0], ROUTE[ROUTE.length - 1][1]);
  };
  routePath(); ctx.strokeStyle = 'rgba(196,154,96,0.85)'; ctx.lineWidth = 30; ctx.stroke();
  routePath(); ctx.strokeStyle = 'rgba(232,199,141,0.95)'; ctx.lineWidth = 20; ctx.stroke();
  routePath(); ctx.strokeStyle = 'rgba(255,240,205,0.5)'; ctx.lineWidth = 7; ctx.stroke();

  // Village plaza, market ground and harbour boardwalk.
  blob(ctx, 1180, 1280, 215, 150, 0.08, rng); ctx.fillStyle = '#e8d3a4'; ctx.fill();
  blob(ctx, 1180, 1280, 150, 102, 0.08, rng); ctx.fillStyle = '#f0deb2'; ctx.fill();
  ctx.strokeStyle = 'rgba(170,135,80,0.4)'; ctx.lineWidth = 3;
  for (const r of [52, 96, 140]) { ctx.beginPath(); ctx.ellipse(1180, 1280, r * 1.35, r * 0.92, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = '#9a6b40';
  roundRect(ctx, 1860, 1085, 210, 34, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,25,0.5)'; ctx.lineWidth = 2;
  for (let x = 1876; x < 2064; x += 22) { ctx.beginPath(); ctx.moveTo(x, 1087); ctx.lineTo(x, 1117); ctx.stroke(); }

  ctx.restore();
  return canvas;
}
function chancePink(rng) { return rng() < 0.3; }
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { clamp };
