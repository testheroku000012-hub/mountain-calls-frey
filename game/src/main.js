// When the Mountain Calls - an original ASCII roguelike.
// One @ adventurer crosses a seeded pass of nine regions. Every beast
// answers to a true name: call it right and it yields; call it wrong and
// it enrages. Gear opens the ice, the chasm and the dark. Settle the
// seed's one quest, then come back down a pass the storm has changed.

import { buildWorld, stormChange, passable, regionOf, GEAR } from './world.js';
import { encounterBeast, refreshChoices, callSyllable, listen, strike, throwSalt, adjacent, dist } from './encounter.js';
import { renderMap, renderPanel, renderLog, renderOutcome } from './render.js';

const $ = (id) => document.getElementById(id);

export function newGame(seed) {
  const world = buildWorld(seed);
  const state = {
    world, seed,
    player: { x: world.start.x, y: world.start.y, hp: 20, maxHp: 20 },
    gear: new Set(), salt: 0, turn: 0, log: [], choices: [],
    clueRead: false, settled: false, over: false, won: false,
    stats: { yielded: 0, killed: 0, calls: 0, wrongCalls: 0, strikes: 0 },
    settleQuest() { settleQuest(state); },
  };
  say(state, `Seed ${seed}. The mountain is calling. Somewhere up there is the answer - a name.`);
  say(state, 'Read the clue stone (?) in region 2. Move with arrows / WASD / QEZC diagonals.');
  return state;
}

function say(state, line) { state.log.push(line); }

function settleQuest(state) {
  if (state.settled) return;
  state.settled = true;
  const fallen = stormChange(state.world);
  say(state, `🌩 The storm takes the pass behind you: the icefall melts to water, ${fallen} scree falls block the old path, and every beast left alive gains a storm-word in its name.`);
  say(state, 'Home is the > in region 1. The way back is not the way up.');
}

function beastTurns(state) {
  const { world, player } = state;
  for (const b of world.beasts) {
    if (b.dead || b.yielded || state.over) continue;
    if (b.stunned > 0) { b.stunned--; continue; }
    if (adjacent(b, player)) {
      const dmg = b.dmg + b.enraged;
      player.hp -= dmg;
      say(state, `The ${b.kind} hits you for ${dmg}. (${Math.max(0, player.hp)}/${player.maxHp} HP)`);
      if (player.hp <= 0) { state.over = true; state.won = false; }
      continue;
    }
    if (dist(b, player) <= 6) {
      // Step toward the player, preferring the axis that closes distance.
      const steps = [
        { x: b.x + Math.sign(player.x - b.x), y: b.y },
        { x: b.x, y: b.y + Math.sign(player.y - b.y) },
        { x: b.x + Math.sign(player.x - b.x), y: b.y + Math.sign(player.y - b.y) },
      ];
      for (const s of steps) {
        const blocked = world.beasts.some((o) => o !== b && !o.dead && o.x === s.x && o.y === s.y);
        if (!blocked && passable(world, new Set(['crampons', 'rope']), s.x, s.y)
          && !(s.x === player.x && s.y === player.y)) { b.x = s.x; b.y = s.y; break; }
      }
    }
  }
}

function endTurn(state) {
  state.turn++;
  beastTurns(state);
  const beast = encounterBeast(state);
  if (beast && state.choices.length === 0) refreshChoices(state, beast);
  if (!beast) state.choices = [];
  draw(state);
}

