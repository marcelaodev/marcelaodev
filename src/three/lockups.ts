import * as THREE from 'three';
import { createLabel, type FittedText } from './text';
import { makeGlowMaterial } from './props';

export interface BrandLockup {
  group: THREE.Group;
  width: number;
  height: number;
  label: FittedText;
}

/**
 * Small accent dot + mono wordmark. Group origin is its top-left edge.
 */
export async function createBrandLockup(
  brand: string,
  color: string,
  accent: string,
  fontSize: number,
  maxWidth: number,
  letterSpacing = 0.09,
): Promise<BrandLockup> {
  const safeBrand = (brand || 'Seu produto').trim() || 'Seu produto';
  const dotRadius = fontSize * 0.3;
  const gap = fontSize * 0.62;
  const label = await createLabel({
    text: safeBrand,
    font: 'mono',
    color,
    fontSize,
    maxWidth: Math.max(0.4, maxWidth - dotRadius * 2 - gap),
    align: 'left',
    letterSpacing,
    uppercase: true,
  });

  const shape = new THREE.Shape();
  shape.absarc(dotRadius, -label.height * 0.5, dotRadius, 0, Math.PI * 2, false);
  const geometry = new THREE.ShapeGeometry(shape, 24);
  const material = makeGlowMaterial(accent, 1);
  const mark = new THREE.Mesh(geometry, material);
  mark.frustumCulled = false;

  label.mesh.position.set(dotRadius * 2 + gap, 0, 0);
  const group = new THREE.Group();
  group.add(mark, label.mesh);

  return { group, width: dotRadius * 2 + gap + label.width, height: label.height, label };
}

/** Centres a top-left-origin group horizontally around `centerX`. */
export function centerGroupX(group: THREE.Group, width: number, centerX = 0): void {
  group.position.x = centerX - width / 2;
}
