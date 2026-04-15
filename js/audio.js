/**
 * Audio - Motor de sonido procedural (Web Audio API)
 * Genera SFX y música sin archivos externos.
 * Uso: Audio.init() al primer clic, luego Audio.playShoot(), etc.
 */
export const Audio = {
  ctx: null,
  masterGain: null,
  bgmInterval: null,
  initialized: false,

  init() {
    if (this.initialized) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.4;
    this.masterGain.connect(this.ctx.destination);
    this.initialized = true;
  },

  _tone({ freq, type = "sine", duration = 0.12, vol = 0.6 }) {
    if (!this.initialized) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.01,
      this.ctx.currentTime + duration,
    );
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  },

  _noise({ duration = 0.15, vol = 0.5, filterFreq = 800 }) {
    if (!this.initialized) return;
    const size = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = filterFreq;
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.01,
      this.ctx.currentTime + duration,
    );
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
    src.stop(this.ctx.currentTime + duration);
  },

  // SFX
  playShoot() {
    this._tone({ freq: 880, type: "square", duration: 0.08, vol: 0.3 });
  },
  playHit() {
    this._noise({ duration: 0.1, vol: 0.4, filterFreq: 600 });
  },
  playExplosion() {
    this._noise({ duration: 0.35, vol: 0.7, filterFreq: 300 });
  },
  playBossExp() {
    this._noise({ duration: 0.6, vol: 0.9, filterFreq: 200 });
    this._tone({ freq: 120, type: "sawtooth", duration: 0.4, vol: 0.5 });
  },
  playPlace() {
    this._tone({ freq: 660, type: "sine", duration: 0.1, vol: 0.4 });
  },
  playUndo() {
    this._tone({ freq: 330, type: "sine", duration: 0.12, vol: 0.3 });
  },
  playClick() {
    this._tone({ freq: 550, type: "sine", duration: 0.07, vol: 0.3 });
  },
  playWave() {
    [220, 330, 440].forEach((f, i) =>
      setTimeout(
        () => this._tone({ freq: f, type: "square", duration: 0.15, vol: 0.4 }),
        i * 80,
      ),
    );
  },
  playVictory() {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(
        () => this._tone({ freq: f, type: "sine", duration: 0.3, vol: 0.5 }),
        i * 140,
      ),
    );
  },
  playDefeat() {
    [440, 330, 220, 165].forEach((f, i) =>
      setTimeout(
        () =>
          this._tone({ freq: f, type: "sawtooth", duration: 0.35, vol: 0.5 }),
        i * 160,
      ),
    );
  },
  playCastle() {
    this._tone({ freq: 200, type: "sawtooth", duration: 0.3, vol: 0.6 });
    this._noise({ duration: 0.3, vol: 0.5, filterFreq: 400 });
  },

  // BGM minimalista
  startMenuBGM() {
    if (!this.initialized || this.bgmInterval) return;
    const notes = [261, 329, 392, 329, 261, 220, 261, 329];
    let i = 0;
    this.bgmInterval = setInterval(() => {
      this._tone({
        freq: notes[i % notes.length],
        type: "sine",
        duration: 0.4,
        vol: 0.12,
      });
      i++;
    }, 500);
  },

  startGameBGM() {
    this.stopBGM();
    if (!this.initialized) return;
    const notes = [220, 277, 330, 220, 196, 247, 294, 196];
    let i = 0;
    this.bgmInterval = setInterval(() => {
      this._tone({
        freq: notes[i % notes.length],
        type: "square",
        duration: 0.25,
        vol: 0.08,
      });
      i++;
    }, 350);
  },

  stopBGM() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  },
};
