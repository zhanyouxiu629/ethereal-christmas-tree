/**
 * Procedural crystal music-box / celesta ambience using Web Audio API.
 * Plays a gentle, dreamy winter melody with soft delay reverb—no external MP3s required.
 */
export class MusicBoxAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private playing = false;

  // Ethereal music-box arpeggio + Silent Night motif (Hz)
  private readonly notes = [
    392.0, 440.0, 392.0, 329.63, // G4 A4 G4 E4
    392.0, 440.0, 392.0, 329.63, // G4 A4 G4 E4
    587.33, 587.33, 493.88, 0,   // D5 D5 B4 -
    523.25, 523.25, 392.0, 0,    // C5 C5 G4 -
    440.0, 440.0, 523.25, 493.88, 440.0, // A4 A4 C5 B4 A4
    392.0, 440.0, 392.0, 329.63, // G4 A4 G4 E4
    587.33, 587.33, 659.25, 587.33, 493.88, 523.25, 659.25, 0, // D5 D5 E5 D5 B4 C5 E5 -
  ];

  public isPlaying(): boolean {
    return this.playing;
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
    } else {
      this.start();
    }
    return this.playing;
  }

  public start(): void {
    if (this.playing) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.22;

      // Soft delay for dreamy spatial echo
      const delay = this.ctx.createDelay(1.0);
      delay.delayTime.value = 0.36;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.35;

      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
      this.delayNode = delay;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.playing = true;
    this.timerId = window.setInterval(() => this.playNextNote(), 480);
  }

  private delayNode: DelayNode | null = null;

  private playNextNote(): void {
    if (!this.ctx || !this.masterGain || !this.playing) return;
    const freq = this.notes[this.step % this.notes.length];
    this.step++;
    if (freq <= 0) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, now);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.14, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.42, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

    osc.connect(env);
    harm.connect(harmGain);
    harmGain.connect(env);

    env.connect(this.masterGain);
    if (this.delayNode) {
      env.connect(this.delayNode);
    }

    osc.start(now);
    harm.start(now);
    osc.stop(now + 1.65);
    harm.stop(now + 1.65);
  }

  public stop(): void {
    this.playing = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}
