import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Palette } from './types';

export function makeGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    gradient.addColorStop(0.55, 'rgba(255,255,255,0.16)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function makeGlowSprite(color: string, size: number, opacity: number, additive = true): THREE.Sprite {
  const texture = makeGlowTexture();
  const material = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  material.userData.baseOpacity = opacity;
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(size, size, 1);
  sprite.renderOrder = -2;
  return sprite;
}

export interface MetalOptions {
  roughness?: number;
  metalness?: number;
  iridescence?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  flatShading?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
  envMapIntensity?: number;
  transparent?: boolean;
  opacity?: number;
}

export function makePhysicalMaterial(color: string, options: MetalOptions = {}): THREE.MeshPhysicalMaterial {
  const {
    roughness = 0.18,
    metalness = 0.85,
    iridescence = 0.6,
    clearcoat = 1,
    clearcoatRoughness = 0.12,
    flatShading = false,
    emissive,
    emissiveIntensity = 0.5,
    envMapIntensity = 1.25,
    transparent = false,
    opacity = 1,
  } = options;
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness,
    iridescence,
    iridescenceIOR: 1.6,
    iridescenceThicknessMinimum: 140,
    iridescenceThicknessMaximum: 520,
    flatShading,
    transparent,
    opacity,
    envMapIntensity,
  });
  if (emissive) {
    material.emissive = new THREE.Color(emissive);
    material.emissiveIntensity = emissiveIntensity;
  }
  material.userData.baseOpacity = opacity;
  return material;
}

export function makeGlowMaterial(color: string, opacity = 0.9): THREE.MeshBasicMaterial {
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    toneMapped: false,
    depthWrite: false,
  });
  material.userData.baseOpacity = opacity;
  return material;
}

export function makeRoundedBox(width: number, height: number, depth: number, radius = 0.08): RoundedBoxGeometry {
  return new RoundedBoxGeometry(width, height, depth, 4, Math.min(radius, width / 2.05, height / 2.05, depth / 2.05));
}

/** Studio-style three-point lighting layered over the PMREM environment map. */
export function addStudioLights(scene: THREE.Scene, palette: Palette): void {
  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.position.set(4.5, 5.5, 6.5);
  scene.add(key);

  const rimA = new THREE.PointLight(palette.accent, 55, 22, 2);
  rimA.position.set(-4.5, 2.5, 4.0);
  scene.add(rimA);

  const rimB = new THREE.PointLight(palette.accent2, 65, 24, 2);
  rimB.position.set(4.8, -2.8, 3.0);
  scene.add(rimB);

  const top = new THREE.PointLight(palette.ink, 22, 20, 2);
  top.position.set(0, 5.5, 1.5);
  scene.add(top);

  if (palette.scheme === 'light') {
    key.intensity = 2.0;
    rimA.intensity = 26;
    rimB.intensity = 34;
  }
}

/** Deterministic pseudo-random generator so scenes look the same on every build. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
