export type ChessSoundType =
    | 'move'
    | 'capture'
    | 'castle'
    | 'check'
    | 'promote'
    | 'illegal'
    | 'complete'
    | 'combo'
    | 'boss_victory';

const SOUND_STORAGE_KEY = 'mule-chess:sound-enabled';
const SOUND_EVENT = 'mule-sound-updated';

let sharedAudioCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioCtx) {
        try {
            sharedAudioCtx = new AudioCtx();
        } catch {
            return null;
        }
    }

    if (sharedAudioCtx.state === 'suspended') {
        void sharedAudioCtx.resume().catch(() => null);
    }

    return sharedAudioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
        return cachedNoiseBuffer;
    }
    const durationSec = 0.08;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
        // Exponentially decaying noise burst for crisp wooden transient
        const env = Math.exp(-i / (ctx.sampleRate * 0.012));
        data[i] = (Math.random() * 2 - 1) * env;
    }
    cachedNoiseBuffer = buffer;
    return buffer;
}

export function isChessSoundEnabled(): boolean {
    if (typeof window === 'undefined') return true;
    try {
        const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
        return raw !== 'false';
    } catch {
        return true;
    }
}

export function setChessSoundEnabled(enabled: boolean): void {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
        window.dispatchEvent(new Event(SOUND_EVENT));
    } catch {
        // Ignore storage quota errors
    }
}

export function subscribeChessSoundPreference(listener: (enabled: boolean) => void): () => void {
    if (typeof window === 'undefined') return () => undefined;
    const handler = () => listener(isChessSoundEnabled());
    window.addEventListener(SOUND_EVENT, handler);
    window.addEventListener('storage', handler);
    return () => {
        window.removeEventListener(SOUND_EVENT, handler);
        window.removeEventListener('storage', handler);
    };
}

function playWoodKnock(
    ctx: AudioContext,
    startTime: number,
    options: {
        bodyStartHz: number;
        bodyEndHz: number;
        bodyGain: number;
        bodyDecay: number;
        clickFreqHz: number;
        clickQ: number;
        clickGain: number;
    }
) {
    // 1. Hollow wooden body thump
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(options.bodyStartHz, startTime);
    osc.frequency.exponentialRampToValueAtTime(options.bodyEndHz, startTime + options.bodyDecay);

    oscGain.gain.setValueAtTime(0.001, startTime);
    oscGain.gain.linearRampToValueAtTime(options.bodyGain, startTime + 0.003);
    oscGain.gain.exponentialRampToValueAtTime(0.0008, startTime + options.bodyDecay);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + options.bodyDecay + 0.01);

    // 2. Crisp wooden surface transient click
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(options.clickFreqHz, startTime);
    filter.Q.setValueAtTime(options.clickQ, startTime);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(options.clickGain, startTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.045);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(startTime);
    noise.stop(startTime + 0.055);
}

function playTone(
    ctx: AudioContext,
    startTime: number,
    freqHz: number,
    durationSec: number,
    gainPeak: number,
    type: OscillatorType = 'sine',
    endFreqHz?: number
) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqHz, startTime);
    if (endFreqHz && endFreqHz !== freqHz) {
        osc.frequency.exponentialRampToValueAtTime(endFreqHz, startTime + durationSec);
    }

    gain.gain.setValueAtTime(0.0008, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.015);
}

/**
 * Plays crisp Chess.com-style wooden board sounds synthesized via Web Audio API.
 */
