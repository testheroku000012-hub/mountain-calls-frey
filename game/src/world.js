// The seeded pass: nine connected regions in a 3x3 climb, one quest per
// seed, gear that opens the way, and beasts who each answer to a true name.
// This module is pure data and rules - no DOM - so it can be playtested
// headlessly seed by seed.

import { makeRng, trueName } from './rng.js';

export const W = 57, H = 27, RW = 19, RH = 9;

export const REGION_NAMES = [
  'Pinefoot', 'Clue Stones', 'Gear Shelf',
  'Rope Hollow', 'Icefall', 'The Dark Stair',
  'Rope Bridge', 'Beast Terraces', 'Summit Shrine',
];

export const GEAR = {
  horn:     { glyph: 'y', label: 'echo horn',  use: 'call a name from 2 tiles away' },
  crampons: { glyph: 'c', label: 'crampons',   use: 'cross the icefall (=)' },
  lantern:  { glyph: 'l', label: 'lantern',    use: 'see through the Dark Stair' },
  rope:     { glyph: 'r', label: 'rope',       use: 'cross the chasm (~)' },
  salt:     { glyph: 's', label: 'salt pouch', use: '[t] throw: a beast misses its turn' },
};

const BEAST_KINDS = [
  { glyph: 'w', kind: 'pass wolf',   hp: 7,  dmg: 2 },
  { glyph: 'g', kind: 'stone goat',  hp: 9,  dmg: 2 },
  { glyph: 'B', kind: 'crag bear',   hp: 14, dmg: 3 },
  { glyph: 'h', kind: 'horned hare', hp: 5,  dmg: 1 },
  { glyph: 'L', kind: 'snow lynx',   hp: 10, dmg: 3 },
  { glyph: 'M', kind: 'marmot king', hp: 8,  dmg: 2 },
];

export const QUESTS = {
  relic: 'Recover the Listening Relic from the Summit Shrine, then come back down.',
  curse: 'Break the curse at the Summit Shrine by speaking its true name, then come back down.',
  beast: 'Drive out the great beast of the terraces by its true name, then come back down.',
};

export const regionOf = (x, y) => Math.floor(y / RH) * 3 + Math.floor(x / RW) + 1;
const idx = (x, y) => y * W + x;
const center = (region) => {
  const rx = (region - 1) % 3, ry = Math.floor((region - 1) / 3);
  return { x: rx * RW + 9, y: ry * RH + 4 };
};
// The climb snakes: 1-2-3 across the foot, 4-5-6 back, 7-8-9 to the top.
export const CLIMB = [1, 2, 3, 6, 5, 4, 7, 8, 9];

