/**
 * Optional portal SDK bridge for Orbit Lock.
 *
 * On marcelao.dev the game runs with no SDK and no third-party scripts. When the page is
 * opened with `?portal=crazygames` or `?portal=poki` (useful inside a portal's developer
 * portal / iframe preview), the matching SDK is loaded lazily and standard lifecycle hooks
 * are called. Every call is defensive: a missing or failing SDK never breaks gameplay.
 */

export type PortalName = 'none' | 'crazygames' | 'poki';

export interface PortalBridge {
  name: PortalName;
  init: () => Promise<void>;
  loadingStart: () => void;
  loadingStop: () => void;
  gameplayStart: () => void;
  gameplayStop: () => void;
  happyTime: () => void;
  commercialBreak: () => Promise<void>;
}

interface CrazyGamesSdk {
  init?: () => Promise<void>;
  game?: {
    loadingStart?: () => void;
    loadingStop?: () => void;
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happyTime?: () => void;
  };
  ad?: {
    requestAd?: (
      type: string,
      callbacks?: { adFinished?: () => void; adError?: (error?: unknown) => void; adStarted?: () => void },
    ) => void | Promise<unknown>;
  };
}

interface PokiSdk {
  init?: () => Promise<void>;
  gameLoadingFinished?: () => void;
  gameplayStart?: () => void;
  gameplayStop?: () => void;
  happyTime?: (value?: number) => void;
  commercialBreak?: () => Promise<void>;
}

declare global {
  interface Window {
    CrazyGames?: { SDK?: CrazyGamesSdk };
    PokiSDK?: PokiSdk;
  }
}

const CRAZYGAMES_SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
const POKI_SDK_URL = 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js';

const noop = () => undefined;

function makeNoopBridge(name: PortalName = 'none'): PortalBridge {
  return {
    name,
    init: async () => undefined,
    loadingStart: noop,
    loadingStop: noop,
    gameplayStart: noop,
    gameplayStop: noop,
    happyTime: noop,
    commercialBreak: async () => undefined,
  };
}

function loadScript(src: string, timeoutMs = 6000): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-portal-sdk="${src}"]`);
    if (existing) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.portalSdk = src;
    const timer = window.setTimeout(() => resolve(false), timeoutMs);
    script.onload = () => {
      window.clearTimeout(timer);
      resolve(true);
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    document.head.appendChild(script);
  });
}

export function detectPortal(search: string, hasCrazyGamesGlobal: boolean, hasPokiGlobal: boolean): PortalName {
  const param = new URLSearchParams(search).get('portal')?.toLowerCase();
  if (param === 'crazygames' || param === 'poki') return param;
  if (hasCrazyGamesGlobal) return 'crazygames';
  if (hasPokiGlobal) return 'poki';
  return 'none';
}

export async function createPortalBridge(search = typeof window !== 'undefined' ? window.location.search : ''): Promise<PortalBridge> {
  const name = detectPortal(
    search,
    typeof window !== 'undefined' && Boolean(window.CrazyGames?.SDK),
    typeof window !== 'undefined' && Boolean(window.PokiSDK),
  );

  if (name === 'none') return makeNoopBridge('none');

  const bridge = makeNoopBridge(name);

  const safe = (fn: () => void) => {
    try {
      fn();
    } catch {
      // SDK failures must never interrupt gameplay.
    }
  };

  if (name === 'crazygames') {
    if (!window.CrazyGames?.SDK) await loadScript(CRAZYGAMES_SDK_URL);
    const sdk = window.CrazyGames?.SDK;
    if (!sdk) return bridge;
    try {
      await sdk.init?.();
    } catch {
      return bridge;
    }
    bridge.loadingStart = () => safe(() => sdk.game?.loadingStart?.());
    bridge.loadingStop = () => safe(() => sdk.game?.loadingStop?.());
    bridge.gameplayStart = () => safe(() => sdk.game?.gameplayStart?.());
    bridge.gameplayStop = () => safe(() => sdk.game?.gameplayStop?.());
    bridge.happyTime = () => safe(() => sdk.game?.happyTime?.());
    bridge.commercialBreak = () =>
      new Promise<void>((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        const timer = window.setTimeout(done, 12000);
        const finish = () => {
          window.clearTimeout(timer);
          done();
        };
        try {
          if (!sdk.ad?.requestAd) {
            finish();
            return;
          }
          void Promise.resolve(
            sdk.ad.requestAd('midgame', { adFinished: finish, adError: finish, adStarted: () => undefined }),
          ).catch(finish);
        } catch {
          finish();
        }
      });
    return bridge;
  }

  // Poki
  if (!window.PokiSDK) await loadScript(POKI_SDK_URL);
  const sdk = window.PokiSDK;
  if (!sdk) return bridge;
  try {
    await sdk.init?.();
  } catch {
    return bridge;
  }
  bridge.loadingStart = noop;
  bridge.loadingStop = () => safe(() => sdk.gameLoadingFinished?.());
  bridge.gameplayStart = () => safe(() => sdk.gameplayStart?.());
  bridge.gameplayStop = () => safe(() => sdk.gameplayStop?.());
  bridge.happyTime = () => safe(() => sdk.happyTime?.(1));
  bridge.commercialBreak = async () => {
    try {
      await sdk.commercialBreak?.();
    } catch {
      // Ignore ad errors.
    }
  };
  return bridge;
}
