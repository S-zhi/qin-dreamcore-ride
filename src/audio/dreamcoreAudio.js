/**
 * Chinese Dreamcore Kiddie-Ride Web Audio Synthesizer + Xianyang Palace Hall Convolution Reverb
 * Simulates a weathered 2000s supermarket coin-op piezo/YM-chip speaker echoing inside a vast stone palace.
 */

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00,
  REST: 0,
};

// Track 0: Classic Chinese Kiddie-Ride Chant ("爸爸的妈妈叫奶奶..." bouncy nursery melody)
const TRACK_FAMILY_SONG = {
  bpm: 132,
  melody: [
    // "爸 爸 的 妈 妈 叫 什 么？"
    ['G4', 0.5], ['G4', 0.5], ['E4', 0.5], ['G4', 0.5], ['A4', 0.5], ['A4', 0.5], ['G4', 1.0],
    // "爸 爸 的 妈 妈 叫 奶 奶！"
    ['E5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['D5', 0.5], ['E5', 0.5], ['C5', 1.0],
    // "爸 爸 的 爸 爸 叫 什 么？"
    ['G4', 0.5], ['G4', 0.5], ['E4', 0.5], ['G4', 0.5], ['A4', 0.5], ['A4', 0.5], ['G4', 1.0],
    // "爸 爸 的 爸 爸 叫 爷 爷！"
    ['D5', 0.5], ['D5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['A4', 0.5], ['C5', 1.0],
    // Joyful toy calliope turnaround
    ['E5', 0.5], ['G5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['D5', 0.5], ['E5', 1.0],
    ['D5', 0.5], ['C5', 0.5], ['A4', 0.5], ['G4', 0.5], ['C5', 1.0], ['C5', 0.5], ['REST', 0.5],
  ],
};

// Track 1: Cheerful Pentatonic Goat-Meadow Cartoon Theme (梦核喜羊羊风欢快儿歌变奏)
const TRACK_PLEASANT_DREAM = {
  bpm: 126,
  melody: [
    ['C5', 0.5], ['D5', 0.5], ['E5', 0.75], ['G5', 0.25], ['E5', 0.5], ['D5', 0.5], ['C5', 1.0],
    ['A4', 0.5], ['C5', 0.5], ['D5', 0.5], ['E5', 0.5], ['D5', 1.5], ['REST', 0.5],
    ['E5', 0.5], ['G5', 0.5], ['A5', 0.75], ['G5', 0.25], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['D5', 0.5],
    ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['A4', 0.5], ['C5', 1.5], ['REST', 0.5],
  ],
};

const TRACKS = [TRACK_FAMILY_SONG, TRACK_PLEASANT_DREAM];

export class DreamcoreKiddieAudio {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.trackIndex = 0;
    this.volume = 0.65;
    this.dreamcoreWarble = 0.55; // 0 = clean, 1 = eerie liminal pitch drift + heavy palace echo
    this.stepTimer = null;
    this.noteIdx = 0;
    this.beatCounter = 0;
  }

  _initContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);

    // Cheap 2000s plastic piezo speaker EQ chain
    this.speakerHighpass = this.ctx.createBiquadFilter();
    this.speakerHighpass.type = 'highpass';
    this.speakerHighpass.frequency.value = 330;

    this.speakerBoxPeak = this.ctx.createBiquadFilter();
    this.speakerBoxPeak.type = 'peaking';
    this.speakerBoxPeak.frequency.value = 1480;
    this.speakerBoxPeak.Q.value = 2.1;
    this.speakerBoxPeak.gain.value = 6.5;

    this.speakerLowpass = this.ctx.createBiquadFilter();
    this.speakerLowpass.type = 'lowpass';
    this.speakerLowpass.frequency.value = 3900;

    this.speakerHighpass.connect(this.speakerBoxPeak);
    this.speakerBoxPeak.connect(this.speakerLowpass);

    // Dry speaker path + Wet Cavernous Xianyang Palace Stone Hall Reverb!
    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.58;

    this.wetGain = this.ctx.createGain();
    this.wetGain.gain.value = 0.52;

    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = this._buildPalaceImpulseResponse(2.85, 2.6);

    this.speakerLowpass.connect(this.dryGain);
    this.dryGain.connect(this.masterGain);

    this.speakerLowpass.connect(this.convolver);
    this.convolver.connect(this.wetGain);
    this.wetGain.connect(this.masterGain);
  }

  _buildPalaceImpulseResponse(durationSec, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Early stone pillar slap-back reflections + smooth cavernous decay tail
        const earlyEcho =
          i === Math.floor(rate * 0.042) || i === Math.floor(rate * 0.089) ? 0.55 : 1.0;
        const env = Math.pow(1 - t, decay) * earlyEcho;
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    return impulse;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setDreamcoreAmount(amount) {
    this.dreamcoreWarble = Math.max(0, Math.min(1, amount));
    if (this.wetGain && this.dryGain && this.ctx) {
      this.wetGain.gain.setTargetAtTime(0.24 + this.dreamcoreWarble * 0.52, this.ctx.currentTime, 0.08);
      this.dryGain.gain.setTargetAtTime(0.75 - this.dreamcoreWarble * 0.25, this.ctx.currentTime, 0.08);
    }
  }

  setTrack(idx) {
    this.trackIndex = idx % TRACKS.length;
    this.noteIdx = 0;
    this.beatCounter = 0;
  }

  async start() {
    this._initContext();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    if (this.isPlaying) return;
    this.isPlaying = true;
    this._scheduleNextNote();
  }

  stop() {
    this.isPlaying = false;
    if (this.stepTimer) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  /**
   * Metallic 1-Yuan Coin Clink + Cheerful Arcade Chime!
   */
  async playCoinInsert() {
    this._initContext();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    // Metallic coin drop clink (two high inharmonic sine partials)
    for (const [f, delay] of [
      [2680, 0],
      [4120, 0.045],
      [3450, 0.11],
    ]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + delay);
      gain.gain.setValueAtTime(0.28, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + delay);
      osc.stop(now + delay + 0.15);
    }

    // Happy ascending kiddie-ride startup arpeggio (C5 - E5 - G5 - C6)
    const arp = [523.25, 659.25, 783.99, 1046.5];
    arp.forEach((freq, idx) => {
      const t = now + 0.18 + idx * 0.085;
      this._triggerToyVoice(freq, t, 0.14, 'square', 0.22);
    });

    if (!this.isPlaying) {
      this.start();
    }
  }

  _triggerToyVoice(freq, startTime, durSec, type = 'square', peakGain = 0.18) {
    if (!this.ctx || freq <= 0) return;

    // Dreamcore tape wow-and-flutter detune drift
    const wowCents =
      Math.sin(startTime * 2.3) * 18 * this.dreamcoreWarble +
      Math.cos(startTime * 6.7) * 7 * this.dreamcoreWarble;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc1.type = type;
    osc2.type = 'triangle';

    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 2.0, startTime); // Bright toy calliope octave harmonic
    osc1.detune.setValueAtTime(wowCents, startTime);
    osc2.detune.setValueAtTime(wowCents + 6, startTime);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.28;

    env.gain.setValueAtTime(0.001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.45, startTime + durSec * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + durSec);

    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    env.connect(this.speakerHighpass);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + durSec + 0.02);
    osc2.stop(startTime + durSec + 0.02);
  }

  _triggerToyAccompaniment(startTime, beatDuration, stepCount) {
    if (!this.ctx) return;
    // Bouncy oom-pah bass + toy percussion
    const bassRoots = [NOTE_FREQ.C3, NOTE_FREQ.G3, NOTE_FREQ.A3, NOTE_FREQ.G3];
    const bassFreq = bassRoots[stepCount % bassRoots.length];

    const bassOsc = this.ctx.createOscillator();
    const bassGain = this.ctx.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.setValueAtTime(bassFreq * 2, startTime);
    bassGain.gain.setValueAtTime(0.14, startTime);
    bassGain.gain.exponentialRampToValueAtTime(0.001, startTime + beatDuration * 0.75);
    bassOsc.connect(bassGain);
    bassGain.connect(this.speakerHighpass);
    bassOsc.start(startTime);
    bassOsc.stop(startTime + beatDuration * 0.8);

    // Toy hi-hat / snare noise tick on off-beats
    if (stepCount % 2 === 1) {
      const bufLen = Math.floor(this.ctx.sampleRate * 0.05);
      const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const arr = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        arr[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.3));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = noiseBuf;
      const g = this.ctx.createGain();
      g.gain.value = 0.09;
      src.connect(g);
      g.connect(this.speakerHighpass);
      src.start(startTime);
    }
  }

  _scheduleNextNote() {
    if (!this.isPlaying || !this.ctx) return;

    const track = TRACKS[this.trackIndex];
    const beatSec = 60 / track.bpm;
    const [noteName, beats] = track.melody[this.noteIdx];
    const durSec = beats * beatSec;
    const now = this.ctx.currentTime + 0.02;

    const freq = NOTE_FREQ[noteName] || 0;
    if (freq > 0) {
      this._triggerToyVoice(freq, now, durSec * 0.92, 'square', 0.17);
    }
    this._triggerToyAccompaniment(now, beatSec * 0.5, this.beatCounter++);

    this.noteIdx = (this.noteIdx + 1) % track.melody.length;
    this.stepTimer = setTimeout(() => this._scheduleNextNote(), durSec * 1000);
  }
}
