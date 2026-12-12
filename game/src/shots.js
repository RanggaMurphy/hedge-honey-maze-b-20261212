// Deterministic screenshot staging behind ?shot=cover|gate|lavender|win.
// Each scene plays the real rules forward along real shortest paths — the
// fox trots, coins are gathered, the map inks in, gardeners close in — so
// every frame is the game itself mid-run, identical for a given seed.

import { findPath } from './maze.js';
import { createWorld, revealAround } from './world.js';

// Trot the fox along a route cell by cell, applying pickups and map reveal
// exactly as live play does, and charging a believable clock for the trip.
function trotRoute(world, route, secondsPerCell) {
  for (const cell of route) {
    world.player.x = cell.x;
    world.player.y = cell.y;
    world.player.cellX = cell.x;
    world.player.cellY = cell.y;
    world.player.targetX = cell.x;
    world.player.targetY = cell.y;
    world.steps += 1;
    world.time += secondsPerCell;
    revealAround(world, cell.x, cell.y);
    for (const coin of world.coins) {
      if (!coin.taken && coin.x === cell.x && coin.y === cell.y) {
        coin.taken = true;
        world.coinsTaken += 1;
        world.score += 100;
      }
    }
    if (!world.keyTaken && world.key.x === cell.x && world.key.y === cell.y) {
      world.keyTaken = true;
      world.hasKey = true;
      world.score += 300;
    }
  }
  world.lastCellX = world.player.cellX;
  world.lastCellY = world.player.cellY;
}

// Send each gardener down its chase route, stopping a few cells short so
// the threat is visible in frame without ending the run.
function advanceGuards(world, keepDistance) {
  for (const guard of world.guards) {
    const route = findPath(
      world.maze, guard.cellX, guard.cellY, world.player.cellX, world.player.cellY,
    ) ?? [];
    const advance = Math.max(0, route.length - keepDistance);
    const spot = advance > 0 ? route[advance - 1] : { x: guard.cellX, y: guard.cellY };
    guard.x = spot.x;
    guard.y = spot.y;
    guard.cellX = spot.x;
    guard.cellY = spot.y;
    guard.targetX = spot.x;
    guard.targetY = spot.y;
    guard.alert = 0.8;
    guard.facing = world.player.cellX >= spot.x ? 1 : -1;
  }
}

function routeTo(world, goal) {
  return findPath(world.maze, world.player.cellX, world.player.cellY, goal.x, goal.y) ?? [];
}

export function stageShot(name) {
  if (name === 'gate') {
    const world = createWorld(1);
    trotRoute(world, routeTo(world, world.key), 0.4);
    const toExit = routeTo(world, world.exit);
    trotRoute(world, toExit.slice(0, Math.max(0, toExit.length - 5)), 0.4);
    world.freezeLeft = 4.2;
    advanceGuards(world, 5);
    world.message = 'Key in paw, gardeners frozen — the gate is open!';
    world.messageLeft = 3;
    return { world, screen: 'play' };
  }
  if (name === 'lavender') {
    const world = createWorld(2);
    const toKey = routeTo(world, world.key);
    trotRoute(world, toKey.slice(0, Math.floor(toKey.length * 0.48)), 0.55);
    world.hintPath = routeTo(world, world.key);
    world.hintLeft = 4;
    advanceGuards(world, 6);
    world.message = 'Hint trail: the dotted path leads to the key.';
    world.messageLeft = 3;
    return { world, screen: 'play' };
  }
  if (name === 'win') {
    const world = createWorld(0);
    trotRoute(world, routeTo(world, world.key), 0.42);
    trotRoute(world, routeTo(world, world.exit), 0.42);
    world.finished = true;
    world.won = true;
    world.stars = 3;
    world.score += 500 + 400;
    advanceGuards(world, 8);
    return { world, screen: 'win' };
  }
  // Cover: the Rose Garden mid-run, map half inked, gardener closing in.
  const world = createWorld(0);
  const toKey = routeTo(world, world.key);
  trotRoute(world, toKey.slice(0, Math.floor(toKey.length * 0.62)), 0.54);
  advanceGuards(world, 5);
  world.message = 'The gardener is coming — grab the golden key!';
  world.messageLeft = 3;
  return { world, screen: 'play' };
}
