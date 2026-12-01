// GLOWSTORM's rules: the ship, the waves, the shards, the combo and the lives. The world
// is pure state plus a fixed step, so the same seed and the same inputs always replay the
// same run — the screenshot scenes drive it with a fixed step and an autopilot.
import { FIELD, PLAYER, BULLET, ENEMY_BULLET, COMBO, WAVE, ENEMY_KINDS, POWERUP } from './config.js';
import { createRng } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const EVENT_OVER = 1;

const POWERUP_KINDS = ['spread', 'rapid', 'shield', 'life'];

export function createWorld(seed) {
  const world = {
    seed,
    rng: createRng(seed),
    screen: SCREEN_TITLE,
    paused: false,
    time: 0,
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    wave: 0,
    waveState: 'fight',
    waveTimer: 0,
    spawnQueue: [],
    spawnTimer: 0,
    lives: PLAYER.lives,
    player: freshPlayer(),
    bullets: [],
    enemies: [],
    enemyBullets: [],
    shards: [],
    powerups: [],
    particles: [],
    floaters: [],
    stars: [],
    shake: 0,
    banner: null,
    stats: { kills: 0, shotsFired: 0, wavesCleared: 0 },
    attractTimer: 0,
  };
  seedStars(world);
  return world;
}

function freshPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height - 110,
    fireTimer: 0,
    surgeTimer: 0,
    invuln: 0,
    spreadTimer: 0,
    rapidTimer: 0,
    shield: false,
  };
}

function seedStars(world) {
  world.stars = [];
  for (let i = 0; i < 110; i += 1) {
    world.stars.push({
      x: world.rng.range(0, FIELD.width),
      y: world.rng.range(0, FIELD.height),
      layer: world.rng.int(0, 2),
      size: world.rng.range(0.6, 2.2),
      phase: world.rng.range(0, Math.PI * 2),
    });
  }
}

/** Back to the title screen, keeping the best score. */
export function resetWorld(world, seed) {
  const best = world.best;
  const fresh = createWorld(seed);
  fresh.best = best;
  Object.keys(world).forEach((key) => delete world[key]);
  Object.assign(world, fresh);
}

/** Start a fresh run: lives, score and wave 1, the ship at the bottom. */
export function startRun(world) {
  world.screen = SCREEN_PLAY;
  world.paused = false;
  world.score = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.wave = 0;
  world.lives = PLAYER.lives;
  world.player = freshPlayer();
  world.bullets = [];
  world.enemies = [];
  world.enemyBullets = [];
  world.shards = [];
  world.powerups = [];
  world.particles = [];
  world.floaters = [];
  world.shake = 0;
  world.stats = { kills: 0, shotsFired: 0, wavesCleared: 0 };
  startWave(world, 1);
}

function startWave(world, number) {
  world.wave = number;
  world.waveState = 'fight';
  world.spawnQueue = buildWavePlan(world, number);
  world.spawnTimer = 0.6;
  world.banner = {
    title: `WAVE ${number}`,
    sub: number % 5 === 0 ? 'ELITE ON THE FIELD — WATCH FOR AIMED FIRE' : pickWaveTaunt(world, number),
    timer: 1.8,
  };
}

function pickWaveTaunt(world, number) {
  const taunts = [
    'THE TIDE IS RISING',
    'HOLD THE LINE',
    'SHARDS PAY FOR RISK',
    'FASTER. DENSER. BRIGHTER.',
    'CHAIN THE COMBO',
  ];
  return taunts[(number - 1) % taunts.length];
}

/** The spawn plan for a wave: a shuffled deck of kinds, dealt from the top. */
function buildWavePlan(world, number) {
  const plan = [];
  const count = Math.min(WAVE.baseCount + WAVE.perWave * number, WAVE.maxCount);
  for (let i = 0; i < count; i += 1) {
    let kind = 'drifter';
    const roll = world.rng.next();
    if (number >= 4 && roll < 0.14) kind = 'splitter';
    else if (number >= 3 && roll < 0.3) kind = 'bulwark';
    else if (number >= 2 && roll < 0.55) kind = 'weaver';
    plan.push(kind);
  }
  if (number % 5 === 0) plan.splice(Math.floor(plan.length / 2), 0, 'elite');
  // Shuffle so the wave never deals the same kind twice in a row for long.
  for (let i = plan.length - 1; i > 0; i -= 1) {
    const j = Math.floor(world.rng.next() * (i + 1));
    [plan[i], plan[j]] = [plan[j], plan[i]];
  }
  return plan;
}

