// render.js — every picture in The Clockwork Lighthouse is drawn in code.
// No image files, no fonts from the network: gradients, shapes and the
// canvas's own sans-serif text. The scene is 1280x600; below it sit the
// dialogue bar (604..692) and the inventory strip (696..796).

import { ITEMS, puzzlesSolved } from './state.js';
import { hotspotsFor } from './world.js';

export const W = 1280;
export const H = 800;
const SCENE_H = 600;

// Deterministic decoration: a seeded generator, so the sky looks the same every run.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261206);
const STARS = Array.from({ length: 90 }, () => ({ x: rng() * W, y: rng() * 300, r: 0.6 + rng() * 1.6, p: rng() * 6.28 }));
const WAVES = Array.from({ length: 26 }, () => ({ x: rng() * W, y: 470 + rng() * 110, len: 30 + rng() * 70, sp: 0.4 + rng() * 0.9 }));
const CLOUDS = [
  { x: 180, y: 90, s: 1.1 }, { x: 560, y: 60, s: 0.8 }, { x: 980, y: 120, s: 1.3 }, { x: 760, y: 170, s: 0.7 },
];

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

export function drawGame(ctx, state, ui) {
  ctx.clearRect(0, 0, W, H);
  if (state.scene === 'island') drawIsland(ctx, state, ui.t);
  else if (state.scene === 'interior') drawInterior(ctx, state, ui.t);
  else drawLampRoom(ctx, state, ui.t);
  drawHotspotMarkers(ctx, state, ui);
  drawTopBar(ctx, state);
  drawDialogueBar(ctx, state);
  drawInventoryStrip(ctx, state, ui);
  if (state.showJournal) drawJournalPanel(ctx, state);
  if (state.showHelp) drawHelpPanel(ctx);
  if (state.title) drawTitleScreen(ctx, state, ui.t);
  if (state.won) drawWinScreen(ctx, state);
}

// ---------- sky, sea and the island ----------

function drawSky(ctx, dawn, t) {
  const top = mixColor([11, 16, 48], [58, 74, 122], dawn / 3);
  const mid = mixColor([39, 75, 115], [120, 110, 150], dawn / 3);
  const low = mixColor([94, 84, 110], [242, 166, 90], dawn / 3);
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 480);
  // Stars fade as dawn comes.
  const starA = Math.max(0, 1 - dawn / 2.2);
  if (starA > 0.02) {
    ctx.fillStyle = '#ffffff';
    for (const s of STARS) {
      ctx.globalAlpha = starA * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + s.p)));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Moon sinks, sun rises with the dawn.
  if (dawn < 3) {
    const mx = 1090, my = 90 + dawn * 26;
    ctx.fillStyle = '#f4ead0';
    ctx.beginPath(); ctx.arc(mx, my, 30, 0, 6.29); ctx.fill();
    ctx.fillStyle = mixColor([11, 16, 48], [58, 74, 122], dawn / 3);
    ctx.beginPath(); ctx.arc(mx - 12, my - 6, 26, 0, 6.29); ctx.fill();
  }
  if (dawn >= 2) {
    const sy = 300 - (dawn - 2) * 90;
    const sg = ctx.createRadialGradient(1080, sy, 6, 1080, sy, 90);
    sg.addColorStop(0, 'rgba(255,214,130,0.95)');
    sg.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(1080, sy, 90, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd682';
    ctx.beginPath(); ctx.arc(1080, sy, 30, 0, 6.29); ctx.fill();
  }
  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(240,238,250,0.20)';
  for (const c of CLOUDS) {
    const cx = ((c.x + t * 4) % (W + 260)) - 130;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 70 * c.s, 16 * c.s, 0, 0, 6.29);
    ctx.ellipse(cx + 40 * c.s, c.y + 6, 48 * c.s, 12 * c.s, 0, 0, 6.29);
    ctx.fill();
  }
}

