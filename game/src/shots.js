// Screenshot scenes behind ?shot=start|play|chase|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by an autopilot, so
// the frame is what a short game really looks like and the same seed always gives the
// same frame. The play pilot looks ahead and survives; the end pilot barely looks at
// all, so the farmer catches it — the way a hurried player gets caught.
import { GROUND_Y, RUN, STEP, TURKEY } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './draw.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 17;
const CHASE_SECONDS = 34;
const END_LIMIT_SECONDS = 600;

// Jump window per scene, in seconds to the obstacle: the play and chase pilots time
// their jumps well; the end pilot never jumps, so the farmer catches it — the way a
// hurried player is caught.
const WINDOW_PLAY = 0.2;
const WINDOW_CHASE = 0.19;
const WINDOW_END = -1;

/** A falling knife's landing spot: knives drift left with the scroll while they fall. */
function knifeLandingX(knife, speed) {
  const fallTime = Math.max(0, (GROUND_Y - knife.y) / knife.vy);
  return knife.x - speed * 0.35 * fallTime;
}

/** A falling knife whose landing spot is near the turkey: steer away from it. */
function knifeSidestep(state) {
  const turkey = state.turkey;
  const centre = turkey.x + 33;
  for (const knife of state.knives) {
    if (knife.stuck) continue;
    const fallTime = (GROUND_Y - knife.y) / knife.vy;
    if (fallTime > 0.15 && fallTime < 0.9 && Math.abs(knifeLandingX(knife, state.speed) - centre) < 70) {
      return knifeLandingX(knife, state.speed) > centre ? -1 : 1;
    }
  }
  return 0;
}

/**
 * True when an obstacle or a stuck knife is inside the jump window: close enough that
 * the jump's apex is over it, far enough that the turkey does not land on it. The
 * window is a time, not a distance — during a feather dash the world closes faster.
 * Jumping the moment an obstacle appears on screen is too early: the turkey lands on it.
 */
function jumpNeeded(state, windowSeconds) {
  const turkey = state.turkey;
  const front = turkey.x + TURKEY.width;
  for (const obstacle of state.obstacles) {
    if (obstacle.kind === 'mud') continue;
    const timeTo = (obstacle.x - front) / state.speed;
    if (timeTo > -0.05 && timeTo < windowSeconds && obstacle.x + obstacle.w > turkey.x - 10) return true;
  }
  for (const knife of state.knives) {
    if (!knife.stuck) continue;
    const timeTo = (knife.x - front) / state.speed;
    if (timeTo > -0.05 && timeTo < windowSeconds - 0.08 && knife.x > turkey.x - 10) return true;
  }
  return false;
}

/** Steer toward the nearest corn, sidestep falling knives, jump when danger is close. */
export function autopilot(state, windowSeconds) {
  const turkey = state.turkey;
  // Survival first: while an obstacle is close ahead, never chase corn — steer only
  // away from falling knives, and drift back toward the middle of the field.
  let nearObstacle = false;
  for (const obstacle of state.obstacles) {
    if (obstacle.kind !== 'mud' && obstacle.x > turkey.x - 20 && obstacle.x - turkey.x < 420) nearObstacle = true;
  }
  let direction = 0;
  if (windowSeconds > 0) direction = knifeSidestep(state);
  if (direction === 0 && !nearObstacle) {
    let corn = null;
    for (const pickup of state.pickups) {
      if (!pickup.taken && pickup.x > turkey.x - 20 && pickup.x < turkey.x + 450 && (corn === null || pickup.x < corn.x)) corn = pickup;
    }
    if (corn && corn.x < RUN.homeX + 260) {
      if (corn.x > turkey.x + 60) direction = 1;
      else if (corn.x < turkey.x - 40) direction = -1;
    } else if (turkey.x < RUN.homeX - 30) {
      direction = 1;
    } else if (turkey.x > RUN.homeX + 30) {
      direction = -1;
    }
  }
  const jump = state.turkey.grounded && jumpNeeded(state, windowSeconds);
  return { direction, jump };
}

/**
 * Set `world` to the named scene (start, play, chase or end; anything else is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'play' ? PLAY_SECONDS : name === 'chase' ? CHASE_SECONDS : END_LIMIT_SECONDS;
  const windowSeconds = name === 'play' ? WINDOW_PLAY : name === 'chase' ? WINDOW_CHASE : WINDOW_END;
  let events = 0;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const pilot = autopilot(world.state, windowSeconds);
    events = world.step(STEP, pilot.direction, pilot.jump, false);
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
}
