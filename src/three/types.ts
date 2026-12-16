import type * as THREE from 'three';

export type SceneId = 'orbit' | 'kinetic' | 'ribbon';
export type PaletteId = 'ink' | 'ultraviolet' | 'citrus' | 'ocean' | 'paper' | 'ember';
export type FormatId = '9:16' | '1:1' | '16:9';

export interface LoopOptions {
  scene: SceneId;
  palette: PaletteId;
  brand: string;
  headline: string;
  subline: string;
  handle: string;
  format: FormatId;
}

export interface Palette {
  id: PaletteId;
  name: string;
  scheme: 'dark' | 'light';
  bg: string;
  bgLift: string;
  accent: string;
  accent2: string;
  ink: string;
  inkMuted: string;
  objA: string;
  objB: string;
  objC: string;
}

export interface Viewport {
  aspect: number;
  width: number;
  height: number;
  visibleW: number;
  visibleH: number;
  split: boolean;
  portrait: boolean;
}

export interface SceneBuildContext {
  palette: Palette;
  viewport: Viewport;
  envMap: THREE.Texture;
}

export interface BuiltScene {
  scene: THREE.Scene;
  update: (time: number) => void;
  dispose: () => void;
}