function drawSea(ctx, t) {
  const g = ctx.createLinearGradient(0, 460, 0, SCENE_H);
  g.addColorStop(0, '#1d4e6b');
  g.addColorStop(1, '#0e2f47');
  ctx.fillStyle = g;
  ctx.fillRect(0, 460, W, SCENE_H - 460);
  ctx.strokeStyle = 'rgba(190,225,245,0.5)';
  ctx.lineWidth = 2;
  for (const w of WAVES) {
    const x = ((w.x + t * 12 * w.sp) % (W + 120)) - 60;
    ctx.beginPath();
    ctx.moveTo(x, w.y);
    ctx.quadraticCurveTo(x + w.len / 2, w.y - 5, x + w.len, w.y);
    ctx.stroke();
  }
}

function drawIsland(ctx, state, t) {
  drawSky(ctx, state.dawn, t);
  drawSea(ctx, t);
  // The island mound.
  ctx.fillStyle = '#3d6b3a';
  ctx.beginPath();
  ctx.ellipse(640, 640, 560, 130, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c9b183';
  ctx.beginPath();
  ctx.ellipse(640, 600, 520, 62, 0, Math.PI, 0);
  ctx.fill();
  // Rocky edges.
  ctx.fillStyle = '#6d6a72';
  for (const [x, y, r] of [[110, 585, 26], [170, 595, 18], [1120, 588, 24], [1170, 596, 16]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  }
  drawLighthouse(ctx, state);
  drawRowboat(ctx);
  drawCrate(ctx, state);
  drawGull(ctx, state, t);
  drawBram(ctx, state, t);
  drawMara(ctx, state);
}

function drawLighthouse(ctx, state) {
  const lit = state.flags.lampLit;
  // Tower: white with two red bands, tapering upward.
  ctx.fillStyle = '#f3ede0';
  ctx.beginPath();
  ctx.moveTo(585, 540); ctx.lineTo(605, 180); ctx.lineTo(675, 180); ctx.lineTo(695, 540); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8452e';
  ctx.fillRect(592, 300, 96, 34);
  ctx.fillRect(598, 420, 84, 30);
  // Gallery and lantern room.
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(592, 150, 96, 34);
  ctx.fillStyle = lit ? '#ffe9a8' : '#31404f';
  ctx.fillRect(604, 108, 72, 44);
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath(); ctx.moveTo(596, 108); ctx.lineTo(640, 78); ctx.lineTo(684, 108); ctx.closePath(); ctx.fill();
  // Lamp glow.
  if (lit) {
    const g = ctx.createRadialGradient(640, 130, 4, 640, 130, 150);
    g.addColorStop(0, 'rgba(255,230,150,0.9)');
    g.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(640, 130, 150, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,180,0.85)';
    ctx.beginPath(); ctx.moveTo(640, 130); ctx.lineTo(1280, 60); ctx.lineTo(1280, 200); ctx.closePath(); ctx.fill();
  }
  // Door.
  ctx.fillStyle = state.flags.doorUnlocked ? '#5a3d24' : '#3a2a18';
  ctx.beginPath();
  ctx.moveTo(618, 540); ctx.lineTo(618, 470); ctx.quadraticCurveTo(640, 448, 662, 470); ctx.lineTo(662, 540); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b93a';
  ctx.beginPath(); ctx.arc(654, 505, 4, 0, 6.29); ctx.fill();
  // Small windows.
  ctx.fillStyle = lit ? '#ffe9a8' : '#2c3a48';
  ctx.fillRect(632, 350, 16, 22);
  ctx.fillRect(632, 240, 16, 22);
}

function drawRowboat(ctx) {
  ctx.fillStyle = '#7a4a28';
  ctx.beginPath();
  ctx.moveTo(70, 560); ctx.lineTo(190, 560); ctx.lineTo(172, 588); ctx.lineTo(88, 588); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3719';
  ctx.fillRect(78, 556, 104, 8);
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(95, 556); ctx.lineTo(150, 530); ctx.lineTo(185, 556);
  ctx.stroke();
}

function drawCrate(ctx, state) {
  ctx.fillStyle = '#8a6a3f';
  ctx.fillRect(995, 528, 70, 52);
  ctx.strokeStyle = '#5d4423';
  ctx.lineWidth = 3;
  ctx.strokeRect(995, 528, 70, 52);
  ctx.beginPath(); ctx.moveTo(995, 554); ctx.lineTo(1065, 554); ctx.stroke();
  if (!state.flags.noteFound) {
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(1020, 516, 20, 14);
  }
}

function drawGull(ctx, state, t) {
  if (state.flags.gullScared) return;
  const x = 905 + Math.sin(t * 0.7) * 8;
  const y = 200 + Math.sin(t * 1.3) * 6;
  ctx.fillStyle = '#f5f5f5';
  ctx.beginPath();
  ctx.ellipse(x, y, 16, 9, 0, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 4); ctx.lineTo(x + 24, y - 8); ctx.lineTo(x + 20, y + 2); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f5f5f5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 4); ctx.quadraticCurveTo(x - 22, y - 18 - Math.sin(t * 3) * 6, x - 34, y - 8);
  ctx.stroke();
}

function drawBram(ctx, state, t) {
  const x = 250, y = 500;
  const bob = Math.sin(t * 1.2) * 1.5;
  // Lantern glow.
  const g = ctx.createRadialGradient(x + 34, y - 30 + bob, 2, x + 34, y - 30 + bob, 46);
  g.addColorStop(0, 'rgba(255,200,110,0.55)');
  g.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x + 34, y - 30 + bob, 46, 0, 6.29); ctx.fill();
  // Blue coat.
  ctx.fillStyle = '#2e4a6b';
  ctx.beginPath();
  ctx.moveTo(x - 22, y + 40); ctx.lineTo(x - 16, y - 28 + bob); ctx.lineTo(x + 16, y - 28 + bob); ctx.lineTo(x + 22, y + 40); ctx.closePath();
  ctx.fill();
  // Head, white beard, sou'wester hat.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath(); ctx.arc(x, y - 38 + bob, 14, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f0f0f0';
  ctx.beginPath(); ctx.moveTo(x - 12, y - 32 + bob); ctx.quadraticCurveTo(x, y - 8 + bob, x + 12, y - 32 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d8b13a';
  ctx.beginPath(); ctx.ellipse(x, y - 48 + bob, 20, 7, 0, 0, 6.29); ctx.fill();
  ctx.fillRect(x - 10, y - 62 + bob, 20, 16);
  // Lantern in hand.
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x + 28, y - 42 + bob, 12, 20);
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(x + 31, y - 38 + bob, 6, 12);
  // Name tag.
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText('Bram', x, y + 58);
  ctx.fillStyle = '#fff';
  ctx.fillText('Bram', x, y + 57);
}

