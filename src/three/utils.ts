import * as THREE from 'three';
import { LOOP_DURATION } from './layout';

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeOutQuint = (t: number) => 1 - Math.pow(1 - clamp(t), 5);
export const easeInOutCubic = (t: number) => {
  const p = clamp(t);
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
};
export const easeOutBack = (t: number, overshoot = 1.4) => {
  const p = clamp(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + overshoot * Math.pow(p - 1, 2);
};

/** Returns 0..1 progress for an animation that begins at `delay` and lasts `duration` seconds. */
export const enterProgress = (time: number, delay: number, duration: number) =>
  clamp((time - delay) / duration);

export const pulseAt = (time: number, center: number, width: number) => {
  const d = Math.abs(time - center) / width;
  return d >= 1 ? 0 : Math.cos((d * Math.PI) / 2) ** 2;
};

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Picks a legible ink color for a filled accent surface. */
export function contrastInk(hex: string): string {
  return relativeLuminance(hex) > 0.3 ? '#0A0A0B' : '#FFFFFF';
}

export function formatTime(time: number): string {
  const t = Math.max(0, Math.min(LOOP_DURATION, time));
  return `${Math.floor(t)}.${Math.floor((t % 1) * 10)}s`;
}

/** Sets the opacity of every material under an object, preserving base opacity values. */
export function setOpacity(root: THREE.Object3D, opacity: number): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (!material) return;
    const list = Array.isArray(material) ? material : [material];
    for (const mat of list) {
      const m = mat as THREE.Material & { opacity: number; transparent: boolean; userData: { baseOpacity?: number } };
      if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = typeof m.opacity === 'number' ? m.opacity : 1;
      m.transparent = true;
      m.opacity = m.userData.baseOpacity * opacity;
      m.depthWrite = opacity > 0.98;
    }
  });
}

export function disposeObject(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh & { text?: string; dispose?: () => void };
    if (mesh.geometry) geometries.add(mesh.geometry);
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (material) {
      const list = Array.isArray(material) ? material : [material];
      for (const mat of list) {
        materials.add(mat);
        const m = mat as unknown as Record<string, unknown>;
        for (const key of ['map', 'alphaMap', 'emissiveMap', 'normalMap'] as const) {
          const tex = m[key];
          if (tex instanceof THREE.Texture) textures.add(tex);
        }
      }
    }
    // Troika Text owns extra geometry + worker resources.
    if (typeof mesh.dispose === 'function' && typeof mesh.text === 'string') mesh.dispose();
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}
