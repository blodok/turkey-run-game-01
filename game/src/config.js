// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Goal: run this far (metres) to reach the woods and escape. */
export const GOAL_DISTANCE = 1500;
/** Pixels of scroll per metre of distance. */
export const PX_PER_METER = 50;

export const PLAYER = {
  x: 210,
  width: 66,
  height: 58,
  slideHeight: 30,
  gravity: 2400,
  jumpVelocity: -1150,
  coyote: 0.1,
  buffer: 0.12,
};

export const SPEED = { base: 330, perMetre: 0.21, max: 640 };

export const HEARTS = 3;
/** The farmer's gap: 1 is far behind, 0 is caught. A stumble costs this much gap. */
export const FARMER = { start: 0.62, stumble: 0.24, corn: 0.012, feather: 0.05, drift: 0.012 };

export const OBSTACLE = {
  /** Minimum travel-time gap between two obstacles, so every pattern is passable. */
  minGapSeconds: 1.15,
  interval: 1.05,
  intervalMin: 0.62,
  intervalPerMetre: 0.00028,
  hay: { widthMin: 64, widthMax: 92, height: 46 },
  fence: { width: 30, height: 64 },
  branch: { width: 130, height: 54, top: 100, clearance: 46 },
  oven: { width: 110, height: 72 },
};

export const CORN = { size: 26, points: 10 };
export const FEATHER = { size: 26, points: 25, everyMetresMin: 320, everyMetresMax: 520 };

export const POOL_SIZE = 48;
export const PARTICLE_POOL = 64;

export const PALETTE = {
  backdrop: '#1c2a1e',
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyBottom: '#e3646e',
  sun: '#ffd97a',
  cloud: '#ffe8d6',
  hillFar: '#7a9e5f',
  hillNear: '#5d8a4a',
  barn: '#8a4b3a',
  barnRoof: '#6e3527',
  ground: '#4a7c3a',
  groundDark: '#3c6530',
  dirt: '#8a6a45',
  fence: '#7a5a38',
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96f2e', '#8a4a1e'],
  head: '#e8e0d0',
  beak: '#e8a33c',
  wattle: '#e5534b',
  farmerShirt: '#4a6fa5',
  farmerHat: '#d9a441',
  farmerSkin: '#e8b98a',
  hay: '#e8c25a',
  hayDark: '#c9a13e',
  oven: '#3a3f4a',
  ovenDoor: '#22252c',
  fire: ['#ff9d00', '#ff6b00', '#ffd23e'],
  knife: '#dfe4ec',
  knifeEdge: '#ffffff',
  corn: '#f2c94c',
  cornDark: '#d9a92e',
  feather: '#ffd23e',
  panel: '#252b38',
  panelEdge: '#3a4356',
  text: '#fdf6ec',
  muted: '#d8c9b8',
  danger: '#ff5a4e',
  heart: '#ff5a6e',
  heartEmpty: '#5a3a42',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