function spawnEnemy(world, kind, x, y) {
  const def = ENEMY_KINDS[kind];
  world.enemies.push({
    kind,
    x,
    y,
    baseX: x,
    age: 0,
    phase: world.rng.range(0, Math.PI * 2),
    hp: def.hp,
    maxHp: def.hp,
    radius: def.radius,
    score: def.score,
    speed: def.speed + world.wave * 6 + world.rng.range(-8, 14),
    fireTimer: world.rng.range(1, 1.8),
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: world.rng.range(0.35, 0.8),
      maxLife: 0.8,
      size: world.rng.range(2, 5),
      color,
    });
  }
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color ?? '#f2f6ff', life: 1.1, maxLife: 1.1 });
}

function dropShards(world, enemy) {
  const def = ENEMY_KINDS[enemy.kind];
  for (let i = 0; i < def.shards; i += 1) {
    world.shards.push({
      x: enemy.x + world.rng.range(-14, 14),
      y: enemy.y + world.rng.range(-10, 10),
      vx: world.rng.range(-30, 30),
      vy: world.rng.range(30, 90),
      value: COMBO.shardValue,
      age: world.rng.range(0, Math.PI * 2),
    });
  }
}

function maybeDropPowerup(world, enemy) {
  if (enemy.kind === 'elite') {
    world.powerups.push({ kind: world.rng.next() < 0.5 ? 'shield' : 'life', x: enemy.x, y: enemy.y, vy: POWERUP.fallSpeed });
    return;
  }
  if (world.rng.next() >= POWERUP.dropChance) return;
  const roll = world.rng.next();
  const kind = roll < 0.04 ? 'life' : POWERUP_KINDS[world.rng.int(0, 2)];
  world.powerups.push({ kind, x: enemy.x, y: enemy.y, vy: POWERUP.fallSpeed });
}

function killEnemy(world, enemy, index, sfx) {
  world.enemies.splice(index, 1);
  world.score += enemy.score;
  world.stats.kills += 1;
  const color = enemy.kind === 'elite' ? '#c77dff' : enemy.kind === 'bulwark' ? '#ffb02e' : '#5df2ff';
  burst(world, enemy.x, enemy.y, color, enemy.kind === 'elite' ? 42 : 16, 260);
  floater(world, enemy.x, enemy.y - 10, `+${enemy.score}`, color);
  dropShards(world, enemy);
  maybeDropPowerup(world, enemy);
  if (enemy.kind === 'splitter') {
    spawnEnemy(world, 'drifter', enemy.x - 24, enemy.y);
    spawnEnemy(world, 'drifter', enemy.x + 24, enemy.y);
  }
  if (sfx) sfx.explosion();
}

function loseLife(world, sfx) {
  const player = world.player;
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  player.invuln = PLAYER.invulnSeconds;
  player.shield = false;
  world.shake = 16;
  burst(world, player.x, player.y, '#ff4d6d', 36, 320);
  burst(world, player.x, player.y, '#5df2ff', 20, 200);
  if (sfx) sfx.explosion();
  if (world.lives <= 0) {
    world.screen = SCREEN_OVER;
    if (world.score > world.best) world.best = world.score;
    if (sfx) sfx.gameOver();
    return EVENT_OVER;
  }
  return 0;
}

