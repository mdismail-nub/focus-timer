import type { SoundId } from '../types';

type SoundListener = (playingSound: SoundId | null) => void;

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private currentSound: SoundId | null = null;
  private previewTimeout: number | null = null;
  private listeners = new Set<SoundListener>();

  public subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener(this.currentSound);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
      return buffer;
    }

    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 3.2;
    }
    return buffer;
  }

  public start(soundId: SoundId, volume = 0.5, muted = false): void {
    if (muted) {
      this.stop();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopInternal();
    this.currentSound = soundId;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0.01, Math.min(1, volume)) * 0.35, ctx.currentTime);
    masterGain.connect(ctx.destination);
    this.gainNode = masterGain;

    const noiseType: Record<SoundId, 'white' | 'pink' | 'brown'> = {
      rain: 'pink',
      forest: 'pink',
      whitenoise: 'white',
      fireplace: 'brown',
      ocean: 'brown',
    };

    const source = ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer(ctx, noiseType[soundId]);
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    if (soundId === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.5;
    } else if (soundId === 'forest') {
      filter.type = 'lowpass';
      filter.frequency.value = 780;
    } else if (soundId === 'fireplace') {
      filter.type = 'lowpass';
      filter.frequency.value = 420;
    } else if (soundId === 'ocean') {
      filter.type = 'lowpass';
      filter.frequency.value = 540;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 3400;
    }

    source.connect(filter);
    filter.connect(masterGain);
    source.start();
    this.activeNodes.push(source, filter, masterGain);
    this.notify();
  }

  public setVolume(volume: number, muted: boolean): void {
    if (muted) {
      this.stop();
      return;
    }
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(
        Math.max(0.01, Math.min(1, volume)) * 0.35,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public togglePreview(soundId: SoundId, volume = 0.55): void {
    if (this.currentSound === soundId) {
      this.stop();
      return;
    }
    this.preview(soundId, volume);
  }

  public preview(soundId: SoundId, volume = 0.55): void {
    if (this.previewTimeout !== null) {
      window.clearTimeout(this.previewTimeout);
      this.previewTimeout = null;
    }
    this.start(soundId, volume, false);
    this.previewTimeout = window.setTimeout(() => {
      this.stop();
      this.previewTimeout = null;
    }, 3000);
  }

  public playCompletionChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.12;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  }

  private stopInternal(): void {
    if (this.previewTimeout !== null) {
      window.clearTimeout(this.previewTimeout);
      this.previewTimeout = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    }
    this.activeNodes = [];
    this.gainNode = null;
    this.currentSound = null;
  }

  public stop(): void {
    const hadSound = this.currentSound !== null;
    this.stopInternal();
    if (hadSound) {
      this.notify();
    }
  }

  public getCurrentSound(): SoundId | null {
    return this.currentSound;
  }
}

export const soundEngine = new AmbientSoundEngine();
