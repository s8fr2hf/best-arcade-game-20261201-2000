// All sound is synthesised with WebAudio: no audio files, nothing fetched. The audio
// context only starts on a real player gesture; screenshot scenes never start it, so the
// game stays silent (and deterministic) while staging a frame.
export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A minor-key bass pulse that walks under the action; the step index is the song.
  const BASS_LINE = [55, 0, 55, 65.41, 0, 55, 49, 58.27, 0, 55, 65.41, 73.42, 0, 65.41, 58.27, 49];

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      const length = Math.floor(ctx.sampleRate * 0.5);
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
      return false;
    }
    return true;
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noise(duration, volume, lowpass) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  return {
    ensure,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    shoot() {
      tone(880, 0.07, 'square', 0.045, 440);
    },
    surge() {
      tone(180, 0.28, 'sawtooth', 0.12, 1400);
      noise(0.2, 0.08, 3200);
    },
    enemyHit() {
      tone(220, 0.06, 'triangle', 0.08, 110);
    },
    explosion() {
      noise(0.45, 0.22, 900);
      tone(120, 0.35, 'sine', 0.16, 40);
    },
    shard(combo) {
      const base = 660 * Math.pow(1.059463, Math.min(combo, 12));
      tone(base, 0.12, 'sine', 0.09);
      tone(base * 2, 0.08, 'sine', 0.04);
    },
    powerup() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.14, 'triangle', 0.1), i * 70);
      });
    },
    waveClear() {
      [392, 523, 659, 784].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.18, 'triangle', 0.1), i * 90);
      });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.32, 'sawtooth', 0.09), i * 160);
      });
    },
    startMusic() {
      if (!ctx || musicTimer) return;
      musicStep = 0;
      musicTimer = setInterval(() => {
        if (muted || !ctx) return;
        const freq = BASS_LINE[musicStep % BASS_LINE.length];
        musicStep += 1;
        if (freq > 0) tone(freq, 0.22, 'triangle', 0.07);
      }, 250);
    },
    stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
