// main.js — boots The Clockwork Lighthouse, runs the game loop, and turns
// clicks and keys into play: Mara walks where you click, then the hotspot
// answers. Also stages ?shot= states so screenshots can be taken of the
// title, a mid-game island, the interior and the lit-lamp finale.

import { createState, addItem, removeItem, hasItem, addJournal, sayMara, sayBram, puzzlesSolved, GEAR_TARGETS } from './state.js';
import { hotspotsFor, hotspotAt, standPoint } from './world.js';
import { drawGame, W, H } from './render.js';
import { bramLine, lookLine, blockedLine } from './dialogue.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

let state = createState();
const ui = {
  t: 0,
  mouse: { x: 0, y: 0 },
  journalBtn: { x: 480, y: 716, w: 150, h: 44 },
  helpBtn: { x: 640, y: 716, w: 90, h: 44 },
  pending: null, // hotspot waiting for Mara to arrive
};

function groundY() {
  return state.scene === 'island' ? 540 : 560;
}

function walkTo(x, y) {
  const m = state.mara;
  m.tx = Math.max(40, Math.min(W - 40, x));
  m.ty = Math.max(420, Math.min(groundY(), y));
  m.walking = true;
  m.face = m.tx >= m.x ? 1 : -1;
}

function arrive() {
  const m = state.mara;
  m.walking = false;
  m.x = m.tx;
  m.y = m.ty;
  if (ui.pending) {
    const h = ui.pending;
    ui.pending = null;
    doHotspot(h);
  }
}

