import { startPulseSoundtrack, type SoundtrackHandle } from '../audio/soundtrack';
import { LOOP_DURATION, LOOP_FPS } from '../three/layout';
import type { LoopEngine } from '../three/LoopEngine';

export type VideoExtension = 'mp4' | 'webm';

export interface MimeChoice {
  mimeType: string;
  extension: VideoExtension;
}

export interface RecordingResult {
  blob: Blob;
  mimeType: string;
  extension: VideoExtension;
  fileName: string;
  hasAudio: boolean;
  durationMs: number;
}

/** Ordered by social-platform friendliness: H.264/AAC MP4 first, then WebM. */
export const RECORDER_MIME_CANDIDATES: string[] = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1.42001f,mp4a.40.2',
  'video/mp4;codecs=avc1,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
];

export function selectRecorderMime(isSupported: (mime: string) => boolean): MimeChoice | null {
  for (const mimeType of RECORDER_MIME_CANDIDATES) {
    if (isSupported(mimeType)) {
      return { mimeType, extension: mimeType.startsWith('video/mp4') ? 'mp4' : 'webm' };
    }
  }
  return null;
}

export function supportedRecorderMimes(): MimeChoice[] {
  if (typeof MediaRecorder === 'undefined') return [];
  return RECORDER_MIME_CANDIDATES.filter((mime) => {
    try {
      return MediaRecorder.isTypeSupported(mime);
    } catch {
      return false;
    }
  }).map((mimeType) => ({
    mimeType,
    extension: mimeType.startsWith('video/mp4') ? ('mp4' as const) : ('webm' as const),
  }));
}

export function pickRecorderMime(): MimeChoice | null {
  if (typeof MediaRecorder === 'undefined') return null;
  return selectRecorderMime((mime) => {
    try {
      return MediaRecorder.isTypeSupported(mime);
    } catch {
      return false;
    }
  });
}

export function slugify(value: string, fallback = 'launch-loop'): string {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return slug || fallback;
}

export function buildExportName(brand: string, format: string, extension: VideoExtension): string {
  return `${slugify(brand)}-loop-${format.replace(':', 'x')}.${extension}`;
}

export class RecordingUnsupportedError extends Error {
  constructor() {
    super('Este navegador não consegue gravar vídeo do canvas. Tente o Chrome, Edge ou Firefox mais recentes.');
    this.name = 'RecordingUnsupportedError';
  }
}

function cleanupStream(stream: MediaStream, soundtrack: SoundtrackHandle | null): void {
  stream.getVideoTracks().forEach((track) => track.stop());
  stream.getAudioTracks().forEach((track) => track.stop());
  soundtrack?.stop();
}

async function attemptRecording(
  engine: LoopEngine,
  baseName: string,
  withMusic: boolean,
  choice: MimeChoice,
  fps: number,
  duration: number,
): Promise<RecordingResult> {
  const canvas = engine.canvas;
  const stream = engine.captureStream(fps);
  let soundtrack: SoundtrackHandle | null = null;
  if (withMusic) {
    try {
      soundtrack = await startPulseSoundtrack();
      if (soundtrack) soundtrack.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
    } catch {
      soundtrack = null;
    }
  }

  const hasAudio = Boolean(soundtrack);
  const videoBitsPerSecond = 9_000_000;

  return new Promise<RecordingResult>((resolve, reject) => {
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        mimeType: choice.mimeType,
        videoBitsPerSecond,
        audioBitsPerSecond: 160_000,
      });
    } catch (error) {
      cleanupStream(stream, soundtrack);
      reject(error instanceof Error ? error : new Error('Não foi possível iniciar o gravador.'));
      return;
    }

    const chunks: BlobPart[] = [];
    let settled = false;
    let timer = 0;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      fn();
    };

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunks.push(event.data);
    };

    recorder.onerror = (event) => {
      const error = (event as unknown as { error?: DOMException }).error;
      finish(() => {
        engine.pause();
        cleanupStream(stream, soundtrack);
        reject(error ?? new Error('A gravação falhou.'));
      });
    };

    recorder.onstop = () => {
      const type = choice.mimeType.split(';')[0] || 'video/webm';
      const blob = new Blob(chunks, { type });
      finish(() => {
        engine.pause();
        engine.seek(0);
        // Let the recorder's stop event complete before closing the audio context.
        window.setTimeout(() => cleanupStream(stream, soundtrack), 60);
        if (blob.size < 1024) {
          reject(new Error('A gravação voltou vazia.'));
          return;
        }
        resolve({
          blob,
          mimeType: recorder.mimeType || choice.mimeType,
          extension: choice.extension,
          fileName: `${baseName}.${choice.extension}`,
          hasAudio,
          durationMs: Math.round(duration * 1000),
        });
      });
    };

    try {
      engine.pause();
      engine.seek(0);
      engine.play();
      recorder.start(250);
      timer = window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, Math.round(duration * 1000) + 80);
    } catch (error) {
      finish(() => {
        engine.pause();
        cleanupStream(stream, soundtrack);
        reject(error instanceof Error ? error : new Error('Não foi possível iniciar a gravação.'));
      });
    }
  });
}

/**
 * Records exactly one loop (6 s by default) from the engine canvas, optionally
 * muxing the generative soundtrack. Tries MP4 first, then falls back to WebM.
 */
export async function recordLoop(options: {
  engine: LoopEngine;
  baseName: string;
  withMusic: boolean;
  fps?: number;
  duration?: number;
}): Promise<RecordingResult> {
  const { engine, baseName, withMusic, fps = LOOP_FPS, duration = LOOP_DURATION } = options;
  if (typeof MediaRecorder === 'undefined' || typeof engine.captureStream !== 'function') {
    throw new RecordingUnsupportedError();
  }
  const choices = supportedRecorderMimes();
  if (choices.length === 0) throw new RecordingUnsupportedError();

  // Prefer the first MP4 candidate; if it errors, try the first WebM candidate.
  const attempts: MimeChoice[] = [];
  const mp4 = choices.find((c) => c.extension === 'mp4');
  const webm = choices.find((c) => c.extension === 'webm');
  if (mp4) attempts.push(mp4);
  if (webm) attempts.push(webm);
  if (attempts.length === 0) attempts.push(choices[0]);

  let lastError: unknown;
  for (const choice of attempts) {
    try {
      return await attemptRecording(engine, baseName, withMusic, choice, fps, duration);
    } catch (error) {
      lastError = error;
      // Make sure the engine is stopped before trying a fallback codec.
      engine.pause();
    }
  }
  throw lastError instanceof Error ? lastError : new Error('A gravação falhou.');
}

export function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 8000);
}
