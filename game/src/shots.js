// Screenshot scenes behind ?shot=cover|title|dusk|map. Each stages the real
// simulation — real positions, real quest progress, real time of day — so a
// screenshot is exactly what a player would see standing there.

export function stageShot(name, world, ui) {
  const p = world.player;
  const lightFirst = (n) => {
    world.beacons.forEach((b, i) => { b.lit = i < n; b.litAt = world.time - 30; });
    world.quest = n;
  };
  if (name === 'title') {
    ui.screen = 'title'; world.dayT = 0.46; // golden hour over the village
    p.x = 1180; p.y = 1330; p.angle = -Math.PI / 2;
    lightFirst(1); world.motesGot = 3;
    world.motes.slice(0, 3).forEach(m => { m.taken = true; });
    ui.camX = 1180; ui.camY = 1180; ui.camZoom = 0.92;
  } else if (name === 'dusk') {
    // Riding Pip up to the Sky Shrine at dusk, two beacons already burning.
    ui.screen = 'play'; world.dayT = 0.52;
    lightFirst(2); world.motesGot = 7; world.loreGot = 2;
    world.motes.slice(0, 7).forEach(m => { m.taken = true; });
    world.lore.slice(0, 2).forEach(l => { l.read = true; });
    p.mode = 'horse'; p.x = 1272; p.y = 545; p.angle = -1.25;
    world.deer.forEach((d, i) => { d.x = 860 + i * 74; d.y = 700 + (i % 3) * 52; d.angle = 0.4; });
    world.horse.x = p.x; world.horse.y = p.y; world.horse.angle = p.angle;
    world.discovered = new Set(['Emberwick Village', 'Windmill Hill', 'Star Observatory', 'Sky Shrine']);
    ui.camX = 1285; ui.camY = 460; ui.camZoom = 1.0;
  } else if (name === 'map') {
    ui.screen = 'play'; ui.mapOpen = true; world.dayT = 0.36;
    lightFirst(3); world.motesGot = 9; world.loreGot = 3;
    world.motes.slice(0, 9).forEach(m => { m.taken = true; });
    p.x = 1980; p.y = 700; p.angle = -0.5;
    world.discovered = new Set(['Emberwick Village', 'Windmill Hill', 'Star Observatory',
      'Sky Shrine', 'Gull Lighthouse', 'Mirror Lake', 'Emberwick Harbour']);
    ui.camX = p.x; ui.camY = p.y; ui.camZoom = 1.0;
  } else {
    // cover: the festival route in full view — village, windmill beacon lit,
    // the amber route running on, quest card, compass and minimap up.
    ui.screen = 'play'; world.dayT = 0.34;
    lightFirst(1); world.motesGot = 4; world.loreGot = 1;
    world.motes.slice(0, 4).forEach(m => { m.taken = true; });
    p.x = 688; p.y = 1082; p.angle = -2.2; p.mode = 'foot';
    world.horse.x = 796; world.horse.y = 1098; world.horse.angle = -2.4;
    world.deer.forEach((d, i) => { d.x = 980 + i * 66; d.y = 760 + (i % 3) * 44; });
    world.discovered = new Set(['Emberwick Village', 'Windmill Hill']);
    ui.camX = 790; ui.camY = 1020; ui.camZoom = 0.9;
  }
  world.toast = null; world.toastT = 0; world.speechT = 0;
  // Let creatures settle into natural poses before the shutter.
  return ui;
}