/** The heart of the game: what happens when Mara reaches a hotspot. */
function doHotspot(h) {
  const f = state.flags;
  state.moves += 1;
  switch (h.id) {
    case 'bram':
      f.metBram = true;
      sayBram(state, bramLine(state));
      sfx.click();
      break;
    case 'rowboat':
      f.keyFound = true;
      addItem(state, 'key');
      sayMara(state, 'Under the nets — the brass key! Bram must have dropped it here. Now, the lighthouse door.');
      sfx.pickup();
      break;
    case 'crate':
      f.noteFound = true;
      addItem(state, 'note');
      addJournal(state, "Bram's note: oil in the pantry, matches by the stove — and the gears must point at their red marks.");
      sayMara(state, 'A note in Bram\'s hand: "Oil in the pantry, matches by the stove." The gears, he says, must point at their red marks.');
      sfx.pickup();
      break;
    case 'gull':
      f.gullScared = true;
      sayMara(state, 'Shoo! ...It left a feather behind. The gull owned this rock first, I suppose.');
      sfx.click();
      break;
    case 'lighthouse':
      sayMara(state, lookLine('lighthouse'));
      sfx.click();
      break;
    case 'door':
      if (state.selected === 'key') {
        f.doorUnlocked = true;
        state.dawn = 1;
        removeItem(state, 'key');
        addJournal(state, 'Unlocked the lighthouse door with the brass key. Puzzle 1 of 3 solved.');
        sayMara(state, 'The key turns! The door swings open on its hinges. Inside: oil, matches, and the clockwork.');
        sfx.unlock();
      } else if (f.doorUnlocked) {
        sayMara(state, 'Already open. The dark stairwell waits.');
      } else {
        sayMara(state, blockedLine(state, 'door'));
        sfx.click();
      }
      break;
    case 'stairs':
      if (f.doorUnlocked) {
        state.scene = 'interior';
        state.mara.x = 640; state.mara.y = 540; state.mara.tx = 640; state.mara.ty = 540;
        sayMara(state, 'Cold stone, old oil, and dust. The pantry is to the left, the stove to the right.');
        sfx.click();
      }
      break;
    case 'pantry':
      f.oilTaken = true;
      addItem(state, 'oil');
      sayMara(state, 'The oil can — full, and heavy. One puzzle piece down.');
      sfx.pickup();
      break;
    case 'stove':
      f.matchesTaken = true;
      addItem(state, 'matches');
      sayMara(state, 'Dry matches by the stove, just like the note said. One strike each — I must not waste them.');
      sfx.pickup();
      break;
    case 'gearsPanel':
      f.gearsSeen = true;
      addJournal(state, 'Gear panel: three brass gears, each with a red mark. They must all point at their marks.');
      sayMara(state, 'Three brass gears behind glass. Each has a red mark — and the lamp room below holds the real ones.');
      sfx.click();
      break;
    case 'stairsUp':
      state.scene = 'lamp';
      state.mara.x = 640; state.mara.y = 560; state.mara.tx = 640; state.mara.ty = 560;
      sayMara(state, 'The lamp room. The great lens waits above the dry reservoir — and the gears below it.');
      sfx.click();
      break;
    case 'window':
      sayMara(state, lookLine('window'));
      sfx.click();
      break;
    case 'backOutside':
      state.scene = 'island';
      state.mara.x = 640; state.mara.y = 540; state.mara.tx = 640; state.mara.ty = 540;
      sayMara(state, 'Back outside. The sea wind smells of salt and rain.');
      sfx.click();
      break;
    case 'lamp':
      if (state.selected === 'oil' && !f.oilFilled) {
        f.oilFilled = true;
        state.dawn = 2;
        removeItem(state, 'oil');
        addJournal(state, 'Filled the lamp reservoir with oil. Puzzle 2 of 3 solved — now the gears.');
        sayMara(state, 'Oil glugs into the reservoir. Now the clockwork — the gears must point at their red marks.');
        sfx.pour();
      } else if (state.selected === 'matches' && f.oilFilled && f.gearsAligned && !f.lampLit) {
        f.lampLit = true;
        state.dawn = 3;
        removeItem(state, 'matches');
        addJournal(state, 'Struck a match and lit the great lamp. The light is alive!');
        sayMara(state, 'The wick catches — the lens blazes! Now pull the great lever and turn the beam!');
        sfx.strike();
        setTimeout(() => sfx.win(), 400);
      } else if (!f.oilFilled) {
        sayMara(state, blockedLine(state, 'lamp'));
        sfx.click();
      } else if (!f.gearsAligned) {
        sayMara(state, blockedLine(state, 'lamp'));
        sfx.click();
      } else if (!f.lampLit) {
        sayMara(state, 'Everything is ready — arm the matches in my pack, then click the lamp.');
        sfx.click();
      }
      break;
    case 'gear1':
    case 'gear2':
    case 'gear3': {
      const i = Number(h.id.slice(-1)) - 1;
      state.gears[i] = (state.gears[i] + 1) % 4;
      if (state.gears.every((g, j) => g === GEAR_TARGETS[j])) {
        if (!f.gearsAligned) {
          f.gearsAligned = true;
          addJournal(state, 'All three gears point at their red marks. The clockwork hums — puzzle 3 of 3 solved.');
          sayMara(state, 'Click — click — click. All three marks line up! The clockwork hums like a beehive.');
          sfx.aligned();
        }
      } else {
        f.gearsAligned = false;
        sayMara(state, `Gear ${['I', 'II', 'III'][i]} turns a quarter. The red marks are not lined up yet.`);
        sfx.gear();
      }
      break;
    }
    case 'lever':
      if (f.lampLit && !f.leverPulled) {
        f.leverPulled = true;
        state.won = true;
        state.wonAt = performance.now();
        addJournal(state, 'Pulled the great lever. The beam sweeps the sea — dawn breaks. The light is lit.');
        sayBram(state, 'There she burns! Forty years I kept her, lass — and tonight she burns because of you.');
        sfx.win();
      } else if (!f.lampLit) {
        sayMara(state, blockedLine(state, 'lever'));
        sfx.click();
      }
      break;
    case 'backDown':
      state.scene = 'interior';
      state.mara.x = 640; state.mara.y = 540; state.mara.tx = 640; state.mara.ty = 540;
      sayMara(state, 'Back down the spiral stairs.');
      sfx.click();
      break;
    default:
      sayMara(state, lookLine(h.id));
  }
  state.hover = null;
}

function clickHotspot(h) {
  const p = standPoint(h);
  ui.pending = h;
  // If Mara is already standing at the spot, act at once.
  if (Math.hypot(state.mara.x - p.x, state.mara.y - p.y) < 12) {
    ui.pending = null;
    doHotspot(h);
  } else {
    walkTo(p.x, p.y);
  }
}