function fireSurge(world, sfx) {
  const player = world.player;
  player.surgeTimer = PLAYER.surgeCooldown;
  burst(world, player.x, player.y - 40, '#ffe45e', 24, 200);
  for (let i = world.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = world.enemies[i];
    if (Math.abs(enemy.x - player.x) < PLAYER.surgeWidth + enemy.radius && enemy.y < player.y) {
      enemy.hp -= PLAYER.surgeDamage;
      burst(world, enemy.x, enemy.y, '#ffe45e', 8, 180);
      if (enemy.hp <= 0) killEnemy(world, enemy, i, null);
      else if (sfx) sfx.enemyHit();
    }
  }
  world.shake = Math.max(world.shake, 6);
  if (sfx) sfx.surge();
}

function fireGuns(world, sfx) {
  const player = world.player;
  const spread = player.spreadTimer > 0;
  const angles = spread ? [-0.16, 0, 0.16] : [0];
  for (const angle of angles) {
    world.bullets.push({
      x: player.x,
      y: player.y - 18,
      vx: Math.sin(angle) * BULLET.speed,
      vy: -Math.cos(angle) * BULLET.speed,
      radius: BULLET.radius,
    });
  }
  world.stats.shotsFired += 1;
  if (sfx) sfx.shoot();
}

