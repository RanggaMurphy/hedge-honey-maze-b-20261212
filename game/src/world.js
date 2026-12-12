// The living garden: fox, gardeners, key, coins and the fountain gate.
// Movement is smooth between cell centres; decisions (walls, pickups,
// catches) happen per cell so keyboard, click-to-move and the screenshot
// autopilot all play by exactly the same rules.

import { CATCH_PENALTY_SECONDS, FREEZE_SECONDS, GARDENS, HINT_COST, PLAYER_SPEED, SCORE, START_HEARTS } from './config.js';
import { cellIndex, distanceField, findPath, growMaze, openNeighbours, scatterCells } from './maze.js';

export const EVENT = {
  coin: 'coin', key: 'key', sunflower: 'sunflower', caught: 'caught',
  locked: 'locked', win: 'win', over: 'over', step: 'step',
};

function makeRunner(x, y, speed) {
  return { x, y, cellX: x, cellY: y, targetX: x, targetY: y, speed, facing: 1, moving: false };
}

export function createWorld(gardenIndex, seedOverride) {
  const garden = GARDENS[gardenIndex];
  const seed = seedOverride ?? garden.seed;
  const maze = growMaze(garden.cols, garden.rows, seed);
  const start = { x: 0, y: garden.rows - 1 };
  const exit = { x: garden.cols - 1, y: 0 };
  const fromStart = distanceField(maze, start.x, start.y);

  // The golden key hides in a far dead end, well off the direct route out.
  let key = { x: garden.cols - 1, y: garden.rows - 1 };
  let bestKeyScore = -1;
  for (const cell of maze.cells) {
    const exits = openNeighbours(maze, cell.x, cell.y).length;
    const dist = fromStart[cellIndex(maze.cols, cell.x, cell.y)];
    const nearExit = Math.abs(cell.x - exit.x) + Math.abs(cell.y - exit.y);
    const score = dist + (exits === 1 ? 14 : 0) - Math.max(0, 8 - nearExit) * 2;
    if (dist > 10 && nearExit > 3 && score > bestKeyScore) {
      bestKeyScore = score;
      key = { x: cell.x, y: cell.y };
    }
  }

  const banned = new Set([
    cellIndex(maze.cols, start.x, start.y),
    cellIndex(maze.cols, exit.x, exit.y),
    cellIndex(maze.cols, key.x, key.y),
  ]);
  const coins = scatterCells(maze, maze.rng, garden.coins, banned, 3)
    .map((cell) => ({ ...cell, taken: false }));
  for (const coin of coins) banned.add(cellIndex(maze.cols, coin.x, coin.y));
  const sunflowers = scatterCells(maze, maze.rng, garden.sunflowers, banned, 6)
    .map((cell) => ({ ...cell, taken: false }));

  // Gardeners start spread across the far half of the garden.
  const guardStarts = [];
  const farCells = maze.cells
    .filter((cell) => fromStart[cellIndex(maze.cols, cell.x, cell.y)] > garden.cols * 0.8)
    .sort((a, b) => fromStart[cellIndex(maze.cols, b.x, b.y)]
      - fromStart[cellIndex(maze.cols, a.x, a.y)]);
  for (const cell of farCells) {
    if (guardStarts.length >= garden.guards) break;
    const spread = guardStarts.every(
      (other) => Math.abs(other.x - cell.x) + Math.abs(other.y - cell.y) >= 7,
    );
    if (spread) guardStarts.push({ x: cell.x, y: cell.y });
  }
  while (guardStarts.length < garden.guards) {
    guardStarts.push({ x: garden.cols - 1, y: garden.rows - 1 });
  }

  const world = {
    garden, gardenIndex, seed, maze, start, exit, key,
    player: makeRunner(start.x, start.y, PLAYER_SPEED),
    guards: guardStarts.map((spot, i) => ({
      ...makeRunner(spot.x, spot.y, garden.guardSpeed * (1 + i * 0.07)),
      home: spot, path: [], repath: i * 0.17, alert: 0,
    })),
    coins, sunflowers,
    explored: new Set(),
    hasKey: false, keyTaken: false,
    hearts: START_HEARTS, steps: 0, score: 0, coinsTaken: 0,
    time: 0, freezeLeft: 0, invulnerableLeft: 0, hintLeft: 0, hintPath: [],
    clickPath: [], message: '', messageLeft: 0,
    finished: false, won: false, stars: 0,
  };
  revealAround(world, start.x, start.y);
  return world;
}

