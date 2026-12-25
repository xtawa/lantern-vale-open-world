// Interface drawn on the same canvas: quest card, compass, minimap, the full
// island map, toasts, speech, title and festival screens. Cream paper cards
// with amber trim, so the UI reads as one festival notice-board.

import { WORLD, PALETTE, PLACES, CONTROLS } from './config.js';
import { clockLabel, nearestInteractable, mountHint } from './world.js';
import { roundRect } from './terrain.js';
import { clamp } from './random.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function card(ctx, x, y, w, h, alpha = 0.92) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,30,40,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  ctx.fillStyle = `rgba(253,246,227,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(184,132,63,0.65)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,184,77,0.5)'; ctx.lineWidth = 1.2;
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 11); ctx.stroke();
}
function lanternMark(ctx, x, y, s, lit) {
  ctx.fillStyle = '#17303a'; roundRect(ctx, x - 8 * s, y - 11 * s, 16 * s, 22 * s, 5 * s); ctx.fill();
  ctx.fillStyle = lit ? '#ffd166' : '#9db2ba';
  roundRect(ctx, x - 5 * s, y - 7 * s, 10 * s, 14 * s, 3 * s); ctx.fill();
  ctx.fillStyle = '#b5542f';
  ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 11 * s); ctx.lineTo(x, y - 19 * s); ctx.lineTo(x + 10 * s, y - 11 * s); ctx.closePath(); ctx.fill();
}

