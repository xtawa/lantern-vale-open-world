// The island itself: terrain features, creatures, the quest state machine and
// every rule that moves. Rendering reads this state; it never writes it.

import { WORLD, BEACONS, VILLAGERS, LORE, DAY_SECONDS } from './config.js';
import { makeRng, range, pick, chance, clamp, dist, angleDelta } from './random.js';

// Mirror Lake and the river that feeds it from Fern Falls.
export const LAKE = { x: 2020, y: 880, rx: 430, ry: 300 };
export const RIVER = [
  [520, 1480], [760, 1330], [1010, 1180], [1300, 1080], [1580, 1010], [1760, 950],
];
// The festival route: village to each beacon and home, drawn as a worn path.
export const ROUTE = [
  [1180, 1280], [860, 1180], [560, 1060], [430, 980], [470, 720], [620, 430],
  [920, 360], [1300, 330], [1660, 360], [1980, 400], [2280, 420], [2240, 760],
  [2050, 1180], [1620, 1300], [1180, 1280],
];

export function isWater(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  if (dx * dx + dy * dy < 1) return true;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) /
      ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
    if (dist(x, y, ax + (bx - ax) * t, ay + (by - ay) * t) < 34) return true;
  }
  return false;
}
// The island is a soft blob; beyond its shore is open sea.
export function landFactor(x, y) {
  const dx = (x - WORLD.width / 2) / (WORLD.width * 0.52);
  const dy = (y - WORLD.height / 2) / (WORLD.height * 0.55);
  const wobble = 0.06 * Math.sin(Math.atan2(dy, dx) * 5 + 1.3);
  return 1 - (dx * dx + dy * dy) + wobble;
}
export const onLand = (x, y) => landFactor(x, y) > 0.02;
// The northern ridge is too steep to climb except at the shrine pass.
export function isCliff(x, y) {
  if (y > 300) return false;
  if (Math.abs(x - 1300) < 150) return false;      // the shrine pass
  if (x > 2050) return false;                       // lighthouse headland path
  return y < 300 - Math.abs(x - 1150) * 0.04;
}

const HOUSE_SPOTS = [
  [1040, 1180, 0], [1140, 1150, 1], [1260, 1160, 2], [1330, 1240, 0],
  [1020, 1330, 2], [1120, 1400, 1], [1280, 1390, 0], [1390, 1330, 1],
  [960, 1240, 1], [1450, 1200, 2], [690, 520, 1], [2130, 1280, 0], [1960, 1330, 2],
];

