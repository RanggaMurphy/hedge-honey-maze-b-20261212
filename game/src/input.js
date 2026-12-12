// Keyboard, mouse and touch for Hedge & Honey. Held keys steer the fox
// cell to cell; a click or tap on the board orders a trot along the
// shortest open path; buttons are hit-tested against the regions the
// renderer drew last frame.

import { DIRS } from './maze.js';

const KEY_TO_DIR = {
  ArrowUp: DIRS[0], KeyW: DIRS[0],
  ArrowRight: DIRS[1], KeyD: DIRS[1],
  ArrowDown: DIRS[2], KeyS: DIRS[2],
  ArrowLeft: DIRS[3], KeyA: DIRS[3],
};

export class GardenInput {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.held = [];
    window.addEventListener('keydown', (event) => {
      if (KEY_TO_DIR[event.code]) {
        event.preventDefault();
        if (!this.held.includes(event.code)) this.held.push(event.code);
        hooks.onSteer();
      } else if (event.code === 'KeyH') hooks.onAction('hint');
      else if (event.code === 'KeyP' || event.code === 'Escape') hooks.onAction('pause');
      else if (event.code === 'KeyR') hooks.onAction('restart');
      else if (event.code === 'KeyM') hooks.onAction('sound');
      else if (event.code === 'Enter' || event.code === 'Space') hooks.onAction('confirm');
    });
    window.addEventListener('keyup', (event) => {
      this.held = this.held.filter((code) => code !== event.code);
    });
    canvas.addEventListener('pointerdown', (event) => {
      const point = this.toGame(event);
      hooks.onPointer(point.x, point.y);
    });
  }

  // The canvas is letterboxed to the window; map a pointer back to the
  // 1280x720 game coordinates the renderer uses.
  toGame(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const offsetX = (rect.width - 1280 * scale) / 2;
    const offsetY = (rect.height - 720 * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  wish() {
    const code = this.held[this.held.length - 1];
    return code ? KEY_TO_DIR[code] : null;
  }
}

export function hitRegion(regions, x, y) {
  for (let i = regions.length - 1; i >= 0; i -= 1) {
    const region = regions[i];
    if (x >= region.x && x <= region.x + region.w
      && y >= region.y && y <= region.y + region.h) {
      return region.id;
    }
  }
  return null;
}
