// Web Audio API Sound System for Color Switch
export class SoundFX {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  constructor() {
    // Lazy initialized on first user interaction
  }

  public init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public toggleMute(): boolean {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  public jump() {
    if (!this.enabled) return;
    this.playTone(450, 600, 0.08, 'sine', 0.2);
  }

  public star() {
    if (!this.enabled) return;
    this.playTone(800, 1300, 0.18, 'triangle', 0.28);
    // Add an extra high harmonic chime
    setTimeout(() => {
      if (this.enabled) {
        this.playTone(1300, 1750, 0.12, 'sine', 0.2);
      }
    }, 40);
  }

  public switchColor() {
    if (!this.enabled) return;
    this.playTone(300, 850, 0.2, 'sawtooth', 0.18);
  }

  public gameOver() {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(45, this.ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.35);
    } catch {
      // Audio context might be restricted
    }
  }

  public click() {
    if (!this.enabled) return;
    this.playTone(600, 400, 0.05, 'sine', 0.1);
  }

  private playTone(
    fStart: number,
    fEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.2
  ) {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(fEnd, this.ctx.currentTime + duration);
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Audio context guard
    }
  }
}

export const sound = new SoundFX();