/** One fixed step. `ctrl` is { moveX, moveY, surge, mouseX, mouseY, useMouse }. */
export function stepWorld(world, dt, ctrl, sfx) {
  world.time += dt;
  for (const star of world.stars) {
    star.y += (6 + star.layer * 14) * dt;
    if (star.y > FIELD.height + 2) {
      star.y = -2;
      star.x = world.rng.range(0, FIELD.width);
    }
  }
  if (world.banner && world.banner.timer > 0) world.banner.timer -= dt;
  updateParticles(world, dt);
  updateFloaters(world, dt);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 34);

  if (world.screen === SCREEN_TITLE) {
    world.attractTimer -= dt;
    if (world.attractTimer <= 0 && world.enemies.length < 6) {
      world.attractTimer = 1.4;
      spawnEnemy(world, world.rng.pick(['drifter', 'weaver', 'bulwark']), world.rng.range(60, FIELD.width - 60), -30);
    }
    for (const enemy of world.enemies) moveEnemy(world, enemy, dt);
    world.enemies = world.enemies.filter((enemy) => enemy.y < FIELD.height + 60);
    return 0;
  }
  if (world.screen !== SCREEN_PLAY || world.paused) return 0;

  const player = world.player;
  if (player.invuln > 0) player.invuln -= dt;
  if (player.spreadTimer > 0) player.spreadTimer -= dt;
  if (player.rapidTimer > 0) player.rapidTimer -= dt;
  if (player.surgeTimer > 0) player.surgeTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // Move: the mouse glides the ship, the keys drive it; the keys win when both speak.
  if (ctrl.useMouse && (ctrl.moveX === 0 && ctrl.moveY === 0)) {
    const dx = ctrl.mouseX - player.x;
    const dy = ctrl.mouseY - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const v = Math.min(PLAYER.speed * 1.15, dist * 10);
      player.x += (dx / dist) * v * dt;
      player.y += (dy / dist) * v * dt;
    }
  } else {
    const len = Math.hypot(ctrl.moveX, ctrl.moveY) || 1;
    player.x += (ctrl.moveX / len) * PLAYER.speed * dt;
    player.y += (ctrl.moveY / len) * PLAYER.speed * dt;
  }
  player.x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, player.x));
  player.y = Math.max(PLAYER.topMargin, Math.min(FIELD.height - PLAYER.bottomMargin, player.y));

  // Auto-fire, always on: the arcade cabinet never makes you hold the trigger.
  player.fireTimer -= dt;
  if (player.fireTimer <= 0) {
    player.fireTimer = player.rapidTimer > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
    fireGuns(world, sfx);
  }
  if (ctrl.surge && player.surgeTimer <= 0) fireSurge(world, sfx);

  // Waves: deal the plan, then wait for the field to clear before the next one.
  if (world.waveState === 'fight' && world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const kind = world.spawnQueue.shift();
      spawnEnemy(world, kind, world.rng.range(50, FIELD.width - 50), -30);
      world.spawnTimer = Math.max(WAVE.spawnIntervalMin, WAVE.spawnIntervalStart - world.wave * WAVE.spawnIntervalStep);
    }
  }
  if (world.waveState === 'fight' && world.spawnQueue.length === 0 && world.enemies.length === 0) {
    world.waveState = 'clear';
    world.waveTimer = WAVE.breatherSeconds;
    const bonus = WAVE.clearBonus * world.wave;
    world.score += bonus;
    world.stats.wavesCleared += 1;
    world.banner = { title: `WAVE ${world.wave} CLEAR`, sub: `BONUS +${bonus}`, timer: 2 };
    if (sfx) sfx.waveClear();
  }
  if (world.waveState === 'clear') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) startWave(world, world.wave + 1);
  }

  for (const enemy of world.enemies) moveEnemy(world, enemy, dt);
  world.enemies = world.enemies.filter((enemy) => enemy.y < FIELD.height + 80);

  for (const bullet of world.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
  }
  world.bullets = world.bullets.filter((b) => b.y > -24 && b.x > -24 && b.x < FIELD.width + 24);

  for (const bullet of world.enemyBullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
  }
  world.enemyBullets = world.enemyBullets.filter((b) => b.y > -24 && b.y < FIELD.height + 24 && b.x > -24 && b.x < FIELD.width + 24);

  for (const shard of world.shards) {
    const dx = player.x - shard.x;
    const dy = player.y - shard.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 120) {
      shard.vx += (dx / (dist || 1)) * 900 * dt;
      shard.vy += (dy / (dist || 1)) * 900 * dt;
    }
    shard.vx *= 0.98;
    shard.vy = Math.min(shard.vy + 40 * dt, 200);
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.age += dt * 4;
  }
  world.shards = world.shards.filter((s) => s.y < FIELD.height + 20);

  for (const powerup of world.powerups) powerup.y += powerup.vy * dt;
  world.powerups = world.powerups.filter((p) => p.y < FIELD.height + 20);

  let over = 0;
  // Bullets meet enemies.
  for (let bi = world.bullets.length - 1; bi >= 0; bi -= 1) {
    const bullet = world.bullets[bi];
    for (let ei = world.enemies.length - 1; ei >= 0; ei -= 1) {
      const enemy = world.enemies[ei];
      const dx = bullet.x - enemy.x;
      const dy = bullet.y - enemy.y;
      const reach = bullet.radius + enemy.radius;
      if (dx * dx + dy * dy < reach * reach) {
        world.bullets.splice(bi, 1);
        enemy.hp -= 1;
        if (enemy.hp <= 0) killEnemy(world, enemy, ei, sfx);
        else {
          burst(world, bullet.x, bullet.y, '#9fb4ff', 4, 120);
          if (sfx) sfx.enemyHit();
        }
        break;
      }
    }
  }
  // Enemies and their fire meet the ship.
  if (player.invuln <= 0) {
    for (let ei = world.enemies.length - 1; ei >= 0; ei -= 1) {
      const enemy = world.enemies[ei];
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const reach = enemy.radius + PLAYER.radius - 2;
      if (dx * dx + dy * dy < reach * reach) {
        if (player.shield) {
          player.shield = false;
          player.invuln = 1;
          world.enemies.splice(ei, 1);
          burst(world, enemy.x, enemy.y, '#7dffb0', 18, 240);
          floater(world, player.x, player.y - 30, 'SHIELD DOWN', '#7dffb0');
        } else {
          world.enemies.splice(ei, 1);
          burst(world, enemy.x, enemy.y, '#ff4d6d', 16, 240);
          over = loseLife(world, sfx);
        }
        break;
      }
    }
  }
  if (player.invuln <= 0 && over === 0) {
    for (let bi = world.enemyBullets.length - 1; bi >= 0; bi -= 1) {
      const bullet = world.enemyBullets[bi];
      const dx = bullet.x - player.x;
      const dy = bullet.y - player.y;
      const reach = bullet.radius + PLAYER.radius - 2;
      if (dx * dx + dy * dy < reach * reach) {
        world.enemyBullets.splice(bi, 1);
        if (player.shield) {
          player.shield = false;
          player.invuln = 1;
          floater(world, player.x, player.y - 30, 'SHIELD DOWN', '#7dffb0');
        } else {
          over = loseLife(world, sfx);
        }
        break;
      }
    }
  }
  // Shards and power-ups meet the ship.
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const shard = world.shards[i];
    const dx = shard.x - player.x;
    const dy = shard.y - player.y;
    const reach = PLAYER.radius + 12;
    if (dx * dx + dy * dy < reach * reach) {
      world.shards.splice(i, 1);
      world.combo = Math.min(world.combo + 1, COMBO.max);
      world.comboTimer = COMBO.windowSeconds;
      const gained = shard.value * world.combo;
      world.score += gained;
      floater(world, shard.x, shard.y - 8, `+${gained}`, '#7dffb0');
      if (sfx) sfx.shard(world.combo);
    }
  }
  for (let i = world.powerups.length - 1; i >= 0; i -= 1) {
    const powerup = world.powerups[i];
    const dx = powerup.x - player.x;
    const dy = powerup.y - player.y;
    const reach = PLAYER.radius + 18;
    if (dx * dx + dy * dy < reach * reach) {
      world.powerups.splice(i, 1);
      applyPowerup(world, powerup.kind);
      if (sfx) sfx.powerup();
    }
  }
  return over;
}

