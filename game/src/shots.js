// The screenshot scenes behind ?shot=title|play|wave5|gameover. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot, so the frame is what a real game looks like and the same seed always gives
// the same frame. The careful pilot survives into the later waves; the reckless one
// charges the enemy and loses its ships, which is how the game-over frame is earned.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startRun, stepWorld } from './world.js';

const SAMPLE = STEP;
const TITLE_SECONDS = 6;
const PLAY_SECONDS = 40;
const WAVE5_LIMIT_SECONDS = 300;
const GAMEOVER_LIMIT_SECONDS = 300;
/** How far ahead, in seconds, the careful pilot checks each way it could move. */
const HORIZON = 0.8;

/** Where an enemy will be in `t` seconds, using the same movement model as the world. */
function predictedEnemy(enemy, wave, t) {
  const age = enemy.age + t;
  const speed = enemy.speed * (1 + (wave - 1) * 0.04);
  if (enemy.kind === 'weaver') {
    return { x: enemy.baseX + Math.sin(age * 3.4 + enemy.phase) * 84, y: enemy.y + speed * t };
  }
  if (enemy.kind === 'bulwark') {
    return { x: enemy.baseX + Math.sin(age * 1.1 + enemy.phase) * 14, y: enemy.y + speed * t };
  }
  if (enemy.kind === 'elite') {
    if (enemy.y < 130) return { x: enemy.x, y: enemy.y + enemy.speed * t };
    return { x: enemy.baseX + Math.sin(age * 0.85) * 230, y: enemy.y };
  }
  return { x: enemy.baseX + Math.sin(age * 1.8 + enemy.phase) * 26, y: enemy.y + speed * t };
}

/** Whether the ship at (x, y) is hit by anything within `t` seconds. */
function hitWithin(world, x, y, t) {
  for (const enemy of world.enemies) {
    const at = predictedEnemy(enemy, world.wave, t);
    const reach = enemy.radius + PLAYER.radius - 2;
    if (Math.abs(at.x - x) < reach && Math.abs(at.y - y) < reach) return true;
  }
  for (const bullet of world.enemyBullets) {
    const bx = bullet.x + bullet.vx * t;
    const by = bullet.y + bullet.vy * t;
    const reach = bullet.radius + PLAYER.radius - 2;
    if (Math.abs(bx - x) < reach && Math.abs(by - y) < reach) return true;
  }
  return false;
}

/** Seconds until moving in `direction` runs the ship into something; Infinity when it never does. */
function timeToHit(world, direction, horizon) {
  const player = world.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, player.x + direction[0] * PLAYER.speed * t));
    const y = Math.max(PLAYER.topMargin, Math.min(FIELD.height - PLAYER.bottomMargin, player.y + direction[1] * PLAYER.speed * t));
    if (hitWithin(world, x, y, t)) return t;
  }
  return Infinity;
}

/** Steer toward the nearest low shard, else under the lowest enemy, never into a hit. */
function carefulPilot(world) {
  const player = world.player;
  let surge = false;

  // Where the pilot wants to be: a low shard first, else under the lowest enemy.
  let targetX = FIELD.width / 2;
  let targetY = FIELD.height - 110;
  let shard = null;
  let shardDist = Infinity;
  for (const item of world.shards) {
    if (item.y < 280) continue;
    const dist = Math.hypot(item.x - player.x, item.y - player.y);
    if (dist < shardDist) {
      shardDist = dist;
      shard = item;
    }
  }
  if (shard && shardDist < 300) {
    targetX = shard.x;
    targetY = shard.y;
  } else {
    let lowest = null;
    for (const enemy of world.enemies) {
      if (!lowest || enemy.y > lowest.y) lowest = enemy;
    }
    if (lowest) targetX = lowest.x;
  }

  const wanted = [
    targetX > player.x + 8 ? 1 : targetX < player.x - 8 ? -1 : 0,
    targetY > player.y + 8 ? 1 : targetY < player.y - 8 ? -1 : 0,
  ];
  // Keep the ship low: only climb for a shard, never for an enemy.
  if (!shard) wanted[1] = player.y < FIELD.height - 110 ? 1 : 0;

  // Of the ways to move, the safe one closest to where it wants to go; else the one
  // that is hit last.
  const directions = [wanted, [1, 0], [-1, 0], [0, 0], [0, 1], [-1, 1], [1, 1]];
  let best = wanted;
  let bestTime = timeToHit(world, wanted, HORIZON);
  for (const direction of directions) {
    if (direction === wanted) continue;
    const time = timeToHit(world, direction, HORIZON);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }

  // Spend the surge when a column of enemies lines up above the ship.
  if (player.surgeTimer <= 0) {
    for (const enemy of world.enemies) {
      if (Math.abs(enemy.x - player.x) < 40 && enemy.y < player.y - 120) {
        surge = true;
        break;
      }
    }
  }
  return { moveX: best[0], moveY: best[1], surge, useMouse: false, mouseX: 0, mouseY: 0 };
}

/** A hurried pilot: it chases the enemy and never dodges, so it loses its ships. */
function recklessPilot(world) {
  const player = world.player;
  let target = null;
  for (const enemy of world.enemies) {
    if (!target || enemy.y > target.y) target = enemy;
  }
  const moveX = target ? (target.x > player.x + 6 ? 1 : target.x < player.x - 6 ? -1 : 0) : 0;
  const moveY = player.y > FIELD.height - 200 ? -1 : 0;
  return { moveX, moveY, surge: false, useMouse: false, mouseX: 0, mouseY: 0 };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Unknown names stage the title.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    for (let i = 0; i < TITLE_SECONDS / SAMPLE; i += 1) {
      stepWorld(world, SAMPLE, { moveX: 0, moveY: 0, surge: false, useMouse: false, mouseX: 0, mouseY: 0 }, null);
    }
    return { screen: SCREEN_TITLE };
  }
  startRun(world);
  if (name === 'play') {
    // Catch the wave mid-spawn, while the field is at its busiest.
    for (let i = 0; i < PLAY_SECONDS / SAMPLE; i += 1) {
      if (stepWorld(world, SAMPLE, carefulPilot(world), null) & EVENT_OVER) break;
      if (world.wave >= 2 && world.enemies.length >= 4 && world.spawnQueue.length > 0) break;
    }
    // If the pilot cleared the field too fast, keep playing until it fills again.
    for (let i = 0; i < 10 / SAMPLE && world.enemies.length < 3 && world.screen === SCREEN_PLAY; i += 1) {
      if (stepWorld(world, SAMPLE, carefulPilot(world), null) & EVENT_OVER) break;
    }
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'wave5') {
    for (let i = 0; i < WAVE5_LIMIT_SECONDS / SAMPLE; i += 1) {
      if (stepWorld(world, SAMPLE, carefulPilot(world), null) & EVENT_OVER) break;
      if (world.wave >= 5 && world.enemies.length >= 4) break;
    }
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'gameover') {
    for (let i = 0; i < GAMEOVER_LIMIT_SECONDS / SAMPLE; i += 1) {
      if (stepWorld(world, SAMPLE, recklessPilot(world), null) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_TITLE };
}
