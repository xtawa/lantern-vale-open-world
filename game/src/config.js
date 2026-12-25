// Lantern Vale — shared constants: the island, its landmarks, its palette.
// One seeded island, 2600 x 1900 world units, explored on foot, on horseback
// and by boat. The quest: relight the five beacons before the festival.

export const WORLD = { width: 2600, height: 1900, seed: 20261225 };
export const DAY_SECONDS = 300;          // one full day-night cycle
export const STEP = 1 / 60;

export const PALETTE = {
  ink: '#17303a', cream: '#fff3d6', paper: '#fdf6e3', amber: '#ffb84d',
  ember: '#ff8a3d', teal: '#177e7a', deepTeal: '#0f5a5e', cloak: '#14666b',
  scarf: '#e4572e', grass: '#79b657', meadow: '#9ccb6b', pine: '#2e6b4f',
  pineDark: '#1f4d3a', sand: '#ecd9a8', water: '#3d9db8', waterDeep: '#24708e',
  roof: '#b5542f', roofBlue: '#3f6d8e', stone: '#8d99a6', wood: '#8a5a36',
};

// The five beacons, in the order the festival route visits them. Each sits at a
// landmark, so the route itself teaches the island: village -> windmill ->
// observatory -> shrine -> lighthouse -> harbour, then home for the festival.
export const BEACONS = [
  { id: 'windmill', name: 'Windmill Hill', x: 430, y: 980, keeper: 'Maren the miller' },
  { id: 'observatory', name: 'Star Observatory', x: 620, y: 430, keeper: 'Old Tobin' },
  { id: 'shrine', name: 'Sky Shrine', x: 1300, y: 330, keeper: 'Sister Wren' },
  { id: 'lighthouse', name: 'Gull Lighthouse', x: 2280, y: 420, keeper: 'Captain Ivo' },
  { id: 'harbour', name: 'Emberwick Harbour', x: 2050, y: 1180, keeper: 'Pell the ferryman' },
];

export const PLACES = [
  { name: 'Emberwick Village', x: 1180, y: 1280 },
  { name: 'Windmill Hill', x: 430, y: 980 },
  { name: 'Star Observatory', x: 620, y: 430 },
  { name: 'Sky Shrine', x: 1300, y: 330 },
  { name: 'Gull Lighthouse', x: 2280, y: 420 },
  { name: 'Mirror Lake', x: 1980, y: 900 },
  { name: 'Emberwick Harbour', x: 2050, y: 1180 },
  { name: 'Fern Falls', x: 520, y: 1520 },
  { name: 'Shepherd Meadows', x: 900, y: 1620 },
];

// Villagers with something to say; each hints at a system or a place.
export const VILLAGERS = [
  { name: 'Maren', role: 'miller', x: 1080, y: 1210, color: '#e4572e',
    lines: ['The windmill beacon went dark in the storm.', 'Follow the amber route west — and mind my wheat!'] },
  { name: 'Tobin', role: 'stargazer', x: 700, y: 500, color: '#3f6d8e',
    lines: ['I charted every mote of lantern-light on the island.', 'Press M: your map remembers what your feet have seen.'] },
  { name: 'Wren', role: 'shrine keeper', x: 1380, y: 420, color: '#7a4d9e',
    lines: ['The shrine bell rings when a beacon wakes.', 'Deer know the quiet paths. Walk softly near them.'] },
  { name: 'Ivo', role: 'lighthouse keeper', x: 2200, y: 520, color: '#c9a227',
    lines: ['Gulls steal anything shiny. Even beacons, nearly.', 'At dusk my lamp paints the whole bay gold.'] },
  { name: 'Pell', role: 'ferryman', x: 1980, y: 1240, color: '#177e7a',
    lines: ['Take my boat across Mirror Lake — press F at the dock.', 'Ducks have right of way. Always.'] },
  { name: 'Suki', role: 'shepherd', x: 920, y: 1560, color: '#d96c85',
    lines: ['Pip the horse loves a gallop. Press F beside her.', 'Shift to sprint, but watch your stamina ribbon.'] },
  { name: 'Bram', role: 'baker', x: 1240, y: 1340, color: '#b5542f',
    lines: ['Festival buns are proofing for the fifth beacon.', 'Golden motes drift where the old route bends.'] },
  { name: 'Noor', role: 'cartographer', x: 1150, y: 1130, color: '#4d7a3a',
    lines: ['Every landmark earns its place on your map.', 'The compass up top always knows the next beacon.'] },
];

// Lore stones: small discoveries off the route, for explorers who wander.
export const LORE = [
  { x: 760, y: 760, text: '“We lit the first beacon so no boat would fear the dark.”' },
  { x: 1620, y: 620, text: '“The vale keeps what the festival gives it: light, shared.”' },
  { x: 420, y: 1420, text: 'Fern Falls has sung the same song for a hundred years.' },
  { x: 1760, y: 1460, text: '“Cross by boat, by hoof, or by stubbornness.” — Pell, probably' },
  { x: 980, y: 300, text: 'From here the whole island looks like a held breath.' },
  { x: 2380, y: 900, text: 'Gull scribbles. Translation: “mine, mine, mine.”' },
];

export const CONTROLS = [
  ['W A S D / arrows', 'walk the vale'],
  ['Shift', 'sprint (stamina)'],
  ['E', 'talk · read · light a beacon'],
  ['F', 'ride Pip · sail the boat'],
  ['M', 'open the island map'],
  ['Mouse', 'look around · click to walk there'],
  ['N', 'skip to dusk / dawn'],
  ['P · R', 'pause · restart the quest'],
];