function armItem(index) {
  const id = state.inv[index];
  if (!id) return;
  state.selected = state.selected === id ? null : id;
  sfx.click();
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function onClick(e) {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * W;
  const y = ((e.clientY - rect.top) / rect.height) * H;
  if (state.title) {
    state.title = false;
    state.startedAt = performance.now();
    sayBram(state, bramLine(state));
    return;
  }
  if (state.won) return;
  if (state.showJournal || state.showHelp) {
    state.showJournal = false;
    state.showHelp = false;
    return;
  }
  if (inRect(x, y, ui.journalBtn)) { state.showJournal = !state.showJournal; sfx.click(); return; }
  if (inRect(x, y, ui.helpBtn)) { state.showHelp = !state.showHelp; sfx.click(); return; }
  // Inventory slots.
  if (y >= 706 && y <= 790) {
    for (let i = 0; i < 4; i++) {
      if (x >= 80 + i * 96 && x <= 80 + i * 96 + 84) { armItem(i); return; }
    }
  }
  if (y > SCENE_BOTTOM) { state.selected = null; return; }
  const h = hotspotAt(state, x, y);
  if (h) { clickHotspot(h); return; }
  // Otherwise: walk to the clicked ground.
  ui.pending = null;
  state.selected = null;
  walkTo(x, Math.min(y, groundY()));
}

const SCENE_BOTTOM = 600;

function onMove(e) {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * W;
  const y = ((e.clientY - rect.top) / rect.height) * H;
  ui.mouse = { x, y };
  if (state.title || state.won) { state.hover = null; canvas.style.cursor = 'pointer'; return; }
  const h = y <= SCENE_BOTTOM ? hotspotAt(state, x, y) : null;
  state.hover = h ? h.id : null;
  let cursor = 'default';
  if (h) cursor = 'pointer';
  else if (y >= 706 && y <= 790) cursor = 'pointer';
  else if (inRect(x, y, ui.journalBtn) || inRect(x, y, ui.helpBtn)) cursor = 'pointer';
  canvas.style.cursor = cursor;
}

function cycleHotspot(dir) {
  const list = hotspotsFor(state);
  if (!list.length) return;
  const i = list.findIndex((h) => h.id === state.focus);
  const next = list[(i + dir + list.length) % list.length];
  state.focus = next.id;
  state.hover = next.id;
}

function onKey(e) {
  if (e.key === 'r' || e.key === 'R') {
    if (state.won || state.title) { resetGame(); return; }
  }
  if (state.title) {
    if (e.key === 'Enter' || e.key === ' ') {
      state.title = false;
      state.startedAt = performance.now();
      sayBram(state, bramLine(state));
    }
    return;
  }
  if (e.key === 'Escape') { state.showJournal = false; state.showHelp = false; state.selected = null; return; }
  if (e.key === 'j' || e.key === 'J') { state.showJournal = !state.showJournal; state.showHelp = false; return; }
  if (e.key === '?' || e.key === 'h' || e.key === 'H') { state.showHelp = !state.showHelp; state.showJournal = false; return; }
  if (e.key === 'Tab') {
    e.preventDefault();
    cycleHotspot(e.shiftKey ? -1 : 1);
    return;
  }
  if (e.key === 'Enter' && state.focus) {
    const h = hotspotsFor(state).find((x) => x.id === state.focus);
    if (h) clickHotspot(h);
    return;
  }
  if (['1', '2', '3', '4'].includes(e.key)) armItem(Number(e.key) - 1);
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    const m = state.mara;
    const dx = e.key === 'ArrowLeft' ? -36 : e.key === 'ArrowRight' ? 36 : 0;
    const dy = e.key === 'ArrowUp' ? -16 : e.key === 'ArrowDown' ? 16 : 0;
    ui.pending = null;
    walkTo(m.x + dx, Math.max(420, Math.min(groundY(), m.y + dy)));
  }
}

function resetGame() {
  const keepShot = params.get('shot');
  state = createState();
  ui.pending = null;
  if (keepShot) stageShot(keepShot);
  else state.title = true;
}

// ---------- ?shot= staging for screenshots ----------

