// Drawing the living island: depth-sorted trees, houses and landmarks,
// creatures with soft shadows, beacon beams, day-night light and weather.
// The camera frames the distance: landmarks stay visible across the vale.

import { WORLD, PALETTE } from './config.js';
import { dayPhase } from './world.js';
import { roundRect } from './terrain.js';
import { clamp, lerp } from './random.js';

function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.fillStyle = `rgba(20,45,40,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x + rx * 0.35, y, rx, ry, 0, 0, 7); ctx.fill();
}
function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
}

function drawTree(ctx, t, time, dark) {
  const sway = Math.sin(time * 0.9 + t.sway) * 2.2;
  shadow(ctx, t.x, t.y + 8, 30 * t.s, 10 * t.s, 0.20);
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 7 * t.s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(t.x, t.y + 8); ctx.lineTo(t.x + sway * 0.4, t.y - 26 * t.s); ctx.stroke();
  if (t.kind === 'pine') {
    const greens = dark > 0.5 ? ['#1c4633', '#24573f', '#2e6b4f'] : ['#24573f', '#2e6b4f', '#3d8560'];
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * t.s, y = t.y - (18 + i * 26) * t.s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(t.x + sway - w, y); ctx.lineTo(t.x + sway, y - 44 * t.s); ctx.lineTo(t.x + sway + w, y);
      ctx.quadraticCurveTo(t.x + sway, y + 12 * t.s, t.x + sway - w, y);
      ctx.fill();
    }
  } else {
    const base = t.kind === 'blossom' ? ['#e88ca0', '#f4a9bc', '#fbc6d3'] : ['#3d7a45', '#4f9455', '#69b36a'];
    const blobs = [[0, -62, 34], [-26, -44, 25], [26, -44, 25], [0, -38, 28]];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = base[i % base.length];
      ctx.beginPath(); ctx.arc(t.x + dx * t.s + sway, t.y + dy * t.s, r * t.s, 0, 7); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(t.x - 10 * t.s + sway, t.y - 70 * t.s, 15 * t.s, 0, 7); ctx.fill();
    if (t.kind === 'oak') {
      ctx.fillStyle = '#e4572e';
      for (let i = 0; i < 5; i++) {
        const a = i * 1.7 + t.sway;
        ctx.beginPath(); ctx.arc(t.x + Math.cos(a) * 24 * t.s + sway, t.y - 50 * t.s + Math.sin(a) * 16 * t.s, 3.2, 0, 7); ctx.fill();
      }
    }
  }
}

function drawHouse(ctx, h, dark) {
  const s = h.s, x = h.x, y = h.y;
  shadow(ctx, x, y + 34 * s, 58 * s, 15 * s);
  ctx.fillStyle = ['#fdf0d0', '#f7e3c0', '#eef3e4'][h.style];
  roundRect(ctx, x - 46 * s, y - 34 * s, 92 * s, 68 * s, 7 * s); ctx.fill();
  ctx.strokeStyle = 'rgba(120,85,50,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  // Timber framing
  ctx.strokeStyle = 'rgba(122,82,48,0.55)'; ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x - 46 * s, y + 2 * s); ctx.lineTo(x + 46 * s, y + 2 * s);
  ctx.moveTo(x - 16 * s, y - 34 * s); ctx.lineTo(x - 16 * s, y + 34 * s);
  ctx.moveTo(x + 18 * s, y - 34 * s); ctx.lineTo(x + 18 * s, y + 34 * s);
  ctx.stroke();
  // Roof with a lit ridge and chimney smoke handled by particles elsewhere.
  const roof = [PALETTE.roof, PALETTE.roofBlue, '#7a4d9e'][h.style];
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 58 * s, y - 30 * s); ctx.lineTo(x, y - 82 * s); ctx.lineTo(x + 58 * s, y - 30 * s);
  ctx.quadraticCurveTo(x, y - 16 * s, x - 58 * s, y - 30 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.moveTo(x - 58 * s, y - 30 * s); ctx.lineTo(x, y - 82 * s); ctx.lineTo(x + 8 * s, y - 30 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8d99a6'; roundRect(ctx, x + 26 * s, y - 78 * s, 13 * s, 26 * s, 3); ctx.fill();
  // Door and windows; windows warm up as the light fades.
  ctx.fillStyle = '#6e4525'; roundRect(ctx, x - 11 * s, y + 2 * s, 22 * s, 32 * s, 9 * s); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x + 6 * s, y + 18 * s, 2.4, 0, 7); ctx.fill();
  const lit = dark > 0.25;
  for (const dx of [-32, 32]) {
    ctx.fillStyle = lit ? '#ffca6a' : '#bfe3ec';
    roundRect(ctx, x + (dx - 9) * s, y - 20 * s, 18 * s, 20 * s, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(110,75,45,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    if (lit) glow(ctx, x + dx * s, y - 10 * s, 30 * s, 'rgba(255,190,90,0.55)', dark * 0.55);
  }
  // Flower box
  ctx.fillStyle = '#e4572e';
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(x + i * 12 * s, y + 36 * s, 4 * s, 0, 7); ctx.fill(); }
}

function drawWindmill(ctx, x, y, time, dark) {
  shadow(ctx, x, y + 26, 62, 16);
  ctx.fillStyle = '#f3e5c3';
  ctx.beginPath(); ctx.moveTo(x - 38, y + 26); ctx.lineTo(x - 24, y - 108); ctx.lineTo(x + 24, y - 108); ctx.lineTo(x + 38, y + 26); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,105,60,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.roof;
  ctx.beginPath(); ctx.moveTo(x - 34, y - 104); ctx.lineTo(x, y - 146); ctx.lineTo(x + 34, y - 104); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark > 0.25 ? '#ffca6a' : '#bfe3ec';
  roundRect(ctx, x - 9, y - 78, 18, 22, 5); ctx.fill();
  ctx.fillStyle = '#6e4525'; roundRect(ctx, x - 12, y - 8, 24, 34, 10); ctx.fill();
  // Four lattice sails, turning with the vale wind.
  const a = time * 0.55;
  ctx.save(); ctx.translate(x, y - 118); ctx.rotate(a);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(253,246,227,0.94)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13, -86); ctx.lineTo(34, -80); ctx.lineTo(10, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,85,50,0.6)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -88); ctx.stroke();
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath(); ctx.moveTo(4 + k * 3, -k * 24); ctx.lineTo(12 + k * 6, -k * 22); ctx.stroke();
    }
  }
  ctx.restore();
  ctx.fillStyle = '#8a5a36'; ctx.beginPath(); ctx.arc(x, y - 118, 8, 0, 7); ctx.fill();
}

function drawLighthouse(ctx, x, y, time, dark) {
  shadow(ctx, x, y + 30, 54, 14);
  for (let i = 0; i < 5; i++) {
    const w0 = 34 - i * 3.4, w1 = 34 - (i + 1) * 3.4, y0 = y + 28 - i * 34, y1 = y0 - 34;
    ctx.fillStyle = i % 2 ? '#e4572e' : '#fdf6e3';
    ctx.beginPath(); ctx.moveTo(x - w0, y0); ctx.lineTo(x - w1, y1); ctx.lineTo(x + w1, y1); ctx.lineTo(x + w0, y0); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#17303a'; roundRect(ctx, x - 24, y - 168, 48, 12, 4); ctx.fill();
  const lampOn = dark > 0.18;
  ctx.fillStyle = lampOn ? '#ffd166' : '#cfe8ef';
  roundRect(ctx, x - 15, y - 196, 30, 30, 5); ctx.fill();
  ctx.strokeStyle = '#17303a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#b5542f';
  ctx.beginPath(); ctx.moveTo(x - 22, y - 196); ctx.lineTo(x, y - 224); ctx.lineTo(x + 22, y - 196); ctx.closePath(); ctx.fill();
  if (lampOn) {
    const a = time * 0.45;
    for (const dir of [a, a + Math.PI]) {
      const grad = ctx.createLinearGradient(x, y - 181, x + Math.cos(dir) * 430, y - 181 + Math.sin(dir) * 120);
      grad.addColorStop(0, 'rgba(255,214,120,0.5)'); grad.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(x, y - 181);
      ctx.lineTo(x + Math.cos(dir - 0.09) * 430, y - 181 + Math.sin(dir - 0.09) * 130);
      ctx.lineTo(x + Math.cos(dir + 0.09) * 430, y - 181 + Math.sin(dir + 0.09) * 130);
      ctx.closePath(); ctx.fill();
    }
    glow(ctx, x, y - 181, 74, 'rgba(255,205,100,0.8)', 0.75);
  }
}

function drawShrine(ctx, x, y, time, dark) {
  shadow(ctx, x, y + 30, 92, 17);
  ctx.fillStyle = '#cbbfa5'; roundRect(ctx, x - 92, y + 8, 184, 24, 8); ctx.fill();
  ctx.fillStyle = '#b8a888'; roundRect(ctx, x - 70, y - 8, 140, 20, 7); ctx.fill();
  // Vermilion gate
  ctx.fillStyle = '#c7432b';
  for (const dx of [-56, 56]) roundRect(ctx, x + dx - 8, y - 118, 16, 112, 5), ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 96, y - 132); ctx.quadraticCurveTo(x, y - 152, x + 96, y - 132);
  ctx.lineTo(x + 88, y - 112); ctx.quadraticCurveTo(x, y - 130, x - 88, y - 112);
  ctx.closePath(); ctx.fill();
  roundRect(ctx, x - 74, y - 100, 148, 13, 5); ctx.fill();
  ctx.fillStyle = '#fdf6e3'; roundRect(ctx, x - 13, y - 128, 26, 34, 4); ctx.fill();
  ctx.fillStyle = '#c7432b'; ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center'; ctx.fillText('灯', x, y - 103);
  // Stone lanterns flanking the steps, lit at dusk.
  for (const dx of [-104, 104]) {
    ctx.fillStyle = '#8d99a6';
    roundRect(ctx, x + dx - 5, y - 26, 10, 34, 3); ctx.fill();
    roundRect(ctx, x + dx - 13, y - 52, 26, 26, 5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + dx - 18, y - 52); ctx.lineTo(x + dx, y - 68); ctx.lineTo(x + dx + 18, y - 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark > 0.2 ? '#ffca6a' : '#5a6a75';
    roundRect(ctx, x + dx - 7, y - 46, 14, 14, 3); ctx.fill();
    if (dark > 0.2) glow(ctx, x + dx, y - 39, 44, 'rgba(255,190,90,0.6)', dark * 0.7);
  }
  // Prayer ribbons fluttering on a line.
  ctx.strokeStyle = 'rgba(90,70,50,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 150, y - 66); ctx.quadraticCurveTo(x, y - 44, x + 150, y - 66); ctx.stroke();
  const colors = ['#ff8fab', '#ffd166', '#7ae0d3', '#c77dff', '#ff9770'];
  for (let i = 0; i < 11; i++) {
    const t = i / 10, rx = x - 140 + t * 280, ry = y - 63 + Math.sin(t * Math.PI) * 18;
    ctx.fillStyle = colors[i % colors.length];
    ctx.save(); ctx.translate(rx, ry); ctx.rotate(Math.sin(time * 2.4 + i) * 0.35);
    ctx.fillRect(-4, 0, 8, 20); ctx.restore();
  }
}

function drawObservatory(ctx, x, y, dark) {
  shadow(ctx, x, y + 34, 66, 16);
  ctx.fillStyle = '#e8e2d2'; roundRect(ctx, x - 48, y - 62, 96, 96, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(120,110,90,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.roofBlue;
  ctx.beginPath(); ctx.arc(x, y - 62, 52, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.arc(x - 16, y - 78, 30, Math.PI * 0.9, Math.PI * 1.55); ctx.lineTo(x - 16, y - 78); ctx.fill();
  // Telescope poking from the dome slit.
  ctx.save(); ctx.translate(x + 12, y - 104); ctx.rotate(-0.62);
  ctx.fillStyle = '#c9a227'; roundRect(ctx, -8, -58, 17, 62, 6); ctx.fill();
  ctx.fillStyle = '#8a6d14'; roundRect(ctx, -10, -66, 21, 12, 4); ctx.fill();
  ctx.restore();
  ctx.fillStyle = dark > 0.25 ? '#ffca6a' : '#bfe3ec';
  for (const dx of [-28, 24]) { roundRect(ctx, x + dx - 9, y - 34, 18, 24, 8); ctx.fill(); }
  ctx.fillStyle = '#5a4632'; roundRect(ctx, x - 11, y - 2, 22, 36, 9); ctx.fill();
  // Star chart board outside.
  ctx.fillStyle = '#17303a'; roundRect(ctx, x + 62, y - 30, 40, 48, 5); ctx.fill();
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.arc(x + 70 + (i * 13) % 26, y - 22 + (i * 17) % 34, 1.8, 0, 7); ctx.fill();
  }
}

function drawHarbour(ctx, x, y, time, dark) {
  // Market stalls and crates along the boardwalk.
  const stalls = [[-120, 66, '#e4572e'], [-38, 78, '#177e7a'], [52, 70, '#c9a227']];
  for (const [dx, dy, color] of stalls) {
    shadow(ctx, x + dx, y + dy + 24, 40, 11);
    ctx.fillStyle = '#8a5a36'; roundRect(ctx, x + dx - 34, y + dy - 6, 68, 30, 5); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + dx - 42, y + dy - 8); ctx.lineTo(x + dx, y + dy - 42); ctx.lineTo(x + dx + 42, y + dy - 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = -2; i <= 2; i += 2) {
      ctx.beginPath();
      ctx.moveTo(x + dx + i * 15 - 7, y + dy - 8 - (2 - Math.abs(i)) * 7);
      ctx.lineTo(x + dx + i * 15, y + dy - 38 + Math.abs(i) * 7);
      ctx.lineTo(x + dx + i * 15 + 7, y + dy - 8 - (2 - Math.abs(i)) * 7);
      ctx.closePath(); ctx.fill();
    }
    const goods = ['#ff9770', '#ffd166', '#7ae0d3', '#ff8fab'];
    goods.forEach((c, i) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx - 22 + i * 15, y + dy + 6, 6, 0, 7); ctx.fill();
    });
  }
  for (const [dx, dy] of [[128, 52], [148, 78], [-168, 84]]) {
    ctx.fillStyle = '#a9763f'; roundRect(ctx, x + dx, y + dy, 30, 30, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx + 30, y + dy + 30);
    ctx.moveTo(x + dx + 30, y + dy); ctx.lineTo(x + dx, y + dy + 30); ctx.stroke();
  }
  // String lights over the boardwalk.
  ctx.strokeStyle = 'rgba(60,45,35,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 190, y + 6); ctx.quadraticCurveTo(x, y + 46, x + 190, y + 6); ctx.stroke();
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, lx = x - 190 + t * 380, ly = y + 8 + Math.sin(t * Math.PI) * 34;
    const colors = ['#ffd166', '#ff8fab', '#7ae0d3'];
    ctx.fillStyle = colors[i % 3];
    ctx.beginPath(); ctx.arc(lx, ly + 5, 4.4, 0, 7); ctx.fill();
    if (dark > 0.2) glow(ctx, lx, ly + 5, 20, 'rgba(255,200,110,0.55)', dark * 0.6);
  }
  void time;
}

function drawWaterfall(ctx, x, y, time) {
  // Fern Falls: rock face, falling water, mist and a plunge pool.
  ctx.fillStyle = '#6b7a89';
  ctx.beginPath();
  ctx.moveTo(x - 110, y + 40); ctx.lineTo(x - 70, y - 130); ctx.lineTo(x + 60, y - 150);
  ctx.lineTo(x + 110, y + 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7d8b99';
  ctx.beginPath();
  ctx.moveTo(x - 110, y + 40); ctx.lineTo(x - 70, y - 130); ctx.lineTo(x - 6, y - 138); ctx.lineTo(x - 20, y + 40);
  ctx.closePath(); ctx.fill();
  const fall = ctx.createLinearGradient(0, y - 140, 0, y + 46);
  fall.addColorStop(0, 'rgba(220,245,252,0.95)'); fall.addColorStop(1, 'rgba(140,210,230,0.75)');
  ctx.fillStyle = fall;
  ctx.beginPath();
  ctx.moveTo(x - 26, y - 140); ctx.lineTo(x + 22, y - 140); ctx.lineTo(x + 34, y + 44); ctx.lineTo(x - 38, y + 44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const fx = x - 20 + i * 11, off = (time * 190 + i * 47) % 170;
    ctx.beginPath(); ctx.moveTo(fx, y - 140 + off); ctx.lineTo(fx + 3, y - 112 + off); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(190,235,245,0.85)';
  ctx.beginPath(); ctx.ellipse(x, y + 52, 86, 24, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 6; i++) {
    const mx = x - 50 + i * 20 + Math.sin(time * 1.6 + i * 2) * 6;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(mx, y + 34 - (i % 3) * 8, 13 + (i % 3) * 5, 0, 7); ctx.fill();
  }
}

const BEACON_OFFSET = { windmill: 86, observatory: 92, shrine: 128, lighthouse: 78, harbour: -104 };
function drawBeacon(ctx, b, time, dark, isNext) {
  const x = b.x + (BEACON_OFFSET[b.id] || 70), y = b.y + 14;
  shadow(ctx, x, y + 16, 34, 11);
  ctx.fillStyle = '#8d99a6';
  ctx.beginPath(); ctx.moveTo(x - 20, y + 16); ctx.lineTo(x - 11, y - 62); ctx.lineTo(x + 11, y - 62); ctx.lineTo(x + 20, y + 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8b2ba';
  ctx.beginPath(); ctx.moveTo(x - 20, y + 16); ctx.lineTo(x - 11, y - 62); ctx.lineTo(x, y - 62); ctx.lineTo(x, y + 16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,95,105,0.5)'; ctx.lineWidth = 2;
  for (const yy of [-38, -14, 4]) { ctx.beginPath(); ctx.moveTo(x - 16, y + yy); ctx.lineTo(x + 16, y + yy); ctx.stroke(); }
  // The lantern cage on top.
  ctx.fillStyle = '#17303a'; roundRect(ctx, x - 17, y - 98, 34, 38, 6); ctx.fill();
  const flame = b.lit ? 1 : 0.12;
  ctx.fillStyle = b.lit ? '#ffd166' : '#aebfca';
  roundRect(ctx, x - 11, y - 92, 22, 26, 5); ctx.fill();
  if (b.lit) {
    const flicker = 0.85 + Math.sin(time * 7 + x) * 0.15;
    glow(ctx, x, y - 79, 92 * flicker, 'rgba(255,190,90,0.75)', 0.55 + dark * 0.4);
    // A pillar of light so a lit beacon reads from across the island.
    const beam = ctx.createLinearGradient(0, y - 80, 0, y - 560);
    beam.addColorStop(0, `rgba(255,205,110,${0.34 + dark * 0.3})`);
    beam.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 84); ctx.lineTo(x - 30, y - 560); ctx.lineTo(x + 30, y - 560); ctx.lineTo(x + 13, y - 84);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(255,205,110,${0.5 - ((time * 0.5) % 1) * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 14, 30 + ((time * 0.5) % 1) * 46, 10 + ((time * 0.5) % 1) * 15, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = '#b5542f';
  ctx.beginPath(); ctx.moveTo(x - 22, y - 98); ctx.lineTo(x, y - 120); ctx.lineTo(x + 22, y - 98); ctx.closePath(); ctx.fill();
  void flame;
  if (isNext && !b.lit) {
    const bob = Math.sin(time * 2.6) * 7;
    ctx.fillStyle = PALETTE.amber;
    ctx.save(); ctx.translate(x, y - 158 + bob); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-11, -11, 22, 22); ctx.restore();
    ctx.fillStyle = '#fff3d6';
    ctx.save(); ctx.translate(x, y - 158 + bob); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10); ctx.restore();
    glow(ctx, x, y - 158 + bob, 42, 'rgba(255,190,90,0.6)', 0.6);
  }
}

function drawPerson(ctx, x, y, angle, color, opts = {}) {
  const { walk = 0, moving = false, lantern = false, dark = 0, hat = null, scale = 1 } = opts;
  const bob = moving ? Math.abs(Math.sin(walk)) * 3.4 : Math.sin(performance.now() / 700 + x) * 0.8;
  shadow(ctx, x, y + 16 * scale, 17 * scale, 6.5 * scale);
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(scale, scale);
  const facing = Math.cos(angle) < -0.25 ? -1 : 1;
  ctx.scale(facing, 1);
  // Legs and boots
  ctx.strokeStyle = '#3d2c22'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  const swing = moving ? Math.sin(walk) * 9 : 0;
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(swing, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-swing, 16); ctx.stroke();
  // Cloak / coat, flaring behind the stride
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-11, 12); ctx.quadraticCurveTo(-14, -16, 0, -24);
  ctx.quadraticCurveTo(14, -16, 11, 12);
  ctx.quadraticCurveTo(0, 6 + (moving ? Math.sin(walk * 2) * 2 : 0), -11, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.ellipse(-4, -12, 5, 11, 0.2, 0, 7); ctx.fill();
  // Belt and satchel
  ctx.fillStyle = '#6e4525'; ctx.fillRect(-10, -3, 20, 4);
  ctx.fillStyle = '#a9763f'; roundRect(ctx, -16, -1, 10, 11, 3); ctx.fill();
  // Head, hair, hat
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(1, -33, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a3226';
  ctx.beginPath(); ctx.arc(-1, -37, 10, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (hat === 'straw') {
    ctx.fillStyle = '#e3c46a'; ctx.beginPath(); ctx.ellipse(1, -40, 17, 5.5, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(1, -41, 9, Math.PI, 0); ctx.fill();
  } else if (hat === 'hood') {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, -34, 13, Math.PI * 0.8, Math.PI * 2.15); ctx.lineTo(8, -22); ctx.lineTo(-10, -22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(3, -32, 8.4, 0, 7); ctx.fill();
  }
  // Eye
  ctx.fillStyle = '#17303a'; ctx.beginPath(); ctx.arc(7, -33, 1.7, 0, 7); ctx.fill();
  ctx.restore();
  if (lantern) {
    const lx = x + Math.cos(angle) * 20 * scale, ly = y - 8 * scale - bob + Math.sin(walk) * 2;
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(angle) * 10, y - 18 * scale - bob); ctx.lineTo(lx, ly - 8); ctx.stroke();
    ctx.fillStyle = '#17303a'; roundRect(ctx, lx - 7, ly - 8, 14, 17, 4); ctx.fill();
    ctx.fillStyle = '#ffd166'; roundRect(ctx, lx - 4, ly - 5, 8, 11, 3); ctx.fill();
    glow(ctx, lx, ly, 58 + dark * 70, 'rgba(255,195,95,0.65)', 0.34 + dark * 0.55);
  }
}

function drawHorse(ctx, h, time, ridden, walk) {
  const x = h.x, y = h.y, facing = Math.cos(h.angle) < 0 ? -1 : 1;
  shadow(ctx, x, y + 24, 44, 12);
  ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
  const gallop = ridden ? Math.sin(walk * 1.6) : 0;
  ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const [dx, ph] of [[-26, 0], [-16, Math.PI], [24, Math.PI], [33, 0]]) {
    const swing = ridden ? Math.sin(walk * 1.6 + ph) * 15 : 0;
    ctx.beginPath(); ctx.moveTo(dx, 8); ctx.lineTo(dx + swing, 30 - Math.abs(swing) * 0.35); ctx.stroke();
  }
  ctx.fillStyle = '#9a6238';
  ctx.beginPath(); ctx.ellipse(0, -4 + gallop * 2, 42, 21, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.ellipse(-6, -14 + gallop * 2, 26, 10, -0.1, 0, 7); ctx.fill();
  // Neck and head, dipping to graze when idle
  const dip = ridden ? 0 : (Math.sin(time * 0.5) > 0.3 ? 16 : 0);
  ctx.strokeStyle = '#9a6238'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(32, -12); ctx.quadraticCurveTo(52, -30 + dip, 62, -22 + dip * 1.7); ctx.stroke();
  ctx.fillStyle = '#a96c3e';
  ctx.save(); ctx.translate(64, -20 + dip * 1.7); ctx.rotate(0.5 + dip * 0.012);
  ctx.beginPath(); ctx.ellipse(8, 0, 17, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.arc(20, 3, 2.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#17303a'; ctx.beginPath(); ctx.arc(2, -4, 2.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a4a2a';
  ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-2, -18); ctx.lineTo(3, -8); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Mane and tail
  ctx.strokeStyle = '#4a2e1c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(28, -26); ctx.quadraticCurveTo(46, -40 + dip, 58, -30 + dip * 1.6); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-40, -12);
  ctx.quadraticCurveTo(-56, 4 + Math.sin(time * 2.2) * 5, -50, 26); ctx.stroke();
  // Saddle blanket in festival teal
  ctx.fillStyle = PALETTE.teal; roundRect(ctx, -18, -24 + gallop * 2, 36, 20, 6); ctx.fill();
  ctx.fillStyle = PALETTE.amber; ctx.fillRect(-18, -9 + gallop * 2, 36, 4);
  ctx.fillStyle = '#6e4525'; roundRect(ctx, -12, -30 + gallop * 2, 24, 10, 5); ctx.fill();
  ctx.restore();
}

function drawBoat(ctx, b, time, dark) {
  const x = b.x, y = b.y + Math.sin(time * 1.7) * 2.4;
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(b.angle) * 0.06);
  const facing = Math.cos(b.angle) < 0 ? -1 : 1;
  ctx.scale(facing, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.30)';
  ctx.beginPath(); ctx.ellipse(0, 20, 58, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a5a36';
  ctx.beginPath();
  ctx.moveTo(-52, -4); ctx.quadraticCurveTo(0, 26, 56, -8);
  ctx.lineTo(44, -16); ctx.quadraticCurveTo(0, 4, -42, -16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9763f';
  ctx.beginPath(); ctx.moveTo(-42, -16); ctx.quadraticCurveTo(0, 4, 44, -16); ctx.lineTo(38, -8);
  ctx.quadraticCurveTo(0, 8, -36, -8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(2, -78); ctx.stroke();
  // Cream sail with a lantern sigil, bellied by the wind
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(5, -76); ctx.quadraticCurveTo(46, -52, 40, -16); ctx.lineTo(5, -16); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(160,130,90,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath(); ctx.arc(20, -44, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(20, -44, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.moveTo(2, -80); ctx.lineTo(24, -74 + Math.sin(time * 6) * 2); ctx.lineTo(2, -68); ctx.closePath(); ctx.fill();
  // Bow lantern
  ctx.fillStyle = '#17303a'; roundRect(ctx, 46, -30, 12, 15, 4); ctx.fill();
  ctx.fillStyle = '#ffd166'; roundRect(ctx, 49, -27, 6, 9, 3); ctx.fill();
  if (dark > 0.15) glow(ctx, 52, -22, 52, 'rgba(255,195,95,0.6)', dark * 0.7);
  ctx.restore();
}

function drawDeer(ctx, d, time) {
  const facing = Math.cos(d.angle) < 0 ? -1 : 1;
  const running = d.flee > 0;
  shadow(ctx, d.x, d.y + 18, 30, 9, 0.18);
  ctx.save(); ctx.translate(d.x, d.y); ctx.scale(facing, 1);
  ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const [dx, ph] of [[-18, 0], [-11, 3], [16, 3], [23, 0]]) {
    const swing = running ? Math.sin(time * 13 + ph) * 13 : 0;
    ctx.beginPath(); ctx.moveTo(dx, 4); ctx.lineTo(dx + swing, 22); ctx.stroke();
  }
  ctx.fillStyle = '#b07a45';
  ctx.beginPath(); ctx.ellipse(0, -6, 30, 16, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.arc(-18 + i * 8, -10 + (i % 2) * 7, 2.6, 0, 7); ctx.fill();
  }
  const dip = running ? -4 : (Math.sin(time * 0.7 + d.phase) > 0.2 ? 13 : 0);
  ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(24, -12); ctx.quadraticCurveTo(38, -26 + dip, 44, -20 + dip * 1.6); ctx.stroke();
  ctx.fillStyle = '#ba834e';
  ctx.save(); ctx.translate(46, -19 + dip * 1.6); ctx.rotate(0.45);
  ctx.beginPath(); ctx.ellipse(6, 0, 12, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#17303a'; ctx.beginPath(); ctx.arc(0, -3, 2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(-3, -6);
    ctx.quadraticCurveTo(-8 + s * 3, -18, -13 + s * 5, -24);
    ctx.moveTo(-7 + s * 3, -15); ctx.lineTo(-13 + s * 3, -19);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath(); ctx.ellipse(-30, -12, 6, 8, 0.4, 0, 7); ctx.fill();
  ctx.restore();
}

function drawSheep(ctx, s, time) {
  const facing = Math.cos(s.angle) < 0 ? -1 : 1;
  shadow(ctx, s.x, s.y + 14, 24, 8, 0.16);
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(facing, 1);
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  for (const dx of [-13, 13]) { ctx.beginPath(); ctx.moveTo(dx, 4); ctx.lineTo(dx, 16); ctx.stroke(); }
  ctx.fillStyle = '#fdf6e3';
  for (const [dx, dy, r] of [[0, -8, 19], [-15, -4, 13], [15, -4, 13], [-6, -17, 13], [8, -16, 12]]) {
    ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(210,195,170,0.5)';
  ctx.beginPath(); ctx.arc(-4, -2, 12, 0, 7); ctx.fill();
  const dip = Math.sin(time * 0.8 + s.phase) > 0.1 ? 8 : 0;
  ctx.fillStyle = '#4a3a30';
  ctx.beginPath(); ctx.ellipse(24, -8 + dip, 9, 7, 0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#fdf6e3'; ctx.beginPath(); ctx.arc(19, -15 + dip, 6, 0, 7); ctx.fill();
  ctx.restore();
}

function drawDuck(ctx, d, time) {
  const facing = Math.cos(d.angle) < 0 ? -1 : 1;
  ctx.save(); ctx.translate(d.x, d.y + Math.sin(time * 2.4 + d.phase) * 1.6); ctx.scale(facing, 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-8, 7, 20, 5, 0, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath(); ctx.ellipse(-3, -2, 9, 5.5, -0.25, 0, 7); ctx.fill();
  ctx.fillStyle = '#177e7a'; ctx.beginPath(); ctx.arc(13, -8, 6.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(27, -5.6); ctx.lineTo(18, -3.6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#17303a'; ctx.beginPath(); ctx.arc(15, -9.5, 1.5, 0, 7); ctx.fill();
  ctx.restore();
}

// Everything that stands on the island, painter-sorted by ground line.
export function drawWorld(ctx, world, terrain, cam, view) {
  const { daylight, dusk } = dayPhase(world);
  const dark = 1 - daylight;
  const time = world.time;
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  ctx.drawImage(terrain, 0, 0);

  // Animated shore foam and lake glints over the painted water.
  ctx.strokeStyle = `rgba(255,255,255,${0.16 + Math.sin(time * 1.4) * 0.07})`;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(2020, 880, 438, 308, 0, 0, 7); ctx.stroke();

  // The amber route to the next beacon, gently marching.
  const next = world.beacons[world.quest];
  if (next) {
    ctx.strokeStyle = 'rgba(255,170,60,0.75)'; ctx.lineWidth = 5;
    ctx.setLineDash([16, 18]); ctx.lineDashOffset = -time * 46;
    ctx.beginPath(); ctx.moveTo(world.player.x, world.player.y - 6);
    const mx = (world.player.x + next.x) / 2, my = (world.player.y + next.y) / 2 - 60;
    ctx.quadraticCurveTo(mx, my, next.x, next.y - 10); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (world.input?.clickTarget) {
    const t = world.input.clickTarget;
    ctx.strokeStyle = 'rgba(255,243,214,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(t.x, t.y, 16 + Math.sin(time * 5) * 4, 8, 0, 0, 7); ctx.stroke();
  }

  // Ground details in view.
  const inView = (x, y, m = 90) =>
    x > cam.x - view.w / cam.zoom / 2 - m && x < cam.x + view.w / cam.zoom / 2 + m &&
    y > cam.y - view.h / cam.zoom / 2 - m && y < cam.y + view.h / cam.zoom / 2 + m;
  for (const f of world.flowers) {
    if (!inView(f.x, f.y, 20)) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(f.x, f.y, f.s * 0.4, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,107,79,0.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (const t of world.tufts) {
    if (!inView(t.x, t.y, 20)) continue;
    const sway = Math.sin(time * 1.8 + t.x * 0.02) * 2;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + t.lean * 8 + sway, t.y - 11 * t.s);
    ctx.moveTo(t.x + 4, t.y); ctx.lineTo(t.x + 7 + sway, t.y - 9 * t.s);
    ctx.stroke();
  }
  for (const r of world.rocks) {
    if (!inView(r.x, r.y)) continue;
    shadow(ctx, r.x, r.y + 6 * r.s, 17 * r.s, 6 * r.s, 0.16);
    ctx.fillStyle = '#93a3b1';
    ctx.beginPath();
    ctx.moveTo(r.x - 16 * r.s, r.y + 7 * r.s); ctx.lineTo(r.x - 7 * r.s, r.y - 11 * r.s);
    ctx.lineTo(r.x + 8 * r.s, r.y - 13 * r.s); ctx.lineTo(r.x + 17 * r.s, r.y + 7 * r.s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(r.x - 7 * r.s, r.y - 11 * r.s); ctx.lineTo(r.x + 8 * r.s, r.y - 13 * r.s);
    ctx.lineTo(r.x + 2 * r.s, r.y); ctx.closePath(); ctx.fill();
  }
  // Golden motes, bobbing with a halo.
  for (const m of world.motes) {
    if (m.taken || !inView(m.x, m.y)) continue;
    const bobY = Math.sin(time * 2.2 + m.phase) * 6;
    glow(ctx, m.x, m.y - 22 + bobY, 40, 'rgba(255,205,100,0.7)', 0.55);
    ctx.fillStyle = '#ffd166';
    ctx.save(); ctx.translate(m.x, m.y - 22 + bobY); ctx.rotate(time * 1.8 + m.phase);
    ctx.fillRect(-6, -6, 12, 12); ctx.restore();
    ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(m.x, m.y - 22 + bobY, 3.4, 0, 7); ctx.fill();
  }
  // Lore stones.
  for (const l of world.lore) {
    if (!inView(l.x, l.y)) continue;
    shadow(ctx, l.x, l.y + 12, 20, 7);
    ctx.fillStyle = l.read ? '#7d8b99' : '#93a3b1';
    roundRect(ctx, l.x - 15, l.y - 40, 30, 52, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,110,0.9)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(l.x, l.y - 22, 7, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(l.x - 8, l.y - 4); ctx.lineTo(l.x + 8, l.y - 4); ctx.stroke();
    if (!l.read) glow(ctx, l.x, l.y - 22, 30, 'rgba(255,205,110,0.5)', 0.35 + Math.sin(time * 2.4) * 0.12);
  }

  // Depth-sorted standing things.
  const standing = [];
  for (const t of world.trees) if (inView(t.x, t.y, 130)) standing.push({ y: t.y, draw: () => drawTree(ctx, t, time, dark) });
  for (const h of world.houses) if (inView(h.x, h.y, 160)) standing.push({ y: h.y + 30, draw: () => drawHouse(ctx, h, dark) });
  standing.push({ y: 1010, draw: () => drawWindmill(ctx, 430, 980, time, dark) });
  standing.push({ y: 455, draw: () => drawObservatory(ctx, 620, 430, dark) });
  standing.push({ y: 365, draw: () => drawShrine(ctx, 1300, 330, time, dark) });
  standing.push({ y: 455, draw: () => drawLighthouse(ctx, 2280, 420, time, dark) });
  standing.push({ y: 1260, draw: () => drawHarbour(ctx, 2050, 1180, time, dark) });
  standing.push({ y: 1580, draw: () => drawWaterfall(ctx, 520, 1520, time) });
  // Village well and festival bunting poles.
  standing.push({ y: 1300, draw: () => {
    shadow(ctx, 1180, 1296, 40, 12);
    ctx.fillStyle = '#93a3b1'; ctx.beginPath(); ctx.ellipse(1180, 1284, 38, 17, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#24708e'; ctx.beginPath(); ctx.ellipse(1180, 1281, 30, 12, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(1148, 1284); ctx.lineTo(1148, 1226); ctx.moveTo(1212, 1284); ctx.lineTo(1212, 1226); ctx.stroke();
    ctx.fillStyle = '#b5542f';
    ctx.beginPath(); ctx.moveTo(1136, 1228); ctx.lineTo(1180, 1198); ctx.lineTo(1224, 1228); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(1180, 1224); ctx.lineTo(1180, 1258); ctx.stroke();
    ctx.fillStyle = '#8a5a36'; roundRect(ctx, 1170, 1256, 20, 16, 4); ctx.fill();
  }});
  for (const b of world.beacons)
    standing.push({ y: b.y + 96, draw: () => drawBeacon(ctx, b, time, dark, next === b) });
  for (const v of world.villagers)
    standing.push({ y: v.y + 16, draw: () => drawPerson(ctx, v.x, v.y, v.angle, v.color,
      { walk: time * 7 + v.x, moving: v.moving > 0, dark, hat: v.role === 'shepherd' || v.role === 'miller' ? 'straw' : null }) });
  for (const d of world.deer) standing.push({ y: d.y + 20, draw: () => drawDeer(ctx, d, time) });
  for (const s of world.sheep) standing.push({ y: s.y + 14, draw: () => drawSheep(ctx, s, time) });
  for (const d of world.ducks) standing.push({ y: d.y + 8, draw: () => drawDuck(ctx, d, time) });
  const p = world.player;
  if (p.mode !== 'boat') standing.push({ y: world.boat.y + 10, draw: () => drawBoat(ctx, world.boat, time, dark) });
  if (p.mode !== 'horse') standing.push({ y: world.horse.y + 24, draw: () => drawHorse(ctx, world.horse, time, false, 0) });
  standing.push({ y: p.y + 26, draw: () => {
    if (p.mode === 'horse') {
      drawHorse(ctx, world.horse, time, true, p.walkPhase);
      drawPerson(ctx, p.x, p.y - 42, p.angle, PALETTE.cloak,
        { walk: p.walkPhase, moving: false, lantern: true, dark, hat: 'hood' });
    } else if (p.mode === 'boat') {
      drawBoat(ctx, world.boat, time, dark);
      drawPerson(ctx, p.x - Math.cos(p.angle) * 16, p.y - 26, p.angle, PALETTE.cloak,
        { lantern: true, dark, hat: 'hood' });
    } else {
      drawPerson(ctx, p.x, p.y, p.angle, PALETTE.cloak,
        { walk: p.walkPhase, moving: Math.hypot(p.vx, p.vy) > 30, lantern: true, dark, hat: 'hood', scale: 1.08 });
      // Cream-and-ember scarf streaming behind.
      const sx = p.x - Math.cos(p.angle) * 12, sy = p.y - 30;
      ctx.strokeStyle = PALETTE.scarf; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - Math.cos(p.angle) * 22, sy + 6 + Math.sin(time * 5) * 3,
        sx - Math.cos(p.angle) * 40, sy + 12 + Math.sin(time * 5 + 1) * 5);
      ctx.stroke();
    }
  }});
  standing.sort((a, b) => a.y - b.y);
  for (const s of standing) s.draw();

  // Birds overhead, with soft shadows on the ground.
  for (const b of world.birds) {
    if (!inView(b.x, b.y, 60)) continue;
    const flap = Math.sin(time * 9 + b.phase) * 7;
    ctx.strokeStyle = 'rgba(30,55,65,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x - 13, b.y - 70 + flap); ctx.quadraticCurveTo(b.x - 4, b.y - 78, b.x, b.y - 72);
    ctx.quadraticCurveTo(b.x + 4, b.y - 78, b.x + 13, b.y - 70 + flap);
    ctx.stroke();
  }
  // Fireflies at dusk, butterflies by day.
  if (dark > 0.35) {
    for (let i = 0; i < 46; i++) {
      const fx = cam.x + Math.sin(i * 37.7 + time * 0.23) * view.w / cam.zoom * 0.52;
      const fy = cam.y + Math.cos(i * 53.3 + time * 0.19) * view.h / cam.zoom * 0.52;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + i * 2.3));
      glow(ctx, fx, fy, 15, 'rgba(255,225,140,0.8)', tw * dark * 0.8);
      ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, 7); ctx.fill();
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const fx = cam.x + Math.sin(i * 41.3 + time * 0.31) * view.w / cam.zoom * 0.46;
      const fy = cam.y + Math.cos(i * 29.7 + time * 0.27) * view.h / cam.zoom * 0.44;
      const flap = Math.abs(Math.sin(time * 11 + i * 2)) * 6;
      ctx.fillStyle = ['#ff8fab', '#ffd166', '#c77dff'][i % 3];
      ctx.beginPath(); ctx.ellipse(fx - 4, fy, 5.5, 3 + flap * 0.4, -0.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(fx + 4, fy, 5.5, 3 + flap * 0.4, 0.5, 0, 7); ctx.fill();
    }
  }
  // Particles (beacon bursts, motes, boat wake, festival fireworks).
  for (const pt of world.particles) {
    ctx.globalAlpha = clamp(1 - pt.age / pt.life, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawLight(ctx, world, view, daylight, dusk);
  if (world.weather === 'rain') drawRain(ctx, world, view);
  // Vignette to hold the frame.
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(10,25,35,0)'); vg.addColorStop(1, 'rgba(10,25,35,0.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, view.w, view.h);
}

function drawLight(ctx, world, view, daylight, dusk) {
  const dark = 1 - daylight;
  if (dusk > 0.04) {
    const g = ctx.createLinearGradient(0, 0, 0, view.h);
    g.addColorStop(0, `rgba(255,130,70,${dusk * 0.20})`);
    g.addColorStop(0.6, `rgba(190,80,110,${dusk * 0.10})`);
    g.addColorStop(1, 'rgba(60,40,90,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  }
  if (dark > 0.04) {
    ctx.fillStyle = `rgba(18,28,72,${dark * 0.42})`;
    ctx.fillRect(0, 0, view.w, view.h);
  }
  // Drifting cloud shadows by day.
  if (daylight > 0.45) {
    for (let i = 0; i < 5; i++) {
      const cx = ((world.time * 14 + i * 430) % (view.w + 560)) - 280;
      const cy = (i * 173) % view.h;
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 230);
      g.addColorStop(0, 'rgba(30,60,70,0.13)'); g.addColorStop(1, 'rgba(30,60,70,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(cx, cy, 250, 105, 0, 0, 7); ctx.fill();
    }
  }
  void lerp;
}

function drawRain(ctx, world, view) {
  ctx.fillStyle = 'rgba(70,95,120,0.16)'; ctx.fillRect(0, 0, view.w, view.h);
  ctx.strokeStyle = 'rgba(210,235,250,0.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const x = ((i * 173.3 + world.time * 260) % (view.w + 80)) - 40;
    const y = ((i * 291.7 + world.time * 640) % (view.h + 60)) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
}
