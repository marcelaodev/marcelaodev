import { useEffect, useRef, useState, type RefObject } from 'react';
import { LoopEngine, type EngineListener } from '../three/LoopEngine';
import type { LoopOptions } from '../three/types';

export interface UseLoopEngineResult {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  engineRef: RefObject<LoopEngine | null>;
  ready: boolean;
  error: string | null;
}

interface HookOptions {
  autoPlay?: boolean;
  debounceMs?: number;
  onTick?: EngineListener;
}

/**
 * Mounts a LoopEngine on a canvas and keeps it in sync with React options.
 * Text edits are debounced; format/scene edits rebuild immediately after the debounce.
 */
export function useLoopEngine(options: LoopOptions, hookOptions: HookOptions = {}): UseLoopEngineResult {
  const { autoPlay = true, debounceMs = 160, onTick } = hookOptions;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LoopEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const optionsRef = useRef(options);
  optionsRef.current = options;
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;
  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    if (!LoopEngine.isSupported()) {
      setError('WebGL não está disponível neste navegador. Tente uma versão recente do Chrome, Edge, Firefox ou Safari.');
      return;
    }

    let engine: LoopEngine;
    try {
      engine = new LoopEngine(canvas, optionsRef.current, (time, playing) => onTickRef.current?.(time, playing));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível iniciar o renderer 3D.');
      return;
    }
    engineRef.current = engine;

    engine
      .init()
      .then(() => {
        if (cancelled) return;
        setReady(true);
        if (autoPlayRef.current) engine.play();
        else engine.seek(1.8);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Não foi possível iniciar o renderer 3D.');
      });

    return () => {
      cancelled = true;
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const { scene, palette, format, brand, headline, subline, handle } = options;

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !ready) return;
    const timer = window.setTimeout(() => {
      engine.setOptions(optionsRef.current).catch((err: unknown) => {
        console.error('LoopEngine update failed', err);
      });
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [scene, palette, format, brand, headline, subline, handle, ready, debounceMs]);

  return { canvasRef, engineRef, ready, error };
}
