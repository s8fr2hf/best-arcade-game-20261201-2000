// GLOWSTORM tuning: every number that shapes how the game feels lives here, so the
// rules can be read in one place and the world code stays about behaviour, not magic numbers.
export const FIELD = { width: 960, height: 720 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 14,
  speed: 360,
  fireInterval: 0.16,
  rapidInterval: 0.085,
  surgeCooldown: 2.5,
  surgeDamage: 8,
  surgeWidth: 30,
  lives: 3,
  maxLives: 5,
  invulnSeconds: 2,
  topMargin: 90,
  bottomMargin: 46,
};

export const BULLET = { radius: 4, speed: 660 };
export const ENEMY_BULLET = { radius: 5, speed: 250 };

export const COMBO = { windowSeconds: 3, max: 8, shardValue: 10 };

export const WAVE = {
  baseCount: 5,
  perWave: 2,
  maxCount: 28,
  spawnIntervalStart: 0.9,
  spawnIntervalStep: 0.05,
  spawnIntervalMin: 0.35,
  clearBonus: 100,
  breatherSeconds: 2.5,
};

// Enemy kinds: each one is a shape, a speed, a score and a job in the wave.
export const ENEMY_KINDS = {
  drifter: { hp: 1, radius: 16, score: 50, speed: 62, shards: 1 },
  weaver: { hp: 1, radius: 14, score: 100, speed: 96, shards: 1 },
  bulwark: { hp: 3, radius: 26, score: 150, speed: 38, shards: 3 },
  splitter: { hp: 2, radius: 17, score: 120, speed: 74, shards: 2 },
  elite: { hp: 22, radius: 42, score: 1000, speed: 46, shards: 6 },
};

export const POWERUP = {
  dropChance: 0.12,
  fallSpeed: 72,
  spreadSeconds: 12,
  rapidSeconds: 10,
};

export const PALETTE = {
  background: '#070312',
  nebulaA: '#1b0f3d',
  nebulaB: '#0d2b45',
  grid: '#1d2f66',
  player: '#5df2ff',
  playerCore: '#eafcff',
  bullet: '#ffe45e',
  shard: '#7dffb0',
  text: '#f2f6ff',
  textDim: '#8fa3d9',
  danger: '#ff4d6d',
  warning: '#ffb02e',
  elite: '#c77dff',
};
