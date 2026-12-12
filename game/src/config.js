// Garden definitions for Hedge & Honey: six sunny topiary mazes that grow
// larger, faster and better guarded. Each garden carries its own palette so a
// screenshot of any level reads instantly and never like a dark fog maze.

export const VIEW = { width: 1280, height: 720 };
export const BOARD = { x: 24, y: 86, width: 832, height: 610 };
export const PANEL = { x: 872, y: 86, width: 384, height: 610 };

export const GARDENS = [
  {
    name: 'Rose Garden', cols: 19, rows: 13, guards: 1, guardSpeed: 2.6,
    coins: 10, sunflowers: 2, par: 75, seed: 1201,
    palette: { hedge: '#2e7d46', hedgeDark: '#1d5c31', hedgeLight: '#43a35e',
      flower: '#ff5d8f', flowerAlt: '#ffd166', floorA: '#f6e7c8', floorB: '#eedcae',
      accent: '#d6336c', trim: '#8a5a33' },
  },
  {
    name: 'Citrus Grove', cols: 21, rows: 15, guards: 1, guardSpeed: 2.8,
    coins: 12, sunflowers: 2, par: 95, seed: 2407,
    palette: { hedge: '#1f7a5c', hedgeDark: '#14573f', hedgeLight: '#2fa37a',
      flower: '#ff9f1c', flowerAlt: '#ffe45e', floorA: '#fdf0d0', floorB: '#f6e2ac',
      accent: '#e76f1f', trim: '#7c4a21' },
  },
  {
    name: 'Lavender Rows', cols: 23, rows: 15, guards: 2, guardSpeed: 3.0,
    coins: 14, sunflowers: 2, par: 115, seed: 3613,
    palette: { hedge: '#3d6b4f', hedgeDark: '#2a4d38', hedgeLight: '#548a68',
      flower: '#9b5de5', flowerAlt: '#f15bb5', floorA: '#f3ead9', floorB: '#e7dbc0',
      accent: '#7b2cbf', trim: '#6d4c2f' },
  },
  {
    name: 'Bamboo Court', cols: 25, rows: 17, guards: 2, guardSpeed: 3.2,
    coins: 16, sunflowers: 3, par: 140, seed: 4819,
    palette: { hedge: '#4c956c', hedgeDark: '#35704c', hedgeLight: '#6ab98a',
      flower: '#fefae0', flowerAlt: '#faedcd', floorA: '#e9edc9', floorB: '#dde5b6',
      accent: '#bc6c25', trim: '#606c38' },
  },
  {
    name: 'Berry Patch', cols: 27, rows: 17, guards: 3, guardSpeed: 3.35,
    coins: 18, sunflowers: 3, par: 165, seed: 6023,
    palette: { hedge: '#276749', hedgeDark: '#1a4d34', hedgeLight: '#38a169',
      flower: '#e63946', flowerAlt: '#ffb703', floorA: '#f8ecd7', floorB: '#efdcba',
      accent: '#c1121f', trim: '#7f5539' },
  },
  {
    name: 'Royal Topiary', cols: 29, rows: 19, guards: 3, guardSpeed: 3.5,
    coins: 22, sunflowers: 3, par: 200, seed: 7231,
    palette: { hedge: '#22543d', hedgeDark: '#173c2a', hedgeLight: '#2f7d55',
      flower: '#ffd700', flowerAlt: '#ff8fab', floorA: '#f7ead1', floorB: '#ecd9b0',
      accent: '#b8860b', trim: '#5b3a1e' },
  },
];

export const PLAYER_SPEED = 5.4; // cells per second
export const START_HEARTS = 3;
export const CATCH_PENALTY_SECONDS = 5;
export const FREEZE_SECONDS = 6;
export const HINT_COST = 150;
export const SCORE = { coin: 100, key: 300, sunflower: 50, exit: 500, parBonus: 400 };
