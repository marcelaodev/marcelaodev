import { describe, expect, it } from 'vitest';
import { createPortalBridge, detectPortal } from './portal';

describe('portal bridge', () => {
  it('stays inactive on the open web', () => {
    expect(detectPortal('', false, false)).toBe('none');
    expect(detectPortal('?utm_source=x', false, false)).toBe('none');
  });

  it('activates from the portal query parameter', () => {
    expect(detectPortal('?portal=crazygames', false, false)).toBe('crazygames');
    expect(detectPortal('?portal=Poki', false, false)).toBe('poki');
    expect(detectPortal('?portal=unknown', false, false)).toBe('none');
  });

  it('auto-detects already injected SDK globals, preferring CrazyGames when both exist', () => {
    expect(detectPortal('', true, false)).toBe('crazygames');
    expect(detectPortal('', false, true)).toBe('poki');
    expect(detectPortal('', true, true)).toBe('crazygames');
  });

  it('exposes a harmless no-op bridge when no portal is configured', async () => {
    const bridge = await createPortalBridge('');
    expect(bridge.name).toBe('none');
    expect(() => bridge.loadingStart()).not.toThrow();
    expect(() => bridge.loadingStop()).not.toThrow();
    expect(() => bridge.gameplayStart()).not.toThrow();
    expect(() => bridge.gameplayStop()).not.toThrow();
    expect(() => bridge.happyTime()).not.toThrow();
    await expect(bridge.commercialBreak()).resolves.toBeUndefined();
  });
});