export function createWorld(seed = WORLD.seed) {
  const rng = makeRng(seed);
  const trees = [], rocks = [], flowers = [], tufts = [], colliders = [];
  const clearOf = (x, y, r) =>
    BEACONS.every(b => dist(x, y, b.x, b.y) > r + 150) &&
    ROUTE.every(([rx, ry]) => dist(x, y, rx, ry) > r + 62) &&
    HOUSE_SPOTS.every(([hx, hy]) => dist(x, y, hx, hy) > r + 80) &&
    dist(x, y, 1180, 1280) > r + 150;

  // Pine forests on the ridge and fern grove, orchard trees near the village.
  for (let i = 0; i < 900 && trees.length < 340; i++) {
    const x = range(rng, 90, WORLD.width - 90), y = range(rng, 90, WORLD.height - 90);
    if (!onLand(x, y) || isWater(x, y) || !clearOf(x, y, 26)) continue;
    const forest = (y < 560 && x < 1900) || dist(x, y, 520, 1520) < 330 || dist(x, y, 1700, 500) < 260;
    if (!forest && !chance(rng, 0.16)) continue;
    const kind = forest && chance(rng, 0.78) ? 'pine' : chance(rng, 0.16) ? 'blossom' : 'oak';
    const tree = { x, y, kind, s: range(rng, 0.68, 1.18), sway: range(rng, 0, 6.28) };
    trees.push(tree); colliders.push({ x, y: y + 6, r: 9 * tree.s });
  }
  for (let i = 0; i < 130; i++) {
    const x = range(rng, 80, WORLD.width - 80), y = range(rng, 80, WORLD.height - 80);
    if (!onLand(x, y) || isWater(x, y)) continue;
    rocks.push({ x, y, s: range(rng, 0.5, 1.6), rot: range(rng, 0, 6.28) });
  }
  for (let i = 0; i < 900; i++) {
    const x = range(rng, 70, WORLD.width - 70), y = range(rng, 70, WORLD.height - 70);
    if (!onLand(x, y) || isWater(x, y)) continue;
    flowers.push({ x, y, c: pick(rng, ['#ff8fab', '#ffd166', '#ffffff', '#c77dff', '#ff9770']), s: range(rng, 2, 4.2) });
  }
  for (let i = 0; i < 700; i++) {
    const x = range(rng, 70, WORLD.width - 70), y = range(rng, 70, WORLD.height - 70);
    if (!onLand(x, y) || isWater(x, y)) continue;
    tufts.push({ x, y, s: range(rng, 0.7, 1.5), lean: range(rng, -0.4, 0.4) });
  }
  const houses = HOUSE_SPOTS.map(([x, y, style], i) => {
    colliders.push({ x, y: y + 18, r: 52 });
    return { x, y, style, s: range(rng, 0.9, 1.15), flip: i % 2 === 0 };
  });
  // Golden motes drift along the bends of the route and at quiet corners.
  const motes = [];
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const [ax, ay] = ROUTE[i], [bx, by] = ROUTE[i + 1];
    motes.push({ x: (ax + bx) / 2 + range(rng, -70, 70), y: (ay + by) / 2 + range(rng, -60, 60), taken: false, phase: range(rng, 0, 6.28) });
  }
  motes.push({ x: 520, y: 1420, taken: false, phase: 1 }, { x: 900, y: 1620, taken: false, phase: 2 },
    { x: 2020, y: 880, taken: false, phase: 3 }, { x: 2380, y: 900, taken: false, phase: 4 });

  const villagers = VILLAGERS.map(v => ({
    ...v, homeX: v.x, homeY: v.y, angle: range(rng, 0, 6.28),
    wander: range(rng, 0, 4), moving: 0, line: 0,
  }));
  const deer = Array.from({ length: 7 }, (_, i) => ({
    x: 760 + i * 90 + range(rng, -40, 40), y: 640 + range(rng, -90, 130),
    angle: range(rng, 0, 6.28), graze: range(rng, 0, 5), flee: 0, phase: range(rng, 0, 6.28),
  }));
  const sheep = Array.from({ length: 9 }, () => ({
    x: 900 + range(rng, -190, 190), y: 1620 + range(rng, -110, 110),
    angle: range(rng, 0, 6.28), graze: range(rng, 0, 5), phase: range(rng, 0, 6.28),
  }));
  const ducks = Array.from({ length: 6 }, (_, i) => ({
    x: LAKE.x + range(rng, -240, 240), y: LAKE.y + range(rng, -150, 150),
    angle: range(rng, 0, 6.28), phase: i * 1.1,
  }));
  const birds = Array.from({ length: 14 }, () => ({
    x: range(rng, 0, WORLD.width), y: range(rng, 0, WORLD.height),
    angle: range(rng, 0, 6.28), speed: range(rng, 34, 58), phase: range(rng, 0, 6.28),
  }));

  return {
    seed, time: 0, dayT: 0.32, weather: 'clear', weatherT: 46,
    trees, rocks, flowers, tufts, houses, colliders, motes, villagers, deer, sheep, ducks, birds,
    beacons: BEACONS.map(b => ({ ...b, lit: false, litAt: -99 })),
    lore: LORE.map(l => ({ ...l, read: false })),
    player: {
      x: 1180, y: 1330, vx: 0, vy: 0, angle: -Math.PI / 2, walkPhase: 0,
      stamina: 1, mode: 'foot', // foot | horse | boat
    },
    horse: { x: 1010, y: 1460, angle: 0.6, graze: 2 },
    boat: { x: 1905, y: 1120, angle: -0.7 },
    quest: 0, motesGot: 0, loreGot: 0, finished: false, finishT: 0,
    toast: null, toastT: 0, speech: null, speechT: 0, particles: [],
    discovered: new Set(['Emberwick Village']),
  };
}

