// Turkey Run — the simulation. A fixed-step world: the turkey runs right through a
// scrolling farm, the farmer closes in from behind, and ovens, hay bales, mud and
// falling carving knives stand between the bird and the escape gate at 3000 m.
// Everything random comes from the seeded RNG, so the same seed replays the same run.
import {
  ESCAPE_METRES, FARMER, GROUND_Y, LIVES, PIXELS_PER_METRE, POINTS, RUN, STAGES, STEP, TURKEY, VIEW,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_CAUGHT = 16;

export const KIND_OVEN = 'oven';
export const KIND_HAY = 'hay';
export const KIND_MUD = 'mud';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function stageFor(distance) {
  for (const stage of STAGES) if (distance < stage.to) return stage;
  return STAGES[STAGES.length - 1];
}

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    over: false,
    escaped: false,
    decorSeed: random.int(0, 100000),
    turkey: { x: RUN.homeX, y: GROUND_Y, vy: 0, grounded: true, runPhase: 0, stumble: 0, invulnerable: 0, dash: 0 },
    farmerGap: 430,
    farmerLunge: 0,
    farmerPhase: 0,
    speed: RUN.baseSpeed,
    obstacles: [],
    knives: [],
    pickups: [],
    particles: [],
    nextSpawnAt: 55,
    knifeTimer: 0,
    dustTimer: 0,
    shake: 0,
    flash: 0,
    message: '',
    messageTimer: 0,
  };

  function addParticles(x, y, count, colors, speed, life, size, gravity = 0) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const velocity = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - speed * 0.35,
        life: random.range(life * 0.6, life),
        maxLife: life,
        color: colors[random.int(0, colors.length - 1)],
        size: random.range(size * 0.6, size * 1.4),
        gravity,
      });
    }
  }

  function spawnPattern() {
    const stage = stageFor(state.distance);
    const roll = random.next();
    const spawnX = VIEW.width + 120;
    if (roll < 0.22) {
      // A low arc of corn, worth a jump.
      const baseY = GROUND_Y - 60;
      for (let i = 0; i < 5; i += 1) {
        state.pickups.push({ kind: KIND_CORN, x: spawnX + i * 52, y: baseY - Math.sin((i / 4) * Math.PI) * 95, taken: false, phase: random.range(0, 6) });
      }
    } else if (roll < 0.34) {
      // A hay bale to jump, corn behind it as the reward.
      state.obstacles.push({ kind: KIND_HAY, x: spawnX, y: GROUND_Y - 58, w: 78, h: 58 });
      for (let i = 0; i < 3; i += 1) state.pickups.push({ kind: KIND_CORN, x: spawnX + 130 + i * 48, y: GROUND_Y - 55, taken: false, phase: random.range(0, 6) });
    } else if (roll < 0.48) {
      // A glowing oven, the heart of the danger.
      state.obstacles.push({ kind: KIND_OVEN, x: spawnX, y: GROUND_Y - 108, w: 96, h: 108, flame: random.range(0, 6) });
      if (stage.from >= 1000 && random.chance(0.5)) {
        state.obstacles.push({ kind: KIND_OVEN, x: spawnX + 300, y: GROUND_Y - 108, w: 96, h: 108, flame: random.range(0, 6) });
      }
    } else if (roll < 0.58) {
      // Mud slows the turkey and lets the farmer gain.
      state.obstacles.push({ kind: KIND_MUD, x: spawnX, y: GROUND_Y - 12, w: 150, h: 14 });
    } else if (roll < 0.66) {
      // A golden feather: grab it for a dash away from the farmer.
      state.pickups.push({ kind: KIND_FEATHER, x: spawnX, y: GROUND_Y - 170, taken: false, phase: 0 });
      state.obstacles.push({ kind: KIND_HAY, x: spawnX + 150, y: GROUND_Y - 58, w: 78, h: 58 });
    } else if (roll < 0.8) {
      // Corn line along the ground, easy points.
      for (let i = 0; i < 4; i += 1) state.pickups.push({ kind: KIND_CORN, x: spawnX + i * 56, y: GROUND_Y - 52, taken: false, phase: random.range(0, 6) });
    } else {
      // Double hay bales: two jumps in a row, spaced so the turkey lands between them.
      state.obstacles.push({ kind: KIND_HAY, x: spawnX, y: GROUND_Y - 58, w: 78, h: 58 });
      state.obstacles.push({ kind: KIND_HAY, x: spawnX + 280, y: GROUND_Y - 58, w: 78, h: 58 });
    }
    const gap = random.range(150, 235) - Math.min(55, state.distance * 0.012);
    state.nextSpawnAt = state.distance + Math.max(95, gap);
  }

  function dropKnife() {
    const turkey = state.turkey;
    const x = clamp(turkey.x + random.range(-70, 190), 60, VIEW.width - 40);
    state.knives.push({ x, y: -70, vy: random.range(430, 560), angle: random.range(-0.5, 0.5), stuck: false, stuckTimer: 0, spin: random.range(-1.4, 1.4) });
  }

  function hurtTurkey(cause) {
    const turkey = state.turkey;
    if (turkey.invulnerable > 0 || state.over) return EVENT_NONE;
    state.lives -= 1;
    turkey.invulnerable = RUN.invulnerableSeconds;
    turkey.stumble = RUN.stumbleSeconds;
    state.farmerGap = Math.max(60, state.farmerGap - 60);
    state.shake = 0.45;
    state.flash = 0.25;
    state.message = cause === 'farmer' ? 'THE FARMER GRABBED YOU!' : cause === 'knife' ? 'CARVING KNIFE!' : cause === 'hay' ? 'HAY BALE! OUCH!' : 'TOO HOT! OVEN BURN!';
    state.messageTimer = 1.4;
    addParticles(turkey.x + 30, turkey.y - 40, 16, ['#fff3d6', '#e67e22', '#c0392b', '#8b5a2b'], 260, 0.8, 7, 500);
    if (state.lives <= 0) {
      state.over = true;
      state.escaped = false;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.over = false;
    state.escaped = false;
    state.turkey.x = RUN.homeX;
    state.turkey.y = GROUND_Y;
    state.turkey.vy = 0;
    state.turkey.grounded = true;
    state.turkey.stumble = 0;
    state.turkey.invulnerable = 0;
    state.turkey.dash = 0;
    state.farmerGap = 430;
    state.farmerLunge = 0;
    state.speed = RUN.baseSpeed;
    state.obstacles.length = 0;
    state.knives.length = 0;
    state.pickups.length = 0;
    state.particles.length = 0;
    state.nextSpawnAt = 55;
    state.knifeTimer = 2.2;
    state.shake = 0;
    state.flash = 0;
    state.message = '';
    state.messageTimer = 0;
  }

  // Advance the world one fixed step. `direction` is -1/0/+1 steering, `jump` an edge
  // trigger, `attract` true on the title screen (the world idles as a backdrop).
  // Returns an event bitmask.
  function step(dt, direction, jump, attract) {
    state.time += dt;
    const turkey = state.turkey;
    let events = EVENT_NONE;

    if (state.over) {
      updateParticles(dt);
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
      return EVENT_NONE;
    }

    const stage = stageFor(state.distance);
    const targetSpeed = Math.min(RUN.maxSpeed, RUN.baseSpeed + state.distance * RUN.speedRampPerMetre);
    let speed = targetSpeed;
    if (turkey.stumble > 0) speed *= 0.42;
    if (turkey.dash > 0) speed += RUN.dashBoost;
    const onMud = state.obstacles.some((o) => o.kind === KIND_MUD && turkey.x + TURKEY.width > o.x && turkey.x < o.x + o.w && turkey.grounded);
    if (onMud) speed *= 0.62;
    state.speed = speed;

    // The farmer: faster when far behind, slower when close, with a lunge when near.
    let farmerSpeed = speed * (1 + clamp((state.farmerGap - FARMER.restGap) / 700, -0.12, 0.24));
    if (state.farmerGap < FARMER.lungeGap && state.farmerLunge <= 0 && random.chance(dt * 0.35)) {
      state.farmerLunge = FARMER.lungeSeconds;
    }
    if (state.farmerLunge > 0) {
      farmerSpeed += FARMER.lungeBoost;
      state.farmerLunge -= dt;
    }
    state.farmerGap += (speed - farmerSpeed) * dt;
    state.farmerGap = clamp(state.farmerGap, 0, 900);
    state.farmerPhase += dt * (farmerSpeed / 28);

    // Steering and jumping. On the title screen the turkey hops obstacles by itself.
    turkey.x = clamp(turkey.x + direction * RUN.steerSpeed * dt, RUN.minX, RUN.maxX);
    const autoJump = attract && turkey.grounded
      && state.obstacles.some((o) => o.kind !== KIND_MUD && o.x > turkey.x && o.x - turkey.x < 135);
    if ((jump || autoJump) && turkey.grounded) {
      turkey.vy = RUN.jumpVelocity;
      turkey.grounded = false;
      addParticles(turkey.x + 30, GROUND_Y, 6, ['#c9a06a', '#8a5a33'], 120, 0.4, 5, 300);
    }
    turkey.vy += RUN.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y) {
      turkey.y = GROUND_Y;
      turkey.vy = 0;
      turkey.grounded = true;
    }
    turkey.runPhase += dt * (speed / 26);
    if (turkey.stumble > 0) turkey.stumble -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.dash > 0) turkey.dash -= dt;

    // Distance and score.
    const metres = (speed * dt) / PIXELS_PER_METRE;
    state.distance += metres;
    state.score += metres * POINTS.metre;
    if (state.distance >= ESCAPE_METRES && !attract) {
      state.distance = ESCAPE_METRES;
      state.over = true;
      state.escaped = true;
      state.score += POINTS.escapeBonus;
      addParticles(turkey.x + 30, turkey.y - 40, 30, ['#f1c40f', '#fff3d6', '#e67e22'], 320, 1.1, 8, 400);
      return EVENT_ESCAPED | EVENT_OVER;
    }

    // Spawning.
    if (state.distance >= state.nextSpawnAt) spawnPattern();
    state.knifeTimer -= dt;
    const knifeInterval = Math.max(2.0, 3.8 - state.distance * 0.0006);
    if (state.knifeTimer <= 0 && state.distance > 400) {
      dropKnife();
      state.knifeTimer = random.range(knifeInterval * 0.7, knifeInterval * 1.3);
    }

    // Move everything left with the scroll.
    const scroll = speed * dt;
    for (const obstacle of state.obstacles) obstacle.x -= scroll;
    for (const pickup of state.pickups) pickup.x -= scroll;
    for (const knife of state.knives) {
      if (!knife.stuck) {
        knife.y += knife.vy * dt;
        knife.x -= scroll * 0.35;
        knife.angle += knife.spin * dt;
        if (knife.y >= GROUND_Y - 8) {
          knife.y = GROUND_Y - 8;
          knife.stuck = true;
          knife.stuckTimer = 1.4;
          addParticles(knife.x, GROUND_Y, 5, ['#c9a06a'], 90, 0.35, 4, 300);
        }
      } else {
        knife.stuckTimer -= dt;
        knife.x -= scroll;
      }
    }
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -80);
    state.pickups = state.pickups.filter((p) => !p.taken && p.x > -60);
    state.knives = state.knives.filter((k) => !(k.stuck && k.stuckTimer <= 0) && k.x > -60);

    // Collisions: forgiving boxes so near-misses feel fair. The title backdrop never hurts.
    const turkeyBox = { x: turkey.x + 8, y: turkey.y - TURKEY.height + 8, w: TURKEY.width - 16, h: TURKEY.height - 12 };
    if (!attract) {
    for (const obstacle of state.obstacles) {
      if (obstacle.kind === KIND_MUD) continue;
      const box = obstacle.kind === KIND_OVEN
        ? { x: obstacle.x + 10, y: obstacle.y + 20, w: obstacle.w - 20, h: obstacle.h - 20 }
        : { x: obstacle.x + 8, y: obstacle.y + 8, w: obstacle.w - 16, h: obstacle.h - 8 };
      if (overlaps(turkeyBox, box)) {
        events |= hurtTurkey(obstacle.kind === KIND_OVEN ? 'oven' : 'hay');
        if (state.over) return events | EVENT_OVER;
        break;
      }
    }
    if (!state.over) {
      for (const knife of state.knives) {
        const box = knife.stuck
          ? { x: knife.x - 6, y: GROUND_Y - 52, w: 14, h: 52 }
          : { x: knife.x - 9, y: knife.y - 34, w: 18, h: 68 };
        if (overlaps(turkeyBox, box)) {
          events |= hurtTurkey('knife');
          if (state.over) return events | EVENT_OVER;
          break;
        }
      }
    }
    if (!state.over && state.farmerGap <= FARMER.catchGap) {
      events |= hurtTurkey('farmer');
      if (!state.over) {
        state.farmerGap = 330;
        turkey.x = Math.min(RUN.maxX, turkey.x + 60);
      } else {
        return events | EVENT_OVER;
      }
    }
    } // end if (!attract)

    // Pickups.
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const box = { x: pickup.x - 18, y: pickup.y - 18, w: 36, h: 36 };
      if (overlaps(turkeyBox, box)) {
        pickup.taken = true;
        if (pickup.kind === KIND_CORN) {
          state.score += POINTS.corn;
          events |= EVENT_PICKUP;
          addParticles(pickup.x, pickup.y, 8, ['#ffd23f', '#fff3d6'], 160, 0.5, 5, 200);
        } else {
          state.score += POINTS.feather;
          turkey.dash = RUN.dashSeconds;
          state.farmerGap = Math.min(700, state.farmerGap + 150);
          events |= EVENT_PICKUP;
          state.message = 'GOLDEN FEATHER — DASH!';
          state.messageTimer = 1.2;
          addParticles(pickup.x, pickup.y, 14, ['#f1c40f', '#e67e22', '#fff3d6'], 240, 0.7, 6, 200);
        }
      }
    }

    // Dust while running on the ground.
    state.dustTimer -= dt;
    if (turkey.grounded && state.dustTimer <= 0) {
      state.dustTimer = 0.09;
      state.particles.push({
        x: turkey.x + 8, y: GROUND_Y - 2,
        vx: -random.range(20, 60), vy: -random.range(10, 45),
        life: 0.5, maxLife: 0.5, color: '#c9a06a', size: random.range(3, 6), gravity: -40,
      });
    }

    // Oven flames flicker and throw sparks.
    for (const obstacle of state.obstacles) {
      if (obstacle.kind === KIND_OVEN) {
        obstacle.flame += dt * 9;
        if (random.chance(dt * 2.2)) {
          state.particles.push({
            x: obstacle.x + random.range(12, 84), y: obstacle.y - 4,
            vx: random.range(-15, 15), vy: -random.range(40, 110),
            life: 0.5, maxLife: 0.5, color: random.pick(['#ff7b24', '#ffb703', '#ffdd55']), size: random.range(2, 4), gravity: -120,
          });
        }
      }
    }

    updateParticles(dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (attract) {
      // Title backdrop: keep the world drifting without danger.
      state.lives = LIVES;
      state.farmerGap = Math.max(state.farmerGap, 300);
    }
    return events;
  }

  function updateParticles(dt) {
    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += particle.gravity * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
  }

  reset();
  return { state, step, reset };
}
