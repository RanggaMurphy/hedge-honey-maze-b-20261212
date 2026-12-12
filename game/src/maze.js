// Maze growing and route finding. A garden is a grid of cells; each cell
// knows its four hedge walls. Generation is a recursive-backtracker walk
// with a few extra loops knocked through, so wrong turns cost time but the
// garden never feels like a single forced corridor.

import { makeRng, rngInt, shuffle } from './random.js';

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { name: 'east', dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { name: 'south', dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { name: 'west', dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function cellIndex(cols, x, y) {
  return y * cols + x;
}

export function growMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  const stack = [cells[0]];
  cells[0].seen = true;
  while (stack.length > 0) {
    const here = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const nx = here.x + dir.dx;
      const ny = here.y + dir.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows
        && !cells[cellIndex(cols, nx, ny)].seen;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[rngInt(rng, options.length)];
    const next = cells[cellIndex(cols, here.x + dir.dx, here.y + dir.dy)];
    here.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.seen = true;
    stack.push(next);
  }
  // Knock through a handful of hedges to make loops: escape routes for a
  // chased fox, and shortcuts a clever player can learn.
  const loops = Math.floor(cols * rows / 28);
  for (let i = 0; i < loops; i += 1) {
    const cell = cells[rngInt(rng, cells.length)];
    const dir = DIRS[rngInt(rng, DIRS.length)];
    const nx = cell.x + dir.dx;
    const ny = cell.y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    cell.walls[dir.wall] = false;
    cells[cellIndex(cols, nx, ny)].walls[dir.opposite] = false;
  }
  return { cols, rows, cells, rng };
}

export function openNeighbours(maze, x, y) {
  const cell = maze.cells[cellIndex(maze.cols, x, y)];
  const out = [];
  for (const dir of DIRS) {
    if (!cell.walls[dir.wall]) out.push({ x: x + dir.dx, y: y + dir.dy, dir });
  }
  return out;
}

// Breadth-first distances from one cell to every reachable cell.
export function distanceField(maze, fromX, fromY) {
  const dist = new Array(maze.cols * maze.rows).fill(-1);
  const queue = [{ x: fromX, y: fromY }];
  dist[cellIndex(maze.cols, fromX, fromY)] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const here = queue[head];
    const d = dist[cellIndex(maze.cols, here.x, here.y)];
    for (const next of openNeighbours(maze, here.x, here.y)) {
      const idx = cellIndex(maze.cols, next.x, next.y);
      if (dist[idx] === -1) {
        dist[idx] = d + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

// Shortest open route between two cells, as a list of cells after the start.
// Used by click-to-move, the hint trail and every gardener's chase.
export function findPath(maze, fromX, fromY, toX, toY) {
  if (fromX === toX && fromY === toY) return [];
  const parent = new Map();
  const queue = [{ x: fromX, y: fromY }];
  parent.set(cellIndex(maze.cols, fromX, fromY), null);
  for (let head = 0; head < queue.length; head += 1) {
    const here = queue[head];
    if (here.x === toX && here.y === toY) break;
    for (const next of openNeighbours(maze, here.x, here.y)) {
      const idx = cellIndex(maze.cols, next.x, next.y);
      if (!parent.has(idx)) {
        parent.set(idx, here);
        queue.push(next);
      }
    }
  }
  const goalIdx = cellIndex(maze.cols, toX, toY);
  if (!parent.has(goalIdx)) return null;
  const path = [];
  let cursor = { x: toX, y: toY };
  while (cursor && !(cursor.x === fromX && cursor.y === fromY)) {
    path.push(cursor);
    cursor = parent.get(cellIndex(maze.cols, cursor.x, cursor.y));
  }
  path.reverse();
  return path;
}

// Pick spread-out cells for coins and sunflowers: shuffled candidates kept a
// minimum route-distance apart so pickups reward exploring the whole garden.
export function scatterCells(maze, rng, count, banned, minGap) {
  const candidates = maze.cells
    .filter((cell) => !banned.has(cellIndex(maze.cols, cell.x, cell.y)))
    .map((cell) => ({ x: cell.x, y: cell.y }));
  shuffle(rng, candidates);
  const picked = [];
  for (const cell of candidates) {
    if (picked.length >= count) break;
    const far = picked.every(
      (other) => Math.abs(other.x - cell.x) + Math.abs(other.y - cell.y) >= minGap,
    );
    if (far) picked.push(cell);
  }
  return picked;
}
