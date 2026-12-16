declare module 'troika-three-text' {
  import type { Material } from 'three';

  export class Text {
    constructor();
    text: string;
    font: string;
    fontSize: number;
    maxWidth: number;
    whiteSpace: string;
    overflowWrap: string;
    textAlign: string;
    anchorX: string | number;
    anchorY: string | number;
    color: string | number;
    letterSpacing: number;
    lineHeight: string | number;
    material: Material;
    frustumCulled: boolean;
    textRenderInfo: { blockBounds?: number[] } | null;
    dispose(): void;
    sync(callback?: () => void): void;
  }

  export function preloadFont(options: { font?: string; characters?: string }, callback: () => void): void;
}
