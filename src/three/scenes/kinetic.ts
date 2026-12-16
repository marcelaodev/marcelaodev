import * as THREE from 'three';
import type { BuiltScene, SceneBuildContext } from '../types';
import {
  addStudioLights,
  makeGlowMaterial,
  makeGlowSprite,
  makePhysicalMaterial,
  makeRoundedBox,
} from '../props';
import {
  contrastInk,
  disposeObject,
  easeOutBack,
  easeOutCubic,
  easeOutQuint,
  enterProgress,
  setOpacity,
} from '../utils';
import { createFittedText, createLabel, measureTextBlock, roundedRectShape, type FittedText } from '../text';
import { createBrandLockup } from '../lockups';
import { LOOP_DURATION } from '../layout';
import type { LoopCopy } from './orbit';

const TAU = Math.PI * 2;
const OMEGA = TAU / LOOP_DURATION;

function splitLines(raw: string, maxChars: number, maxLines = 3): string[] {
  const cleaned = raw.replace(/\r/g, '').trim() || 'Novo release.\nZero drama.';
  const segments = cleaned.split('\n');
  const out: string[] = [];
  for (const segment of segments) {
    const words = segment.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (candidate.length <= maxChars || !line) {
        line = candidate;
      } else {
        out.push(line);
        line = word;
      }
    }
    if (line) out.push(line);
  }
  if (out.length === 0) return ['Novo release.', 'Zero drama.'];
  if (out.length <= maxLines) return out;
  return [...out.slice(0, maxLines - 1), out.slice(maxLines - 1).join(' ')];
}

type DecorType = 'box' | 'ico' | 'torus' | 'octa' | 'knot' | 'sphere';

interface DecorLayout {
  type: DecorType;
  nx: number;
  ny: number;
  size: number;
  color: keyof Pick<SceneBuildContext['palette'], 'objA' | 'objB' | 'objC'>;
  speed: [number, number, number];
  tilt: [number, number, number];
}

const DECOR: DecorLayout[] = [
  { type: 'box', nx: 0.74, ny: 0.68, size: 0.46, color: 'objB', speed: [1, 2, 0], tilt: [0.5, 0.7, 0.2] },
  { type: 'torus', nx: -0.84, ny: 0.2, size: 0.62, color: 'objA', speed: [1, -1, 1], tilt: [1.1, 0.3, 0.2] },
  { type: 'ico', nx: 0.84, ny: 0.03, size: 0.56, color: 'objC', speed: [2, 1, 0], tilt: [0.3, 0.2, 0.1] },
  { type: 'octa', nx: -0.8, ny: -0.44, size: 0.56, color: 'objB', speed: [1, 2, 1], tilt: [0.2, 0.6, 0.0] },
  { type: 'knot', nx: 0.63, ny: -0.64, size: 0.92, color: 'objC', speed: [1, 1, 2], tilt: [0.4, 0.2, 0.1] },
  { type: 'sphere', nx: 0.2, ny: 0.9, size: 0.5, color: 'objA', speed: [0, 0, 0], tilt: [0, 0, 0] },
  { type: 'box', nx: -0.52, ny: -0.84, size: 0.28, color: 'objC', speed: [2, -1, 1], tilt: [0.8, 0.4, 0.3] },
];

interface AccentBar {
  group: THREE.Group;
  text: FittedText;
  baseY: number;
  delay: number;
  index: number;
}

interface PlainLine {
  text: FittedText;
  baseY: number;
  delay: number;
  index: number;
}

interface DecorShape {
  mesh: THREE.Mesh;
  base: THREE.Vector3;
  layout: DecorLayout;
  offset: number;
  baseScale: number;
}

