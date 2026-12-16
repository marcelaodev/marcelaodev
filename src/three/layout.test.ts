import { describe, expect, it } from 'vitest';
import { FORMATS, LOOP_DURATION, LOOP_FPS, formatIds, getViewport } from './layout';
import { palettes, paletteIds } from './palettes';
import { contrastInk, easeOutBack, easeOutCubic, enterProgress, relativeLuminance } from './utils';
import { packages } from '../content';

describe('loop formats', () => {
  it('ships vertical, square and landscape exports', () => {
    expect(formatIds).toEqual(['9:16', '1:1', '16:9']);
    expect(FORMATS['9:16']).toMatchObject({ width: 1080, height: 1920 });
    expect(FORMATS['1:1']).toMatchObject({ width: 1080, height: 1080 });
    expect(FORMATS['16:9']).toMatchObject({ width: 1280, height: 720 });
    expect(LOOP_DURATION).toBe(6);
    expect(LOOP_FPS).toBe(30);
  });

  it('switches layout mode between portrait and split compositions', () => {
    expect(getViewport('9:16').portrait).toBe(true);
    expect(getViewport('9:16').split).toBe(false);
    expect(getViewport('1:1').split).toBe(true);
    expect(getViewport('16:9').split).toBe(true);
    const vp = getViewport('16:9');
    expect(vp.visibleW / vp.visibleH).toBeCloseTo(16 / 9, 5);
  });
});

describe('palettes and contrast', () => {
  it('ships the Marcelão orange/blue palette as default', () => {
    expect(palettes.ink.name).toBe('Marcelão');
    expect(palettes.ink.accent).toBe('#FF6B1A');
    expect(palettes.ink.accent2).toBe('#2F9BFF');
    expect(paletteIds).toHaveLength(6);
  });

  it('picks dark ink on bright orange, teal and yellow accents', () => {
    expect(contrastInk('#FF6B1A')).toBe('#0A0A0B');
    expect(contrastInk('#FFB703')).toBe('#0A0A0B');
    expect(contrastInk('#3EE8D0')).toBe('#0A0A0B');
    expect(relativeLuminance('#FF6B1A')).toBeGreaterThan(0.3);
    expect(contrastInk('#111111')).toBe('#FFFFFF');
  });
});

describe('animation helpers', () => {
  it('enters from 0 to 1 and clamps outside its window', () => {
    expect(enterProgress(0, 0.2, 0.5)).toBe(0);
    expect(enterProgress(0.45, 0.2, 0.5)).toBe(0.5);
    expect(enterProgress(5, 0.2, 0.5)).toBe(1);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutBack(1)).toBeCloseTo(1, 6);
  });
});

describe('offer content', () => {
  it('has four unique packages with fixed prices and CTAs', () => {
    const ids = packages.map((pkg) => pkg.id);
    expect(new Set(ids).size).toBe(4);
    for (const pkg of packages) {
      expect(pkg.price.length).toBeGreaterThan(0);
      expect(pkg.features.length).toBeGreaterThanOrEqual(6);
      expect(pkg.cta.length).toBeGreaterThan(0);
    }
    expect(packages.filter((pkg) => pkg.featured)).toHaveLength(1);
  });
});