function stageShot(shot) {
  state.title = false;
  state.startedAt = performance.now() - 90000;
  if (shot === 'title') {
    state.title = true;
    return;
  }
  if (shot === 'island') {
    // Mid-game: key and note in the pack, Bram mid-sentence, hotspots glowing.
    state.flags.metBram = true;
    state.flags.keyFound = true;
    state.flags.noteFound = true;
    addItem(state, 'key');
    addItem(state, 'note');
    addJournal(state, 'Picked up: Brass Key — Heavy, salt-stained brass. It must open the lighthouse door.');
    addJournal(state, "Bram's note: oil in the pantry, matches by the stove — and the gears must point at their red marks.");
    state.mara.x = 470; state.mara.y = 540; state.mara.tx = 470; state.mara.ty = 540;
    state.hover = 'door';
    sayBram(state, 'Aye, the brass key! It opens the lighthouse door. Mind the step — the third one creaks.');
    return;
  }
  if (shot === 'interior') {
    state.scene = 'interior';
    state.flags.metBram = true;
    state.flags.keyFound = true;
    state.flags.noteFound = true;
    state.flags.doorUnlocked = true;
    state.dawn = 1;
    addItem(state, 'oil');
    addItem(state, 'matches');
    addJournal(state, 'Unlocked the lighthouse door with the brass key. Puzzle 1 of 3 solved.');
    addJournal(state, 'Picked up: Oil Can — Full of lamp oil. Heavy enough to matter.');
    addJournal(state, 'Picked up: Matchbox — Dry matches, one strike each. Do not waste them.');
    state.mara.x = 640; state.mara.y = 540; state.mara.tx = 640; state.mara.ty = 540;
    state.hover = 'gearsPanel';
    sayMara(state, 'Three brass gears behind glass. Each has a red mark — and the lamp room below holds the real ones.');
    return;
  }
  if (shot === 'lamp') {
    // Finale: lamp lit, beam sweeping, win panel up.
    state.scene = 'lamp';
    state.flags.metBram = true;
    state.flags.keyFound = true;
    state.flags.noteFound = true;
    state.flags.doorUnlocked = true;
    state.flags.oilTaken = true;
    state.flags.matchesTaken = true;
    state.flags.oilFilled = true;
    state.flags.gearsAligned = true;
    state.flags.lampLit = true;
    state.flags.leverPulled = true;
    state.gears = [...GEAR_TARGETS];
    state.dawn = 3;
    state.won = true;
    state.wonAt = performance.now();
    addJournal(state, 'Unlocked the lighthouse door with the brass key. Puzzle 1 of 3 solved.');
    addJournal(state, 'Filled the lamp reservoir with oil. Puzzle 2 of 3 solved — now the gears.');
    addJournal(state, 'All three gears point at their red marks. The clockwork hums — puzzle 3 of 3 solved.');
    addJournal(state, 'Struck a match and lit the great lamp. The light is alive!');
    addJournal(state, 'Pulled the great lever. The beam sweeps the sea — dawn breaks. The light is lit.');
    state.mara.x = 180; state.mara.y = 560; state.mara.tx = 180; state.mara.ty = 560;
    sayBram(state, 'There she burns! Forty years I kept her, lass — and tonight she burns because of you.');
    return;
  }
}

// ---------- loop ----------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.t += dt;
  const m = state.mara;
  if (m.walking) {
    const dx = m.tx - m.x;
    const dy = m.ty - m.y;
    const d = Math.hypot(dx, dy);
    const speed = 340 * dt;
    if (d <= speed) {
      arrive();
    } else {
      m.x += (dx / d) * speed;
      m.y += (dy / d) * speed;
      m.step += dt * 10;
    }
  }
  drawGame(ctx, state, ui);
  requestAnimationFrame(frame);
}

canvas.addEventListener('click', onClick);
canvas.addEventListener('mousemove', onMove);
window.addEventListener('keydown', onKey);

const shot = params.get('shot');
if (shot) stageShot(shot);
else state.dialogue = { speaker: '', text: '' };
// Debug handle for automated play-testing (read-only state peek).
window.__clockwork = { state: () => state };
requestAnimationFrame(frame);
