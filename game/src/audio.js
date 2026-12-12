// Procedural garden sounds with WebAudio: no audio files, no network.
// A soft birdsong-ish arpeggio under play, bright chimes for coins and the
// key, a thud when caught and a little fanfare at the fountain gate.

export class GardenAudio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.ambientTimer = 0;
  }

  wake() {
    if (!this.context) {
      const Factory = window.AudioContext || window.webkitAudioContext;
      if (Factory) this.context = new Factory();
    }
    if (this.context && this.context.state === 'suspended') this.context.resume();
  }

  tone(freq, delay, length, type = 'sine', volume = 0.12) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(this.context.destination);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  chirp() {
    if (!this.context || this.muted) return;
    const base = 2100 + Math.random() * 900;
    this.tone(base, 0, 0.12, 'sine', 0.035);
    this.tone(base * 1.25, 0.13, 0.1, 'sine', 0.03);
    this.tone(base * 1.1, 0.25, 0.14, 'sine', 0.028);
  }

  // Called every frame while playing; schedules an occasional bird.
  ambience(dt) {
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 2.6 + Math.random() * 3.4;
      this.chirp();
    }
  }

  coin() {
    this.tone(1318, 0, 0.14, 'triangle', 0.14);
    this.tone(1760, 0.07, 0.2, 'triangle', 0.12);
  }

  key() {
    [784, 988, 1175, 1568].forEach((freq, i) => this.tone(freq, i * 0.09, 0.26, 'triangle', 0.14));
  }

  sunflower() {
    [523, 659, 784].forEach((freq, i) => this.tone(freq, i * 0.08, 0.3, 'sine', 0.13));
    this.tone(1568, 0.26, 0.4, 'sine', 0.07);
  }

  locked() {
    this.tone(220, 0, 0.16, 'square', 0.05);
    this.tone(185, 0.14, 0.22, 'square', 0.05);
  }

  caught() {
    this.tone(392, 0, 0.2, 'sawtooth', 0.07);
    this.tone(311, 0.16, 0.24, 'sawtooth', 0.07);
    this.tone(233, 0.34, 0.36, 'sawtooth', 0.07);
  }

  step() {
    this.tone(340 + Math.random() * 60, 0, 0.05, 'sine', 0.018);
  }

  win() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach(
      (freq, i) => this.tone(freq, i * 0.13, 0.34, 'triangle', 0.15),
    );
  }

  over() {
    [440, 415, 392, 330].forEach((freq, i) => this.tone(freq, i * 0.2, 0.4, 'triangle', 0.12));
  }

  click() {
    this.tone(880, 0, 0.08, 'triangle', 0.08);
  }
}
