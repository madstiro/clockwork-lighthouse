// state.js — the single source of truth for The Clockwork Lighthouse.
// Holds the keeper's position, inventory, journal, puzzle flags and dialogue.
// Nothing here touches the network or the DOM: it is pure game state.

export const ITEMS = {
  key: {
    id: 'key',
    name: 'Brass Key',
    color: '#e8b93a',
    blurb: 'Heavy, salt-stained brass. It must open the lighthouse door.',
  },
  note: {
    id: 'note',
    name: "Bram's Note",
    color: '#f2ead8',
    blurb: '"Oil in the pantry, matches by the stove. — B."',
  },
  oil: {
    id: 'oil',
    name: 'Oil Can',
    color: '#3f7d5a',
    blurb: 'Full of lamp oil. Heavy enough to matter.',
  },
  matches: {
    id: 'matches',
    name: 'Matchbox',
    color: '#b8452e',
    blurb: 'Dry matches, one strike each. Do not waste them.',
  },
};

export const GEAR_TARGETS = [1, 3, 2]; // quarter-turns each gear must point at its red mark

export function createState() {
  return {
    scene: 'island',
    title: true, // title screen until the player clicks Begin
    won: false,
    // Mara, the new keeper, walks where you click.
    mara: { x: 300, y: 540, tx: 300, ty: 540, walking: false, face: 1, step: 0 },
    inv: [],
    selected: null, // id of the inventory item armed for use
    flags: {
      metBram: false,
      keyFound: false,
      noteFound: false,
      doorUnlocked: false,
      oilTaken: false,
      matchesTaken: false,
      gearsSeen: false,
      oilFilled: false,
      gearsAligned: false,
      lampLit: false,
      leverPulled: false,
      gullScared: false,
    },
    gears: [0, 0, 0], // quarter-turns, 0..3
    journal: [],
    dialogue: { speaker: '', text: '' },
    showJournal: false,
    showHelp: false,
    hover: null, // hotspot id under the mouse
    focus: null, // hotspot id focused by Tab
    dawn: 0, // 0 night .. 3 dawn, rises one step per puzzle solved
    moves: 0, // clicks that did something, shown on the win screen
    startedAt: 0,
  };
}

export function hasItem(state, id) {
  return state.inv.includes(id);
}

export function addItem(state, id) {
  if (!hasItem(state, id)) {
    state.inv.push(id);
    addJournal(state, `Picked up: ${ITEMS[id].name} — ${ITEMS[id].blurb}`);
  }
}

export function removeItem(state, id) {
  state.inv = state.inv.filter((i) => i !== id);
  if (state.selected === id) state.selected = null;
}

export function addJournal(state, text) {
  if (!state.journal.includes(text)) state.journal.push(text);
}

export function setDialogue(state, speaker, text) {
  state.dialogue = { speaker, text };
}

export function sayMara(state, text) {
  setDialogue(state, 'Mara', text);
}

export function sayBram(state, text) {
  setDialogue(state, 'Bram', text);
}

/** The current goal, shown at the top of the screen so the player never wonders what to do next. */
export function currentObjective(state) {
  const f = state.flags;
  if (state.won) return 'The light is lit — dawn breaks over the island.';
  if (f.lampLit) return 'Pull the great lever to turn the beam.';
  if (f.oilFilled && !f.gearsAligned) return 'Align the three clockwork gears to their red marks.';
  if (f.oilFilled) return 'Light the lamp with the matches.';
  if (f.oilTaken && f.matchesTaken) return 'Fill the lamp reservoir with the oil.';
  if (f.doorUnlocked) return 'Find lamp oil and matches inside the lighthouse.';
  if (f.keyFound) return 'Unlock the lighthouse door with the brass key.';
  return 'Find the brass key somewhere on the island.';
}

/** How many of the three puzzles are solved. */
export function puzzlesSolved(state) {
  const f = state.flags;
  return (f.doorUnlocked ? 1 : 0) + (f.oilFilled ? 1 : 0) + (f.gearsAligned ? 1 : 0);
}