export async function buildKineticScene(ctx: SceneBuildContext, copy: LoopCopy): Promise<BuiltScene> {
  const { palette: p, viewport: vp, envMap } = ctx;
  const scene = new THREE.Scene();
  scene.environment = envMap;
  addStudioLights(scene, p);

  const landscape = vp.aspect > 1.2;
  const maxHeadlineW = vp.portrait ? 4.12 : landscape ? 11.4 : 7.0;
  const maxHeadlineH = vp.portrait ? 3.3 : landscape ? 4.2 : 4.0;
  const maxFont = vp.portrait ? 1.25 : landscape ? 2.05 : 1.6;
  const marginX = -vp.visibleW / 2 + (vp.portrait ? 0.55 : landscape ? 1.0 : 0.62);

  const lines = splitLines(copy.headline, vp.portrait ? 12 : landscape ? 20 : 15, 3);
  const lineHeight = 0.9;
  const letterSpacing = -0.04;

  // Shared font size across all lines, derived from the unwrapped block.
  const probe = await measureTextBlock(lines.join('\n'), 'bold', lineHeight, letterSpacing);
  const font = Math.min(
    (maxHeadlineW * 0.92) / probe.width,
    (maxHeadlineH * 0.88) / probe.height,
    maxFont,
  );

  const barPadX = font * 0.2;
  const barPadY = font * 0.15;

  // Create lines in parallel.
  const lastIndex = lines.length - 1;
  const built = await Promise.all(
    lines.map(async (line, index) => {
      if (index === lastIndex) {
        const text = await createFittedText({
          text: line,
          font: 'bold',
          color: contrastInk(p.accent),
          maxWidth: maxHeadlineW,
          maxHeight: maxHeadlineH,
          wrapEm: 100,
          maxScale: font,
          align: 'center',
          lineHeight,
          letterSpacing,
        });
        const width = text.width + barPadX * 2;
        const height = text.height + barPadY * 2;
        const shape = roundedRectShape(width, height, height * 0.16);
        const geometry = new THREE.ShapeGeometry(shape, 10);
        geometry.translate(-width / 2, height / 2, 0);
        const plate = new THREE.Mesh(geometry, makeGlowMaterial(p.accent, 1));
        plate.frustumCulled = false;
        text.mesh.position.set(0, height / 2 - barPadY, 0.01);
        const group = new THREE.Group();
        group.add(plate, text.mesh);
        return { kind: 'bar' as const, group, text, width, height };
      }
      const text = await createFittedText({
        text: line,
        font: 'bold',
        color: p.ink,
        maxWidth: maxHeadlineW,
        maxHeight: maxHeadlineH,
        wrapEm: 100,
        maxScale: font,
        align: 'center',
        lineHeight,
        letterSpacing,
      });
      return { kind: 'line' as const, text, width: text.width, height: text.height };
    }),
  );

  const [subline, brand, handle] = await Promise.all([
    createLabel({
      text: copy.subline.trim() || 'Changelog que o time lê de verdade',
      font: 'mono',
      color: p.ink,
      fontSize: vp.portrait ? 0.18 : 0.2,
      maxWidth: maxHeadlineW * 0.94,
      align: 'center',
      letterSpacing: 0.09,
      uppercase: true,
    }),
    createBrandLockup(copy.brand, p.ink, p.accent, vp.portrait ? 0.2 : 0.21, vp.visibleW - (vp.portrait ? 1.1 : 2.0)),
    createLabel({
      text: copy.handle.trim() || 'seuproduto.com',
      font: 'mono',
      color: p.inkMuted,
      fontSize: vp.portrait ? 0.185 : 0.2,
      maxWidth: vp.visibleW - (vp.portrait ? 1.1 : 2.0),
      align: 'left',
      letterSpacing: 0.025,
    }),
  ]);

  // --- Stack layout ----------------------------------------------------------
  const gap = font * 0.075;
  const totalH = built.reduce((sum, item) => sum + item.height, 0) + gap * (built.length - 1);
  const centerY = vp.portrait ? -0.06 : -0.12;
  let cursorTop = centerY + totalH / 2;

  const plainLines: PlainLine[] = [];
  const accentBars: AccentBar[] = [];
  built.forEach((item, index) => {
    const delay = 0.05 + index * 0.085;
    if (item.kind === 'bar') {
      const y = cursorTop - item.height / 2;
      item.group.position.set(0, y, 0);
      accentBars.push({ group: item.group, text: item.text, baseY: y, delay, index });
      scene.add(item.group);
    } else {
      item.text.mesh.position.set(0, cursorTop, 0);
      plainLines.push({ text: item.text, baseY: cursorTop, delay, index });
      scene.add(item.text.mesh);
    }
    cursorTop -= item.height + gap;
  });

  const blockBottom = cursorTop + gap;
  const sublineTop = blockBottom - (vp.portrait ? 0.3 : 0.34);
  const sublineBase = new THREE.Vector3(0, sublineTop, 0);
  subline.mesh.position.copy(sublineBase);

  const brandBase = new THREE.Vector3(marginX, 3.46, 0);
  brand.group.position.copy(brandBase);
  const handleBase = new THREE.Vector3(marginX, -3.74, 0);
  handle.mesh.position.copy(handleBase);
  scene.add(subline.mesh, brand.group, handle.mesh);

  // --- Rings behind the type --------------------------------------------------
  const ringRadius = vp.portrait ? 1.75 : landscape ? 2.95 : 2.35;
  const ringTilt = new THREE.Group();
  ringTilt.position.set(0, centerY, -3.2);
  ringTilt.rotation.set(1.12, 0.12, 0.3);
  scene.add(ringTilt);
  const ringSpin = new THREE.Group();
  ringTilt.add(ringSpin);
  ringSpin.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(ringRadius, 0.032, 12, 200),
      makePhysicalMaterial(p.objA, { metalness: 0.95, roughness: 0.18, iridescence: 0.4 }),
    ),
  );
  ringSpin.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(ringRadius * 1.16, 0.014, 8, 200),
      makePhysicalMaterial(p.objB, {
        metalness: 0.7,
        roughness: 0.25,
        iridescence: 0.2,
        emissive: p.accent,
        emissiveIntensity: 0.4,
      }),
    ),
  );
  const ringBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 24, 24),
    makePhysicalMaterial(p.objC, { metalness: 0.65, roughness: 0.2, emissive: p.accent2, emissiveIntensity: 0.4 }),
  );
  ringBead.position.set(ringRadius, 0, 0);
  ringSpin.add(ringBead);

  const ringTiltB = new THREE.Group();
  ringTiltB.position.set(0, centerY, -3.5);
  ringTiltB.rotation.set(-0.95, -0.2, -0.35);
  scene.add(ringTiltB);
  const ringSpinB = new THREE.Group();
  ringTiltB.add(ringSpinB);
  ringSpinB.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(ringRadius * 0.86, 0.018, 8, 180),
      makePhysicalMaterial(p.accent, { metalness: 0.8, roughness: 0.24, iridescence: 0.2, emissive: p.accent, emissiveIntensity: 0.3 }),
    ),
  );

  const glow = makeGlowSprite(p.accent2, 9.5, p.scheme === 'light' ? 0.16 : 0.22, p.scheme === 'dark');
  glow.position.set(0, centerY, -3.9);
  scene.add(glow);

  // --- Floating geometry around the edges ------------------------------------
  const decorBase = vp.portrait ? 0.8 : landscape ? 1.18 : 0.98;
  const xFactor = vp.portrait ? 0.95 : 0.97;
  const shapes: DecorShape[] = DECOR.map((layout, index) => {
    const s = layout.size * decorBase;
    let geometry: THREE.BufferGeometry;
    let material: THREE.MeshPhysicalMaterial;
    switch (layout.type) {
      case 'box':
        geometry = makeRoundedBox(s, s, s, s * 0.2);
        material = makePhysicalMaterial(p[layout.color], { metalness: 0.72, roughness: 0.16, iridescence: 0.35 });
        break;
      case 'ico':
        geometry = new THREE.IcosahedronGeometry(s * 0.6, 0);
        material = makePhysicalMaterial(p[layout.color], {
          metalness: 0.78,
          roughness: 0.16,
          flatShading: true,
          iridescence: 1,
          emissive: p.accent2,
          emissiveIntensity: 0.15,
        });
        break;
      case 'torus':
        geometry = new THREE.TorusGeometry(s * 0.44, s * 0.15, 18, 72);
        material = makePhysicalMaterial(p[layout.color], { metalness: 1, roughness: 0.15, iridescence: 0.3 });
        break;
      case 'octa':
        geometry = new THREE.OctahedronGeometry(s * 0.62, 0);
        material = makePhysicalMaterial(p[layout.color], {
          metalness: 0.7,
          roughness: 0.17,
          flatShading: true,
          iridescence: 0.9,
          emissive: p.accent,
          emissiveIntensity: 0.14,
        });
        break;
      case 'knot':
        geometry = new THREE.TorusKnotGeometry(s * 0.3, s * 0.1, 110, 14, 2, 3);
        material = makePhysicalMaterial(p[layout.color], { metalness: 0.82, roughness: 0.16, iridescence: 0.8 });
        break;
      default:
        geometry = new THREE.SphereGeometry(s * 0.45, 32, 32);
        material = makePhysicalMaterial(p[layout.color], { metalness: 0.65, roughness: 0.14, iridescence: 0.5 });
    }
    const mesh = new THREE.Mesh(geometry, material);
    const base = new THREE.Vector3(
      layout.nx * (vp.visibleW / 2) * xFactor,
      layout.ny * (vp.visibleH / 2) * 0.9 + centerY * 0.4,
      -1.35 + (index % 3) * 0.22,
    );
    mesh.position.copy(base);
    mesh.rotation.set(layout.tilt[0], layout.tilt[1], layout.tilt[2]);
    scene.add(mesh);
    return { mesh, base, layout, offset: index * 1.37, baseScale: 1 };
  });

  function update(time: number): void {
    const t = time % LOOP_DURATION;
    const phase = t * OMEGA;

    ringSpin.rotation.z = phase;
    ringSpinB.rotation.z = -phase;
    glow.scale.setScalar(9.5 + 0.35 * Math.sin(phase * 2));

    for (const shape of shapes) {
      const { mesh, base, layout, offset } = shape;
      const pop = 0.2 + 0.8 * easeOutBack(enterProgress(t, 0.02 + (offset % 0.4), 0.58), 1.25);
      mesh.scale.setScalar(pop);
      mesh.position.y = base.y + Math.sin(phase + offset) * 0.1;
      mesh.rotation.x = layout.tilt[0] + phase * layout.speed[0];
      mesh.rotation.y = layout.tilt[1] + phase * layout.speed[1] + Math.sin(phase + offset) * 0.15;
      mesh.rotation.z = layout.tilt[2] + phase * layout.speed[2];
    }

    for (const line of plainLines) {
      const pIn = enterProgress(t, line.delay, 0.5);
      const eased = easeOutQuint(pIn);
      setOpacity(line.text.mesh, easeOutCubic(enterProgress(t, line.delay, 0.28)));
      line.text.mesh.position.y = line.baseY - 0.5 * (1 - eased);
      line.text.mesh.position.x = Math.sin(phase + line.index * 1.4) * 0.028;
    }

    for (const bar of accentBars) {
      const pIn = enterProgress(t, bar.delay, 0.52);
      const eased = easeOutQuint(pIn);
      setOpacity(bar.group, easeOutCubic(enterProgress(t, bar.delay, 0.28)));
      bar.group.position.y = bar.baseY - 0.45 * (1 - eased);
      bar.group.position.x = Math.sin(phase + bar.index * 1.4) * 0.028;
      bar.group.rotation.z = -0.018 + 0.006 * Math.sin(phase);
      const settle = 0.88 + 0.12 * easeOutBack(pIn, 1.5);
      bar.group.scale.setScalar(settle * (1 + 0.012 * Math.sin(phase * 2 + 0.6)));
    }

    const aBrand = easeOutCubic(enterProgress(t, 0.02, 0.34));
    setOpacity(brand.group, aBrand);
    brand.group.position.y = brandBase.y - 0.12 * (1 - easeOutQuint(enterProgress(t, 0.02, 0.4)));

    const aSub = easeOutCubic(enterProgress(t, 0.46, 0.4));
    setOpacity(subline.mesh, aSub);
    subline.mesh.position.y = sublineTop - 0.2 * (1 - easeOutQuint(enterProgress(t, 0.46, 0.46)));

    const aHandle = easeOutCubic(enterProgress(t, 0.58, 0.36));
    setOpacity(handle.mesh, aHandle);
    handle.mesh.position.y = handleBase.y - 0.12 * (1 - easeOutQuint(enterProgress(t, 0.58, 0.4)));
  }

  update(0);

  return {
    scene,
    update,
    dispose() {
      scene.environment = null;
      disposeObject(scene);
    },
  };
}