function applyPowerup(world, kind) {
  const player = world.player;
  if (kind === 'spread') {
    player.spreadTimer = POWERUP.spreadSeconds;
    floater(world, player.x, player.y - 34, 'SPREAD SHOT', '#ffe45e');
  } else if (kind === 'rapid') {
    player.rapidTimer = POWERUP.rapidSeconds;
    floater(world, player.x, player.y - 34, 'RAPID FIRE', '#ffe45e');
  } else if (kind === 'shield') {
    player.shield = true;
    floater(world, player.x, player.y - 34, 'SHIELD UP', '#7dffb0');
  } else if (kind === 'life') {
    world.lives = Math.min(world.lives + 1, PLAYER.maxLives);
    floater(world, player.x, player.y - 34, '+1 SHIP', '#ff8fb0');
  }
}

function moveEnemy(world, enemy, dt) {
  enemy.age += dt;
  const waveSpeed = 1 + (world.wave - 1) * 0.04;
  if (enemy.kind === 'drifter' || enemy.kind === 'splitter') {
    enemy.y += enemy.speed * waveSpeed * dt;
    enemy.x = enemy.baseX + Math.sin(enemy.age * 1.8 + enemy.phase) * 26;
  } else if (enemy.kind === 'weaver') {
    enemy.y += enemy.speed * waveSpeed * dt;
    enemy.x = enemy.baseX + Math.sin(enemy.age * 3.4 + enemy.phase) * 84;
  } else if (enemy.kind === 'bulwark') {
    enemy.y += enemy.speed * waveSpeed * dt;
    enemy.x = enemy.baseX + Math.sin(enemy.age * 1.1 + enemy.phase) * 14;
  } else if (enemy.kind === 'elite') {
    if (enemy.y < 130) {
      enemy.y += enemy.speed * dt;
    } else {
      enemy.x = enemy.baseX + Math.sin(enemy.age * 0.85) * 230;
      enemy.fireTimer -= dt;
      if (enemy.fireTimer <= 0 && world.screen === SCREEN_PLAY) {
        enemy.fireTimer = 1.4;
        const dx = world.player.x - enemy.x;
        const dy = world.player.y - enemy.y;
        const dist = Math.hypot(dx, dy) || 1;
        world.enemyBullets.push({
          x: enemy.x,
          y: enemy.y + enemy.radius,
          vx: (dx / dist) * ENEMY_BULLET.speed,
          vy: (dy / dist) * ENEMY_BULLET.speed,
          radius: ENEMY_BULLET.radius,
        });
      }
    }
  }
  enemy.x = Math.max(20, Math.min(FIELD.width - 20, enemy.x));
}

function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

function updateFloaters(world, dt) {
  for (const f of world.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}
