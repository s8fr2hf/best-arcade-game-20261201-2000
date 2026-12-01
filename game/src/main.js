// GLOWSTORM's bootstrap: fit the canvas to the window, run the fixed-step loop, wire
// input to the world and sound to the events. With ?shot= in the URL it stages one
// deterministic scene instead, renders a single frame and stops — that is how the
// screenshots are taken, from the game's own code, in a real browser.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, resetWorld, startRun, stepWorld, EVENT_OVER } from './world.js';
import { renderWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;

const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(seed);
try {
  const saved = Number.parseInt(window.localStorage.getItem('glowstorm-best') ?? '0', 10);
  if (Number.isFinite(saved) && saved > 0) world.best = saved;
} catch {
  // No storage where this runs: the best score just lives for the session.
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const width = Math.round(FIELD.width * scale);
  const height = Math.round(FIELD.height * scale);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

function readControl() {
  let moveX = 0;
  let moveY = 0;
  if (input.isDown('arrowleft') || input.isDown('a')) moveX -= 1;
  if (input.isDown('arrowright') || input.isDown('d')) moveX += 1;
  if (input.isDown('arrowup') || input.isDown('w')) moveY -= 1;
  if (input.isDown('arrowdown') || input.isDown('s')) moveY += 1;
  return {
    moveX,
    moveY,
    surge: input.isDown(' ') || input.mouse.down,
    useMouse: input.mouse.active && moveX === 0 && moveY === 0,
    mouseX: input.mouse.x,
    mouseY: input.mouse.y,
  };
}

const sfx = {
  shoot: () => audio.shoot(),
  surge: () => audio.surge(),
  enemyHit: () => audio.enemyHit(),
  explosion: () => audio.explosion(),
  shard: (combo) => audio.shard(combo),
  powerup: () => audio.powerup(),
  waveClear: () => audio.waveClear(),
  gameOver: () => {
    audio.gameOver();
    audio.stopMusic();
    try {
      window.localStorage.setItem('glowstorm-best', String(world.best));
    } catch {
      // Best score stays in memory when storage is unavailable.
    }
  },
};

const shotName = params.get('shot');
if (shotName) {
  // Screenshot mode: stage the scene, draw one frame, and say so.
  resetWorld(world, seed);
  const staged = stageShot(shotName, world);
  renderWorld(ctx, world, world.time);
  window.__shotReady = true;
  window.__shotInfo = { screen: staged.screen, score: world.score, wave: world.wave, lives: world.lives, enemies: world.enemies.length, time: world.time };
} else {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, 0.1);
    last = now;
    accumulator += elapsed;

    if (input.wasPressed('enter')) {
      audio.ensure();
      if (world.screen === 'title') {
        startRun(world);
        audio.startMusic();
      }
    }
    if (input.wasClicked()) {
      audio.ensure();
      if (world.screen === 'title') {
        startRun(world);
        audio.startMusic();
      }
    }
    if (input.wasPressed('r') && world.screen === 'over') {
      audio.ensure();
      startRun(world);
      audio.startMusic();
    }
    if (input.wasPressed('p') && world.screen === 'play') world.paused = !world.paused;
    if (input.wasPressed('m')) audio.toggleMute();

    while (accumulator >= STEP) {
      accumulator -= STEP;
      const over = stepWorld(world, STEP, readControl(), sfx);
      if (over & EVENT_OVER) {
        // The run ended inside the step; the game-over screen draws below.
      }
    }
    renderWorld(ctx, world, world.time);
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