export function playChessSound(type: ChessSoundType): void {
    if (!isChessSoundEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + 0.002;

    switch (type) {
        case 'move':
            playWoodKnock(ctx, now, {
                bodyStartHz: 185,
                bodyEndHz: 84,
                bodyGain: 0.32,
                bodyDecay: 0.048,
                clickFreqHz: 960,
                clickQ: 1.8,
                clickGain: 0.34,
            });
            break;

        case 'capture':
            // Punchier double-impact wood thwack (piece strikes & lands)
            playWoodKnock(ctx, now, {
                bodyStartHz: 245,
                bodyEndHz: 72,
                bodyGain: 0.42,
                bodyDecay: 0.062,
                clickFreqHz: 1580,
                clickQ: 1.35,
                clickGain: 0.48,
            });
            playWoodKnock(ctx, now + 0.022, {
                bodyStartHz: 165,
                bodyEndHz: 68,
                bodyGain: 0.24,
                bodyDecay: 0.045,
                clickFreqHz: 1180,
                clickQ: 1.7,
                clickGain: 0.24,
            });
            break;

        case 'castle':
            // Two distinct quick wooden piece placements (king then rook)
            playWoodKnock(ctx, now, {
                bodyStartHz: 180,
                bodyEndHz: 84,
                bodyGain: 0.3,
                bodyDecay: 0.045,
                clickFreqHz: 940,
                clickQ: 1.8,
                clickGain: 0.32,
            });
            playWoodKnock(ctx, now + 0.085, {
                bodyStartHz: 215,
                bodyEndHz: 96,
                bodyGain: 0.32,
                bodyDecay: 0.048,
                clickFreqHz: 1160,
                clickQ: 1.7,
                clickGain: 0.34,
            });
            break;

        case 'check':
            // Crisp move knock + sharp Chess.com-style check accent ping
            playWoodKnock(ctx, now, {
                bodyStartHz: 220,
                bodyEndHz: 82,
                bodyGain: 0.36,
                bodyDecay: 0.055,
                clickFreqHz: 1420,
                clickQ: 1.5,
                clickGain: 0.42,
            });
            playTone(ctx, now + 0.01, 880, 0.12, 0.14, 'triangle', 740);
            playTone(ctx, now + 0.015, 1320, 0.09, 0.08, 'sine');
            break;

        case 'promote':
            playWoodKnock(ctx, now, {
                bodyStartHz: 200,
                bodyEndHz: 90,
                bodyGain: 0.3,
                bodyDecay: 0.045,
                clickFreqHz: 1150,
                clickQ: 1.6,
                clickGain: 0.34,
            });
            playTone(ctx, now + 0.03, 587.33, 0.12, 0.12, 'triangle');
            playTone(ctx, now + 0.095, 880, 0.18, 0.14, 'triangle');
            break;

        case 'illegal':
            // Soft muted low double-thud
            playTone(ctx, now, 155, 0.09, 0.16, 'triangle', 112);
            playTone(ctx, now + 0.075, 128, 0.1, 0.14, 'triangle', 92);
            break;

        case 'complete':
            // Warm ascending triad chime on lesson completion
            playTone(ctx, now, 523.25, 0.14, 0.11, 'triangle');
            playTone(ctx, now + 0.085, 659.25, 0.16, 0.12, 'triangle');
            playTone(ctx, now + 0.17, 783.99, 0.28, 0.14, 'triangle');
            break;

        case 'combo':
            playComboChime(3);
            break;

        case 'boss_victory':
            // Heroic 4-note victory fanfare
            playTone(ctx, now, 523.25, 0.13, 0.12, 'triangle');
            playTone(ctx, now + 0.09, 659.25, 0.13, 0.13, 'triangle');
            playTone(ctx, now + 0.18, 783.99, 0.15, 0.14, 'triangle');
            playTone(ctx, now + 0.27, 1046.5, 0.34, 0.16, 'triangle');
            triggerSubtleHaptic(22);
            break;

        default:
            break;
    }
}

const COMBO_PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function triggerSubtleHaptic(durationMs = 10): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
            navigator.vibrate(durationMs);
        } catch {
            // Ignore unsupported vibration permissions
        }
    }
}

/**
 * Plays a crisp, pitch-ascending chime scaled to the current combo streak.
 */
export function playComboChime(streak: number): void {
    if (!isChessSoundEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + 0.002;
    const idx = Math.max(0, Math.min(COMBO_PENTATONIC_HZ.length - 1, streak - 1));
    const baseHz = COMBO_PENTATONIC_HZ[idx];

    playTone(ctx, now + 0.015, baseHz, 0.14, 0.09, 'sine');
    if (streak >= 5) {
        // Flow State shimmer harmonic
        playTone(ctx, now + 0.06, baseHz * 1.25, 0.18, 0.075, 'triangle');
    }
    triggerSubtleHaptic(streak >= 5 ? 16 : 8);
}