function drawMara(ctx, state) {
  const m = state.mara;
  const bob = m.walking ? Math.abs(Math.sin(m.step)) * 4 : Math.sin(performance.now() / 900) * 1;
  const x = m.x, y = m.y;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 24, 6, 0, 0, 6.29); ctx.fill();
  // Yellow raincoat — her silhouette.
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 6); ctx.lineTo(x - 13, y - 52 - bob); ctx.lineTo(x + 13, y - 52 - bob); ctx.lineTo(x + 18, y - 6); ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#f2c230';
  ctx.beginPath(); ctx.arc(x, y - 60 - bob, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath(); ctx.arc(x + m.face * 4, y - 58 - bob, 8, 0, 6.29); ctx.fill();
  // Boots.
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(x - 12, y - 8, 9, 8);
  ctx.fillRect(x + 3, y - 8, 9, 8);
  // Name tag.
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText('Mara', x, y + 22);
  ctx.fillStyle = '#fff';
  ctx.fillText('Mara', x, y + 21);
}

// ---------- inside the lighthouse ----------

function drawInterior(ctx, state, t) {
  // Stone walls.
  ctx.fillStyle = '#4a4238';
  ctx.fillRect(0, 0, W, SCENE_H);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    for (let col = -1; col < 13; col++) {
      const off = row % 2 ? 60 : 0;
      ctx.strokeRect(col * 120 + off, row * 62, 118, 60);
    }
  }
  // Wooden floor.
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(0, 480, W, 120);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  for (let x = 0; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 480); ctx.lineTo(x, 600); ctx.stroke(); }
  // Round window with the night sea.
  ctx.fillStyle = '#0e2f47';
  ctx.beginPath(); ctx.arc(180, 180, 62, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#1d4e6b';
  ctx.beginPath(); ctx.arc(180, 180, 52, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f4ead0';
  ctx.beginPath(); ctx.arc(165, 165, 12, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a6a3f';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(180, 180, 62, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(118, 180); ctx.lineTo(242, 180); ctx.moveTo(180, 118); ctx.lineTo(180, 242); ctx.stroke();
  // Pantry shelf with jars and the oil can.
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(140, 330, 200, 14);
  ctx.fillRect(140, 250, 200, 14);
  ctx.fillStyle = '#9db8c4';
  ctx.fillRect(160, 296, 26, 34);
  ctx.fillRect(200, 300, 22, 30);
  ctx.fillStyle = '#c47a3a';
  ctx.fillRect(240, 292, 26, 38);
  ctx.fillStyle = '#8a9a4b';
  ctx.fillRect(290, 300, 22, 30);
  if (!state.flags.oilTaken) drawItemIcon(ctx, 'oil', 250, 232, 52);
  ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#e8dcc0'; ctx.fillText('PANTRY', 240, 372);
  // Gear panel on the wall.
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(560, 200, 160, 160);
  ctx.strokeStyle = '#e8b93a'; ctx.lineWidth = 3;
  ctx.strokeRect(560, 200, 160, 160);
  drawGear(ctx, 600, 250, 26, state.gears[0] * 90, '#c9a227');
  drawGear(ctx, 680, 250, 26, state.gears[1] * 90, '#c9a227');
  drawGear(ctx, 640, 320, 26, state.gears[2] * 90, '#c9a227');
  ctx.fillStyle = '#e8b93a'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CLOCKWORK', 640, 384);
  // Stove and table.
  ctx.fillStyle = '#3a3a42';
  ctx.fillRect(940, 380, 140, 90);
  ctx.fillStyle = '#b8452e';
  ctx.fillRect(960, 400, 60, 50);
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(980, 415, 20, 20);
  ctx.fillStyle = '#5a5a62';
  ctx.beginPath(); ctx.arc(1050, 372, 18, 0, 6.29); ctx.fill();
  if (!state.flags.matchesTaken) drawItemIcon(ctx, 'matches', 1000, 366, 44);
  ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('STOVE', 1010, 492);
  // Spiral stairs doorway.
  ctx.fillStyle = '#241d16';
  ctx.beginPath();
  ctx.moveTo(600, 560); ctx.lineTo(600, 470); ctx.quadraticCurveTo(640, 430, 680, 470); ctx.lineTo(680, 560); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2f24';
  for (let i = 0; i < 4; i++) ctx.fillRect(606 + i * 2, 540 - i * 22, 68 - i * 4, 10);
  // Back-outside arrow.
  ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('◀ OUTSIDE', 1150, 500);
  drawMara(ctx, state);
}

// ---------- the lamp room ----------

function drawLampRoom(ctx, state, t) {
  ctx.fillStyle = '#1c2436';
  ctx.fillRect(0, 0, W, SCENE_H);
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, SCENE_H); ctx.stroke(); }
  // Windows with the sea.
  for (const wx of [150, 1130]) {
    ctx.fillStyle = '#0e2f47';
    ctx.beginPath(); ctx.arc(wx, 180, 54, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#1d4e6b';
    ctx.beginPath(); ctx.arc(wx, 180, 46, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8a6a3f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(wx, 180, 54, 0, 6.29); ctx.stroke();
  }
  // The great lamp: lens rings and reservoir.
  const lit = state.flags.lampLit;
  if (lit) {
    const g = ctx.createRadialGradient(640, 300, 10, 640, 300, 260);
    g.addColorStop(0, 'rgba(255,230,150,0.85)');
    g.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(640, 300, 260, 0, 6.29); ctx.fill();
    // Sweeping beam.
    const ang = -0.5 + (Math.sin(t * 0.5) * 0.45);
    ctx.save();
    ctx.translate(640, 300);
    ctx.rotate(ang);
    const beam = ctx.createLinearGradient(0, 0, 640, 0);
    beam.addColorStop(0, 'rgba(255,240,180,0.75)');
    beam.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(640, -90); ctx.lineTo(640, 90); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#3a3a42';
  ctx.fillRect(600, 420, 80, 40);
  ctx.fillStyle = lit ? '#7a4a1a' : '#2b2b33';
  ctx.fillRect(580, 460, 120, 26);
  ctx.strokeStyle = '#e8b93a'; ctx.lineWidth = 4;
  ctx.strokeRect(580, 460, 120, 26);
  ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(state.flags.oilFilled ? 'RESERVOIR: FULL' : 'RESERVOIR: DRY', 640, 502);
  // Lens.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(640, 300, 108, 0, 6.29); ctx.fill();
  ctx.fillStyle = lit ? '#fff3c4' : '#5a6a7a';
  ctx.beginPath(); ctx.arc(640, 300, 92, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (const r of [70, 48, 26]) { ctx.beginPath(); ctx.arc(640, 300, r, 0, 6.29); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(610, 262, 26, 14, -0.6, 0, 6.29); ctx.fill();
  // The three clockwork gears.
  const gearSpots = [[420, 480], [640, 520], [860, 480]];
  gearSpots.forEach(([gx, gy], i) => {
    const aligned = state.gears[i] === [1, 3, 2][i];
    drawGear(ctx, gx, gy, 40, state.gears[i] * 90, aligned ? '#e8b93a' : '#8a7a4a');
    // Red mark: the target each gear must point at.
    ctx.fillStyle = '#d43a2a';
    ctx.beginPath(); ctx.arc(gx, gy - 52, 6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`GEAR ${['I', 'II', 'III'][i]}${aligned ? ' ✓' : ''}`, gx, gy + 66);
  });
  // The great lever.
  ctx.fillStyle = '#3a3a42';
  ctx.fillRect(1070, 470, 40, 30);
  ctx.strokeStyle = '#e8b93a'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(1090, 470);
  ctx.lineTo(1090 + (state.flags.leverPulled ? -34 : 34), 420);
  ctx.stroke();
  ctx.fillStyle = '#d43a2a';
  ctx.beginPath(); ctx.arc(1090 + (state.flags.leverPulled ? -34 : 34), 420, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('LEVER', 1090, 522);
  ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 14px sans-serif';
  ctx.fillText('▼ DOWNSTAIRS', 130, 500);
  drawMara(ctx, state);
}

function drawGear(ctx, x, y, r, deg, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.fillStyle = color;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -r - 8, 8, 12);
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, 6.29); ctx.fill();
  // Pointer spoke shows the current rotation.
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r + 6); ctx.stroke();
  ctx.restore();
}

// ---------- markers, bars and panels ----------

function drawHotspotMarkers(ctx, state, ui) {
  if (state.title || state.won) return;
  const pulse = 0.6 + 0.4 * Math.sin(ui.t * 3);
  for (const h of hotspotsFor(state)) {
    const isHover = state.hover === h.id;
    const isFocus = state.focus === h.id;
    ctx.strokeStyle = isHover || isFocus ? '#ffe27a' : `rgba(255,210,110,${0.55 + pulse * 0.3})`;
    ctx.lineWidth = isHover || isFocus ? 3.5 : 2.5;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.42, 0, 6.29); ctx.stroke();
    ctx.fillStyle = isHover || isFocus ? '#ffe27a' : '#ffd27a';
    ctx.beginPath(); ctx.arc(h.x, h.y, 5, 0, 6.29); ctx.fill();
    if (isHover || isFocus) {
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      const label = `${h.verb} — ${h.label}`;
      const w = ctx.measureText(label).width + 20;
      ctx.fillStyle = 'rgba(10,14,28,0.9)';
      roundRect(ctx, h.x - w / 2, h.y - h.r - 34, w, 26, 6);
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.fillText(label, h.x, h.y - h.r - 16);
    }
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,26,0.82)';
  ctx.fillRect(0, 0, W, 44);
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText('⚙ THE CLOCKWORK LIGHTHOUSE', 16, 28);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#e8e4d8';
  const obj = state.won ? 'The light is lit — dawn breaks over the island.' : currentObjectiveText(state);
  ctx.fillText(`Goal: ${obj}`, 360, 28);
  // Dawn meter.
  ctx.textAlign = 'right';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(`☀ Dawn ${'●'.repeat(state.dawn)}${'○'.repeat(3 - state.dawn)}   Puzzles ${puzzlesSolved(state)}/3`, W - 16, 28);
}

function currentObjectiveText(state) {
  const f = state.flags;
  if (f.lampLit) return 'Pull the great lever to turn the beam.';
  if (f.oilFilled && !f.gearsAligned) return 'Align the three clockwork gears to their red marks.';
  if (f.oilFilled) return 'Light the lamp with the matches.';
  if (f.oilTaken && f.matchesTaken) return 'Fill the lamp reservoir with the oil.';
  if (f.doorUnlocked) return 'Find lamp oil and matches inside the lighthouse.';
  if (f.keyFound) return 'Unlock the lighthouse door with the brass key.';
  return 'Find the brass key somewhere on the island.';
}

function drawDialogueBar(ctx, state) {
  ctx.fillStyle = '#141a2e';
  ctx.fillRect(0, 604, W, 88);
  ctx.strokeStyle = '#3a4568';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 605, W - 2, 86);
  const d = state.dialogue;
  if (!d.text) {
    ctx.font = 'italic 16px sans-serif';
    ctx.fillStyle = '#8a90a8';
    ctx.textAlign = 'left';
    ctx.fillText('Click something in the scene — or talk to Bram. (Tab cycles hotspots, Enter uses one.)', 20, 652);
    return;
  }
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = d.speaker === 'Bram' ? '#9db8e8' : '#ffd27a';
  ctx.fillText(d.speaker, 20, 632);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#f0ecdf';
  wrapText(ctx, d.text, 20, 658, W - 40, 22);
}

function drawInventoryStrip(ctx, state, ui) {
  ctx.fillStyle = '#0d1120';
  ctx.fillRect(0, 696, W, 104);
  ctx.strokeStyle = '#3a4568';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 696); ctx.lineTo(W, 696); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#8a90a8';
  ctx.fillText('PACK', 16, 722);
  // Slots.
  state.inv.forEach((id, i) => {
    const x = 80 + i * 96;
    const y = 706;
    const selected = state.selected === id;
    ctx.fillStyle = selected ? '#3a2f10' : '#1a2138';
    roundRect(ctx, x, y, 84, 84, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd27a' : '#3a4568';
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, x, y, 84, 84, 8);
    ctx.stroke();
    drawItemIcon(ctx, id, x + 42, y + 30, 40);
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = selected ? '#ffd27a' : '#d8d2c0';
    ctx.fillText(ITEMS[id].name, x + 42, y + 72);
  });
  for (let i = state.inv.length; i < 4; i++) {
    const x = 80 + i * 96;
    ctx.strokeStyle = '#2a3350';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    roundRect(ctx, x, 706, 84, 84, 8);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (state.inv.length === 0) {
    ctx.font = 'italic 14px sans-serif';
    ctx.fillStyle = '#8a90a8';
    ctx.textAlign = 'left';
    ctx.fillText('Empty — click things in the scene to pick them up.', 90, 752);
  }
  // Buttons: Journal, Help.
  drawStripButton(ctx, ui.journalBtn, '📖 Journal (J)', state.showJournal);
  drawStripButton(ctx, ui.helpBtn, '? Help', state.showHelp);
  ctx.textAlign = 'right';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#8a90a8';
  ctx.fillText('Click a pack item to arm it, then click what to use it on.', W - 16, 752);
}

function drawStripButton(ctx, btn, label, active) {
  ctx.fillStyle = active ? '#3a2f10' : '#1a2138';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  ctx.strokeStyle = active ? '#ffd27a' : '#3a4568';
  ctx.lineWidth = 2;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.stroke();
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = active ? '#ffd27a' : '#d8d2c0';
  ctx.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 5);
}

