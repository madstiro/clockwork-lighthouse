// dialogue.js — every line anyone says in The Clockwork Lighthouse.
// Bram, the retired keeper, remembers what you have already done and
// answers differently because of it. Mara thinks out loud so the player
// always knows what she just learned.

import { hasItem } from './state.js';

/** Bram's greeting changes with the player's progress — he remembers. */
export function bramLine(state) {
  const f = state.flags;
  if (f.lampLit) return 'There she burns! Pull the lever, lass — let the ships see her.';
  if (f.gearsAligned) return 'Gears true! Now the oil and a match, and she will wake.';
  if (f.oilFilled) return 'The lamp drinks at last. But the clockwork still sulks — line the gears up first.';
  if (f.oilTaken && f.matchesTaken) return 'Oil and matches both! Pour the oil in the lamp upstairs, then mind the gears.';
  if (f.doorUnlocked) return 'The door stands open. Oil in the pantry, matches by the stove — I wrote it on the note, too.';
  if (f.keyFound) return 'Aye, the brass key! It opens the lighthouse door. Mind the step — the third one creaks.';
  if (f.noteFound) return 'You read my note, good. The key is still out here somewhere — try the rowboat.';
  if (!f.metBram) return "Evening, keeper. I'm Bram — I kept this light forty years. Dawn is coming, and the lamp is dark. Will you light her?";
  return 'The lamp is dark and dawn is coming. The key is out here somewhere — try the rowboat.';
}

/** What Mara says when she looks at something that is not a puzzle yet. */
export function lookLine(id) {
  const lines = {
    rowboat: "Bram's old rowboat. The nets smell of salt and yesterday's catch.",
    crate: 'A fish crate, nailed shut once and prised open since.',
    gull: 'A gull, guarding nothing and proud of it.',
    lighthouse: 'The lighthouse. White bands, black top — and a dark lamp.',
    door: 'A iron-bound door. Locked tight against the sea wind.',
    rocks: 'Wet rocks. The tide has been chewing at them for a century.',
    pantry: 'The pantry shelf. Jars of wicks, tins of oil, a century of dust.',
    stove: 'The little stove. Cold now, but the kettle still hangs above it.',
    gearsPanel: 'Three brass gears behind glass, each with a red mark. They turn — but not together.',
    stairs: 'Worn stone steps, spiralling up to the lamp room.',
    lamp: 'The great lamp. A lens the size of a cartwheel, and a dry reservoir below it.',
    lever: 'The great lever. One pull turns the whole lens, and the beam sweeps the sea.',
    window: 'A round window. The sea is black glass tonight.',
  };
  return lines[id] || 'Nothing more to see here.';
}

/** Mara's one-liners when an action cannot work yet — always a hint, never a dead end. */
export function blockedLine(state, id) {
  const f = state.flags;
  if (id === 'door' && !f.keyFound) return 'Locked. The key has to be somewhere on this island.';
  if (id === 'door' && f.keyFound) return 'The key should fit. Select it in my pack first, then click the door.';
  if (id === 'lamp' && !f.oilFilled) return 'The reservoir is bone dry. No oil, no light.';
  if (id === 'lamp' && f.oilFilled && !f.gearsAligned) return 'Oil in, but the clockwork sputters — the gears must line up first.';
  if (id === 'lamp' && f.oilFilled && f.gearsAligned && !hasItem(state, 'matches')) return 'Everything is ready but a flame — I need the matches.';
  if (id === 'lever' && !f.lampLit) return 'Not yet. The lever turns a lit lamp, not a dark one.';
  if (id === 'stairsUp' && !f.doorUnlocked) return 'I have to get inside first.';
  return 'Not yet — something else comes first.';
}
