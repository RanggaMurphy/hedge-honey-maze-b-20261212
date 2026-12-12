// Hedge & Honey entry point: screens, the game loop, best times and the
// wiring between input, world rules, painting and sound.

import { GARDENS, VIEW } from './config.js';
import { GardenAudio } from './audio.js';
import { GardenInput, hitRegion } from './input.js';
import { boardGeometry, drawScene } from './render.js';
import { stageShot } from './shots.js';
import { EVENT, buyHint, createWorld, orderClickMove, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const audio = new GardenAudio();

function loadBestTimes() {
  try {
    const saved = JSON.parse(window.localStorage.getItem('hedge-honey-best') ?? '[]');
    return GARDENS.map((_, i) => (typeof saved[i] === 'number' ? saved[i] : null));
  } catch {
    return GARDENS.map(() => null);
  }
}

const ui = {
  screen: 'title',
  muted: false,
  regions: [],
  bestTimes: loadBestTimes(),
};
let world = createWorld(0);

// Screenshot staging: ?shot=cover|gate|lavender|win freezes a real mid-run
// frame so captures are deterministic renders of this same code.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let frozenNow = null;
if (shotName) {
  const staged = stageShot(shotName);
  world = staged.world;
  ui.screen = staged.screen;
  if (staged.screen === 'win') ui.bestTimes[0] = world.time;
  frozenNow = 12.34;
}

function saveBestTime() {
  const index = world.gardenIndex;
  if (!ui.bestTimes[index] || world.time < ui.bestTimes[index]) {
    ui.bestTimes[index] = Math.round(world.time * 10) / 10;
    try {
      window.localStorage.setItem('hedge-honey-best', JSON.stringify(ui.bestTimes));
    } catch {
      // Private browsing may refuse storage; the run still counts on screen.
    }
  }
}

function startGarden(index) {
  world = createWorld(index);
  ui.screen = 'play';
  statusLine.textContent = `${world.garden.name}: find the golden key, then reach the fountain gate.`;
}

function handleAction(action) {
  audio.wake();
  if (action === 'sound') {
    ui.muted = !ui.muted;
    audio.muted = ui.muted;
    return;
  }
  if (action === 'confirm') {
    if (ui.screen === 'title') startGarden(world.gardenIndex);
    else if (ui.screen === 'win' && world.gardenIndex < GARDENS.length - 1) {
      startGarden(world.gardenIndex + 1);
    } else if (ui.screen === 'over') startGarden(world.gardenIndex);
    return;
  }
  if (action === 'play') startGarden(world.gardenIndex);
  else if (action === 'next') startGarden(Math.min(GARDENS.length - 1, world.gardenIndex + 1));
  else if (action === 'replay' || action === 'restart') startGarden(world.gardenIndex);
  else if (action === 'gardens') {
    world = createWorld(world.gardenIndex);
    ui.screen = 'title';
  } else if (action === 'pause') {
    if (ui.screen === 'play') ui.screen = 'pause';
    else if (ui.screen === 'pause') ui.screen = 'play';
  } else if (action === 'hint' && ui.screen === 'play') {
    if (buyHint(world)) audio.sunflower();
  } else if (action.startsWith('garden-')) {
    const index = Number(action.slice('garden-'.length));
    world = createWorld(index);
    ui.screen = 'title';
    audio.click();
    return;
  } else {
    return;
  }
  audio.click();
}

const input = new GardenInput(canvas, {
  onSteer() {
    audio.wake();
    if (ui.screen === 'title') startGarden(world.gardenIndex);
  },
  onAction: handleAction,
  onPointer(x, y) {
    audio.wake();
    const region = hitRegion(ui.regions, x, y);
    if (region) {
      handleAction(region);
      return;
    }
    if (ui.screen !== 'play') return;
    const geo = boardGeometry(world);
    const cellX = Math.floor((x - geo.x) / geo.cell);
    const cellY = Math.floor((y - geo.y) / geo.cell);
    if (cellX >= 0 && cellY >= 0 && cellX < world.maze.cols && cellY < world.maze.rows) {
      if (orderClickMove(world, cellX, cellY)) audio.click();
    }
  },
});

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}
window.addEventListener('resize', resize);
resize();

function paint(now) {
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const offsetX = (canvas.width - VIEW.width * scale) / 2;
  const offsetY = (canvas.height - VIEW.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#79c7e3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawScene(ctx, world, ui, now);
}

function reactTo(events) {
  for (const event of events) {
    if (event === EVENT.coin) audio.coin();
    else if (event === EVENT.key) audio.key();
    else if (event === EVENT.sunflower) audio.sunflower();
    else if (event === EVENT.locked) audio.locked();
    else if (event === EVENT.caught) audio.caught();
    else if (event === EVENT.step) audio.step();
    else if (event === EVENT.win) {
      audio.win();
      saveBestTime();
      ui.screen = 'win';
      statusLine.textContent = `Escaped the ${world.garden.name} in ${world.time.toFixed(1)} seconds.`;
    } else if (event === EVENT.over) {
      audio.over();
      ui.screen = 'over';
      statusLine.textContent = 'Caught three times. The gardeners win this run.';
    }
  }
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (frozenNow !== null) {
    paint(frozenNow);
    return;
  }
  if (ui.screen === 'play') {
    reactTo(stepWorld(world, dt, input.wish()));
    audio.ambience(dt);
  }
  paint(stamp / 1000);
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);

// A small handle for smoke tests and curious gardeners in the console.
window.hedgeHoney = {
  get world() { return world; },
  get screen() { return ui.screen; },
  startGarden,
};
