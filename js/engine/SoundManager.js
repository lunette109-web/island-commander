/**
 * Zero-dependency Web Audio API sound effects and ambient background music.
 */
export class SoundManager {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.musicInterval = null;
    this.noteIndex = 0;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  startMusic() {
    if (!this.enabled || this.musicInterval) return;
    this._ensureContext();
    const notes = [196, 246.94, 293.66, 246.94, 220, 261.63, 329.63, 261.63];
    this.musicInterval = setInterval(() => {
      if (!this.enabled || !this.ctx) return;
      const freq = notes[this.noteIndex % notes.length];
      this.noteIndex += 1;
      this._playTone(freq, 0.45, 'sine', 0.035);
    }, 650);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  playSelect() {
    if (!this.enabled) return;
    this._ensureContext();
    this._playTone(520, 0.07, 'triangle', 0.08);
  }

  playMove() {
    if (!this.enabled) return;
    this._ensureContext();
    this._playTone(392, 0.09, 'sine', 0.07);
  }

  playCannon() {
    if (!this.enabled) return;
    this._ensureContext();
    this._playTone(130, 0.14, 'sawtooth', 0.09, 55);
  }

  playCapture() {
    if (!this.enabled) return;
    this._ensureContext();
    this._playTone(440, 0.14, 'triangle', 0.1);
    setTimeout(() => this._playTone(554.37, 0.18, 'triangle', 0.1), 90);
    setTimeout(() => this._playTone(659.25, 0.25, 'triangle', 0.1), 180);
  }

  playVictory() {
    if (!this.enabled) return;
    this._ensureContext();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      setTimeout(() => this._playTone(freq, 0.3, 'triangle', 0.11), idx * 110);
    });
  }

  _playTone(freq, duration, type = 'sine', volume = 0.08, endFreq = null) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }
}
