// Ordinary encounters: the tactical heart of the game. Every beast can be
// fought, but fighting is the expensive way. The cheap way is its name:
// call the syllables in order and it yields, unhurt and grateful. The
// choice each turn is real - strike for certain damage and take a hit,
// call a syllable you may only half-know, listen and pay a hit to learn
// it for certain, throw salt to buy a turn, or break off and be followed.

import { callChoices } from './rng.js';

export const adjacent = (a, b) => Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;
export const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// The beast the encounter panel is about: the nearest living, unyielded
// one in call range (adjacent, or 2 tiles with the echo horn).
export function encounterBeast(state) {
  const reach = state.gear.has('horn') ? 2 : 1;
  let best = null;
  for (const b of state.world.beasts) {
    if (b.dead || b.yielded) continue;
    const d = dist(state.player, b);
    if (d <= reach && (!best || d < dist(state.player, best))) best = b;
  }
  return best;
}

// Fresh choices for the beast's next syllable, honouring what the player
// has learned: a listened-to or cairn-read syllable is marked known, and
// the horn strikes one decoy out of the air.
export function refreshChoices(state, beast) {
  if (!beast || beast.spoken >= beast.name.length) { state.choices = []; return; }
  let choices = callChoices(state.world.rng, beast.name, beast.spoken);
  if (state.gear.has('horn')) {
    const truth = beast.name[beast.spoken];
    const decoy = choices.find((c) => c !== truth);
    choices = choices.filter((c) => c !== decoy);
  }
  state.choices = choices;
}

function yieldBeast(state, beast, log) {
  beast.yielded = true;
  state.stats.yielded++;
  const name = beast.name.join('-');
  if (beast.great) {
    log(`"${name}!" The great beast bows its head and leaves the terraces. The quest is settled - now get back down.`);
    state.settleQuest('beast');
  } else {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 3);
    log(`"${name}!" The ${beast.kind} yields, and noses a warm hollow toward you. +3 HP, no blood spent.`);
  }
}

// Call one syllable. Right: the name grows, and a finished name yields the
// beast. Wrong: the mountain hears a false word - the beast enrages and
// the spoken part of the name is forgotten.
export function callSyllable(state, beast, syllable, log) {
  state.stats.calls++;
  if (syllable === beast.name[beast.spoken]) {
    beast.spoken++;
    if (beast.spoken >= beast.name.length) { yieldBeast(state, beast, log); return 'yielded'; }
    log(`"${syllable}..." The ${beast.kind} stills. ${beast.spoken}/${beast.name.length} of its name spoken true.`);
    refreshChoices(state, beast);
    return 'true';
  }
  beast.enraged++;
  beast.spoken = 0;
  state.stats.wrongCalls++;
  log(`"${syllable}!" A false word. The ${beast.kind} enrages (+1 damage) and the name starts over.`);
  refreshChoices(state, beast);
  return 'false';
}

// Listen: spend the turn close and still, and the beast's own breathing
// gives the next syllable away. It will hit you for the lesson.
export function listen(state, beast, log) {
  const syllable = beast.name[beast.spoken];
  if (!beast.known.includes(syllable)) beast.known.push(syllable);
  log(`You listen. Under its breath the ${beast.kind} is already answering to "${syllable}".`);
  refreshChoices(state, beast);
}

// Strike: certain, quick, and paid for in blood both ways.
export function strike(state, beast, log) {
  const dmg = state.world.rng.range(2, 4) + (state.gear.has('salt') ? 0 : 0);
  beast.hp -= dmg;
  state.stats.strikes++;
  if (beast.hp <= 0) {
    beast.dead = true;
    state.stats.killed++;
    if (beast.great) {
      log(`The great beast falls silent. The quest is settled the hard way - now get back down.`);
      state.settleQuest('beast');
    } else {
      log(`The ${beast.kind} falls. Its name dies unspoken.`);
    }
    return 'killed';
  }
  log(`You strike the ${beast.kind} for ${dmg}. (${beast.hp}/${beast.maxHp} HP)`);
  return 'hit';
}

// Throw salt: the beast sneezes away its next turn. A bought turn is a
// free call, a free listen, or a clean step back.
export function throwSalt(state, beast, log) {
  if (state.salt <= 0) { log('No salt left in the pouch.'); return false; }
  state.salt--;
  beast.stunned = 2;
  log(`Salt in its eyes - the ${beast.kind} will miss its next turn. (${state.salt} salt left)`);
  return true;
}
