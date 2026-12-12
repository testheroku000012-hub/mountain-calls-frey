// Rendering: the whole pass on one screen, drawn in ASCII, with a panel
// that names the seed, the region, the quest, the clue and the gear -
// everything a glance needs. The encounter box spells out the choice.

import { W, H, REGION_NAMES, GEAR, QUESTS, regionOf } from './world.js';
import { encounterBeast } from './encounter.js';

const TILE_CLASS = {
  '#': 'rock', 'T': 'pine', ',': 'grass', '.': 'path', '=': 'ice',
  '~': 'chasm', 'x': 'scree', '*': 'shrine', '?': 'clue', '>': 'home',
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function renderMap(state) {
  const { world, player } = state;
  const dark = regionOf(player.x, player.y) === 6 && !state.gear.has('lantern');
  const sight = dark ? 3 : 99;
  const beastAt = new Map(world.beasts.filter((b) => !b.dead).map((b) => [`${b.x},${b.y}`, b]));
  const itemAt = new Map(world.items.map((i) => [`${i.x},${i.y}`, i]));
  const cairnAt = new Map(world.cairns.map((c) => [`${c.x},${c.y}`, c]));
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const far = Math.max(Math.abs(x - player.x), Math.abs(y - player.y)) > sight;
      let glyph, cls;
      if (far) { glyph = ' '; cls = 'dark'; }
      else if (x === player.x && y === player.y) { glyph = '@'; cls = 'player'; }
      else if (beastAt.has(`${x},${y}`)) {
        const b = beastAt.get(`${x},${y}`);
        glyph = b.yielded ? b.glyph.toLowerCase() : b.glyph;
        cls = b.yielded ? 'yielded' : b.great ? 'great' : 'beast';
      } else if (itemAt.has(`${x},${y}`)) { glyph = GEAR[itemAt.get(`${x},${y}`).gear].glyph; cls = 'gear'; }
      else if (cairnAt.has(`${x},${y}`)) { glyph = '^'; cls = 'cairn'; }
      else { glyph = world.tiles[y * W + x]; cls = TILE_CLASS[glyph] || 'path'; }
      html += `<span class="${cls}">${esc(glyph)}</span>`;
    }
    html += '\n';
  }
  return html;
}

function hpBar(hp, max) {
  const filled = Math.max(0, Math.round((hp / max) * 14));
  return '█'.repeat(filled) + '░'.repeat(14 - filled);
}

export function renderPanel(state) {
  const { world, player } = state;
  const region = regionOf(player.x, player.y);
  const gearList = [...state.gear].map((g) => `${GEAR[g].glyph} ${GEAR[g].label}`).join(' · ') || 'none yet';
  const known = world.cairns.filter((c) => c.read).map((c) => c.syllable).join('-');
  const beast = encounterBeast(state);
  let encounter = '<div class="encounter quiet">No beast in call range. The pass is quiet - for now.</div>';
  if (beast) {
    const spoken = beast.name.slice(0, beast.spoken).join('-') || '—';
    const knownNext = beast.known.includes(beast.name[beast.spoken]);
    const choices = state.choices.map((c, i) =>
      `<span class="choice">[${i + 1}] call "${c}"${knownNext && c === beast.name[beast.spoken] ? ' ✓ known' : ''}</span>`).join(' ');
    encounter = `<div class="encounter">
      <div class="enc-head">⚠ ${esc(beast.kind)} ${beast.glyph} — HP ${beast.hp}/${beast.maxHp}, hits for ${beast.dmg + beast.enraged}${beast.enraged ? ` (enraged x${beast.enraged})` : ''}${beast.stunned ? ', sneezing (salt)' : ''}</div>
      <div>Its true name so far: <b>${esc(spoken)}</b> (${beast.spoken}/${beast.name.length} syllables)</div>
      <div>${choices}</div>
      <div class="enc-opts">[f] strike (certain, bloody) · [l] listen (learn it, take a hit) · [t] throw salt (${state.salt}) · move away to flee (it follows)</div>
    </div>`;
  }
  const phase = state.settled
    ? '<div class="storm">🌩 THE PASS HAS CHANGED — meltwater, scree, and every beast\'s name is one storm-word longer. Get home to &gt;.</div>'
    : '';
  return `
    <div class="panel-head">Seed <b>${world.seed}</b> · Region <b>${region}/9 ${REGION_NAMES[region - 1]}</b> · Turn ${state.turn}</div>
    <div class="hp">HP ${hpBar(player.hp, player.maxHp)} ${player.hp}/${player.maxHp}</div>
    <div class="quest"><b>Quest:</b> ${esc(QUESTS[world.questKind])}</div>
    <div class="clue"><b>True clue:</b> ${state.clueRead ? esc(world.clue) : 'carved on the stone (?) in region 2, the Clue Stones.'}</div>
    <div class="gear"><b>Gear:</b> ${esc(gearList)}${state.salt ? ` · salt x${state.salt}` : ''}</div>
    <div class="known"><b>Cairn syllables:</b> ${known || 'none read yet (^ stones remember)'}</div>
    ${phase}${encounter}`;
}

export function renderLog(state) {
  return state.log.slice(-5).map((line) => `<div>${esc(line)}</div>`).join('');
}

export function renderOutcome(state) {
  const s = state.stats;
  const title = state.won ? '🏔 THE MOUNTAIN ANSWERED' : '✝ THE MOUNTAIN KEEPS YOUR NAME';
  const body = state.won
    ? `Quest settled and home again in ${state.turn} turns.`
    : `You fell in region ${regionOf(state.player.x, state.player.y)}/9 on turn ${state.turn}. Death ends the run.`;
  return `<div class="outcome"><h1>${title}</h1><p>${body}</p>
    <p>Seed ${state.world.seed} · beasts yielded by name: ${s.yielded} · killed: ${s.killed} ·
    syllables called: ${s.calls} (${s.wrongCalls} false) · strikes: ${s.strikes}</p>
    <p>Press [n] for a new seed, [r] to replay seed ${state.world.seed}.</p></div>`;
}
