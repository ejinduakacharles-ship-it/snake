/**
 * S.N.A.K.E. Audio Engine
 * Uses the Web Audio API to synthesize sleek, high-fidelity corporate and system tone effects.
 * No external media assets are required, facilitating fully offline PWA capabilities.
 */

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted: boolean = false;

  private init() {
    if (this.ctx) return;
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) return;
      
      this.ctx = new AudioCtxClass();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.15, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    } catch (e) {
      console.warn('Web Audio API is not supported on this client device:', e);
    }
  }

  /**
   * Resumes the AudioContext if it was suspended (browser autoplay policy)
   */
  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch((err) => console.log('AudioContext resume failed:', err));
    }
  }

  setMute(mute: boolean) {
    this.muted = mute;
    this.init();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(mute ? 0 : 0.15, this.ctx.currentTime);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  /**
   * Play a brief tactical dashboard tick (setting changed or navigation click)
   */
  playTick() {
    this.resume();
    if (!this.ctx || this.muted) return;
    this.playToneAt(880, 'sine', 0.005, 0.05, this.ctx.currentTime, 0.08);
  }

  /**
   * Play high-value data acquisition tone (gaining score/eating packet)
   * A beautiful two-tone chime (perfect fifth/octave ratio)
   */
  playSuccess() {
    this.resume();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    // F#5 -> B5 (Sleek chime)
    this.playToneAt(739.99, 'sine', 0.01, 0.15, t, 0.12);
    this.playToneAt(987.77, 'sine', 0.01, 0.28, t + 0.05, 0.10);
  }

  /**
   * Play system alarm tone when colliding or ending the game
   * Descending warning buzz
   */
  playCrash() {
    this.resume();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.5);
    
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.linearRampToValueAtTime(0.001, t + 0.5);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start(t);
    osc.stop(t + 0.5);
  }

  /**
   * Play startup system acceleration tone (starting game)
   * Fast major arpeggio
   */
  playBoot() {
    this.resume();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    // G major arpeggio
    this.playToneAt(392.00, 'triangle', 0.05, 0.15, t, 0.12); // G4
    this.playToneAt(493.88, 'triangle', 0.05, 0.15, t + 0.06, 0.12); // B4
    this.playToneAt(587.33, 'triangle', 0.05, 0.15, t + 0.12, 0.12); // D5
    this.playToneAt(783.99, 'sine', 0.03, 0.35, t + 0.18, 0.15); // G5
  }

  /**
   * Play system pause or resume tone
   */
  playPause(isPausing: boolean) {
    this.resume();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    if (isPausing) {
      this.playToneAt(587.33, 'sine', 0.01, 0.15, t, 0.12);
      this.playToneAt(392.00, 'sine', 0.01, 0.25, t + 0.07, 0.12);
    } else {
      this.playToneAt(392.00, 'sine', 0.01, 0.15, t, 0.12);
      this.playToneAt(587.33, 'sine', 0.01, 0.25, t + 0.07, 0.12);
    }
  }

  private playToneAt(
    freq: number,
    type: OscillatorType,
    attack: number,
    duration: number,
    startTime: number,
    volume: number = 0.15
  ) {
    if (!this.ctx || !this.masterGain) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start(startTime);
    osc.stop(startTime + duration);
  }
}

export const sysAudio = new AudioEngine();
