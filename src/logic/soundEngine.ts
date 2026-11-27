export type SystemSoundType = 'QUEST' | 'LEVEL_UP' | 'GOLD' | 'LOCK' | 'DUNGEON' | 'CLICK';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'triangle',
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffsetSec);
  gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffsetSec);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startOffsetSec + 0.02);
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    ctx.currentTime + startOffsetSec + durationSec,
  );
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffsetSec);
  osc.stop(ctx.currentTime + startOffsetSec + durationSec + 0.02);
}

export function playSystemChime(sound: SystemSoundType, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (sound) {
      case 'CLICK':
        playTone(ctx, 520, 0, 0.06, 0.05, 'sine');
        break;
      case 'GOLD':
        playTone(ctx, 880, 0, 0.12, 0.07, 'triangle');
        playTone(ctx, 1318.5, 0.08, 0.18, 0.06, 'sine');
        break;
      case 'QUEST':
        playTone(ctx, 523.25, 0, 0.12, 0.08, 'triangle');
        playTone(ctx, 659.25, 0.09, 0.14, 0.08, 'triangle');
        playTone(ctx, 783.99, 0.18, 0.24, 0.09, 'sine');
        break;
      case 'DUNGEON':
        playTone(ctx, 392.0, 0, 0.15, 0.09, 'sawtooth');
        playTone(ctx, 523.25, 0.12, 0.18, 0.08, 'triangle');
        playTone(ctx, 783.99, 0.24, 0.35, 0.1, 'sine');
        break;
      case 'LEVEL_UP':
        playTone(ctx, 440, 0, 0.14, 0.08, 'triangle');
        playTone(ctx, 554.37, 0.1, 0.14, 0.08, 'triangle');
        playTone(ctx, 659.25, 0.2, 0.18, 0.09, 'triangle');
        playTone(ctx, 880, 0.32, 0.4, 0.1, 'sine');
        break;
      case 'LOCK':
        playTone(ctx, 220, 0, 0.12, 0.07, 'sawtooth');
        playTone(ctx, 165, 0.09, 0.18, 0.06, 'triangle');
        break;
    }
  } catch {
    // Gracefully ignore audio errors in restricted environments
  }
}

export function triggerHaptic(pattern: number | number[], enabled: boolean): void {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration
  }
}
