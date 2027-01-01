// Web Audio API utilities for chime cues, WAV playback, and live amplitude analysis

let sharedAudioCtx: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let currentRafId: number | null = null;
let currentFallbackUtterance: SpeechSynthesisUtterance | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Unlocks AudioContext on user gesture so mobile Safari / Chrome permit later playback
 * triggered by wake-word detection.
 */
export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

/**
 * Plays a gentle two-note marimba-like chime when Koko detects "Hey Koko".
 */
export function playWakeChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [587.33, 880]; // D5 -> A5 warm interval
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.085 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.26);
    });
  } catch {
    // Non-fatal if audio context is blocked
  }
}

export function playSoftTick(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  } catch {
    // ignore
  }
}

export function stopSpeaking(): void {
  if (currentRafId !== null) {
    cancelAnimationFrame(currentRafId);
    currentRafId = null;
  }
  if (currentSource) {
    try {
      currentSource.onended = null;
      currentSource.stop();
      currentSource.disconnect();
    } catch {
      // already stopped
    }
    currentSource = null;
  }
  if (currentHtmlAudio) {
    try {
      currentHtmlAudio.pause();
      currentHtmlAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentHtmlAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  currentFallbackUtterance = null;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export interface SpeechPlaybackCallbacks {
  onStart?: () => void;
  onAmplitude?: (level: number) => void;
  onEnd?: () => void;
  playbackRate?: number;
  browserPitch?: number;
  browserRate?: number;
}

const RECORDER_CODEC_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
  'audio/wav',
];

export function pickBestAudioCodec(): string {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
    return '';
  }
  for (const mime of RECORDER_CODEC_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // continue checking next codec
    }
  }
  return '';
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      if (idx === -1) reject(new Error('Could not encode recorded audio.'));
      else resolve(result.slice(idx + 1));
    };
    reader.onerror = () => reject(new Error('Failed reading recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

let currentHtmlAudio: HTMLAudioElement | null = null;

/**
 * Plays a base64 WAV audio payload returned by Gemini 3.8 Flash Lite TTS
 * and streams normalized RMS amplitude (0..1) for OLED lip-sync animation.
 * Falls back to HTMLAudioElement for maximum Android WebView compatibility.
 */
export async function playBase64Audio(
  base64: string,
  callbacks: SpeechPlaybackCallbacks = {}
): Promise<void> {
  stopSpeaking();
  const ctx = getAudioContext();

  if (ctx) {
    try {
      const bufferCopy = base64ToArrayBuffer(base64);
      const decoded = await ctx.decodeAudioData(bufferCopy);

      await new Promise<void>((resolve) => {
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        if (callbacks.playbackRate && Number.isFinite(callbacks.playbackRate)) {
          source.playbackRate.value = Math.max(0.75, Math.min(1.25, callbacks.playbackRate));
        }

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;

        source.connect(analyser);
        analyser.connect(ctx.destination);

        currentSource = source;
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          if (currentSource !== source) return;
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          const normalized = Math.min(1, rms * 3.8);
          callbacks.onAmplitude?.(normalized);
          currentRafId = requestAnimationFrame(tick);
        };

        source.onended = () => {
          if (currentRafId !== null) {
            cancelAnimationFrame(currentRafId);
            currentRafId = null;
          }
          if (currentSource === source) {
            currentSource = null;
          }
          callbacks.onAmplitude?.(0);
          callbacks.onEnd?.();
          resolve();
        };

        callbacks.onStart?.();
        source.start(0);
        currentRafId = requestAnimationFrame(tick);
      });
      return;
    } catch {
      // Fall through to HTML5 Audio element codec decoder below
    }
  }

  await new Promise<void>((resolve, reject) => {
    const audioEl = new Audio(`data:audio/wav;base64,${base64}`);
    if (callbacks.playbackRate && Number.isFinite(callbacks.playbackRate)) {
      audioEl.playbackRate = Math.max(0.75, Math.min(1.25, callbacks.playbackRate));
    }
    currentHtmlAudio = audioEl;
    let phase = 0;
    const pulse = () => {
      if (currentHtmlAudio !== audioEl) return;
      phase += 0.25;
      callbacks.onAmplitude?.(0.25 + Math.abs(Math.sin(phase)) * 0.45);
      currentRafId = requestAnimationFrame(pulse);
    };
    const cleanup = () => {
      if (currentRafId !== null) {
        cancelAnimationFrame(currentRafId);
        currentRafId = null;
      }
      if (currentHtmlAudio === audioEl) {
        currentHtmlAudio = null;
      }
      callbacks.onAmplitude?.(0);
      callbacks.onEnd?.();
    };
    audioEl.onplay = () => {
      callbacks.onStart?.();
      currentRafId = requestAnimationFrame(pulse);
    };
    audioEl.onended = () => {
      cleanup();
      resolve();
    };
    audioEl.onerror = () => {
      cleanup();
      reject(new Error('Could not decode synthesized audio on this device.'));
    };
    audioEl.play().catch((err) => {
      cleanup();
      reject(err);
    });
  });
}

/**
 * Browser SpeechSynthesis playback (fast offline/device voice option).
 */
export async function playBrowserSpeech(
  text: string,
  language: string,
  callbacks: SpeechPlaybackCallbacks = {}
): Promise<void> {
  stopSpeaking();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks.onEnd?.();
    return;
  }

  await new Promise<void>((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    currentFallbackUtterance = utterance;
    if (callbacks.browserPitch) utterance.pitch = callbacks.browserPitch;
    if (callbacks.browserRate) utterance.rate = callbacks.browserRate;

    const langMap: Record<string, string> = {
      en: 'en-US',
      fr: 'fr-FR',
      es: 'es-ES',
      de: 'de-DE',
      it: 'it-IT',
      pt: 'pt-BR',
    };
    if (language && language !== 'auto' && langMap[language]) {
      utterance.lang = langMap[language];
    }

    let synthPhase = 0;
    const pulse = () => {
      if (currentFallbackUtterance !== utterance) return;
      synthPhase += 0.28;
      const lvl = 0.28 + Math.abs(Math.sin(synthPhase)) * 0.42;
      callbacks.onAmplitude?.(lvl);
      currentRafId = requestAnimationFrame(pulse);
    };

    utterance.onstart = () => {
      callbacks.onStart?.();
      currentRafId = requestAnimationFrame(pulse);
    };

    const finish = () => {
      if (currentRafId !== null) {
        cancelAnimationFrame(currentRafId);
        currentRafId = null;
      }
      if (currentFallbackUtterance === utterance) {
        currentFallbackUtterance = null;
      }
      callbacks.onAmplitude?.(0);
      callbacks.onEnd?.();
      resolve();
    };

    utterance.onend = finish;
    utterance.onerror = finish;

    window.speechSynthesis.speak(utterance);
  });
}
