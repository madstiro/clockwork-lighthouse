// world.js — the three scenes of the island and every hotspot in them.
// A hotspot is a place the player can click: where it sits, what it is
// called, what verb it answers to, and when it is visible. The actions
// themselves live in main.js; this file only describes the world.

/**
 * Hotspot: { id, scene, x, y, r, label, verb, when(state) }
 * x/y are canvas coordinates (1280x800). r is the click radius.
 */
export const HOTSPOTS = [
  // ---- The island, outside ----
  { id: 'bram', scene: 'island', x: 250, y: 500, r: 46, label: 'Bram, the old keeper', verb: 'Talk', when: () => true },
  { id: 'rowboat', scene: 'island', x: 130, y: 560, r: 52, label: 'Old rowboat', verb: 'Search', when: (s) => !s.flags.keyFound },
  { id: 'crate', scene: 'island', x: 1030, y: 560, r: 44, label: 'Fish crate', verb: 'Open', when: (s) => !s.flags.noteFound },
  { id: 'gull', scene: 'island', x: 905, y: 200, r: 30, label: 'Seagull', verb: 'Look', when: (s) => !s.flags.gullScared },
  { id: 'door', scene: 'island', x: 640, y: 420, r: 52, label: 'Lighthouse door', verb: 'Unlock', when: () => true },
  { id: 'lighthouse', scene: 'island', x: 640, y: 220, r: 70, label: 'The lighthouse', verb: 'Look', when: () => true },
  { id: 'stairs', scene: 'island', x: 640, y: 560, r: 48, label: 'Stone steps inside', verb: 'Enter', when: (s) => s.flags.doorUnlocked },
  // ---- Inside the lighthouse ----
  { id: 'pantry', scene: 'interior', x: 240, y: 300, r: 58, label: 'Pantry shelf', verb: 'Take', when: (s) => !s.flags.oilTaken },
  { id: 'stove', scene: 'interior', x: 1010, y: 380, r: 56, label: 'Stove and table', verb: 'Take', when: (s) => !s.flags.matchesTaken },
  { id: 'gearsPanel', scene: 'interior', x: 640, y: 280, r: 60, label: 'Gear panel', verb: 'Look', when: () => true },
  { id: 'stairsUp', scene: 'interior', x: 640, y: 520, r: 54, label: 'Stairs to the lamp room', verb: 'Climb', when: () => true },
  { id: 'window', scene: 'interior', x: 180, y: 180, r: 40, label: 'Round window', verb: 'Look', when: () => true },
  { id: 'backOutside', scene: 'interior', x: 1150, y: 540, r: 46, label: 'Back outside', verb: 'Go', when: () => true },
  // ---- The lamp room ----
  { id: 'lamp', scene: 'lamp', x: 640, y: 300, r: 88, label: 'The great lamp', verb: 'Use', when: () => true },
  { id: 'gear1', scene: 'lamp', x: 420, y: 480, r: 44, label: 'Gear I — click to turn', verb: 'Turn', when: () => true },
  { id: 'gear2', scene: 'lamp', x: 640, y: 520, r: 44, label: 'Gear II — click to turn', verb: 'Turn', when: () => true },
  { id: 'gear3', scene: 'lamp', x: 860, y: 480, r: 44, label: 'Gear III — click to turn', verb: 'Turn', when: () => true },
  { id: 'lever', scene: 'lamp', x: 1090, y: 420, r: 46, label: 'The great lever', verb: 'Pull', when: () => true },
  { id: 'backDown', scene: 'lamp', x: 130, y: 540, r: 46, label: 'Back downstairs', verb: 'Go', when: () => true },
];

export function hotspotsFor(state) {
  return HOTSPOTS.filter((h) => h.scene === state.scene && h.when(state));
}

/** The hotspot at canvas point (x, y), or null. */
export function hotspotAt(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const h of hotspotsFor(state)) {
    const d = Math.hypot(x - h.x, y - h.y);
    if (d <= h.r && d < bestD) {
      best = h;
      bestD = d;
    }
  }
  return best;
}

/** Where Mara should stand to use a hotspot (just in front of it). */
export function standPoint(h) {
  if (h.scene === 'island' && h.id === 'door') return { x: 640, y: 540 };
  if (h.scene === 'island' && h.id === 'stairs') return { x: 640, y: 540 };
  if (h.scene === 'island' && h.id === 'lighthouse') return { x: 640, y: 540 };
  if (h.scene === 'island' && h.id === 'gull') return { x: 830, y: 560 };
  if (h.scene === 'lamp' && h.id === 'lamp') return { x: 640, y: 560 };
  if (h.scene === 'lamp' && h.id.startsWith('gear')) return { x: h.x, y: 560 };
  return { x: Math.max(60, Math.min(1220, h.x)), y: Math.min(560, h.y + 90) };
}
