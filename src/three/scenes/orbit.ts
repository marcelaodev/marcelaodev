import * as THREE from 'three';
import type { BuiltScene, SceneBuildContext } from '../types';
import {
  addStudioLights,
  makeGlowSprite,
  makeGlowTexture,
  makePhysicalMaterial,
  seededRandom,
} from '../props';
import { contrastInk, disposeObject, easeOutBack, easeOutCubic, easeOutQuint, enterProgress, setOpacity } from '../utils';
import { createFittedText, createLabel, createPill } from '../text';
import { createBrandLockup } from '../lockups';
import { LOOP_DURATION } from '../layout';

export interface LoopCopy {
  brand: string;
  headline: string;
  subline: string;
  handle: string;
}

const TAU = Math.PI * 2;
const OMEGA = TAU / LOOP_DURATION;

interface SatelliteDef {
  radius: number;
  lane: number;
  phase: number;
  speed: number;
  tiltX: number;
  tiltZ: number;
  color: string;
  emissive?: string;
}

export async function buildOrbitScene(ctx: SceneBuildContext, copy: LoopCopy): Promise<BuiltScene> {
  const { palette: p, viewport: vp, envMap } = ctx;
  const scene = new THREE.Scene();
  scene.environment = envMap;
  addStudioLights(scene, p);

  const landscape = vp.aspect > 1.2;
  const maxTextW = vp.portrait ? 3.95 : landscape ? 6.6 : 3.85;
  const textX = vp.portrait ? 0 : -vp.visibleW / 2 + (landscape ? 1.0 : 0.62);

  const heroX = vp.portrait ? 0 : landscape ? 3.85 : 2.3;
  const heroY = vp.portrait ? 0.98 : landscape ? 0.0 : 0.02;
  const heroScale = vp.portrait ? 0.9 : landscape ? 1.24 : 0.86;

  const [headline, pill, brand, handle] = await Promise.all([
    createFittedText({
      text: copy.headline.trim() || 'Lança logo.\nCom estilo.',
      font: 'bold',
      color: p.ink,
      maxWidth: maxTextW,
      maxHeight: vp.portrait ? 1.3 : landscape ? 2.3 : 2.1,
      wrapEm: vp.portrait ? 7.2 : landscape ? 9.2 : 8.0,
      maxScale: vp.portrait ? 0.82 : landscape ? 1.18 : 1.02,
      align: vp.portrait ? 'center' : 'left',
      lineHeight: 0.9,
      letterSpacing: -0.04,
    }),
    createPill({
      text: copy.subline.trim() || 'Loops 3D para dev tools e SaaS',
      font: 'medium',
      color: contrastInk(p.accent),
      fill: p.accent,
      maxWidth: maxTextW,
      maxHeight: vp.portrait ? 0.58 : 0.68,
      fontSize: vp.portrait ? 0.26 : 0.28,
      padX: 0.25,
      padY: 0.145,
    }),
    createBrandLockup(copy.brand, p.ink, p.accent, vp.portrait ? 0.2 : 0.21, maxTextW),
    createLabel({
      text: copy.handle.trim() || 'marcelao.dev',
      font: 'mono',
      color: p.inkMuted,
      fontSize: vp.portrait ? 0.185 : 0.2,
      maxWidth: maxTextW,
      align: vp.portrait ? 'center' : 'left',
      letterSpacing: 0.025,
    }),
  ]);

  // --- Text layout -----------------------------------------------------------
  const brandBase = new THREE.Vector3(vp.portrait ? -brand.width / 2 : textX, vp.portrait ? 3.56 : 3.46, 0);
  brand.group.position.copy(brandBase);

  const centerY = vp.portrait ? -2.26 : -0.22;
  const gap = vp.portrait ? 0.2 : 0.3;
  const blockH = headline.height + gap + pill.height;
  const headlineTop = centerY + blockH / 2;
  const pillTop = headlineTop - headline.height - gap;
  const headlineX = vp.portrait ? 0 : textX;
  const pillX = vp.portrait ? -pill.width / 2 : textX;
  const handleBase = new THREE.Vector3(vp.portrait ? 0 : textX, vp.portrait ? -3.6 : -3.74, 0);

  headline.mesh.position.set(headlineX, headlineTop, 0);
  pill.group.position.set(pillX, pillTop, 0);
  handle.mesh.position.copy(handleBase);

  scene.add(brand.group, headline.mesh, pill.group, handle.mesh);

  // --- Hero object -----------------------------------------------------------
  const hero = new THREE.Group();
  hero.position.set(heroX, heroY, -1.05);
  hero.scale.setScalar(heroScale);
  scene.add(hero);

  const glow = makeGlowSprite(p.accent, 8.4, p.scheme === 'light' ? 0.22 : 0.38, p.scheme === 'dark');
  glow.position.set(0, 0, -2.0);
  hero.add(glow);

  const gem = new THREE.Group();
  const gemGeo = new THREE.IcosahedronGeometry(1.2, 1);
  const crystal = new THREE.Mesh(
    gemGeo,
    makePhysicalMaterial(p.objA, {
      metalness: 0.92,
      roughness: 0.14,
      iridescence: 1,
      clearcoat: 1,
      flatShading: true,
      envMapIntensity: 1.5,
    }),
  );
  const edgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(p.accent),
    transparent: true,
    opacity: p.scheme === 'light' ? 0.32 : 0.24,
    toneMapped: false,
  });
  edgeMat.userData.baseOpacity = edgeMat.opacity;
  const gemEdges = new THREE.LineSegments(new THREE.EdgesGeometry(gemGeo, 1), edgeMat);
  gemEdges.scale.setScalar(1.006);
  gem.add(crystal, gemEdges);
  hero.add(gem);

  // Ring A with orbiting beads
  const ringTiltA = new THREE.Group();
  ringTiltA.rotation.set(1.1, 0.08, 0.3);
  hero.add(ringTiltA);
  const ringA = new THREE.Group();
  ringTiltA.add(ringA);
  ringA.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(1.98, 0.03, 12, 180),
      makePhysicalMaterial(p.objA, { metalness: 1, roughness: 0.16, iridescence: 0.25 }),
    ),
  );
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * TAU + 0.4;
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(i === 1 ? 0.125 : 0.095, 24, 24),
      makePhysicalMaterial(i === 1 ? p.objC : p.objB, {
        metalness: 0.65,
        roughness: 0.18,
        emissive: i === 1 ? p.accent2 : p.accent,
        emissiveIntensity: 0.35,
      }),
    );
    bead.position.set(Math.cos(angle) * 1.98, Math.sin(angle) * 1.98, 0);
    ringA.add(bead);
  }

  // Ring B
  const ringTiltB = new THREE.Group();
  ringTiltB.rotation.set(-1.0, 0.3, -0.24);
  hero.add(ringTiltB);
  const ringB = new THREE.Group();
  ringTiltB.add(ringB);
  ringB.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(2.34, 0.016, 8, 200),
      makePhysicalMaterial(p.accent, {
        metalness: 0.7,
        roughness: 0.24,
        iridescence: 0.2,
        emissive: p.accent,
        emissiveIntensity: 0.25,
      }),
    ),
  );
  const ringBBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 20, 20),
    makePhysicalMaterial(p.objC, { metalness: 0.7, roughness: 0.2, emissive: p.accent2, emissiveIntensity: 0.4 }),
  );
  ringBBead.position.set(2.34, 0, 0);
  ringB.add(ringBBead);

  // Free satellites on tilted orbits
  const satelliteDefs: SatelliteDef[] = [
    { radius: 0.165, lane: 2.15, phase: 0.3, speed: 1, tiltX: 1.02, tiltZ: 0.34, color: p.objB, emissive: p.accent },
    { radius: 0.11, lane: 2.62, phase: 2.2, speed: -1, tiltX: 1.28, tiltZ: -0.4, color: p.objC, emissive: p.accent2 },
    { radius: 0.08, lane: 1.78, phase: 4.1, speed: 2, tiltX: 0.72, tiltZ: 0.82, color: p.objA },
  ];
  const satellites = satelliteDefs.map((def) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(def.radius, 28, 28),
      makePhysicalMaterial(def.color, {
        metalness: 0.6,
        roughness: 0.16,
        emissive: def.emissive,
        emissiveIntensity: def.emissive ? 0.35 : 0,
      }),
    );
    hero.add(mesh);
    return { def, mesh };
  });

  // Dust halo
  const rand = seededRandom(11);
  const count = 90;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const accentColor = new THREE.Color(p.accent);
  const accent2Color = new THREE.Color(p.accent2);
  const inkColor = new THREE.Color(p.ink);
  for (let i = 0; i < count; i += 1) {
    const r = 2.05 + Math.pow(rand(), 0.65) * 1.75;
    const theta = rand() * TAU;
    const phi = Math.acos(2 * rand() - 1);
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    positions[i * 3 + 1] = Math.cos(phi) * r * 0.85;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r * 0.55 - 0.4;
    const pick = rand();
    const c = pick < 0.45 ? accentColor : pick < 0.72 ? accent2Color : inkColor;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.13,
    map: makeGlowTexture(),
    vertexColors: true,
    transparent: true,
    opacity: p.scheme === 'light' ? 0.55 : 0.8,
    depthWrite: false,
    blending: p.scheme === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending,
    toneMapped: false,
  });
  dustMat.userData.baseOpacity = dustMat.opacity;
  const dust = new THREE.Points(dustGeo, dustMat);
  hero.add(dust);

  const tmp = new THREE.Vector3();
  const euler = new THREE.Euler();

  function update(time: number): void {
    const t = time % LOOP_DURATION;
    const phase = t * OMEGA;

    // Hero entrance + continuous seamless motion
    const pop = 0.25 + 0.75 * easeOutBack(enterProgress(t, 0.02, 0.72), 1.2);
    hero.scale.setScalar(heroScale * pop);

    gem.rotation.y = phase * 1.0 - 0.35;
    gem.rotation.x = 0.22 + Math.sin(phase + 0.4) * 0.18;
    gem.rotation.z = Math.sin(phase * 2 + 0.2) * 0.08;
    gem.position.y = Math.sin(phase + 0.3) * 0.12;

    ringA.rotation.z = phase;
    ringB.rotation.z = -phase;

    for (const { def, mesh } of satellites) {
      const angle = phase * def.speed + def.phase;
      euler.set(def.tiltX, 0, def.tiltZ);
      tmp.set(Math.cos(angle) * def.lane, Math.sin(angle) * def.lane, 0).applyEuler(euler);
      mesh.position.copy(tmp);
    }

    dust.rotation.y = phase * 0.5;
    dust.rotation.x = Math.sin(phase) * 0.1;

    const glowPulse = 1 + 0.05 * Math.sin(phase * 2);
    glow.scale.set(8.4 * glowPulse, 8.4 * glowPulse, 1);

    // Text entrance
    const aBrand = easeOutCubic(enterProgress(t, 0.02, 0.34));
    setOpacity(brand.group, aBrand);
    brand.group.position.y = brandBase.y - 0.12 * (1 - easeOutQuint(enterProgress(t, 0.02, 0.4)));

    const aHead = easeOutQuint(enterProgress(t, 0.06, 0.48));
    setOpacity(headline.mesh, easeOutCubic(enterProgress(t, 0.06, 0.3)));
    headline.mesh.position.y = headlineTop - 0.34 * (1 - aHead);

    const aPill = easeOutQuint(enterProgress(t, 0.26, 0.44));
    setOpacity(pill.group, easeOutCubic(enterProgress(t, 0.26, 0.28)));
    pill.group.position.y = pillTop - 0.22 * (1 - aPill);

    const aHandle = easeOutCubic(enterProgress(t, 0.44, 0.36));
    setOpacity(handle.mesh, aHandle);
    handle.mesh.position.y = handleBase.y - 0.12 * (1 - easeOutQuint(enterProgress(t, 0.44, 0.4)));
  }

  update(0);

  return {
    scene,
    update,
    dispose() {
      // Shared environment map is owned by the engine.
      scene.environment = null;
      disposeObject(scene);
    },
  };
}