export function dayPhase(world) {
  // dayT 0 = dawn, 0.5 = dusk, 0.75 = midnight.
  const sun = Math.sin(world.dayT * Math.PI * 2);
  return { sun, daylight: clamp(0.5 + sun * 0.85, 0.06, 1), dusk: clamp(1 - Math.abs(sun) * 2.6, 0, 1) * (world.dayT < 0.62 ? 1 : 0.4) };
}
export function clockLabel(world) {
  const hours = (6 + world.dayT * 24) % 24;
  const h = Math.floor(hours), m = Math.floor((hours - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function burst(world, x, y, n, colors, speed = 130, life = 1.4, gravity = -30) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: life * (0.6 + Math.random() * 0.8), age: 0,
      color: colors[i % colors.length], size: 2 + Math.random() * 3.4, gravity,
    });
  }
}
export function toast(world, title, body) { world.toast = { title, body }; world.toastT = 4.6; }

function blocked(world, x, y, mode) {
  if (mode === 'boat') return !isWater(x, y) && landFactor(x, y) > 0.10;
  if (!onLand(x, y) || isWater(x, y) || isCliff(x, y)) return true;
  for (const c of world.colliders) if (dist(x, y, c.x, c.y) < c.r + 9) return true;
  return false;
}

export function nearestInteractable(world) {
  const p = world.player;
  const beacon = world.beacons[world.quest];
  if (beacon && !beacon.lit && dist(p.x, p.y, beacon.x, beacon.y) < 105)
    return { kind: 'beacon', label: `E — light the ${beacon.name} beacon`, target: beacon };
  for (const v of world.villagers)
    if (dist(p.x, p.y, v.x, v.y) < 78) return { kind: 'talk', label: `E — talk to ${v.name}, ${v.role}`, target: v };
  for (const l of world.lore)
    if (dist(p.x, p.y, l.x, l.y) < 70) return { kind: 'lore', label: 'E — read the lore stone', target: l };
  return null;
}
export function mountHint(world) {
  const p = world.player;
  if (p.mode === 'horse') return 'F — hop off Pip';
  if (p.mode === 'boat') return 'F — moor the boat';
  if (dist(p.x, p.y, world.horse.x, world.horse.y) < 90) return 'F — ride Pip the horse';
  if (dist(p.x, p.y, world.boat.x, world.boat.y) < 120) return 'F — sail Pell’s boat';
  return null;
}

export function interact(world, audio) {
  const hit = nearestInteractable(world);
  if (!hit) return false;
  if (hit.kind === 'beacon') {
    hit.target.lit = true; hit.target.litAt = world.time; world.quest++;
    burst(world, hit.target.x, hit.target.y - 90, 90, ['#ffd166', '#ff8a3d', '#fff3d6', '#7ae0d3'], 190, 2.2);
    audio?.beacon();
    if (world.quest >= world.beacons.length) {
      world.finished = true; world.finishT = 0;
      toast(world, 'All five beacons lit!', 'The festival begins in Emberwick Village. The vale is yours to wander.');
    } else {
      toast(world, `${hit.target.name} beacon lit`, `${world.quest} of 5 — next, the ${world.beacons[world.quest].name}. Follow the amber route.`);
    }
  } else if (hit.kind === 'talk') {
    const v = hit.target;
    world.speech = { name: v.name, text: v.lines[v.line % v.lines.length], x: v.x, y: v.y };
    world.speechT = 4.2; v.line++; audio?.blip();
  } else {
    hit.target.read = true; world.loreGot = world.lore.filter(l => l.read).length;
    world.speech = { name: 'Lore stone', text: hit.target.text, x: hit.target.x, y: hit.target.y };
    world.speechT = 5; audio?.chime();
  }
  return true;
}

export function toggleMount(world, audio) {
  const p = world.player;
  if (p.mode !== 'foot') {
    // Step ashore / hop off beside the mount.
    const spot = [[0, 46], [46, 0], [0, -46], [-46, 0]]
      .map(([dx, dy]) => [p.x + dx, p.y + dy]).find(([x, y]) => !blocked(world, x, y, 'foot'));
    if (p.mode === 'boat' && !spot) { toast(world, 'No shore here', 'Sail closer to a bank to moor the boat.'); return; }
    if (spot) { p.x = spot[0]; p.y = spot[1]; }
    p.mode = 'foot'; audio?.blip(); return;
  }
  if (dist(p.x, p.y, world.horse.x, world.horse.y) < 95) {
    p.mode = 'horse'; p.x = world.horse.x; p.y = world.horse.y; audio?.neigh?.();
    toast(world, 'Riding Pip', 'Hold Shift to gallop. F to hop off.');
  } else if (dist(p.x, p.y, world.boat.x, world.boat.y) < 130) {
    p.mode = 'boat'; p.x = world.boat.x; p.y = world.boat.y; audio?.splash?.();
    toast(world, 'Sailing Mirror Lake', 'Steer with WASD. F near a bank to moor.');
  }
}

