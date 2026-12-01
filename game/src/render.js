// Everything the player sees: the neon field, the ships, the particles and the HUD.
// The HUD is the contract with the screenshots: score across the top, lives counted in a
// corner, the wave number beside them, and the final score on the game-over screen.
import { FIELD, PLAYER, PALETTE } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';

const FONT = '"Arial Black", "Segoe UI", Arial, sans-serif';
const FONT_BODY = '"Segoe UI", Arial, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowCircle(ctx, x, y, radius, color, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, color, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, -2, 2, 3, 0);
  ctx.bezierCurveTo(6, -1, 8, 2, 8, 4);
  ctx.bezierCurveTo(8, 2, 10, -1, 13, 0);
  ctx.bezierCurveTo(18, 2, 16, 8, 8, 14);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(143,163,217,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBackground(ctx, world, t) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, '#0a0524');
  gradient.addColorStop(0.55, PALETTE.background);
  gradient.addColorStop(1, '#12041f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Two slow nebula clouds, drawn as soft radial glows.
  glowCircle(ctx, 180 + Math.sin(t * 0.11) * 30, 180, 260, PALETTE.nebulaA, 0.55);
  glowCircle(ctx, 780 + Math.cos(t * 0.09) * 30, 520, 300, PALETTE.nebulaB, 0.5);

  // The starfield, twinkling by layer.
  for (const star of world.stars) {
    const twinkle = 0.45 + 0.55 * Math.sin(t * (1 + star.layer) + star.phase);
    ctx.globalAlpha = 0.25 + 0.6 * twinkle * (0.4 + star.layer * 0.3);
    ctx.fillStyle = star.layer === 2 ? '#cfe6ff' : '#8fa3d9';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // A faint perspective grid along the bottom, the floor of the void.
  ctx.strokeStyle = PALETTE.grid;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 12; i += 1) {
    const x = (i / 12) * FIELD.width;
    ctx.beginPath();
    ctx.moveTo(FIELD.width / 2 + (x - FIELD.width / 2) * 0.4, FIELD.height);
    ctx.lineTo(x, FIELD.height - 150);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i += 1) {
    const y = FIELD.height - 30 - i * 42;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, world, t) {
  const player = world.player;
  if (world.screen === SCREEN_OVER) return;
  const blink = player.invuln > 0 && Math.floor(t * 12) % 2 === 0;
  if (blink) return;
  const x = player.x;
  const y = player.y;

  // Engine flame, flickering with time.
  const flame = 14 + Math.sin(t * 31) * 4 + Math.sin(t * 57) * 2;
  const flameGradient = ctx.createLinearGradient(x, y + 10, x, y + 10 + flame);
  flameGradient.addColorStop(0, '#ffe45e');
  flameGradient.addColorStop(0.5, '#ff7a3d');
  flameGradient.addColorStop(1, 'rgba(255,77,109,0)');
  ctx.fillStyle = flameGradient;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 10);
  ctx.lineTo(x + 6, y + 10);
  ctx.lineTo(x, y + 10 + flame);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 7);
  ctx.lineTo(0, 11);
  ctx.lineTo(-5, 7);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 5);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (player.shield) {
    ctx.save();
    ctx.strokeStyle = '#7dffb0';
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 6);
    ctx.lineWidth = 2;
    ctx.shadowColor = '#7dffb0';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawEnemy(ctx, enemy, t) {
  const { x, y, radius } = enemy;
  ctx.save();
  ctx.translate(x, y);
  if (enemy.kind === 'drifter') {
    ctx.rotate(Math.sin(enemy.age * 2 + enemy.phase) * 0.25);
    ctx.shadowColor = '#ff4d6d';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * 0.8, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd7de';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'weaver') {
    ctx.rotate(Math.sin(enemy.age * 4) * 0.4);
    ctx.shadowColor = '#ffb02e';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius, radius * 0.7);
    ctx.lineTo(0, radius * 0.2);
    ctx.lineTo(-radius, radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff1cf';
    ctx.beginPath();
    ctx.arc(0, -2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'bulwark') {
    ctx.rotate(enemy.age * 0.5);
    ctx.shadowColor = '#ff8f3d';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#c65f1d';
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd9a8';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c65f1d';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'splitter') {
    ctx.shadowColor = '#7dffb0';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#2fae6e';
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * 0.9, radius * 0.8);
    ctx.lineTo(-radius * 0.9, radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#d8ffe9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.5);
    ctx.lineTo(0, radius * 0.5);
    ctx.stroke();
  } else if (enemy.kind === 'elite') {
    ctx.rotate(enemy.age * 0.3);
    ctx.shadowColor = PALETTE.elite;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = PALETTE.elite;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(199,125,255,0.25)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f0dcff';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a0a4a';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // A hit-point bar on the tough ones, so damage is always readable.
  if ((enemy.kind === 'bulwark' || enemy.kind === 'elite') && enemy.hp > 0) {
    const width = radius * 1.7;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - width / 2, y - radius - 12, width, 5);
    ctx.fillStyle = enemy.kind === 'elite' ? PALETTE.elite : '#ffb02e';
    ctx.fillRect(x - width / 2, y - radius - 12, width * Math.max(0, enemy.hp / enemy.maxHp), 5);
  }
}

function drawBullets(ctx, world) {
  for (const bullet of world.bullets) {
    ctx.save();
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.bullet;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const bullet of world.enemyBullets) {
    ctx.save();
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawShards(ctx, world, t) {
  for (const shard of world.shards) {
    const pulse = 1 + Math.sin(shard.age * 2) * 0.15;
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.age * 0.6);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = PALETTE.shard;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawPowerups(ctx, world, t) {
  const colors = { spread: '#ffe45e', rapid: '#5df2ff', shield: '#7dffb0', life: '#ff8fb0' };
  const labels = { spread: 'S', rapid: 'R', shield: 'O', life: '+' };
  for (const powerup of world.powerups) {
    const bob = Math.sin(t * 4 + powerup.x) * 2;
    ctx.save();
    ctx.translate(powerup.x, powerup.y + bob);
    ctx.shadowColor = colors[powerup.kind];
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(7,3,18,0.85)';
    ctx.strokeStyle = colors[powerup.kind];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colors[powerup.kind];
    ctx.font = `700 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[powerup.kind], 0, 1);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = `700 15px ${FONT}`;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Top strip: a dim bar keeps the score readable over any background.
  ctx.fillStyle = 'rgba(4,1,16,0.55)';
  ctx.fillRect(0, 0, FIELD.width, 64);

  // Lives, counted in the top-left corner as hearts.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 13px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('SHIPS', 22, 20);
  for (let i = 0; i < PLAYER.maxLives; i += 1) {
    drawHeart(ctx, 32 + i * 26, 40, 18, '#ff4d6d', i < world.lives);
  }

  // Score, big and centred at the very top.
  ctx.textAlign = 'center';
  ctx.font = `700 13px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('SCORE', FIELD.width / 2, 20);
  ctx.font = `400 34px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 12;
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 52);
  ctx.shadowBlur = 0;

  // Wave number, top-right.
  ctx.textAlign = 'right';
  ctx.font = `700 13px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('WAVE', FIELD.width - 22, 20);
  ctx.font = `400 30px ${FONT}`;
  ctx.fillStyle = '#ffb02e';
  ctx.fillText(String(world.wave), FIELD.width - 22, 50);

  if (world.screen !== SCREEN_PLAY) return;

  // Combo meter, bottom-left: the risk/reward heart of the scoring.
  if (world.combo > 1) {
    ctx.textAlign = 'left';
    ctx.font = `700 15px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.shard;
    ctx.fillText(`COMBO x${world.combo}`, 22, FIELD.height - 46);
    ctx.fillStyle = 'rgba(125,255,176,0.25)';
    ctx.fillRect(22, FIELD.height - 38, 120, 6);
    ctx.fillStyle = PALETTE.shard;
    ctx.fillRect(22, FIELD.height - 38, 120 * Math.max(0, world.comboTimer / 3), 6);
  }

  // Surge lance status, bottom-right.
  const ready = world.player.surgeTimer <= 0;
  ctx.textAlign = 'right';
  ctx.font = `700 15px ${FONT_BODY}`;
  ctx.fillStyle = ready ? '#ffe45e' : PALETTE.textDim;
  ctx.fillText(ready ? 'SURGE READY — SPACE / CLICK' : 'SURGE CHARGING…', FIELD.width - 22, FIELD.height - 46);
  if (!ready) {
    ctx.fillStyle = 'rgba(255,228,94,0.25)';
    ctx.fillRect(FIELD.width - 142, FIELD.height - 38, 120, 6);
    ctx.fillStyle = '#ffe45e';
    ctx.fillRect(FIELD.width - 142, FIELD.height - 38, 120 * (1 - world.player.surgeTimer / 2.5), 6);
  }

  // Active power-up timers, bottom-centre.
  const timers = [];
  if (world.player.spreadTimer > 0) timers.push(`SPREAD ${Math.ceil(world.player.spreadTimer)}s`);
  if (world.player.rapidTimer > 0) timers.push(`RAPID ${Math.ceil(world.player.rapidTimer)}s`);
  if (world.player.shield) timers.push('SHIELD');
  if (timers.length > 0) {
    ctx.textAlign = 'center';
    ctx.font = `700 14px ${FONT_BODY}`;
    ctx.fillStyle = '#ffe45e';
    ctx.fillText(timers.join('   •   '), FIELD.width / 2, FIELD.height - 22);
  }
}

function drawBanner(ctx, world) {
  if (!world.banner || world.banner.timer <= 0) return;
  const alpha = Math.min(1, world.banner.timer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = `400 44px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 20;
  ctx.fillText(world.banner.title, FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.font = `700 15px ${FONT_BODY}`;
  ctx.fillStyle = '#ffb02e';
  ctx.fillText(world.banner.sub, FIELD.width / 2, 282);
  ctx.restore();
}

function drawTitle(ctx, world, t) {
  ctx.fillStyle = 'rgba(4,1,16,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const pulse = 1 + Math.sin(t * 2.4) * 0.02;
  ctx.save();
  ctx.translate(FIELD.width / 2, 190);
  ctx.scale(pulse, pulse);
  ctx.font = `400 84px ${FONT}`;
  ctx.fillStyle = '#eafcff';
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 34;
  ctx.fillText('GLOWSTORM', 0, 0);
  ctx.restore();
  ctx.shadowBlur = 0;

  ctx.font = `700 18px ${FONT_BODY}`;
  ctx.fillStyle = '#ffb02e';
  ctx.fillText('A NEON ARCADE SHOOTER — FLY, BLAST, CHAIN THE SHARDS', FIELD.width / 2, 232);

  const lines = [
    'ARROWS / WASD or MOUSE — fly the spark-ship',
    'GUNS FIRE ON THEIR OWN — just stay alive',
    'SPACE or CLICK — surge lance, a piercing beam (watch the cooldown)',
    'GRAB GREEN SHARDS to build your combo — a hit breaks it',
    'S  spread shot   •   R  rapid fire   •   O  shield   •   +  an extra ship',
    'Every 5th wave an ELITE arrives and shoots back.',
  ];
  ctx.font = `400 17px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.text;
  lines.forEach((line, i) => {
    ctx.fillText(line, FIELD.width / 2, 300 + i * 30);
  });

  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.font = `400 26px ${FONT}`;
    ctx.fillStyle = '#ffe45e';
    ctx.shadowColor = '#ffe45e';
    ctx.shadowBlur = 16;
    ctx.fillText('PRESS ENTER OR CLICK TO START', FIELD.width / 2, 540);
    ctx.shadowBlur = 0;
  }

  ctx.font = `700 15px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`BEST  ${String(world.best).padStart(6, '0')}      •      P PAUSE      •      M MUTE`, FIELD.width / 2, 590);
  ctx.fillText('An original game — its art, sound and code were made for this bounty.', FIELD.width / 2, 620);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(4,1,16,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.font = `400 64px ${FONT}`;
  ctx.fillStyle = '#ff4d6d';
  ctx.shadowColor = '#ff4d6d';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', FIELD.width / 2, 210);
  ctx.shadowBlur = 0;

  ctx.font = `700 16px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 280);
  ctx.font = `400 64px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 18;
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 348);
  ctx.shadowBlur = 0;

  ctx.font = `700 18px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`BEST  ${String(world.best).padStart(6, '0')}`, FIELD.width / 2, 400);
  ctx.fillStyle = '#ffb02e';
  ctx.fillText(`WAVES SURVIVED  ${world.wave}      •      ENEMIES DOWNED  ${world.stats.kills}`, FIELD.width / 2, 436);

  ctx.font = `400 15px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('The storm keeps the score. Fly again and beat it.', FIELD.width / 2, 480);

  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.font = `400 24px ${FONT}`;
    ctx.fillStyle = '#ffe45e';
    ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 540);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4,1,16,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `400 52px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 20;
  ctx.fillText('PAUSED', FIELD.width / 2, 360);
  ctx.shadowBlur = 0;
  ctx.font = `700 16px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('PRESS P TO KEEP FLYING', FIELD.width / 2, 400);
}

/** Draw one frame of `world` at time `t` (seconds). */
export function renderWorld(ctx, world, t) {
  ctx.save();
  if (world.shake > 0) {
    const magnitude = world.shake * 0.5;
    ctx.translate(Math.sin(t * 91) * magnitude, Math.cos(t * 83) * magnitude);
  }
  drawBackground(ctx, world, t);
  for (const enemy of world.enemies) drawEnemy(ctx, enemy, t);
  drawShards(ctx, world, t);
  drawPowerups(ctx, world, t);
  drawBullets(ctx, world);
  drawPlayer(ctx, world, t);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();

  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world, t);
  if (world.screen === SCREEN_OVER) drawGameOver(ctx, world);
  if (world.paused && world.screen === SCREEN_PLAY) drawPaused(ctx);
}
