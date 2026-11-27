// The game's rules and state, with no drawing and no browser in it: the running turkey,
// the farmer closing in behind, the obstacles and corn streaming past, the distance to
// the woods, score, hearts and the win/lose ends. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import {
  CORN,
  FARMER,
  FEATHER,
  FIELD,
  GOAL_DISTANCE,
  HEARTS,
  OBSTACLE,
  PARTICLE_POOL,
  PLAYER,
  POOL_SIZE,
  PX_PER_METER,
  SPEED,
} from './config.js';

export const KIND_HAY = 0;
export const KIND_FENCE = 1;
export const KIND_BRANCH = 2;
export const KIND_OVEN = 3;
export const KIND_CORN = 4;
export const KIND_FEATHER = 5;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_OVER = 8;
export const EVENT_LAND = 16;

/** An obstacle is jumped over; a branch is slid under. */
export function obstacleNeedsSlide(kind) {
  return kind === KIND_BRANCH;
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x,
    y: FIELD.groundY - PLAYER.height,
    width: PLAYER.width,
    height: PLAYER.height,
    vy: 0,
    onGround: true,
    sliding: false,
    coyote: 0,
    buffer: 0,
    invulnerable: 0,
    runPhase: 0,
  };
  const obstacles = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    obstacles.push({ active: false, kind: KIND_HAY, x: 0, y: 0, width: 0, height: 0, passed: false });
  }
  const pickups = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 0, height: 0 });
  }
  const particles = [];
  for (let index = 0; index < PARTICLE_POOL; index += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#ffffff' });
  }
  const state = {
    player,
    obstacles,
    pickups,
    particles,
    score: 0,
    corn: 0,
    feathers: 0,
    dodged: 0,
    hearts: HEARTS,
    gap: FARMER.start,
    distance: 0,
    distanceM: 0,
    speed: SPEED.base,
    elapsed: 0,
    spawnTimer: 2.0,
    cornTimer: 1.2,
    featherAt: 380,
    over: null,
    stumbleFlash: 0,
  };

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - PLAYER.height;
    player.width = PLAYER.width;
    player.height = PLAYER.height;
    player.vy = 0;
    player.onGround = true;
    player.sliding = false;
    player.coyote = 0;
    player.buffer = 0;
    player.invulnerable = 0;
    player.runPhase = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    for (const item of particles) item.active = false;
    state.score = 0;
    state.corn = 0;
    state.feathers = 0;
    state.dodged = 0;
    state.hearts = HEARTS;
    state.gap = FARMER.start;
    state.distance = 0;
    state.distanceM = 0;
    state.speed = SPEED.base;
    state.elapsed = 0;
    state.spawnTimer = 2.0;
    state.cornTimer = 1.2;
    state.featherAt = 340 + random() * 160;
    state.over = null;
    state.stumbleFlash = 0;
  }

  function spawnParticle(x, y, vx, vy, life, size, color) {
    for (const particle of particles) {
      if (particle.active) continue;
      particle.active = true;
      particle.x = x;
      particle.y = y;
      particle.vx = vx;
      particle.vy = vy;
      particle.life = life;
      particle.maxLife = life;
      particle.size = size;
      particle.color = color;
      return;
    }
  }

  function dust(x, y, count, color) {
    for (let index = 0; index < count; index += 1) {
      spawnParticle(x + random() * 24 - 12, y - random() * 6, -40 - random() * 90, -20 - random() * 60, 0.4 + random() * 0.3, 3 + random() * 4, color);
    }
  }

  function freeObstacle() {
    for (const item of obstacles) if (!item.active) return item;
    return null;
  }

  function freePickup() {
    for (const item of pickups) if (!item.active) return item;
    return null;
  }

  /** The newest obstacle still on screen, or null when the field is clear. */
  function lastObstacle() {
    let found = null;
    for (const item of obstacles) {
      if (item.active && (found === null || item.x > found.x)) found = item;
    }
    return found;
  }

  function obstacleInterval() {
    return Math.max(
      OBSTACLE.intervalMin,
      OBSTACLE.interval - OBSTACLE.intervalPerMetre * state.distanceM,
    );
  }

  function spawnObstacle() {
    const last = lastObstacle();
    if (last !== null && last.x > FIELD.width - state.speed * OBSTACLE.minGapSeconds) return;
    const item = freeObstacle();
    if (item === null) return;
    const roll = random();
    const level = state.distanceM;
    if (roll < 0.34) {
      item.kind = KIND_HAY;
      item.width = OBSTACLE.hay.widthMin + random() * (OBSTACLE.hay.widthMax - OBSTACLE.hay.widthMin);
      item.height = OBSTACLE.hay.height;
    } else if (roll < 0.58) {
      item.kind = KIND_FENCE;
      item.width = OBSTACLE.fence.width;
      item.height = OBSTACLE.fence.height;
    } else if (roll < 0.8 && level > 120) {
      item.kind = KIND_BRANCH;
      item.width = OBSTACLE.branch.width;
      item.height = OBSTACLE.branch.height;
    } else {
      item.kind = KIND_OVEN;
      item.width = OBSTACLE.oven.width;
      item.height = OBSTACLE.oven.height;
    }
    item.x = FIELD.width + random() * 90;
    // A branch hangs in the air: its box starts above the ground and leaves a 46 px
    // clearance under the dangling knife, so a sliding turkey passes and a standing
    // one does not. Everything else sits on the ground.
    item.y = item.kind === KIND_BRANCH ? FIELD.groundY - OBSTACLE.branch.top : FIELD.groundY - item.height;
    item.active = true;
    item.passed = false;
    // A jumpable obstacle often carries a corn arc over it; a branch carries corn low, under it.
    if (item.kind === KIND_BRANCH) {
      for (let index = 0; index < 3; index += 1) spawnCorn(item.x + 14 + index * 40, FIELD.groundY - 22);
    } else if (random() < 0.55) {
      const apex = item.y - 96;
      spawnCorn(item.x - 26, FIELD.groundY - 30);
      spawnCorn(item.x + item.width / 2 - 13, apex);
      spawnCorn(item.x + item.width + 2, FIELD.groundY - 30);
    }
  }

  function spawnCorn(x, y) {
    const item = freePickup();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_CORN;
    item.width = CORN.size;
    item.height = CORN.size;
    item.x = x;
    item.y = y;
  }

  function spawnCornLine() {
    const count = 3 + Math.floor(random() * 2);
    const y = FIELD.groundY - 30 - random() * 60;
    const x = FIELD.width + random() * 60;
    for (let index = 0; index < count; index += 1) spawnCorn(x + index * 42, y);
  }

  function spawnFeather() {
    const item = freePickup();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_FEATHER;
    item.width = FEATHER.size;
    item.height = FEATHER.size;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - 150 - random() * 90;
    state.featherAt += FEATHER.everyMetresMin + random() * (FEATHER.everyMetresMax - FEATHER.everyMetresMin);
  }

  /**
   * One fixed step. `jump` is a fresh press this step; `slideHeld` is the slide key held.
   * With `harmless` set (the title screen's backdrop) things stream past but nothing
   * touches the player and nothing scores or ends.
   */
  function step(dt, jump, slideHeld, harmless) {
    let events = 0;
    if (state.over !== null) {
      updateParticles(dt);
      return events;
    }
    state.elapsed += dt;
    state.speed = Math.min(SPEED.max, SPEED.base + SPEED.perMetre * state.distanceM);
    state.distance += state.speed * dt;
    state.distanceM = state.distance / PX_PER_METER;
    state.score = Math.floor(state.distanceM) + state.corn * CORN.points + state.feathers * FEATHER.points + state.dodged * 2;

    // --- the turkey: run, jump (with coyote time and a buffered press), slide ---
    if (jump) player.buffer = PLAYER.buffer;
    else if (player.buffer > 0) player.buffer = Math.max(0, player.buffer - dt);
    if (player.onGround) player.coyote = PLAYER.coyote;
    else if (player.coyote > 0) player.coyote = Math.max(0, player.coyote - dt);
    if (player.buffer > 0 && player.coyote > 0) {
      player.vy = PLAYER.jumpVelocity;
      player.onGround = false;
      player.sliding = false;
      player.buffer = 0;
      player.coyote = 0;
      if (!harmless) dust(player.x + 20, FIELD.groundY, 5, '#c9b18a');
    }
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= FIELD.groundY - player.height) {
      if (!player.onGround && player.vy > 500) {
        events |= EVENT_LAND;
        if (!harmless) dust(player.x + 20, FIELD.groundY, 6, '#c9b18a');
      }
      player.y = FIELD.groundY - player.height;
      player.vy = 0;
      player.onGround = true;
    }
    player.sliding = slideHeld && player.onGround;
    player.height = player.sliding ? PLAYER.slideHeight : PLAYER.height;
    // Keep the turkey's feet on the ground when the pose changes: without this the
    // hitbox dips a frame below the ground the moment a slide ends.
    if (player.onGround) player.y = FIELD.groundY - player.height;
    player.runPhase += dt * (6 + state.speed / 60);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (state.stumbleFlash > 0) state.stumbleFlash = Math.max(0, state.stumbleFlash - dt);

    // --- spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      state.spawnTimer += obstacleInterval();
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCornLine();
      state.cornTimer += 1.6 + random() * 1.4;
    }
    if (state.distanceM >= state.featherAt) spawnFeather();

    // --- the farmer: stumbles pull him close, corn pushes him back, clean running recovers ---
    if (!harmless) {
      state.gap = Math.min(1, Math.max(0, state.gap + (FARMER.start - state.gap) * FARMER.drift * dt * 4));
      if (state.gap <= 0) {
        state.over = 'caught';
        return events | EVENT_OVER;
      }
    }

    // --- obstacles stream left ---
    for (const item of obstacles) {
      if (!item.active) continue;
      item.x -= state.speed * dt;
      if (item.x + item.width < 0) {
        item.active = false;
        continue;
      }
      if (!harmless && !item.passed && item.x + item.width < player.x) {
        item.passed = true;
        state.dodged += 1;
      }
      if (harmless || player.invulnerable > 0) continue;
      // A forgiving hitbox: shave a few pixels off each side of the turkey.
      const box = { x: player.x + 8, y: player.y + 4, width: player.width - 16, height: player.height - 6 };
      if (!overlaps(item, box)) continue;
      item.active = false;
      state.hearts -= 1;
      state.gap = Math.max(0, state.gap - FARMER.stumble);
      state.stumbleFlash = 0.5;
      player.invulnerable = 1.2;
      events |= EVENT_HIT;
      dust(player.x + 30, FIELD.groundY - 10, 10, '#e8c25a');
      if (state.hearts <= 0 || state.gap <= 0) {
        state.over = 'caught';
        return events | EVENT_OVER;
      }
    }

    // --- pickups stream left ---
    for (const item of pickups) {
      if (!item.active) continue;
      item.x -= state.speed * dt;
      if (item.x + item.width < 0) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      const box = { x: player.x, y: player.y - 6, width: player.width, height: player.height + 12 };
      if (!overlaps(item, box)) continue;
      item.active = false;
      if (item.kind === KIND_CORN) {
        state.corn += 1;
        state.gap = Math.min(1, state.gap + FARMER.corn);
        events |= EVENT_CORN;
      } else {
        state.feathers += 1;
        state.gap = Math.min(1, state.gap + FARMER.feather);
        events |= EVENT_FEATHER;
      }
    }

    // --- escape: the woods at the end of the farm ---
    if (!harmless && state.distanceM >= GOAL_DISTANCE) {
      state.over = 'escaped';
      return events | EVENT_OVER;
    }

    updateParticles(dt);
    return events;
  }

  function updateParticles(dt) {
    for (const particle of particles) {
      if (!particle.active) continue;
      particle.life -= dt;
      if (particle.life <= 0) {
        particle.active = false;
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 300 * dt;
    }
  }

  reset();
  return { state, reset, step };
}
