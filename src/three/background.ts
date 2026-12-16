import * as THREE from 'three';
import type { Palette, SceneId } from './types';
import { hexToRgb } from './utils';

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform float uAspect;
  uniform vec3 uBg;
  uniform vec3 uBgLift;
  uniform vec3 uAccent;
  uniform vec3 uAccent2;
  uniform vec3 uInk;
  uniform float uLight;
  uniform float uVariant;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
    float t = uTime;

    // Deep vertical wash
    vec3 col = mix(uBg, uBgLift, smoothstep(0.0, 1.0, uv.y) * 0.82);

    // Slow drifting colour glows
    vec2 g1c = vec2(-0.30 * uAspect + sin(t * 0.55) * 0.07, 0.26 + cos(t * 0.42) * 0.05);
    float g1 = exp(-dot(p - g1c, p - g1c) * 2.6);
    vec2 g2c = vec2(0.34 * uAspect + cos(t * 0.47) * 0.07, -0.26 + sin(t * 0.63) * 0.06);
    float g2 = exp(-dot(p - g2c, p - g2c) * 2.9);
    float lightMul = mix(1.0, 0.52, uLight);
    col += uAccent * g1 * 0.22 * lightMul;
    col += uAccent2 * g2 * 0.20 * lightMul;

    // Soft aurora ribbon
    float n = vnoise(vec2(p.x * 1.4 + t * 0.05, p.y * 1.8 - t * 0.04));
    float wave = sin((p.x * 1.65 + p.y * 0.75) * 2.6 + t * 0.75 + n * 2.6);
    float band = smoothstep(0.52, 1.0, wave);
    col += mix(uAccent, uAccent2, clamp(uv.x + 0.15 * sin(t * 0.4), 0.0, 1.0)) * band * 0.045 * lightMul;

    // Kinetic grid: fast diagonal scan lines
    if (uVariant > 0.5 && uVariant < 1.5) {
      float scan = fract((p.x * 0.85 - p.y * 1.9) + t * 0.38);
      float line = smoothstep(0.965, 1.0, scan) + smoothstep(0.035, 0.0, scan);
      float mask = smoothstep(0.75, 0.1, length(p * vec2(0.7, 1.0)));
      col += mix(uAccent, uInk, 0.25) * line * mask * 0.07 * lightMul;
    }

    // Dotted engineering grid with a slow twinkle
    vec2 gridUv = p * vec2(11.0, 12.0);
    vec2 cell = floor(gridUv);
    float dotMask = smoothstep(0.085, 0.018, length(fract(gridUv) - 0.5));
    float twinkle = 0.62 + 0.38 * sin(t * 1.6 + hash21(cell) * 6.2831);
    float centerClear = smoothstep(0.03, 0.58, length(p * vec2(0.82, 1.0)));
    col += mix(uAccent, uInk, 0.42) * dotMask * twinkle * (0.30 + 0.70 * centerClear) * mix(0.17, 0.22, uLight);

    // Thin corner frame ticks
    float edgeX = smoothstep(0.012, 0.0, abs(abs(p.x) - (uAspect * 0.5 - 0.12)));
    float edgeY = smoothstep(0.012, 0.0, abs(abs(p.y) - 0.56));
    float cornerMask = smoothstep(0.2, 0.0, abs(length(p) - 0.68));
    col += mix(uInk, uAccent, 0.3) * max(edgeX, edgeY) * cornerMask * 0.08;

    // Vignette
    float vig = smoothstep(1.12, 0.28, length(p * vec2(0.82, 1.0)));
    col *= mix(uLight > 0.5 ? 0.88 : 0.66, 1.0, vig);

    // Film grain / dither
    float grain = hash21(gl_FragCoord.xy * 0.731 + floor(t * 30.0) * 17.13) - 0.5;
    col += grain * mix(0.05, 0.032, uLight);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

const VARIANT: Record<SceneId, number> = { orbit: 0, kinetic: 1, ribbon: 2 };

export interface BackgroundHandle {
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  update: (time: number, variant: SceneId) => void;
  dispose: () => void;
}

export function createBackground(palette: Palette, viewportAspect: number, variant: SceneId): BackgroundHandle {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTime: { value: 0 },
    uAspect: { value: viewportAspect },
    uBg: { value: new THREE.Vector3(...hexToRgb(palette.bg)) },
    uBgLift: { value: new THREE.Vector3(...hexToRgb(palette.bgLift)) },
    uAccent: { value: new THREE.Vector3(...hexToRgb(palette.accent)) },
    uAccent2: { value: new THREE.Vector3(...hexToRgb(palette.accent2)) },
    uInk: { value: new THREE.Vector3(...hexToRgb(palette.ink)) },
    uLight: { value: palette.scheme === 'light' ? 1 : 0 },
    uVariant: { value: VARIANT[variant] },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });

  const geometry = new THREE.PlaneGeometry(2, 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);

  return {
    scene,
    camera,
    update(time, nextVariant) {
      uniforms.uTime.value = time;
      uniforms.uVariant.value = VARIANT[nextVariant];
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