export function buildWorld(seed) {
  const rng = makeRng(seed * 2654435761);
  const tiles = new Array(W * H).fill('#');
  const questKind = ['relic', 'curse', 'beast'][seed % 3];

  // Terrain fill by altitude: pines low, rock mid, bare crag high. Only
  // the carved pass (and its grassy fringe) is walkable, so the ice and
  // chasm gates truly gate: gear is the only way through.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const region = regionOf(x, y);
    const r = rng.next();
    tiles[idx(x, y)] = region <= 3 ? (r < 0.34 ? 'T' : '#')
      : region <= 6 ? (r < 0.18 ? 'T' : '#')
      : '#';
  }

  // Carve the pass: an L-shaped path joining each region centre to the next.
  const pathTiles = [];
  const carve = (x, y) => { tiles[idx(x, y)] = '.'; pathTiles.push({ x, y }); };
  for (let i = 0; i < CLIMB.length - 1; i++) {
    let { x, y } = center(CLIMB[i]);
    const end = center(CLIMB[i + 1]);
    while (x !== end.x) { carve(x, y); x += Math.sign(end.x - x); }
    while (y !== end.y) { carve(x, y); y += Math.sign(end.y - y); }
    carve(x, y);
  }
  // Widen a few bends so encounters have room to manoeuvre, and fringe
  // the pass with grass a step deep.
  for (const p of [...pathTiles]) if (rng.chance(0.16)) {
    const nx = p.x + rng.range(-1, 1), ny = p.y + rng.range(-1, 1);
    if (nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1) carve(nx, ny);
  }
  for (const p of pathTiles) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = p.x + dx, ny = p.y + dy;
    if (nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1
      && tiles[idx(nx, ny)] === '#' && rng.chance(0.45)) tiles[idx(nx, ny)] = ',';
  }
  const onPath = (region, skip = []) => {
    const opts = pathTiles.filter((p) => regionOf(p.x, p.y) === region
      && tiles[idx(p.x, p.y)] === '.'
      && !skip.some((s) => s.x === p.x && s.y === p.y));
    return opts.length ? rng.pick(opts) : center(region);
  };

  // Gates on the pass itself: ice between the shelf and the icefall,
  // a chasm before the terraces. Gear found earlier opens each one.
  const gateTiles = { ice: [], chasm: [] };
  // The icefall is a vertical sheet across region 5 (the climb crosses it
  // sideways); the chasm is a horizontal cut across region 7 (the climb
  // drops through it). Each spans its whole region, so gear is the only way.
  const iceC = center(5);
  for (let y = RH; y < RH * 2; y++) { tiles[idx(iceC.x, y)] = '='; gateTiles.ice.push({ x: iceC.x, y }); }
  const chasmC = center(7);
  for (let x = 0; x < RW; x++) { tiles[idx(x, chasmC.y)] = '~'; gateTiles.chasm.push({ x, y: chasmC.y }); }

  const start = { x: 2, y: center(1).y };
  for (let x = 1; x <= center(1).x; x++) carve(x, start.y);
  tiles[idx(1, start.y)] = '>'; // the way home, open only once the quest is settled

  // The summit shrine and the quest's heart.
  const shrine = center(9);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++)
    if (Math.abs(dx) + Math.abs(dy) <= 3) tiles[idx(shrine.x + dx, shrine.y + dy)] = '.';
  tiles[idx(shrine.x, shrine.y)] = '*';

  // Gear, each piece before the danger it answers.
  const gearSpots = [
    ['horn', 2], ['crampons', 3], ['lantern', 3], ['rope', 4], ['salt', 3], ['salt', 6],
  ];
  const items = gearSpots.map(([gear, region]) => ({ gear, ...onPath(region) }));

  // The true clue, carved in region 2 where every seed's climb passes.
  const clueSpot = onPath(2);
  tiles[idx(clueSpot.x, clueSpot.y)] = '?';

  // Cairns: standing stones that remember one syllable of the quest's name.
  const questName = trueName(rng, 3);
  const cairns = [3, 5, 7].map((region, i) => ({ ...onPath(region), syllable: questName[i], read: false }));

  // Beasts: one or two per region from the clue stones up. Each has a
  // true name; the great beast of the beast-quest has the quest's name.
  const beasts = [];
  for (const region of [2, 3, 4, 5, 6, 7, 8]) {
    const count = region >= 7 ? 2 : rng.range(1, 2);
    for (let i = 0; i < count; i++) {
      const kind = BEAST_KINDS[Math.min(BEAST_KINDS.length - 1, rng.int(2) + Math.floor(region / 3))];
      const spot = onPath(region, [...beasts, ...items, ...cairns, clueSpot]);
      beasts.push({
        ...kind, x: spot.x, y: spot.y, maxHp: kind.hp, region,
        name: trueName(rng, region >= 7 ? 3 : 2), spoken: 0,
        enraged: 0, yielded: false, dead: false, stunned: 0, known: [],
      });
    }
  }
  let greatBeast = null;
  if (questKind === 'beast') {
    const spot = onPath(8, beasts);
    greatBeast = {
      glyph: 'D', kind: 'the great beast', hp: 22, maxHp: 22, dmg: 4,
      x: spot.x, y: spot.y, region: 8, name: questName, spoken: 0,
      enraged: 0, yielded: false, dead: false, stunned: 0, known: [], great: true,
    };
    beasts.push(greatBeast);
  }

  const clue = {
    relic: `The stone is true: the Listening Relic waits at the shrine (region 9). Ice wants crampons, the chasm wants rope, the dark wants a lantern. And every beast here answers to a name - the first the mountain taught was "${questName[0]}".`,
    curse: `The stone is true: the curse at the shrine (region 9) breaks only to its true name, three syllables. Cairns on the climb remember them; the first is "${questName[0]}". Ice wants crampons, the chasm wants rope.`,
    beast: `The stone is true: the great beast holds the terraces (region 8) and leaves only to its true name, three syllables. Cairns remember them; the first is "${questName[0]}". Ice wants crampons, the chasm wants rope.`,
  }[questKind];

  return {
    seed, rng, tiles, questKind, questName, clue, clueSpot, cairns,
    items, beasts, greatBeast, shrine, start, gateTiles, pathTiles,
  };
}

// The pass changes behind you: once the quest is settled the storm takes
// the low ice, scree falls across the old path, and every remaining beast
// gains a storm syllable - the names you learned are one word short.
export function stormChange(world) {
  const { tiles, rng } = world;
  for (const t of world.gateTiles.ice) tiles[idx(t.x, t.y)] = '~'; // meltwater
  let fallen = 0;
  for (const p of world.pathTiles) {
    const region = regionOf(p.x, p.y);
    if (region >= 4 && region <= 6 && tiles[idx(p.x, p.y)] === '.' && rng.chance(0.10)) {
      tiles[idx(p.x, p.y)] = 'x'; fallen++;
    }
  }
  for (const b of world.beasts) {
    if (!b.dead && !b.yielded) { b.name = [...b.name, rng.pick(['STORM', 'HAIL', 'GALE'])]; b.spoken = 0; }
  }
  return fallen;
}

export function passable(world, gear, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  const t = world.tiles[idx(x, y)];
  if (t === '#' || t === 'T') return false;
  if (t === '=') return gear.has('crampons');
  if (t === '~') return gear.has('rope');
  if (t === 'x') return gear.has('crampons'); // scree: climbable with spikes
  return true;
}
