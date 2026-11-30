// EMBERVEIL — audio.js: WebAudio oscillator saja, tanpa file suara. M = mute.
export class AudioSys {
  constructor() {
    this.ctx = null; this.muted = false; this.drone = null;
  }
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
  tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (this.muted) return;
    const ctx = this.ensure(); if (!ctx) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  pickup() { this.tone(880, 0.12, 'sine', 0.12); this.tone(1320, 0.1, 'sine', 0.08); }
  craft() { this.tone(523, 0.15, 'triangle', 0.12); this.tone(659, 0.15, 'triangle', 0.12); this.tone(784, 0.25, 'triangle', 0.12); }
  hit() { this.tone(140, 0.12, 'square', 0.1, 70); }
  fail() { this.tone(220, 0.2, 'sawtooth', 0.08, 110); }
  burst() { this.tone(300, 0.5, 'sine', 0.14, 1800); }
  die() { this.tone(400, 0.35, 'sine', 0.1, 60); }
  // Drone malam: dua oscillator pelan, dibuat sekali, gain mengikuti fase.
  setNightDrone(on) {
    if (this.muted) on = false;
    const ctx = this.ensure(); if (!ctx) return;
    if (on && !this.drone) {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o1.type = 'sine'; o1.frequency.value = 55;
      o2.type = 'sine'; o2.frequency.value = 55.7;
      g.gain.value = 0.025;
      o1.connect(g); o2.connect(g); g.connect(ctx.destination);
      o1.start(); o2.start();
      this.drone = { o1, o2, g };
    } else if (!on && this.drone) {
      try { this.drone.o1.stop(); this.drone.o2.stop(); } catch (e) {}
      this.drone = null;
    }
  }
}