function tileEvents(state) {
  const { world, player } = state;
  const tile = world.tiles[player.y * 57 + player.x];
  if (tile === '?' && !state.clueRead) {
    state.clueRead = true;
    say(state, `The clue stone reads true: ${world.clue}`);
  }
  for (const cairn of world.cairns) {
    if (!cairn.read && cairn.x === player.x && cairn.y === player.y) {
      cairn.read = true;
      say(state, `The cairn remembers a syllable of the quest's name: "${cairn.syllable}".`);
    }
  }
  const itemIndex = world.items.findIndex((i) => i.x === player.x && i.y === player.y);
  if (itemIndex >= 0) {
    const { gear } = world.items.splice(itemIndex, 1)[0];
    if (gear === 'salt') { state.salt += 3; say(state, 'Picked up a salt pouch (+3 salt). [t] throws it.'); }
    else { state.gear.add(gear); say(state, `Picked up the ${GEAR[gear].label} - ${GEAR[gear].use}.`); }
  }
  if (tile === '*' && !state.settled) {
    if (world.questKind === 'relic') {
      say(state, 'The Listening Relic hums your name back at you. Quest settled - now get back down.');
      settleQuest(state);
    } else if (world.questKind === 'curse') {
      say(state, `The curse hangs over the shrine. Speak its true name here: press [1]-[3] to call, syllable by syllable. Cairns remember: ${world.cairns.filter((c) => c.read).map((c) => c.syllable).join('-') || 'none read yet'}.`);
      state.atShrine = true;
      refreshCurseChoices(state);
    }
  }
  if (tile === '>' && state.settled) { state.over = true; state.won = true; }
  else if (tile === '>' && !state.settled && state.turn > 0) {
    say(state, 'Home, but the quest is not settled. The mountain is still calling.');
  }
}

function refreshCurseChoices(state) {
  const world = state.world;
  state.curseSpoken = state.curseSpoken || 0;
  const truth = world.questName[state.curseSpoken];
  const decoys = ['VEL', 'MOR', 'SKA', 'THIN'].filter((s) => s !== truth && !world.questName.includes(s));
  state.choices = world.rng.shuffle([truth, decoys[0], decoys[1]]);
}

function move(state, dx, dy) {
  if (state.over) return;
  const nx = state.player.x + dx, ny = state.player.y + dy;
  const beast = state.world.beasts.find((b) => !b.dead && !b.yielded && b.x === nx && b.y === ny);
  if (beast) { // bump-to-strike, the expensive way
    strike(state, beast, (l) => say(state, l));
    refreshChoices(state, encounterBeast(state));
    endTurn(state);
    return;
  }
  const tile = state.world.tiles[ny * 57 + nx];
  if (!passable(state.world, state.gear, nx, ny)) {
    if (tile === '=') say(state, 'The icefall is glass-smooth. Crampons (region 3, Gear Shelf) would bite.');
    else if (tile === '~') say(state, state.settled ? 'Meltwater, fast and cold. A rope (region 4) crosses it.' : 'A chasm. A rope (region 4, Rope Hollow) crosses it.');
    else if (tile === 'x') say(state, 'Fresh scree. Crampons climb it; bare boots slide.');
    draw(state);
    return;
  }
  state.player.x = nx; state.player.y = ny;
  state.atShrine = false;
  tileEvents(state);
  endTurn(state);
}

function act(state, key) {
  if (state.over) return;
  const beast = encounterBeast(state);
  if (['1', '2', '3'].includes(key)) {
    const syllable = state.choices[Number(key) - 1];
    if (!syllable) return;
    if (state.atShrine && state.world.questKind === 'curse' && !state.settled) {
      state.stats.calls++;
      if (syllable === state.world.questName[state.curseSpoken]) {
        state.curseSpoken++;
        say(state, `"${syllable}..." The curse thins. ${state.curseSpoken}/3 syllables spoken true.`);
        if (state.curseSpoken >= 3) {
          say(state, `"${state.world.questName.join('-')}!" The curse breaks like ice on a lake. Quest settled - now get back down.`);
          state.atShrine = false;
          settleQuest(state);
        } else refreshCurseChoices(state);
      } else {
        state.stats.wrongCalls++;
        state.curseSpoken = 0;
        state.player.hp -= 3;
        say(state, `"${syllable}!" A false word - the curse lashes back for 3. The name starts over.`);
        if (state.player.hp <= 0) { state.over = true; state.won = false; }
        refreshCurseChoices(state);
      }
      endTurn(state);
      return;
    }
    if (!beast) { say(state, 'You call into the wind. Nothing answers - no beast in range.'); draw(state); return; }
    callSyllable(state, beast, syllable, (l) => say(state, l));
    endTurn(state);
    return;
  }
  if (!beast) { say(state, 'Nothing in reach to do that to.'); draw(state); return; }
  if (key === 'f') { strike(state, beast, (l) => say(state, l)); refreshChoices(state, encounterBeast(state)); }
  else if (key === 'l') listen(state, beast, (l) => say(state, l));
  else if (key === 't') { if (!throwSalt(state, beast, (l) => say(state, l))) { draw(state); return; } }
  else return;
  endTurn(state);
}

