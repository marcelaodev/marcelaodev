import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createBackground, type BackgroundHandle } from './background';
import { CAMERA_FOV, CAMERA_Z, FORMATS, LOOP_DURATION, getViewport } from './layout';
import { palettes } from './palettes';
import { buildKineticScene } from './scenes/kinetic';
import { buildOrbitScene, type LoopCopy } from './scenes/orbit';
import { buildRibbonScene } from './scenes/ribbon';
import type { BuiltScene, LoopOptions, SceneBuildContext } from './types';
import { disposeObject } from './utils';

export type EngineListener = (time: number, playing: boolean) => void;

const copyOf = (options: LoopOptions): LoopCopy => ({
  brand: options.brand,
  headline: options.headline,
  subline: options.subline,
  handle: options.handle,
});

export function buildSceneFor(options: LoopOptions, ctx: SceneBuildContext): Promise<BuiltScene> {
  const copy = copyOf(options);
  switch (options.scene) {
    case 'orbit':
      return buildOrbitScene(ctx, copy);
    case 'kinetic':
      return buildKineticScene(ctx, copy);
    case 'ribbon':
      return buildRibbonScene(ctx, copy);
  }
}

/**
 * Owns the WebGL renderer, render loop, and scene lifecycle for one studio canvas.
 * Playback is driven by a single clock in [0, LOOP_DURATION), which keeps exports
 * and the live preview in sync.
 */
export class LoopEngine {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private camera: THREE.PerspectiveCamera;
  private envMap: THREE.Texture | null = null;
  private background: BackgroundHandle | null = null;
  private current: BuiltScene | null = null;
  private options: LoopOptions;
  private time = 0;
  private playing = false;
  private raf = 0;
  private lastTs = 0;
  private buildSeq = 0;
  private disposed = false;
  private listener?: EngineListener;

  constructor(canvas: HTMLCanvasElement, options: LoopOptions, listener?: EngineListener) {
    this.canvas = canvas;
    this.options = { ...options };
    this.listener = listener;
    const { width, height } = FORMATS[options.format];
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, width / height, 0.1, 100);
    this.camera.position.set(0, 0, CAMERA_Z);
  }

  static isSupported(): boolean {
    try {
      const canvas = document.createElement('canvas');
      return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
      return false;
    }
  }

  async init(): Promise<void> {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(1);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.035);
    this.envMap = target.texture;
    pmrem.dispose();
    (room as unknown as { dispose?: () => void }).dispose?.();

    await this.rebuild(this.options);
  }

  getOptions(): LoopOptions {
    return { ...this.options };
  }

  getTime(): number {
    return this.time;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  /** Applies new options. Rebuilds the scene when anything visual changes. */
  async setOptions(next: LoopOptions): Promise<void> {
    const merged = { ...this.options, ...next };
    const same =
      merged.scene === this.options.scene &&
      merged.palette === this.options.palette &&
      merged.format === this.options.format &&
      merged.brand === this.options.brand &&
      merged.headline === this.options.headline &&
      merged.subline === this.options.subline &&
      merged.handle === this.options.handle;
    if (same) return;
    this.options = merged;
    await this.rebuild(merged);
  }

  private async rebuild(options: LoopOptions): Promise<void> {
    if (!this.renderer || !this.envMap) return;
    const seq = ++this.buildSeq;

    const { width, height } = FORMATS[options.format];
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.renderer.setSize(width, height, false);
    const viewport = getViewport(options.format);
    this.camera.aspect = viewport.aspect;
    this.camera.updateProjectionMatrix();

    const palette = palettes[options.palette];
    const nextBackground = createBackground(palette, viewport.aspect, options.scene);
    const ctx: SceneBuildContext = { palette, viewport, envMap: this.envMap };
    const nextScene = await buildSceneFor(options, ctx);

    if (seq !== this.buildSeq || this.disposed) {
      nextBackground.dispose();
      nextScene.dispose();
      return;
    }

    if (this.current) this.current.dispose();
    if (this.background) this.background.dispose();
    this.current = nextScene;
    this.background = nextBackground;
    this.draw(this.time);
  }

  private notify(): void {
    this.listener?.(this.time, this.playing);
  }

  play(): void {
    if (this.playing || this.disposed || !this.renderer) return;
    this.playing = true;
    this.lastTs = performance.now();
    const loop = (now: number) => {
      if (!this.playing) return;
      const delta = Math.min(0.1, (now - this.lastTs) / 1000);
      this.lastTs = now;
      this.time += delta;
      if (this.time >= LOOP_DURATION) this.time %= LOOP_DURATION;
      this.draw(this.time);
      this.notify();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  pause(): void {
    if (!this.playing) return;
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.notify();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  seek(time: number): void {
    const wrapped = ((time % LOOP_DURATION) + LOOP_DURATION) % LOOP_DURATION;
    this.time = wrapped;
    this.draw(this.time);
    this.notify();
  }

  restart(): void {
    this.seek(0);
    this.play();
  }

  private draw(time: number): void {
    if (!this.renderer || !this.background || !this.current) return;
    this.background.update(time, this.options.scene);
    this.current.update(time);
    this.renderer.autoClear = false;
    this.renderer.clear();
    this.renderer.render(this.background.scene, this.background.camera);
    this.renderer.clearDepth();
    this.renderer.render(this.current.scene, this.camera);
  }

  renderFrameAt(time: number): void {
    this.time = Math.max(0, Math.min(LOOP_DURATION - 0.0001, time));
    this.draw(this.time);
  }

  captureStream(fps = 30): MediaStream {
    return this.canvas.captureStream(fps);
  }

  posterBlob(type = 'image/png', quality?: number): Promise<Blob> {
    this.draw(this.time);
    return new Promise((resolve, reject) => {
      this.canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Could not capture poster'));
        },
        type,
        quality,
      );
    });
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.buildSeq += 1;
    if (this.current) {
      this.current.dispose();
      this.current = null;
    }
    if (this.background) {
      this.background.dispose();
      this.background = null;
    }
    if (this.envMap) {
      this.envMap.dispose();
      this.envMap = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
  }
}

export { disposeObject };
