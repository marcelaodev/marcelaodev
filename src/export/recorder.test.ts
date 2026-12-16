import { describe, expect, it } from 'vitest';
import {
  RECORDER_MIME_CANDIDATES,
  buildExportName,
  selectRecorderMime,
  slugify,
} from './recorder';

describe('recorder helpers', () => {
  it('prefers H.264/AAC MP4 when the browser supports it', () => {
    const choice = selectRecorderMime((mime) => mime === RECORDER_MIME_CANDIDATES[0] || mime.startsWith('video/webm'));
    expect(choice).toEqual({ mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' });
  });

  it('falls back to VP9/Opus WebM on browsers without MP4 recording', () => {
    const choice = selectRecorderMime((mime) => mime === 'video/webm;codecs=vp9,opus' || mime === 'video/webm');
    expect(choice).toEqual({ mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' });
  });

  it('returns null when nothing is supported', () => {
    expect(selectRecorderMime(() => false)).toBeNull();
  });

  it('uses MP4 before WebM in the candidate order', () => {
    const firstWebm = RECORDER_MIME_CANDIDATES.findIndex((mime) => mime.startsWith('video/webm'));
    const lastMp4 = RECORDER_MIME_CANDIDATES.map((mime) => mime.startsWith('video/mp4')).lastIndexOf(true);
    expect(lastMp4).toBeLessThan(firstWebm);
  });

  it('slugifies accented Portuguese brand names safely', () => {
    expect(slugify('Marcelão Dev')).toBe('marcelao-dev');
    expect(slugify('Órbita 3D!')).toBe('orbita-3d');
    expect(slugify('   ')).toBe('launch-loop');
    expect(slugify('!!!', 'meu-loop')).toBe('meu-loop');
  });

  it('builds platform-safe export filenames', () => {
    expect(buildExportName('Marcelão Dev', '9:16', 'mp4')).toBe('marcelao-dev-loop-9x16.mp4');
    expect(buildExportName('Pulseboard', '1:1', 'webm')).toBe('pulseboard-loop-1x1.webm');
  });
});
