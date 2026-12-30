import type {TileMark} from '../types/game';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  endFrequency?: number,
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playMarkSound(mark: TileMark, enabled: boolean) {
  if (!enabled) return;
  switch (mark) {
    case 'correct':
      playTone(520, 0.11, 'triangle', 0.065, 680);
      break;
    case 'wrong':
      playTone(230, 0.14, 'sawtooth', 0.035, 165);
      break;
    case 'flag':
      playTone(410, 0.08, 'sine', 0.05, 460);
      break;
    case 'unmarked':
      playTone(320, 0.06, 'sine', 0.035, 260);
      break;
  }
}

export function playShuffleSound(enabled: boolean) {
  if (!enabled) return;
  playTone(340, 0.09, 'triangle', 0.045, 510);
}

export function playAssassinSound(enabled: boolean) {
  if (!enabled) return;
  playTone(170, 0.35, 'sawtooth', 0.055, 72);
}

export function playWinSound(enabled: boolean) {
  if (!enabled) return;
  playTone(440, 0.14, 'triangle', 0.05);
  window.setTimeout(() => playTone(554, 0.14, 'triangle', 0.05), 95);
  window.setTimeout(() => playTone(659, 0.24, 'triangle', 0.06), 190);
}

export function triggerHaptic(pattern: number | number[] = 10) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore if blocked by browser policy
    }
  }
}
