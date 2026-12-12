// Painting Hedge & Honey: a bright topiary diorama on one canvas. The maze
// board fills the left, a cream HUD card on the right always shows the
// timer, steps, key, coins, hearts and the garden map filling in — the
// whole game state readable at a glance, thumbnail included.

import { BOARD, GARDENS, PANEL, VIEW } from './config.js';
import { cellHash } from './random.js';
import { cellIndex } from './maze.js';
import { exploredPercent } from './world.js';

const TITLE_FONT = 'Georgia, "Times New Roman", serif';
const BODY_FONT = '"Trebuchet MS", Verdana, sans-serif';

export function boardGeometry(world) {
  const cell = Math.min(BOARD.width / world.maze.cols, BOARD.height / world.maze.rows);
  const width = cell * world.maze.cols;
  const height = cell * world.maze.rows;
  return {
    cell,
    x: BOARD.x + (BOARD.width - width) / 2,
    y: BOARD.y + (BOARD.height - height) / 2,
    width,
    height,
  };
}

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  const tenths = Math.floor((seconds - whole) * 10);
  return `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pill(ctx, x, y, w, h, fill) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function text(ctx, value, x, y, font, colour, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function drawSky(ctx, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#7ec8e8');
  sky.addColorStop(0.55, '#b7e3f2');
  sky.addColorStop(1, '#e8f6d8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun with slow rays, top right.
  const sunX = 1218;
  const sunY = 44;
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(now * 0.05);
  ctx.strokeStyle = 'rgba(255, 190, 40, 0.75)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 30, Math.sin(angle) * 30);
    ctx.lineTo(Math.cos(angle) * 42, Math.sin(angle) * 42);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(sunX, sunY, 25, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd93b';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#f2a81d';
  ctx.stroke();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [cx, cy, s] of [[180, 34, 1], [520, 24, 0.75], [900, 40, 0.9], [60, 690, 0.8]]) {
    const drift = ((now * 6 * s + cx) % (VIEW.width + 240)) - 120;
    for (const [ox, oy, r] of [[0, 0, 22], [24, 4, 17], [-24, 5, 15], [6, -9, 16]]) {
      ctx.beginPath();
      ctx.arc(drift + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Distant tree line along the bottom.
  ctx.fillStyle = '#5da463';
  for (let x = -20; x < VIEW.width + 20; x += 46) {
    const r = 24 + cellHash(x, 7, 3) * 16;
    ctx.beginPath();
    ctx.arc(x, VIEW.height + 6, r, Math.PI, 0);
    ctx.fill();
  }
}

function drawBanner(ctx, world) {
  text(ctx, 'HEDGE & HONEY', 28, 34, `bold 40px ${TITLE_FONT}`, '#14532d');
  text(ctx, 'a sunny garden maze — find the golden key, dodge the gardeners, slip out the fountain gate',
    30, 64, `15px ${BODY_FONT}`, '#2f5d3a');
  const garden = world.garden;
  pill(ctx, 872, 16, 300, 40, 'rgba(255,251,235,0.92)');
  text(ctx, `${garden.name}  ·  Garden ${world.gardenIndex + 1} of ${GARDENS.length}`,
    1022, 37, `bold 17px ${BODY_FONT}`, garden.palette.accent, 'center');
}

function drawFloor(ctx, world, geo) {
  const { palette } = world.garden;
  for (let y = 0; y < world.maze.rows; y += 1) {
    for (let x = 0; x < world.maze.cols; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? palette.floorA : palette.floorB;
      ctx.fillRect(geo.x + x * geo.cell, geo.y + y * geo.cell, geo.cell + 0.5, geo.cell + 0.5);
      // Sand speckles and the odd grass tuft, fixed by cell hash.
      ctx.fillStyle = 'rgba(160, 120, 60, 0.35)';
      for (let i = 0; i < 3; i += 1) {
        const sx = geo.x + (x + 0.15 + cellHash(x, y, i) * 0.7) * geo.cell;
        const sy = geo.y + (y + 0.15 + cellHash(y, x, i + 9) * 0.7) * geo.cell;
        ctx.fillRect(sx, sy, 2, 2);
      }
      if (cellHash(x, y, 21) > 0.86) {
        const gx = geo.x + (x + 0.5) * geo.cell;
        const gy = geo.y + (y + 0.78) * geo.cell;
        ctx.strokeStyle = palette.hedgeLight;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        for (const lean of [-4, 0, 4]) {
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + lean, gy - 6, gx + lean * 1.7, gy - 10);
          ctx.stroke();
        }
      }
    }
  }
}

function hedgeSegment(ctx, palette, x1, y1, x2, y2, thick, seedX, seedY) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = palette.hedgeDark;
  ctx.lineWidth = thick + 3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = palette.hedge;
  ctx.lineWidth = thick;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = palette.hedgeLight;
  ctx.lineWidth = Math.max(2, thick * 0.34);
  ctx.beginPath();
  ctx.moveTo(x1, y1 - thick * 0.16);
  ctx.lineTo(x2, y2 - thick * 0.16);
  ctx.stroke();
  // Blossom dots sprinkled along the hedge.
  const length = Math.hypot(x2 - x1, y2 - y1);
  const dots = Math.max(1, Math.floor(length / 13));
  for (let i = 0; i < dots; i += 1) {
    const t = (i + 0.5) / dots;
    const jitter = (cellHash(seedX, seedY, i + 31) - 0.5) * thick * 0.55;
    const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
    const fx = x1 + (x2 - x1) * t + (vertical ? jitter : 0);
    const fy = y1 + (y2 - y1) * t + (vertical ? 0 : jitter);
    ctx.beginPath();
    ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = cellHash(seedY, seedX, i + 47) > 0.45 ? palette.flower : palette.flowerAlt;
    ctx.fill();
  }
}

function drawHedges(ctx, world, geo) {
  const { palette } = world.garden;
  const thick = Math.max(7, geo.cell * 0.3);
  for (const cell of world.maze.cells) {
    const left = geo.x + cell.x * geo.cell;
    const top = geo.y + cell.y * geo.cell;
    const right = left + geo.cell;
    const bottom = top + geo.cell;
    if (cell.walls.n) hedgeSegment(ctx, palette, left, top, right, top, thick, cell.x, cell.y * 3);
    if (cell.walls.w) hedgeSegment(ctx, palette, left, top, left, bottom, thick, cell.x * 3, cell.y);
    if (cell.y === world.maze.rows - 1 && cell.walls.s) {
      hedgeSegment(ctx, palette, left, bottom, right, bottom, thick, cell.x, cell.y * 5);
    }
    if (cell.x === world.maze.cols - 1 && cell.walls.e) {
      hedgeSegment(ctx, palette, right, top, right, bottom, thick, cell.x * 5, cell.y);
    }
    if (cell.walls.e && cell.x < world.maze.cols - 1) {
      hedgeSegment(ctx, palette, right, top, right, bottom, thick, cell.x * 7, cell.y);
    }
    if (cell.walls.s && cell.y < world.maze.rows - 1) {
      hedgeSegment(ctx, palette, left, bottom, right, bottom, thick, cell.x, cell.y * 7);
    }
  }
}

function cellCentre(geo, x, y) {
  return { px: geo.x + (x + 0.5) * geo.cell, py: geo.y + (y + 0.5) * geo.cell };
}

function drawExitGate(ctx, world, geo, now) {
  const { px, py } = cellCentre(geo, world.exit.x, world.exit.y);
  const r = geo.cell * 0.52;
  // Fountain pool.
  ctx.beginPath();
  ctx.ellipse(px, py + r * 0.34, r * 0.92, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#38b6d3';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1d7f9e';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(px, py + r * 0.3, r * 0.55, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8fe3f5';
  ctx.fill();
  // Golden arch.
  ctx.strokeStyle = '#d99a16';
  ctx.lineWidth = Math.max(4, geo.cell * 0.13);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px - r * 0.72, py + r * 0.4);
  ctx.lineTo(px - r * 0.72, py - r * 0.45);
  ctx.quadraticCurveTo(px, py - r * 1.25, px + r * 0.72, py - r * 0.45);
  ctx.lineTo(px + r * 0.72, py + r * 0.4);
  ctx.stroke();
  // Flag on top, waving.
  const wave = Math.sin(now * 6) * 3;
  ctx.beginPath();
  ctx.moveTo(px, py - r * 1.08);
  ctx.lineTo(px + r * 0.85, py - r * 0.92 + wave);
  ctx.lineTo(px, py - r * 0.72);
  ctx.closePath();
  ctx.fillStyle = world.garden.palette.accent;
  ctx.fill();
  // Padlock until the key is held, sparkles once it can open.
  if (!world.hasKey) {
    roundRect(ctx, px - 8, py - 4, 16, 14, 3);
    ctx.fillStyle = '#8a5a12';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py - 5, 6, Math.PI, 0);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#8a5a12';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py + 3, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe9a8';
    ctx.fill();
  } else {
    ctx.fillStyle = '#fff3b0';
    for (let i = 0; i < 5; i += 1) {
      const angle = now * 2.4 + (i / 5) * Math.PI * 2;
      const sx = px + Math.cos(angle) * r * 0.95;
      const sy = py - r * 0.2 + Math.sin(angle) * r * 0.7;
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The gate sits in the top corner, so its label hangs to the left of the
  // arch where the hedge cannot clip it.
  pill(ctx, px - r * 2.35, py - r * 0.55, 48, 18, '#14532d');
  text(ctx, 'EXIT', px - r * 2.35 + 24, py - r * 0.55 + 10,
    `bold 11px ${BODY_FONT}`, '#ffffff', 'center');
}

function drawKey(ctx, px, py, size, now) {
  const bob = Math.sin(now * 3.2) * 2.5;
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.rotate(-0.5);
  ctx.strokeStyle = '#c98a0a';
  ctx.fillStyle = '#ffd23e';
  ctx.lineWidth = size * 0.16;
  ctx.beginPath();
  ctx.arc(-size * 0.34, 0, size * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-size * 0.34, 0, size * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = '#fff7d6';
  ctx.fill();
  ctx.strokeStyle = '#e0a81c';
  ctx.lineWidth = size * 0.17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, 0);
  ctx.lineTo(size * 0.62, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.42, 0);
  ctx.lineTo(size * 0.42, size * 0.3);
  ctx.moveTo(size * 0.62, 0);
  ctx.lineTo(size * 0.62, size * 0.38);
  ctx.stroke();
  ctx.restore();
}

function drawCoin(ctx, px, py, size, now, phase) {
  const squash = 0.55 + Math.abs(Math.sin(now * 3 + phase)) * 0.45;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(squash, 1);
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.fillStyle = '#ffcf3f';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#d99a16';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffe89a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'S', 0, 1, `bold ${Math.round(size * 1.05)}px ${TITLE_FONT}`, '#b97d08', 'center');
  ctx.restore();
}

function drawSunflower(ctx, px, py, size, now) {
  ctx.save();
  ctx.translate(px, py + Math.sin(now * 2.2 + px) * 1.6);
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2 + now * 0.35;
    ctx.beginPath();
    ctx.ellipse(Math.cos(angle) * size * 0.72, Math.sin(angle) * size * 0.72,
      size * 0.42, size * 0.2, angle, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb703';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = '#7c4a21';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-size * 0.16, -size * 0.1, size * 0.09, 0, Math.PI * 2);
  ctx.arc(size * 0.16, -size * 0.1, size * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = '#fff7d6';
  ctx.fill();
  ctx.restore();
}

function drawPickups(ctx, world, geo, now) {
  for (const coin of world.coins) {
    if (coin.taken) continue;
    const { px, py } = cellCentre(geo, coin.x, coin.y);
    drawCoin(ctx, px, py, geo.cell * 0.24, now, coin.x * 1.7 + coin.y);
  }
  for (const flower of world.sunflowers) {
    if (flower.taken) continue;
    const { px, py } = cellCentre(geo, flower.x, flower.y);
    drawSunflower(ctx, px, py, geo.cell * 0.34, now);
  }
  if (!world.keyTaken) {
    const { px, py } = cellCentre(geo, world.key.x, world.key.y);
    const glow = ctx.createRadialGradient(px, py, 2, px, py, geo.cell * 0.85);
    glow.addColorStop(0, 'rgba(255, 215, 64, 0.65)');
    glow.addColorStop(1, 'rgba(255, 215, 64, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, geo.cell * 0.85, 0, Math.PI * 2);
    ctx.fill();
    drawKey(ctx, px, py, geo.cell * 0.62, now);
    pill(ctx, px - 22, py - geo.cell * 0.78, 44, 16, '#8a5a12');
    text(ctx, 'KEY', px, py - geo.cell * 0.78 + 8, `bold 10px ${BODY_FONT}`, '#ffffff', 'center');
  }
}

function drawFox(ctx, world, geo, now) {
  const { player } = world;
  const { px, py } = cellCentre(geo, player.x, player.y);
  const s = geo.cell;
  const bounce = player.moving ? Math.abs(Math.sin(now * 14)) * s * 0.07 : Math.sin(now * 2.4) * 1.2;
  ctx.save();
  ctx.translate(px, py - bounce);
  ctx.scale(player.facing, 1);
  if (world.invulnerableLeft > 0 && Math.floor(now * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.beginPath();
  ctx.ellipse(0, s * 0.34 + bounce, s * 0.34, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(60, 40, 10, 0.25)';
  ctx.fill();
  // Tail.
  ctx.beginPath();
  ctx.ellipse(-s * 0.38, s * 0.08, s * 0.3, s * 0.15, -0.55, 0, Math.PI * 2);
  ctx.fillStyle = '#e86a17';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-s * 0.56, s * 0.2, s * 0.14, s * 0.1, -0.55, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3e0';
  ctx.fill();
  // Body and legs.
  ctx.beginPath();
  ctx.ellipse(0, s * 0.1, s * 0.36, s * 0.27, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f47c20';
  ctx.fill();
  ctx.fillStyle = '#c75b12';
  const stride = player.moving ? Math.sin(now * 14) * s * 0.09 : 0;
  roundRect(ctx, -s * 0.24 + stride, s * 0.28, s * 0.13, s * 0.16, 3);
  ctx.fill();
  roundRect(ctx, s * 0.1 - stride, s * 0.28, s * 0.13, s * 0.16, 3);
  ctx.fill();
  // Head, ears, muzzle.
  ctx.beginPath();
  ctx.arc(s * 0.24, -s * 0.18, s * 0.27, 0, Math.PI * 2);
  ctx.fillStyle = '#f98c2e';
  ctx.fill();
  for (const earX of [0.05, 0.4]) {
    ctx.beginPath();
    ctx.moveTo(s * earX, -s * 0.36);
    ctx.lineTo(s * (earX + 0.09), -s * 0.62);
    ctx.lineTo(s * (earX + 0.2), -s * 0.34);
    ctx.closePath();
    ctx.fillStyle = '#e86a17';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * (earX + 0.05), -s * 0.38);
    ctx.lineTo(s * (earX + 0.1), -s * 0.54);
    ctx.lineTo(s * (earX + 0.16), -s * 0.37);
    ctx.closePath();
    ctx.fillStyle = '#ffd9b3';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(s * 0.44, -s * 0.1, s * 0.16, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3e0';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.57, -s * 0.13, s * 0.045, 0, Math.PI * 2);
  ctx.fillStyle = '#40260f';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.3, -s * 0.24, s * 0.05, 0, Math.PI * 2);
  ctx.fillStyle = '#2b1a08';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.315, -s * 0.255, s * 0.018, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  // Little green scarf.
  ctx.beginPath();
  ctx.ellipse(s * 0.14, s * 0.02, s * 0.2, s * 0.09, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = '#2a9d8f';
  ctx.fill();
  ctx.restore();
  if (world.hasKey) drawKey(ctx, px + s * 0.34, py - s * 0.52, s * 0.4, now);
}

function drawGardener(ctx, world, guard, geo, now, index) {
  const { px, py } = cellCentre(geo, guard.x, guard.y);
  const s = geo.cell;
  const frozen = world.freezeLeft > 0;
  const stepBob = guard.moving && !frozen ? Math.abs(Math.sin(now * 10 + index * 2)) * s * 0.05 : 0;
  ctx.save();
  ctx.translate(px, py - stepBob);
  ctx.scale(guard.facing, 1);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.4 + stepBob, s * 0.3, s * 0.11, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(60, 40, 10, 0.25)';
  ctx.fill();
  const coat = ['#2a9d8f', '#457b9d', '#bc4749'][index % 3];
  // Boots and coat.
  ctx.fillStyle = '#5b3a1e';
  const stride = guard.moving && !frozen ? Math.sin(now * 10 + index * 2) * s * 0.08 : 0;
  roundRect(ctx, -s * 0.2 + stride, s * 0.3, s * 0.15, s * 0.14, 3);
  ctx.fill();
  roundRect(ctx, s * 0.06 - stride, s * 0.3, s * 0.15, s * 0.14, 3);
  ctx.fill();
  roundRect(ctx, -s * 0.26, -s * 0.12, s * 0.52, s * 0.48, s * 0.16);
  ctx.fillStyle = frozen ? '#7fb6c9' : coat;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, -s * 0.05, -s * 0.1, s * 0.1, s * 0.42, 3);
  ctx.fill();
  // Watering can in the front hand.
  ctx.fillStyle = '#90a4ae';
  roundRect(ctx, s * 0.24, s * 0.08, s * 0.26, s * 0.2, 3);
  ctx.fill();
  ctx.strokeStyle = '#607d8b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.14);
  ctx.lineTo(s * 0.66, s * 0.02);
  ctx.stroke();
  // Head and straw hat.
  ctx.beginPath();
  ctx.arc(0, -s * 0.3, s * 0.21, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c094';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.42, s * 0.36, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e9c46a';
  ctx.fill();
  roundRect(ctx, -s * 0.19, -s * 0.62, s * 0.38, s * 0.22, s * 0.08);
  ctx.fillStyle = '#f4d35e';
  ctx.fill();
  ctx.fillStyle = '#bc4749';
  ctx.fillRect(-s * 0.19, -s * 0.46, s * 0.38, s * 0.07);
  ctx.beginPath();
  ctx.arc(s * 0.08, -s * 0.3, s * 0.035, 0, Math.PI * 2);
  ctx.fillStyle = '#2b1a08';
  ctx.fill();
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s * 0.05, -s * 0.2, s * 0.07, 0.15 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
  if (frozen) {
    ctx.beginPath();
    ctx.arc(px, py - s * 0.05, s * 0.52, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(120, 210, 240, 0.9)';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, '*', px + s * 0.42, py - s * 0.55, `bold ${Math.round(s * 0.6)}px ${BODY_FONT}`, '#1d7f9e', 'center');
  } else if (guard.alert > 0) {
    pill(ctx, px - 9, py - s * 1.05, 18, 22, '#c1121f');
    text(ctx, '!', px, py - s * 1.05 + 12, `bold 15px ${BODY_FONT}`, '#ffffff', 'center');
  }
}

function drawTrails(ctx, world, geo, now) {
  if (world.hintLeft > 0 && world.hintPath.length > 0) {
    world.hintPath.forEach((cell, i) => {
      const { px, py } = cellCentre(geo, cell.x, cell.y);
      const pulse = 5 + Math.sin(now * 6 - i * 0.55) * 1.6;
      ctx.beginPath();
      ctx.arc(px, py, pulse, 0, Math.PI * 2);
      ctx.fillStyle = '#7b2cbf';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    });
  }
  if (world.clickPath.length > 0) {
    ctx.fillStyle = 'rgba(20, 83, 45, 0.45)';
    for (const cell of world.clickPath) {
      const { px, py } = cellCentre(geo, cell.x, cell.y);
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    const goal = world.clickPath[world.clickPath.length - 1];
    const { px, py } = cellCentre(geo, goal.x, goal.y);
    ctx.beginPath();
    ctx.arc(px, py, 8 + Math.sin(now * 6) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function drawButterflies(ctx, world, geo, now) {
  const spots = [[0.24, 0.3, '#f15bb5'], [0.68, 0.55, '#4361ee'], [0.45, 0.78, '#ff9f1c']];
  for (const [fx, fy, colour] of spots) {
    const px = geo.x + geo.width * fx + Math.sin(now * 0.7 + fx * 9) * 34;
    const py = geo.y + geo.height * fy + Math.cos(now * 1.1 + fy * 7) * 22;
    const flap = 0.35 + Math.abs(Math.sin(now * 11 + fx * 20)) * 0.65;
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = colour;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 6 * flap, -2, 7 * flap, 4.5, side * -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(side * 5 * flap, 4, 5.5 * flap, 3.6, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 2, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#333333';
    ctx.fill();
    ctx.restore();
  }
}

function statBox(ctx, x, y, w, label, value, accent) {
  roundRect(ctx, x, y, w, 58, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e7dcc0';
  ctx.stroke();
  text(ctx, label, x + 12, y + 15, `bold 11px ${BODY_FONT}`, '#8a7a52');
  text(ctx, value, x + 12, y + 39, `bold 24px ${BODY_FONT}`, accent);
}

function drawMinimap(ctx, world, x, y, w, h) {
  const { palette } = world.garden;
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 12);
  ctx.fillStyle = '#eef6df';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#cfe0ae';
  ctx.stroke();
  const cell = Math.min(w / world.maze.cols, h / world.maze.rows);
  const ox = x + (w - cell * world.maze.cols) / 2;
  const oy = y + (h - cell * world.maze.rows) / 2;
  for (const mazeCell of world.maze.cells) {
    const seen = world.explored.has(cellIndex(world.maze.cols, mazeCell.x, mazeCell.y));
    const px = ox + mazeCell.x * cell;
    const py = oy + mazeCell.y * cell;
    ctx.fillStyle = seen ? '#f8ecd0' : '#dcebc4';
    ctx.fillRect(px, py, cell + 0.4, cell + 0.4);
    if (!seen) {
      ctx.fillStyle = 'rgba(90, 130, 70, 0.35)';
      ctx.fillRect(px + cell / 2 - 1, py + cell / 2 - 1, 2, 2);
      continue;
    }
    ctx.strokeStyle = palette.hedge;
    ctx.lineWidth = Math.max(1.6, cell * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mazeCell.walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
    if (mazeCell.walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
    if (mazeCell.walls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    if (mazeCell.walls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
    ctx.stroke();
  }
  const dot = (cx, cy, colour, radius) => {
    ctx.beginPath();
    ctx.arc(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell, radius, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  };
  // The exit is always marked with a star: worth finding, even unmapped.
  const ex = ox + (world.exit.x + 0.5) * cell;
  const ey = oy + (world.exit.y + 0.5) * cell;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const radius = i % 2 === 0 ? cell * 0.62 : cell * 0.28;
    const sx = ex + Math.cos(angle) * radius;
    const sy = ey + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fillStyle = '#d6336c';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  if (!world.keyTaken
    && world.explored.has(cellIndex(world.maze.cols, world.key.x, world.key.y))) {
    dot(world.key.x, world.key.y, '#e0a81c', cell * 0.34);
  }
  for (const guard of world.guards) dot(guard.cellX, guard.cellY, '#457b9d', cell * 0.3);
  dot(world.player.cellX, world.player.cellY, '#f47c20', cell * 0.42);
}

function drawButton(ctx, ui, id, x, y, w, h, label, fill, colour = '#ffffff') {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(20, 60, 30, 0.35)';
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, `bold 14px ${BODY_FONT}`, colour, 'center');
  ui.regions.push({ id, x, y, w, h });
}

function drawPanel(ctx, world, ui, now) {
  const { palette } = world.garden;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 20);
  ctx.fillStyle = 'rgba(255, 251, 235, 0.97)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = palette.trim;
  ctx.stroke();
  const innerX = PANEL.x + 18;
  const innerW = PANEL.width - 36;
  text(ctx, world.garden.name.toUpperCase(), innerX, PANEL.y + 30,
    `bold 23px ${TITLE_FONT}`, '#14532d');
  text(ctx, `par ${formatTime(world.garden.par)}`, PANEL.x + PANEL.width - 18, PANEL.y + 30,
    `bold 14px ${BODY_FONT}`, palette.accent, 'right');
  // Garden progress dots.
  for (let i = 0; i < GARDENS.length; i += 1) {
    ctx.beginPath();
    ctx.arc(innerX + 10 + i * 26, PANEL.y + 56, 8, 0, Math.PI * 2);
    ctx.fillStyle = i === world.gardenIndex ? palette.accent
      : i < world.gardenIndex ? palette.hedgeLight : '#e3d9bd';
    ctx.fill();
    text(ctx, String(i + 1), innerX + 10 + i * 26, PANEL.y + 57,
      `bold 10px ${BODY_FONT}`, '#ffffff', 'center');
  }
  const half = (innerW - 10) / 2;
  statBox(ctx, innerX, PANEL.y + 74, half, 'TIME', formatTime(world.time), '#14532d');
  statBox(ctx, innerX + half + 10, PANEL.y + 74, half, 'STEPS', String(world.steps), '#14532d');
  statBox(ctx, innerX, PANEL.y + 140, half, 'SCORE', String(world.score), palette.accent);
  statBox(ctx, innerX + half + 10, PANEL.y + 140, half, 'SUN COINS',
    `${world.coinsTaken} / ${world.coins.length}`, '#b97d08');
  // Key and hearts row.
  const rowY = PANEL.y + 206;
  roundRect(ctx, innerX, rowY, innerW, 46, 12);
  ctx.fillStyle = world.hasKey ? '#fff3bf' : '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = world.hasKey ? '#e0a81c' : '#e7dcc0';
  ctx.stroke();
  drawKey(ctx, innerX + 30, rowY + 23, 30, now);
  text(ctx, world.hasKey ? 'Golden key — to the EXIT!' : 'Golden key — still hidden',
    innerX + 58, rowY + 24, `bold 15px ${BODY_FONT}`, world.hasKey ? '#8a5a12' : '#8a7a52');
  for (let i = 0; i < 3; i += 1) {
    const hx = PANEL.x + PANEL.width - 34 - i * 30;
    const hy = rowY + 23;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 9);
    ctx.bezierCurveTo(hx - 13, hy - 2, hx - 7, hy - 13, hx, hy - 5);
    ctx.bezierCurveTo(hx + 7, hy - 13, hx + 13, hy - 2, hx, hy + 9);
    ctx.fillStyle = i < world.hearts ? '#e63946' : '#e3d9bd';
    ctx.fill();
  }
  if (world.freezeLeft > 0) {
    pill(ctx, innerX, rowY + 52, innerW, 24, '#caf0f8');
    text(ctx, `Gardeners frozen — ${world.freezeLeft.toFixed(1)}s to run!`,
      PANEL.x + PANEL.width / 2, rowY + 65, `bold 13px ${BODY_FONT}`, '#14647f', 'center');
  }
  text(ctx, 'GARDEN MAP', innerX, PANEL.y + 294, `bold 13px ${BODY_FONT}`, '#8a7a52');
  text(ctx, `${exploredPercent(world)}% explored`, PANEL.x + PANEL.width - 18, PANEL.y + 294,
    `bold 13px ${BODY_FONT}`, palette.accent, 'right');
  drawMinimap(ctx, world, innerX + 6, PANEL.y + 308, innerW - 12, 158);
  const legendY = PANEL.y + 486;
  const legend = [
    ['#f47c20', 'you, the fox'], ['#457b9d', 'gardener'],
    ['#d6336c', 'fountain EXIT'], ['#e0a81c', 'golden key'],
  ];
  legend.forEach(([colour, label], i) => {
    const lx = innerX + (i % 2) * (innerW / 2);
    const ly = legendY + Math.floor(i / 2) * 22;
    ctx.beginPath();
    ctx.arc(lx + 7, ly, 6, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    text(ctx, label, lx + 20, ly + 1, `13px ${BODY_FONT}`, '#4a3f28');
  });
  const buttonY = PANEL.y + 540;
  const buttonW = (innerW - 18) / 4;
  drawButton(ctx, ui, 'hint', innerX, buttonY, buttonW, 38, 'Hint', '#7b2cbf');
  drawButton(ctx, ui, 'pause', innerX + (buttonW + 6), buttonY, buttonW, 38,
    ui.screen === 'pause' ? 'Resume' : 'Pause', '#457b9d');
  drawButton(ctx, ui, 'restart', innerX + (buttonW + 6) * 2, buttonY, buttonW, 38, 'Restart', '#bc6c25');
  drawButton(ctx, ui, 'sound', innerX + (buttonW + 6) * 3, buttonY, buttonW, 38,
    ui.muted ? 'Muted' : 'Sound', '#2a9d8f');
  text(ctx, 'WASD / arrows or click a path · H hint · P pause · R restart',
    PANEL.x + PANEL.width / 2, PANEL.y + 596, `12px ${BODY_FONT}`, '#8a7a52', 'center');
}

function drawBoardFrame(ctx, world, geo) {
  const { palette } = world.garden;
  roundRect(ctx, geo.x - 14, geo.y - 14, geo.width + 28, geo.height + 28, 22);
  ctx.fillStyle = palette.trim;
  ctx.fill();
  roundRect(ctx, geo.x - 7, geo.y - 7, geo.width + 14, geo.height + 14, 16);
  ctx.fillStyle = '#a9743f';
  ctx.fill();
}

function drawMessage(ctx, world, geo) {
  if (world.messageLeft <= 0 || !world.message) return;
  const w = Math.min(560, 30 + world.message.length * 8.4);
  const x = geo.x + (geo.width - w) / 2;
  const y = geo.y + geo.height - 52;
  pill(ctx, x, y, w, 38, 'rgba(20, 60, 35, 0.92)');
  text(ctx, world.message, geo.x + geo.width / 2, y + 20,
    `bold 16px ${BODY_FONT}`, '#fffbeb', 'center');
}

function overlayCard(ctx, geo, w, h) {
  ctx.fillStyle = 'rgba(23, 54, 36, 0.45)';
  ctx.fillRect(geo.x - 14, geo.y - 14, geo.width + 28, geo.height + 28);
  const x = geo.x + (geo.width - w) / 2;
  const y = geo.y + (geo.height - h) / 2;
  roundRect(ctx, x, y, w, h, 24);
  ctx.fillStyle = 'rgba(255, 251, 235, 0.98)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8a5a33';
  ctx.stroke();
  return { x, y };
}

function drawStars(ctx, cx, cy, earned, size) {
  for (let i = 0; i < 3; i += 1) {
    const sx = cx + (i - 1) * size * 1.7;
    ctx.beginPath();
    for (let p = 0; p < 10; p += 1) {
      const angle = -Math.PI / 2 + (p / 10) * Math.PI * 2;
      const radius = p % 2 === 0 ? size : size * 0.45;
      const vx = sx + Math.cos(angle) * radius;
      const vy = cy + Math.sin(angle) * radius;
      if (p === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fillStyle = i < earned ? '#ffb703' : '#e3d9bd';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = i < earned ? '#d99a16' : '#cbbd93';
    ctx.stroke();
  }
}

function drawTitle(ctx, world, geo, ui) {
  const { x, y } = overlayCard(ctx, geo, 660, 520);
  text(ctx, 'Hedge & Honey', x + 330, y + 52, `bold 46px ${TITLE_FONT}`, '#14532d', 'center');
  text(ctx, 'Six sunny gardens. One golden key in each. Gardeners who do not',
    x + 330, y + 92, `16px ${BODY_FONT}`, '#4a3f28', 'center');
  text(ctx, 'appreciate foxes among the roses. Grab sun coins, freeze the chase',
    x + 330, y + 114, `16px ${BODY_FONT}`, '#4a3f28', 'center');
  text(ctx, 'with sunflowers, and slip out the fountain gate against the clock.',
    x + 330, y + 136, `16px ${BODY_FONT}`, '#4a3f28', 'center');
  GARDENS.forEach((garden, i) => {
    const cardX = x + 36 + (i % 3) * 202;
    const cardY = y + 162 + Math.floor(i / 3) * 108;
    const chosen = i === world.gardenIndex;
    roundRect(ctx, cardX, cardY, 188, 94, 14);
    ctx.fillStyle = chosen ? '#fff3bf' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = chosen ? 3.5 : 2;
    ctx.strokeStyle = chosen ? garden.palette.accent : '#e7dcc0';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cardX + 28, cardY + 30, 15, 0, Math.PI * 2);
    ctx.fillStyle = garden.palette.hedge;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cardX + 22, cardY + 24, 4, 0, Math.PI * 2);
    ctx.arc(cardX + 34, cardY + 34, 4, 0, Math.PI * 2);
    ctx.fillStyle = garden.palette.flower;
    ctx.fill();
    text(ctx, garden.name, cardX + 52, cardY + 26, `bold 15px ${BODY_FONT}`, '#14532d');
    text(ctx, `${garden.cols}x${garden.rows} maze · ${garden.guards} gardener${garden.guards > 1 ? 's' : ''}`,
      cardX + 16, cardY + 56, `12.5px ${BODY_FONT}`, '#6b5d3f');
    const best = ui.bestTimes[i];
    text(ctx, best ? `best ${formatTime(best)}` : `par ${formatTime(garden.par)}`,
      cardX + 16, cardY + 76, `bold 12.5px ${BODY_FONT}`, garden.palette.accent);
    ui.regions.push({ id: `garden-${i}`, x: cardX, y: cardY, w: 188, h: 94 });
  });
  drawButton(ctx, ui, 'play', x + 180, y + 396, 300, 52,
    `Play the ${world.garden.name}`, '#2e7d46');
  text(ctx, 'Move: WASD / arrow keys, or click / tap a path to trot there',
    x + 330, y + 474, `13.5px ${BODY_FONT}`, '#6b5d3f', 'center');
  text(ctx, 'H hint (150 pts) · P pause · R restart · M sound',
    x + 330, y + 496, `13.5px ${BODY_FONT}`, '#6b5d3f', 'center');
}

function drawWin(ctx, world, geo, ui) {
  const { x, y } = overlayCard(ctx, geo, 560, 470);
  text(ctx, 'Out the fountain gate!', x + 280, y + 54, `bold 38px ${TITLE_FONT}`, '#14532d', 'center');
  drawStars(ctx, x + 280, y + 112, world.stars, 30);
  const rows = [
    ['Time', formatTime(world.time), `par ${formatTime(world.garden.par)}`],
    ['Steps', String(world.steps), `${exploredPercent(world)}% of the garden mapped`],
    ['Sun coins', `${world.coinsTaken} / ${world.coins.length}`, `hearts left ${world.hearts}`],
    ['Score', String(world.score), ui.bestTimes[world.gardenIndex]
      ? `best time ${formatTime(ui.bestTimes[world.gardenIndex])}` : 'first escape!'],
  ];
  rows.forEach(([label, value, note], i) => {
    const ry = y + 162 + i * 46;
    roundRect(ctx, x + 60, ry - 19, 440, 38, 10);
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#fdf6df';
    ctx.fill();
    text(ctx, label, x + 80, ry, `bold 15px ${BODY_FONT}`, '#8a7a52');
    text(ctx, value, x + 250, ry, `bold 20px ${BODY_FONT}`, '#14532d', 'center');
    text(ctx, note, x + 480, ry, `13px ${BODY_FONT}`, '#6b5d3f', 'right');
  });
  const hasNext = world.gardenIndex < GARDENS.length - 1;
  if (hasNext) {
    drawButton(ctx, ui, 'next', x + 60, y + 362, 200, 50, 'Next garden', '#2e7d46');
    drawButton(ctx, ui, 'replay', x + 276, y + 362, 104, 50, 'Replay', '#bc6c25');
    drawButton(ctx, ui, 'gardens', x + 396, y + 362, 104, 50, 'Gardens', '#457b9d');
  } else {
    text(ctx, 'Every garden escaped — the honey is yours, little fox.',
      x + 280, y + 352, `bold 15px ${BODY_FONT}`, '#b8860b', 'center');
    drawButton(ctx, ui, 'replay', x + 110, y + 378, 160, 50, 'Replay', '#bc6c25');
    drawButton(ctx, ui, 'gardens', x + 290, y + 378, 160, 50, 'Gardens', '#457b9d');
  }
}

function drawOver(ctx, world, geo, ui) {
  const { x, y } = overlayCard(ctx, geo, 520, 360);
  text(ctx, 'Caught among the roses', x + 260, y + 58, `bold 34px ${TITLE_FONT}`, '#8a2b2b', 'center');
  text(ctx, 'The gardeners escorted you out three times. The key, the coins',
    x + 260, y + 104, `15.5px ${BODY_FONT}`, '#4a3f28', 'center');
  text(ctx, 'and the fountain gate are still waiting in the hedge.',
    x + 260, y + 128, `15.5px ${BODY_FONT}`, '#4a3f28', 'center');
  text(ctx, `Survived ${formatTime(world.time)} · ${world.steps} steps · score ${world.score}`,
    x + 260, y + 172, `bold 16px ${BODY_FONT}`, '#14532d', 'center');
  drawButton(ctx, ui, 'replay', x + 80, y + 216, 170, 52, 'Try again', '#2e7d46');
  drawButton(ctx, ui, 'gardens', x + 270, y + 216, 170, 52, 'Gardens', '#457b9d');
  text(ctx, 'Tip: a sunflower freezes every gardener for six seconds.',
    x + 260, y + 310, `13.5px ${BODY_FONT}`, '#6b5d3f', 'center');
}

function drawPause(ctx, world, geo, ui) {
  const { x, y } = overlayCard(ctx, geo, 440, 320);
  text(ctx, 'Paused for tea', x + 220, y + 58, `bold 34px ${TITLE_FONT}`, '#14532d', 'center');
  text(ctx, `${world.garden.name} · ${formatTime(world.time)} · ${world.steps} steps`,
    x + 220, y + 100, `15px ${BODY_FONT}`, '#4a3f28', 'center');
  drawButton(ctx, ui, 'pause', x + 70, y + 140, 140, 50, 'Resume', '#2e7d46');
  drawButton(ctx, ui, 'restart', x + 230, y + 140, 140, 50, 'Restart', '#bc6c25');
  drawButton(ctx, ui, 'gardens', x + 140, y + 208, 160, 50, 'All gardens', '#457b9d');
}

export function drawScene(ctx, world, ui, now) {
  ui.regions = [];
  drawSky(ctx, now);
  drawBanner(ctx, world);
  const geo = boardGeometry(world);
  drawBoardFrame(ctx, world, geo);
  drawFloor(ctx, world, geo);
  drawHedges(ctx, world, geo);
  drawTrails(ctx, world, geo, now);
  drawPickups(ctx, world, geo, now);
  drawExitGate(ctx, world, geo, now);
  world.guards.forEach((guard, i) => drawGardener(ctx, world, guard, geo, now, i));
  drawFox(ctx, world, geo, now);
  drawButterflies(ctx, world, geo, now);
  drawMessage(ctx, world, geo);
  drawPanel(ctx, world, ui, now);
  if (ui.screen === 'title') drawTitle(ctx, world, geo, ui);
  else if (ui.screen === 'win') drawWin(ctx, world, geo, ui);
  else if (ui.screen === 'over') drawOver(ctx, world, geo, ui);
  else if (ui.screen === 'pause') drawPause(ctx, world, geo, ui);
  return geo;
}