// The garden map fills in as the fox explores: cells within two steps of
// anywhere the fox has stood are inked onto the minimap.
export function revealAround(world, cx, cy) {
  for (let y = cy - 2; y <= cy + 2; y += 1) {
    for (let x = cx - 2; x <= cx + 2; x += 1) {
      if (x < 0 || y < 0 || x >= world.maze.cols || y >= world.maze.rows) continue;
      if (Math.abs(x - cx) + Math.abs(y - cy) <= 3) {
        world.explored.add(cellIndex(world.maze.cols, x, y));
      }
    }
  }
}

export function exploredPercent(world) {
  return Math.round((world.explored.size / (world.maze.cols * world.maze.rows)) * 100);
}

function say(world, text) {
  world.message = text;
  world.messageLeft = 2.6;
}

function arriveAtCell(world, events) {
  const { player } = world;
  world.steps += 1;
  revealAround(world, player.cellX, player.cellY);
  events.push(EVENT.step);
  for (const coin of world.coins) {
    if (!coin.taken && coin.x === player.cellX && coin.y === player.cellY) {
      coin.taken = true;
      world.coinsTaken += 1;
      world.score += SCORE.coin;
      events.push(EVENT.coin);
      say(world, 'Sun coin! +100');
    }
  }
  for (const flower of world.sunflowers) {
    if (!flower.taken && flower.x === player.cellX && flower.y === player.cellY) {
      flower.taken = true;
      world.freezeLeft = FREEZE_SECONDS;
      world.score += SCORE.sunflower;
      events.push(EVENT.sunflower);
      say(world, 'Sunflower pollen — gardeners frozen!');
    }
  }
  if (!world.keyTaken && world.key.x === player.cellX && world.key.y === player.cellY) {
    world.keyTaken = true;
    world.hasKey = true;
    world.score += SCORE.key;
    events.push(EVENT.key);
    say(world, 'Golden key found — now the fountain gate!');
  }
  if (player.cellX === world.exit.x && player.cellY === world.exit.y) {
    if (world.hasKey) {
      world.finished = true;
      world.won = true;
      world.score += SCORE.exit;
      if (world.time <= world.garden.par) world.score += SCORE.parBonus;
      world.stars = world.time <= world.garden.par ? 3
        : world.time <= world.garden.par * 1.6 ? 2 : 1;
      events.push(EVENT.win);
    } else {
      events.push(EVENT.locked);
      say(world, 'Locked! The fountain gate needs the golden key.');
    }
  }
}

// Glide a runner toward its target cell; returns true on arrival.
function glide(runner, dt) {
  const dx = runner.targetX - runner.x;
  const dy = runner.targetY - runner.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.001) {
    runner.moving = false;
    return true;
  }
  const travel = Math.min(distance, runner.speed * dt);
  runner.x += (dx / distance) * travel;
  runner.y += (dy / distance) * travel;
  if (Math.abs(dx) > 0.01) runner.facing = dx > 0 ? 1 : -1;
  runner.moving = true;
  if (travel >= distance) {
    runner.x = runner.targetX;
    runner.y = runner.targetY;
    runner.cellX = runner.targetX;
    runner.cellY = runner.targetY;
    runner.moving = false;
    return true;
  }
  return false;
}

