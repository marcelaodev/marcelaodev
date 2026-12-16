import type { FormatId, Viewport } from './types';

export const CAMERA_FOV = 45;
export const CAMERA_Z = 10;
export const LOOP_DURATION = 6;
export const LOOP_FPS = 30;

export const FORMATS = {
  '9:16': {
    id: '9:16' as FormatId,
    width: 1080,
    height: 1920,
    label: '9:16',
    note: 'Reels · TikTok · Shorts',
  },
  '1:1': {
    id: '1:1' as FormatId,
    width: 1080,
    height: 1080,
    label: '1:1',
    note: 'Feed · X · LinkedIn',
  },
  '16:9': {
    id: '16:9' as FormatId,
    width: 1280,
    height: 720,
    label: '16:9',
    note: 'YouTube · Site · Deck',
  },
} as const;

export const formatIds: FormatId[] = ['9:16', '1:1', '16:9'];

export function getViewport(format: FormatId): Viewport {
  const { width, height } = FORMATS[format];
  const aspect = width / height;
  const visibleH = 2 * Math.tan((CAMERA_FOV * Math.PI) / 360) * CAMERA_Z;
  const visibleW = visibleH * aspect;
  return {
    aspect,
    width,
    height,
    visibleW,
    visibleH,
    portrait: aspect < 0.8,
    split: aspect >= 0.8,
  };
}