export function drawItemIcon(ctx, id, cx, cy, size) {
  const s = size / 40;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (id === 'key') {
    ctx.strokeStyle = '#e8b93a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-8, 0, 7, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(14, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(9, 7); ctx.moveTo(14, 0); ctx.lineTo(14, 7); ctx.stroke();
  } else if (id === 'note') {
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(-12, -14, 24, 28);
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 1.5;
    for (let i = -8; i <= 6; i += 5) { ctx.beginPath(); ctx.moveTo(-8, i); ctx.lineTo(8, i); ctx.stroke(); }
  } else if (id === 'oil') {
    ctx.fillStyle = '#3f7d5a';
    ctx.fillRect(-12, -8, 22, 22);
    ctx.fillRect(-14, -14, 8, 8);
    ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(18, -12); ctx.lineTo(18, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8b93a';
    ctx.fillRect(-8, 0, 8, 6);
  } else if (id === 'matches') {
    ctx.fillStyle = '#b8452e';
    ctx.fillRect(-13, -10, 26, 20);
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(-13, -10, 26, 6);
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(-4, 4, 3, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(5, 4, 3, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawJournalPanel(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f2ead8';
  roundRect(ctx, 340, 110, 600, 520, 12);
  ctx.fill();
  ctx.fillStyle = '#2b2b33';
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText("Mara's Journal", 370, 152);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#5a5344';
  ctx.fillText('Everything found so far — press J or click Journal to close.', 370, 178);
  ctx.strokeStyle = '#c9bfa5';
  ctx.beginPath(); ctx.moveTo(370, 192); ctx.lineTo(910, 192); ctx.stroke();
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#2b2b33';
  let y = 222;
  const entries = state.journal.length ? state.journal : ['Nothing yet — go and look around the island.'];
  for (const e of entries.slice(0, 12)) {
    y = wrapText(ctx, `•  ${e}`, 370, y, 540, 22) + 8;
    if (y > 590) break;
  }
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = '#8a6a3f';
  ctx.fillText(`Clues found: ${state.journal.length}    Puzzles solved: ${puzzlesSolved(state)}/3`, 370, 606);
}

function drawHelpPanel(ctx) {
  ctx.fillStyle = 'rgba(5,8,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f2ead8';
  roundRect(ctx, 380, 170, 520, 380, 12);
  ctx.fill();
  ctx.fillStyle = '#2b2b33';
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('How to play', 410, 212);
  ctx.font = '16px sans-serif';
  const lines = [
    'Mouse: click the ground to walk, click a glowing',
    'hotspot to look, take, talk or use.',
    '',
    'Click a pack item to arm it, then click what to',
    'use it on — the key on the door, oil on the lamp.',
    '',
    'Tab — next hotspot      Enter — use it',
    '1–4 — arm a pack item      J — journal      Esc — close',
    '',
    'Light the lamp before dawn breaks. Good luck, keeper.',
  ];
  let y = 248;
  for (const line of lines) { ctx.fillText(line, 410, y); y += 26; }
}

function drawTitleScreen(ctx, state, t) {
  ctx.fillStyle = 'rgba(5,8,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('The Clockwork', 640, 250);
  ctx.fillText('Lighthouse', 640, 322);
  ctx.fillStyle = '#f0ecdf';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('A point-and-click adventure — light the lamp before dawn.', 640, 372);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#c9c2ae';
  ctx.fillText('Mara is the new keeper of a dark lighthouse. Bram, the old keeper, waits on the shore.', 640, 408);
  ctx.fillText('Find the key. Fill the lamp. Turn the gears. Light the light.', 640, 434);
  const pulse = 0.7 + 0.3 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('▶  CLICK TO BEGIN', 640, 520);
  ctx.globalAlpha = 1;
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#8a90a8';
  ctx.fillText('Mouse + keyboard  •  Tab cycles hotspots  •  J opens the journal  •  No sound files, no network — all art drawn in code', 640, 588);
}

function drawWinScreen(ctx, state) {
  // A banner low in the scene, so the lit lamp and its beam stay visible above it.
  ctx.fillStyle = 'rgba(5,8,20,0.45)';
  ctx.fillRect(0, 0, W, SCENE_H);
  ctx.fillStyle = '#1a1408';
  roundRect(ctx, 290, 392, 700, 198, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 392, 700, 198, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('☀ THE LIGHT IS LIT', 640, 448);
  ctx.fillStyle = '#f0ecdf';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('The beam sweeps the sea — dawn breaks over the island.', 640, 486);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#c9c2ae';
  const secs = Math.max(1, Math.round((state.wonAt - state.startedAt) / 1000));
  ctx.fillText(`Puzzles solved: 3 / 3      Clues found: ${state.journal.length}      Time: ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 640, 520);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press R to play again', 640, 562);
}

// ---------- helpers ----------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, cy);
  return cy;
}
