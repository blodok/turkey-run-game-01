// The screenshot scenes behind ?shot=start|play|end|escape. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (jump the obstacle ahead, slide under a low branch), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_OVER, obstacleNeedsSlide } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const ESCAPE_LIMIT_SECONDS = 600;
/** How far ahead, in seconds, the autopilot reacts: the play scene's pilot is sharp, the
 *  end scene's is slow, so it is caught out once the pace picks up, as a hurried player is. */
const HORIZON_PLAY = 0.3;
const HORIZON_END = 0.14;
/** The end scene's pilot is hurried and misses about half its reactions outright. */
const END_MISS_CHANCE = 0.5;

/**
 * The next obstacle the turkey must deal with, and how long until it arrives. Returns
 * { jump: boolean, slide: boolean } for this step.
 */
function autopilot(state, horizon) {
  const player = state.player;
  const speed = state.speed;
  let nearest = null;
  for (const item of state.obstacles) {
    if (!item.active) continue;
    if (item.x + item.width < player.x) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  if (nearest === null) return { jump: false, slide: false };
  const arrival = (nearest.x - (player.x + player.width)) / speed;
  // Clamp at zero: a wide obstacle (a branch) still overlaps the turkey after its
  // leading edge has passed, and the slide must be held until it has fully passed.
  const clamped = Math.max(0, arrival);
  if (clamped > horizon) return { jump: false, slide: false };
  if (!player.onGround) return { jump: false, slide: false };
  if (obstacleNeedsSlide(nearest.kind)) return { jump: false, slide: true };
  return { jump: true, slide: false };
}

/**
 * Set `world` to the named scene (start, play, end or escape; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'escape') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'escape') {
    for (let index = 0; index < ESCAPE_LIMIT_SECONDS / STEP; index += 1) {
      const decision = autopilot(world.state, HORIZON_PLAY);
      if (world.step(STEP, decision.jump, decision.slide, false) & EVENT_OVER) break;
    }
    const over = world.state.over;
    if (over === 'escaped') return { screen: SCREEN_ESCAPED, best: world.state.score };
    if (over === 'caught') return { screen: SCREEN_OVER, best: world.state.score };
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  const missRandom = createRandom(0xc0ffee);
  for (let index = 0; index < limit / STEP; index += 1) {
    let decision = autopilot(world.state, horizon);
    if (name === 'end' && missRandom() < END_MISS_CHANCE) decision = { jump: false, slide: false };
    if (world.step(STEP, decision.jump, decision.slide, false) & EVENT_OVER) break;
  }
  const over = world.state.over === 'caught';
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

export { FIELD };