// One fixed step of the simulation. input: {x, y, sprint, clickTarget}
export function stepWorld(world, input, dt, audio) {
  world.time += dt;
  world.dayT = (world.dayT + dt / DAY_SECONDS) % 1;
  world.weatherT -= dt;
  if (world.weatherT <= 0) {
    world.weather = world.weather === 'rain' ? 'clear' : (Math.random() < 0.4 ? 'rain' : 'clear');
    world.weatherT = world.weather === 'rain' ? 26 : 55 + Math.random() * 40;
    if (world.weather === 'rain') toast(world, 'A soft rain rolls in', 'The lanterns glow warmer for it.');
  }
  if (world.toastT > 0) world.toastT -= dt;
  if (world.speechT > 0) world.speechT -= dt;
  if (world.finished) {
    world.finishT += dt;
    if (Math.random() < dt * 1.6) {
      const b = world.beacons[Math.floor(Math.random() * world.beacons.length)];
      burst(world, b.x + (Math.random() - 0.5) * 160, b.y - 260 - Math.random() * 120, 46,
        ['#ffd166', '#ff8fab', '#7ae0d3', '#c77dff'], 150, 1.8, 60);
    }
  }

  const p = world.player;
  let ix = input.x, iy = input.y;
  if ((ix === 0 && iy === 0) && input.clickTarget) {
    const d = dist(p.x, p.y, input.clickTarget.x, input.clickTarget.y);
    if (d < 18) input.clickTarget = null;
    else { ix = (input.clickTarget.x - p.x) / d; iy = (input.clickTarget.y - p.y) / d; }
  }
  const mag = Math.hypot(ix, iy);
  if (mag > 0) { ix /= mag; iy /= mag; }
  const baseSpeed = p.mode === 'horse' ? 345 : p.mode === 'boat' ? 235 : 205;
  const sprinting = input.sprint && mag > 0 && p.stamina > 0.02;
  if (sprinting) p.stamina = clamp(p.stamina - dt * 0.34, 0, 1);
  else p.stamina = clamp(p.stamina + dt * 0.22, 0, 1);
  const speed = baseSpeed * (sprinting ? 1.55 : 1);
  const accel = p.mode === 'boat' ? 2.2 : 9;
  p.vx += (ix * speed - p.vx) * Math.min(1, accel * dt);
  p.vy += (iy * speed - p.vy) * Math.min(1, accel * dt);
  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  if (!blocked(world, nx, p.y, p.mode)) p.x = nx; else p.vx *= 0.3;
  if (!blocked(world, p.x, ny, p.mode)) p.y = ny; else p.vy *= 0.3;
  const moving = Math.hypot(p.vx, p.vy);
  if (moving > 24) {
    const target = Math.atan2(p.vy, p.vx);
    p.angle += angleDelta(p.angle, target) * Math.min(1, dt * 10);
    p.walkPhase += dt * moving * 0.045;
  }
  if (p.mode === 'horse') { world.horse.x = p.x; world.horse.y = p.y; world.horse.angle = p.angle; }
  if (p.mode === 'boat') {
    world.boat.x = p.x; world.boat.y = p.y; world.boat.angle = p.angle;
    if (moving > 60 && Math.random() < dt * 14)
      world.particles.push({ x: p.x - Math.cos(p.angle) * 34, y: p.y - Math.sin(p.angle) * 34 + 8,
        vx: -p.vx * 0.14, vy: 12, life: 0.9, age: 0, color: 'rgba(255,255,255,0.75)', size: 3.4, gravity: 0 });
  }

  // Golden motes: walk (or sail) through one to gather its light.
  for (const m of world.motes) {
    if (!m.taken && dist(p.x, p.y, m.x, m.y) < 46) {
      m.taken = true; world.motesGot++;
      burst(world, m.x, m.y - 18, 22, ['#ffd166', '#fff3d6'], 90, 1);
      audio?.chime();
      toast(world, `Lantern mote ${world.motesGot} of ${world.motes.length}`, 'A little of the old route-light, gathered.');
    }
  }
  // Discovering a place names it on the map.
  for (const place of [{ name: 'Windmill Hill', x: 430, y: 980 }, { name: 'Star Observatory', x: 620, y: 430 },
    { name: 'Sky Shrine', x: 1300, y: 330 }, { name: 'Gull Lighthouse', x: 2280, y: 420 },
    { name: 'Mirror Lake', x: 2020, y: 880 }, { name: 'Emberwick Harbour', x: 2050, y: 1180 },
    { name: 'Fern Falls', x: 520, y: 1520 }, { name: 'Shepherd Meadows', x: 900, y: 1620 }]) {
    if (!world.discovered.has(place.name) && dist(p.x, p.y, place.x, place.y) < 260) {
      world.discovered.add(place.name);
      toast(world, place.name, 'Discovered — marked on your map (M).');
      audio?.chime();
    }
  }

  // Villagers amble around their homes; deer graze and shy away; sheep drift;
  // ducks circle the lake; birds cross the whole island.
  for (const v of world.villagers) {
    v.wander -= dt;
    if (v.wander <= 0) { v.wander = 2 + Math.random() * 4; v.angle = Math.random() * Math.PI * 2; v.moving = Math.random() < 0.62 ? 1 : 0; }
    if (dist(p.x, p.y, v.x, v.y) < 86) { v.moving = 0; v.angle = Math.atan2(p.y - v.y, p.x - v.x); }
    if (v.moving) {
      const vx = v.x + Math.cos(v.angle) * 34 * dt, vy = v.y + Math.sin(v.angle) * 34 * dt;
      if (dist(vx, vy, v.homeX, v.homeY) < 130 && !isWater(vx, vy)) { v.x = vx; v.y = vy; }
      else v.angle += Math.PI;
    }
  }
  for (const d of world.deer) {
    const near = dist(p.x, p.y, d.x, d.y);
    if (near < 170 && moving > 90) d.flee = 1.4;
    if (d.flee > 0) {
      d.flee -= dt;
      const away = Math.atan2(d.y - p.y, d.x - p.x);
      d.angle += angleDelta(d.angle, away) * Math.min(1, dt * 5);
      d.x += Math.cos(d.angle) * 240 * dt; d.y += Math.sin(d.angle) * 240 * dt;
    } else {
      d.graze -= dt;
      if (d.graze <= 0) { d.graze = 2 + Math.random() * 4; d.angle = Math.random() * Math.PI * 2; }
      d.x += Math.cos(d.angle) * 16 * dt; d.y += Math.sin(d.angle) * 16 * dt;
    }
    d.x = clamp(d.x, 160, WORLD.width - 160); d.y = clamp(d.y, 200, WORLD.height - 160);
    if (isWater(d.x, d.y)) { d.x -= Math.cos(d.angle) * 60 * dt; d.y -= Math.sin(d.angle) * 60 * dt; }
  }
  for (const s of world.sheep) {
    s.graze -= dt;
    if (s.graze <= 0) { s.graze = 3 + Math.random() * 5; s.angle = Math.random() * Math.PI * 2; }
    s.x += Math.cos(s.angle) * 13 * dt; s.y += Math.sin(s.angle) * 13 * dt;
    if (dist(s.x, s.y, 900, 1620) > 280) s.angle = Math.atan2(1620 - s.y, 900 - s.x);
  }
  for (const d of world.ducks) {
    d.angle += Math.sin(world.time * 0.24 + d.phase) * dt * 0.5;
    d.x += Math.cos(d.angle) * 26 * dt; d.y += Math.sin(d.angle) * 26 * dt;
    const ex = (d.x - LAKE.x) / (LAKE.rx - 60), ey = (d.y - LAKE.y) / (LAKE.ry - 50);
    if (ex * ex + ey * ey > 1) d.angle = Math.atan2(LAKE.y - d.y, LAKE.x - d.x);
  }
  for (const b of world.birds) {
    b.x += Math.cos(b.angle) * b.speed * dt; b.y += Math.sin(b.angle) * b.speed * dt;
    if (b.x < -80) b.x = WORLD.width + 80; if (b.x > WORLD.width + 80) b.x = -80;
    if (b.y < -80) b.y = WORLD.height + 80; if (b.y > WORLD.height + 80) b.y = -80;
  }
  world.particles = world.particles.filter(pt => {
    pt.age += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.gravity * dt;
    return pt.age < pt.life;
  });
}