function draw(state) {
  $('map').innerHTML = renderMap(state);
  $('panel').innerHTML = renderPanel(state);
  $('log').innerHTML = renderLog(state);
  $('outcome').innerHTML = state.over ? renderOutcome(state) : '';
}

// Screenshot scenes (?shot=cover|start|return|end): real game states,
// staged deterministically from the seed so the renders are honest.
function stageShot(state, shot) {
  const { world } = state;
  if (shot === 'start') {
    state.player.x = world.clueSpot.x; state.player.y = world.clueSpot.y;
    tileEvents(state);
    state.turn = 24;
  } else if (shot === 'cover') {
    const beast = world.beasts.find((b) => b.region === 5) || world.beasts[2];
    state.gear = new Set(['horn', 'crampons', 'lantern']);
    state.salt = 3; state.clueRead = true; state.turn = 87;
    state.player.hp = 14;
    state.player.x = beast.x - 1; state.player.y = beast.y;
    beast.spoken = 1;
    beast.known = [beast.name[1]];
    say(state, `"${beast.name[0]}..." The ${beast.kind} stills. 1/${beast.name.length} of its name spoken true.`);
    say(state, `You listened last turn and paid 2 HP: the next syllable is "${beast.name[1]}". Call it, or strike while it hesitates?`);
    refreshChoices(state, beast);
  } else if (shot === 'return') {
    state.gear = new Set(['horn', 'crampons', 'lantern', 'rope']);
    state.salt = 2; state.clueRead = true; state.turn = 164;
    state.player.hp = 11;
    const ice = world.gateTiles.ice[4];
    state.player.x = ice.x + 2; state.player.y = ice.y;
    settleQuest(state);
    say(state, 'The ice you crossed this morning is meltwater now. Your rope is the way back - if the scree lets you reach it.');
  } else if (shot === 'end') {
    state.gear = new Set(['horn', 'crampons', 'lantern', 'rope']);
    state.clueRead = true; state.turn = 203; state.player.hp = 9;
    state.stats = { yielded: 6, killed: 1, calls: 17, wrongCalls: 2, strikes: 4 };
    state.settled = true; state.over = true; state.won = true;
    say(state, 'Home. Behind you the pass settles, and something up there answers to the name you taught it.');
  }
  draw(state);
}

let state = null;
function boot() {
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed')) || 11;
  state = newGame(seed);
  const shot = params.get('shot');
  if (shot) stageShot(state, shot); else draw(state);
  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const moves = {
      arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
      q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1], '.': null,
    };
    if (key === 'n') { state = newGame(Math.floor(Math.random() * 100000)); draw(state); return; }
    if (key === 'r') { state = newGame(state.seed); draw(state); return; }
    if (key in moves) {
      event.preventDefault();
      if (moves[key]) move(state, moves[key][0], moves[key][1]);
      else if (!state.over) { say(state, 'You wait, listening to the pass.'); endTurn(state); }
      return;
    }
    if (['1', '2', '3', 'f', 'l', 't'].includes(key)) act(state, key);
  });
}

if (typeof document !== 'undefined') boot();
export { move, act, stageShot, draw };