// One simulation step. `wish` is the held keyboard direction (or null);
// click-to-move paths are followed whenever no key is held.
export function stepWorld(world, dt, wish) {
  const events = [];
  if (world.finished) return events;
  world.time += dt;
  world.freezeLeft = Math.max(0, world.freezeLeft - dt);
  world.invulnerableLeft = Math.max(0, world.invulnerableLeft - dt);
  world.messageLeft = Math.max(0, world.messageLeft - dt);
  world.hintLeft = Math.max(0, world.hintLeft - dt);

  const { player } = world;
  if (glide(player, dt)) {
    if (player.cellX !== world.lastCellX || player.cellY !== world.lastCellY) {
      world.lastCellX = player.cellX;
      world.lastCellY = player.cellY;
      arriveAtCell(world, events);
      if (world.finished) return events;
    }
    let next = null;
    if (wish) {
      world.clickPath = [];
      const cell = world.maze.cells[cellIndex(world.maze.cols, player.cellX, player.cellY)];
      if (!cell.walls[wish.wall]) {
        next = { x: player.cellX + wish.dx, y: player.cellY + wish.dy };
      }
    } else if (world.clickPath.length > 0) {
      next = world.clickPath.shift();
    }
    if (next) {
      player.targetX = next.x;
      player.targetY = next.y;
      glide(player, dt);
    }
  }

  for (const guard of world.guards) {
    guard.alert = Math.max(0, guard.alert - dt);
    if (world.freezeLeft > 0) continue;
    if (glide(guard, dt)) {
      guard.repath -= dt;
      if (guard.path.length === 0 || guard.repath <= 0) {
        guard.repath = 0.45;
        const route = findPath(
          world.maze, guard.cellX, guard.cellY, player.cellX, player.cellY,
        );
        guard.path = route ?? [];
        if (guard.path.length > 0 && guard.path.length <= 6) guard.alert = 0.8;
      }
      const next = guard.path.shift();
      if (next) {
        guard.targetX = next.x;
        guard.targetY = next.y;
        glide(guard, dt);
      }
    }
    const gap = Math.hypot(guard.x - player.x, guard.y - player.y);
    if (gap < 0.45 && world.invulnerableLeft <= 0 && world.freezeLeft <= 0) {
      world.hearts -= 1;
      world.time += CATCH_PENALTY_SECONDS;
      events.push(EVENT.caught);
      if (world.hearts <= 0) {
        world.finished = true;
        world.won = false;
        events.push(EVENT.over);
        return events;
      }
      say(world, `Caught! Back to the gate, +${CATCH_PENALTY_SECONDS}s.`);
      player.x = world.start.x;
      player.y = world.start.y;
      player.cellX = world.start.x;
      player.cellY = world.start.y;
      player.targetX = world.start.x;
      player.targetY = world.start.y;
      world.clickPath = [];
      world.invulnerableLeft = 2;
      for (const other of world.guards) {
        other.x = other.home.x;
        other.y = other.home.y;
        other.cellX = other.home.x;
        other.cellY = other.home.y;
        other.targetX = other.home.x;
        other.targetY = other.home.y;
        other.path = [];
      }
      break;
    }
  }
  return events;
}

export function orderClickMove(world, cellX, cellY) {
  const route = findPath(
    world.maze, world.player.cellX, world.player.cellY, cellX, cellY,
  );
  if (route && route.length > 0) {
    world.clickPath = route;
    return true;
  }
  return false;
}

// A paid hint: dotted trail to the key, or to the gate once the key is held.
export function buyHint(world) {
  if (world.score < HINT_COST || world.hintLeft > 0) {
    if (world.hintLeft <= 0) say(world, `A hint costs ${HINT_COST} — gather sun coins first.`);
    return false;
  }
  const goal = world.hasKey ? world.exit : world.key;
  world.hintPath = findPath(
    world.maze, world.player.cellX, world.player.cellY, goal.x, goal.y,
  ) ?? [];
  world.score -= HINT_COST;
  world.hintLeft = 4;
  say(world, world.hasKey ? 'The dotted trail leads to the gate.' : 'The dotted trail leads to the key.');
  return true;
}