export function drawHud(ctx, world, view, ui) {
  const p = world.player;
  // Quest card, top-left.
  card(ctx, 18, 16, 332, 104);
  ctx.fillStyle = PALETTE.ember; ctx.font = `bold 12px ${SANS}`;
  ctx.textAlign = 'left'; ctx.fillText('THE FESTIVAL OF FIVE LIGHTS', 36, 40);
  ctx.fillStyle = PALETTE.ink; ctx.font = `bold 18.5px ${SERIF}`;
  const next = world.beacons[world.quest];
  ctx.fillText(world.finished ? 'Every beacon burns bright' :
    `Light the ${next.name} beacon`, 36, 66);
  ctx.font = `14px ${SANS}`; ctx.fillStyle = '#5a6a72';
  const distTxt = next ? `${Math.round(Math.hypot(next.x - p.x, next.y - p.y) / 10)} m · ask ${next.keeper}` : 'Return to Emberwick for the festival';
  ctx.fillText(distTxt, 36, 88);
  world.beacons.forEach((b, i) => lanternMark(ctx, 262 + i * 17, 42, 0.72, b.lit));
  // Stamina ribbon and gathered light.
  ctx.fillStyle = 'rgba(23,48,58,0.16)'; roundRect(ctx, 36, 98, 128, 8, 4); ctx.fill();
  ctx.fillStyle = p.stamina > 0.25 ? PALETTE.teal : PALETTE.ember;
  roundRect(ctx, 36, 98, 128 * clamp(p.stamina, 0, 1), 8, 4); ctx.fill();
  ctx.fillStyle = '#5a6a72'; ctx.font = `12.5px ${SANS}`;
  ctx.fillText(`◆ ${world.motesGot}/${world.motes.length} motes  ❧ ${world.loreGot}/${world.lore.length} lore`, 174, 106);

  drawCompass(ctx, world, view);
  drawMinimap(ctx, world, view, ui);
  // Clock and weather, under the minimap.
  const label = `${clockLabel(world)} · ${world.weather === 'rain' ? 'soft rain' : 'clear skies'}${p.mode === 'horse' ? ' · riding Pip' : p.mode === 'boat' ? ' · sailing' : ''}`;
  ctx.font = `bold 13.5px ${SANS}`;
  const tw = ctx.measureText(label).width + 30;
  card(ctx, view.w - tw - 18, 196, tw, 30, 0.88);
  ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'center';
  ctx.fillText(label, view.w - tw / 2 - 18, 216);

  // Context prompt, bottom centre.
  const hint = nearestInteractable(world)?.label || mountHint(world);
  if (hint && !ui.mapOpen) {
    ctx.font = `bold 16px ${SANS}`;
    const w = ctx.measureText(hint).width + 44;
    card(ctx, view.w / 2 - w / 2, view.h - 76, w, 40, 0.95);
    ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'center';
    ctx.fillText(hint, view.w / 2, view.h - 50);
  }
  // Controls reminder, bottom-left.
  ctx.font = `13px ${SANS}`; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(253,246,227,0.92)';
  ctx.shadowColor = 'rgba(10,30,40,0.7)'; ctx.shadowBlur = 6;
  ctx.fillText('WASD walk · Shift sprint · E interact · F ride/sail · M map · N dusk', 20, view.h - 20);
  ctx.shadowBlur = 0;

  if (world.toastT > 0 && world.toast) {
    const a = clamp(world.toastT / 0.6, 0, 1) * clamp((4.6 - world.toastT) / 0.35 + 0.2, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    card(ctx, view.w / 2 - 268, 122, 536, 66, 0.96);
    lanternMark(ctx, view.w / 2 - 232, 158, 1.05, true);
    ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 20px ${SERIF}`; ctx.fillText(world.toast.title, view.w / 2 + 18, 152);
    ctx.font = `14.5px ${SANS}`; ctx.fillStyle = '#5a6a72';
    ctx.fillText(world.toast.body, view.w / 2 + 18, 175);
    ctx.restore();
  }
  if (world.speechT > 0 && world.speech) {
    ctx.save();
    ctx.font = `15.5px ${SANS}`;
    const w = Math.min(520, ctx.measureText(world.speech.text).width + 52);
    card(ctx, view.w / 2 - w / 2, view.h - 168, w, 62, 0.97);
    ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.ember;
    ctx.font = `bold 13px ${SANS}`; ctx.fillText(world.speech.name.toUpperCase(), view.w / 2 - w / 2 + 22, view.h - 140);
    ctx.fillStyle = PALETTE.ink; ctx.font = `italic 16px ${SERIF}`;
    ctx.fillText(world.speech.text, view.w / 2 - w / 2 + 22, view.h - 117);
    ctx.restore();
  }
  if (ui.mapOpen) drawBigMap(ctx, world, view, ui);
  if (ui.paused) {
    ctx.fillStyle = 'rgba(16,34,43,0.55)'; ctx.fillRect(0, 0, view.w, view.h);
    card(ctx, view.w / 2 - 170, view.h / 2 - 66, 340, 132);
    ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 30px ${SERIF}`; ctx.fillText('Paused', view.w / 2, view.h / 2 - 12);
    ctx.font = `15px ${SANS}`; ctx.fillStyle = '#5a6a72';
    ctx.fillText('P to keep wandering · R to restart', view.w / 2, view.h / 2 + 22);
  }
  if (world.finished && world.finishT < 9 && !ui.mapOpen) drawFestival(ctx, world, view);
}

function drawCompass(ctx, world, view) {
  const w = 340, x = view.w / 2 - w / 2, y = 16;
  card(ctx, x, y, w, 34, 0.85);
  const heading = world.player.angle; // 0 = east
  const names = [['E', 0], ['SE', Math.PI / 4], ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4],
    ['W', Math.PI], ['NW', -3 * Math.PI / 4], ['N', -Math.PI / 2], ['NE', -Math.PI / 4]];
  ctx.save();
  roundRect(ctx, x + 6, y + 4, w - 12, 26, 9); ctx.clip();
  ctx.textAlign = 'center';
  for (const [name, ang] of names) {
    let d = ang - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const px = view.w / 2 + d * 105;
    if (px < x + 14 || px > x + w - 14) continue;
    ctx.fillStyle = name.length === 1 ? PALETTE.ink : '#8a9aa2';
    ctx.font = `bold ${name.length === 1 ? 16 : 12}px ${SANS}`;
    ctx.fillText(name, px, y + 23);
  }
  const next = world.beacons[world.quest];
  if (next) {
    const ang = Math.atan2(next.y - world.player.y, next.x - world.player.x);
    let d = ang - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const px = clamp(view.w / 2 + d * 105, x + 18, x + w - 18);
    ctx.fillStyle = PALETTE.ember;
    ctx.save(); ctx.translate(px, y + 17); ctx.rotate(Math.PI / 4); ctx.fillRect(-6, -6, 12, 12); ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath(); ctx.moveTo(view.w / 2 - 6, y + 2); ctx.lineTo(view.w / 2 + 6, y + 2); ctx.lineTo(view.w / 2, y + 11); ctx.closePath(); ctx.fill();
}

function mapDots(ctx, world, ox, oy, scale, labels) {
  const X = (wx) => ox + wx * scale, Y = (wy) => oy + wy * scale;
  // Route to the next beacon.
  const next = world.beacons[world.quest];
  if (next) {
    ctx.strokeStyle = 'rgba(255,140,50,0.9)'; ctx.lineWidth = Math.max(2, scale * 7);
    ctx.setLineDash([7, 6]); ctx.lineDashOffset = -world.time * 22;
    ctx.beginPath(); ctx.moveTo(X(world.player.x), Y(world.player.y));
    ctx.quadraticCurveTo(X((world.player.x + next.x) / 2), Y((world.player.y + next.y) / 2 - 60), X(next.x), Y(next.y));
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const place of PLACES) {
    const known = world.discovered.has(place.name);
    ctx.fillStyle = known ? '#17303a' : 'rgba(23,48,58,0.35)';
    ctx.beginPath(); ctx.arc(X(place.x), Y(place.y), labels ? 4.5 : 3, 0, 7); ctx.fill();
    if (labels) {
      ctx.font = `bold 14px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillStyle = known ? PALETTE.ink : 'rgba(23,48,58,0.45)';
      ctx.fillText(known ? place.name : '?', X(place.x), Y(place.y) - (labels ? 20 : 10));
    }
  }
  world.beacons.forEach((b, i) => {
    const isNext = i === world.quest;
    lanternMark(ctx, X(b.x), Y(b.y) + (labels ? 8 : -4), labels ? 1 : 0.72, b.lit);
    if (isNext) {
      ctx.strokeStyle = `rgba(255,140,50,${0.65 + Math.sin(world.time * 4) * 0.3})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(X(b.x), Y(b.y) + (labels ? 8 : -4), (labels ? 19 : 13) + Math.sin(world.time * 4) * 3, 0, 7); ctx.stroke();
    }
  });
  for (const m of world.motes) {
    if (m.taken) continue;
    ctx.fillStyle = '#ffb84d';
    ctx.save(); ctx.translate(X(m.x), Y(m.y)); ctx.rotate(Math.PI / 4);
    const s = labels ? 4 : 2.6; ctx.fillRect(-s, -s, s * 2, s * 2); ctx.restore();
  }
  // The player, as a teal arrow with a cream ring.
  const px = X(world.player.x), py = Y(world.player.y);
  ctx.fillStyle = '#fdf6e3'; ctx.beginPath(); ctx.arc(px, py, labels ? 11 : 8, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(px, py); ctx.rotate(world.player.angle);
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath(); ctx.moveTo(labels ? 10 : 7.5, 0); ctx.lineTo(-6, -5.5); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawMinimap(ctx, world, view, ui) {
  const w = 232, h = 170, x = view.w - w - 18, y = 16;
  card(ctx, x, y, w, h, 0.94);
  ctx.save();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 10); ctx.clip();
  ctx.drawImage(ui.terrain, x + 7, y + 7, w - 14, h - 14);
  ctx.fillStyle = 'rgba(253,246,227,0.14)'; ctx.fillRect(x + 7, y + 7, w - 14, h - 14);
  mapDots(ctx, world, x + 7, y + 7, (w - 14) / WORLD.width, false);
  ctx.restore();
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(253,246,227,0.95)';
  ctx.shadowColor = 'rgba(10,30,40,0.8)'; ctx.shadowBlur = 5; ctx.font = `bold 12px ${SANS}`;
  ctx.fillText('M — map', x + w - 14, y + h - 12); ctx.shadowBlur = 0;
}

function drawBigMap(ctx, world, view, ui) {
  ctx.fillStyle = 'rgba(16,34,43,0.62)'; ctx.fillRect(0, 0, view.w, view.h);
  const w = Math.min(view.w - 90, 1020, (view.h - 118) / (WORLD.height / WORLD.width)), h = w * (WORLD.height / WORLD.width) + 92;
  const x = view.w / 2 - w / 2, y = view.h / 2 - h / 2;
  card(ctx, x, y, w, h, 0.98);
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 30px ${SERIF}`; ctx.fillText('The Island of Lantern Vale', view.w / 2, y + 44);
  ctx.font = `14.5px ${SANS}`; ctx.fillStyle = '#5a6a72';
  ctx.fillText('Follow the amber route · ◆ golden motes · lanterns mark the five beacons', view.w / 2, y + 68);
  const mx = x + 26, my = y + 82, mw = w - 52, mh = mw * (WORLD.height / WORLD.width);
  ctx.save();
  roundRect(ctx, mx, my, mw, mh, 12); ctx.clip();
  ctx.drawImage(ui.terrain, mx, my, mw, mh);
  mapDots(ctx, world, mx, my, mw / WORLD.width, true);
  ctx.restore();
  ctx.strokeStyle = 'rgba(184,132,63,0.7)'; ctx.lineWidth = 2;
  roundRect(ctx, mx, my, mw, mh, 12); ctx.stroke();
  ctx.font = `bold 14px ${SANS}`; ctx.fillStyle = PALETTE.ink;
  ctx.fillText('M or Esc — back to the vale', view.w / 2, y + h - 16);
}

function drawFestival(ctx, world, view) {
  const a = clamp(world.finishT / 0.8, 0, 1) * clamp((9 - world.finishT) / 1.2, 0, 1);
  ctx.save(); ctx.globalAlpha = a;
  card(ctx, view.w / 2 - 320, view.h * 0.16, 640, 150, 0.97);
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.ember;
  ctx.font = `bold 14px ${SANS}`; ctx.fillText('✦ THE FESTIVAL OF FIVE LIGHTS ✦', view.w / 2, view.h * 0.16 + 38);
  ctx.fillStyle = PALETTE.ink; ctx.font = `bold 40px ${SERIF}`;
  ctx.fillText('The vale is lit again', view.w / 2, view.h * 0.16 + 84);
  ctx.font = `16px ${SANS}`; ctx.fillStyle = '#5a6a72';
  ctx.fillText(`Five beacons · ${world.motesGot} motes gathered · ${world.loreGot} lore stones read — keep wandering, keeper.`,
    view.w / 2, view.h * 0.16 + 116);
  ctx.restore();
}

export function drawTitle(ctx, world, view, ui) {
  // A soft dusk wash over the living panorama behind the title.
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, 'rgba(18,42,66,0.42)');
  g.addColorStop(0.55, 'rgba(120,60,80,0.16)');
  g.addColorStop(1, 'rgba(16,34,43,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);

  ctx.textAlign = 'center';
  const glowG = ctx.createRadialGradient(view.w / 2, view.h * 0.155, 4, view.w / 2, view.h * 0.155, 120);
  glowG.addColorStop(0, 'rgba(255,205,110,0.5)'); glowG.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glowG; ctx.beginPath(); ctx.arc(view.w / 2, view.h * 0.155, 120, 0, 7); ctx.fill();
  lanternMark(ctx, view.w / 2, view.h * 0.155, 1.9, true);

  ctx.fillStyle = '#fdf6e3';
  ctx.shadowColor = 'rgba(10,25,40,0.75)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
  ctx.font = `bold ${Math.min(96, view.w * 0.082)}px ${SERIF}`;
  ctx.fillText('Lantern Vale', view.w / 2, view.h * 0.315);
  ctx.shadowBlur = 8;
  ctx.font = `italic ${Math.min(25, view.w * 0.021)}px ${SERIF}`;
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText('An open-world lantern quest — five beacons, one island, festival by nightfall', view.w / 2, view.h * 0.375);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

  // Story + controls card.
  const w = Math.min(760, view.w - 60), h = 218;
  const x = view.w / 2 - w / 2, y = view.h * 0.425;
  card(ctx, x, y, w, h, 0.95);
  ctx.fillStyle = PALETTE.ink; ctx.font = `17px ${SERIF}`;
  ctx.fillText('A storm snuffed the five beacons of Lantern Vale on festival eve.', view.w / 2, y + 38);
  ctx.fillText('Cross the island on foot, on Pip the horse and by Pell’s boat; gather golden', view.w / 2, y + 63);
  ctx.fillText('motes, hear the villagers out, and light every beacon before the festival.', view.w / 2, y + 88);
  const colW = (w - 90) / 2;
  CONTROLS.forEach(([key, what], i) => {
    const cx = x + 46 + (i % 2) * colW, cy = y + 122 + Math.floor(i / 2) * 24;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.ember; ctx.font = `bold 14.5px ${SANS}`;
    ctx.fillText(key, cx, cy);
    ctx.fillStyle = '#43565f'; ctx.font = `14.5px ${SANS}`;
    ctx.fillText(what, cx + 132, cy);
  });
  ctx.textAlign = 'center';

  // Play button (also clickable; main.js hit-tests ui.playButton).
  const bw = 300, bh = 58, bx = view.w / 2 - bw / 2, by = y + h + 26;
  ui.playButton = { x: bx, y: by, w: bw, h: bh };
  const pulse = 0.5 + Math.sin(world.time * 2.6) * 0.5;
  ctx.save();
  ctx.shadowColor = `rgba(255,160,60,${0.45 + pulse * 0.35})`; ctx.shadowBlur = 26;
  const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
  bg.addColorStop(0, '#ffb84d'); bg.addColorStop(1, '#ff8a3d');
  ctx.fillStyle = bg; roundRect(ctx, bx, by, bw, bh, 29); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,243,214,0.9)'; ctx.lineWidth = 2.4;
  roundRect(ctx, bx + 3, by + 3, bw - 6, bh - 6, 26); ctx.stroke();
  ctx.fillStyle = '#3d2410'; ctx.font = `bold 23px ${SANS}`;
  ctx.fillText('▶  Begin the quest', view.w / 2, by + 38);
  ctx.fillStyle = 'rgba(253,246,227,0.9)'; ctx.font = `14px ${SANS}`;
  ctx.fillText('or press Enter · sound on for lantern chimes and birdsong', view.w / 2, by + bh + 28);
}
