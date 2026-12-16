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
  disposeObject,
  easeOutBack,
  easeOutCubic,
  easeOutQuint,
  enterProgress,
  setOpacity,
} from '../utils';
import { createFittedText, createLabel } from '../text';
import { createBrandLockup } from '../lockups';
import { LOOP_DURATION } from '../layout';
import type { LoopCopy } from './orbit';

const TAU = Math.PI * 2;
const OMEGA = TAU / LOOP_DURATION;

interface BeadDef {
  radius: number;
  lane: number;
  phase: number;
  speed: number;
  tiltX: number;
  tiltZ: number;
  color: 'objA' | 'objB' | 'objC';
  emissive?: string;
}

export async function buildRibbonScene(ctx: SceneBuildContext, copy: LoopCopy): Promise<BuiltScene> {
  const { palette: p, viewport: vp, envMap } = ctx;
  const scene = new THREE.Scene();
  scene.environment = envMap;
  addStudioLights(scene, p);

  const landscape = vp.aspect > 1.2;
  const maxTextW = vp.portrait ? 3.95 : landscape ? 6.6 : 4.05;
  const textX = vp.portrait ? 0 : -vp.visibleW / 2 + (landscape ? 1.0 : 0.62);

  const heroX = vp.portrait ? 0 : landscape ? 3.8 : 2.26;
  const heroY = vp.portrait ? 0.98 : landscape ? 0.02 : 0.02;
  const heroScale = vp.portrait ? 0.9 : landscape ? 1.22 : 1.0;

  const [headline, subline, brand, handle] = await Promise.all([
    createFittedText({
      text: copy.headline.trim() || 'Infra calma.\nLaunch barulhento.',
      font: 'bold',
      color: p.ink,
      maxWidth: maxTextW,
      maxHeight: vp.portrait ? 1.18 : landscape ? 2.2 : 1.95,
      wrapEm: vp.portrait ? 7.2 : landscape ? 9.2 : 8.0,
      maxScale: vp.portrait ? 0.8 : landscape ? 1.16 : 1.0,
      align: vp.portrait ? 'center' : 'left',
      lineHeight: 0.9,
      letterSpacing: -0.04,
    }),
    createFittedText({
      text: copy.subline.trim() || 'Infraestrutura dev sem dor de cabeça',
      font: 'medium',
      color: p.ink,
      maxWidth: maxTextW,
      maxHeight: vp.portrait ? 0.62 : 0.7,
      wrapEm: vp.portrait ? 16 : landscape ? 26 : 18,
      maxScale: vp.portrait ? 0.29 : 0.34,
      align: vp.portrait ? 'center' : 'left',
      lineHeight: 1.0,
      letterSpacing: 0,
    }),
    createBrandLockup(copy.brand, p.ink, p.accent, vp.portrait ? 0.2 : 0.21, maxTextW),
    createLabel({
      text: copy.handle.trim() || 'seuproduto.com',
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

  const ruleH = 0.042;
  const ruleW = landscape ? 0.72 : 0.56;
  const ruleGap = 0.13;
  const subBlockH = ruleH + ruleGap + subline.height;
  const gap = vp.portrait ? 0.2 : 0.28;
  const centerY = vp.portrait ? -2.22 : -0.25;
  const blockH = headline.height + gap + subBlockH;
  const headlineTop = centerY + blockH / 2;
  const subTop = headlineTop - headline.height - gap;
  const sublineTop = subTop - ruleH - ruleGap;

  headline.mesh.position.set(vp.portrait ? 0 : textX, headlineTop, 0);
  subline.mesh.position.set(vp.portrait ? 0 : textX, sublineTop, 0);

  const ruleGeo = makeRoundedBox(ruleW, ruleH, 0.02, 0.02);
  const rule = new THREE.Mesh(ruleGeo, makeGlowMaterial(p.accent, 1));
  const ruleBase = new THREE.Vector3(vp.portrait ? 0 : textX + ruleW / 2, subTop, 0.01);
  rule.position.copy(ruleBase);

  const handleBase = new THREE.Vector3(vp.portrait ? 0 : textX, vp.portrait ? -3.6 : -3.74, 0);
  handle.mesh.position.copy(handleBase);
  scene.add(brand.group, headline.mesh, subline.mesh, rule, handle.mesh);

  // --- Hero: liquid metal ribbons -------------------------------------------
  const hero = new THREE.Group();
  hero.position.set(heroX, heroY, -1.35);
  hero.scale.setScalar(heroScale);
  scene.add(hero);

  const glow = makeGlowSprite(p.accent2, 8.8, p.scheme === 'light' ? 0.2 : 0.34, p.scheme === 'dark');
  glow.position.set(0, 0, -2.2);
  hero.add(glow);

  const mainKnot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.34, 0.33, 220, 28, 2, 3),
    makePhysicalMaterial(p.objB, {
      metalness: 0.68,
      roughness: 0.15,
      iridescence: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.4,
    }),
  );
  mainKnot.rotation.set(0.35, 0.2, 0.1);
  hero.add(mainKnot);

  const chromeKnot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.92, 0.075, 250, 14, 3, 4),
    makePhysicalMaterial(p.objA, {
      metalness: 0.96,
      roughness: 0.12,
      iridescence: 0.3,
      envMapIntensity: 1.5,
    }),
  );
  chromeKnot.rotation.set(0.9, 0.25, 0.2);
  hero.add(chromeKnot);

  const accentKnot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.12, 0.14, 200, 18, 3, 5),
    makePhysicalMaterial(p.objC, {
      metalness: 0.62,
      roughness: 0.18,
      iridescence: 1,
      clearcoat: 1,
      emissive: p.accent2,
      emissiveIntensity: 0.1,
    }),
  );
  accentKnot.rotation.set(-0.4, 0.6, 0.3);
  hero.add(accentKnot);

  const beadDefs: BeadDef[] = [
    { radius: 0.17, lane: 2.32, phase: 0.4, speed: 1, tiltX: 1.02, tiltZ: 0.3, color: 'objA' },
    { radius: 0.115, lane: 2.62, phase: 2.3, speed: -1, tiltX: 1.3, tiltZ: -0.35, color: 'objB', emissive: p.accent },
    { radius: 0.085, lane: 1.95, phase: 4.0, speed: 2, tiltX: 0.75, tiltZ: 0.78, color: 'objC', emissive: p.accent2 },
    { radius: 0.07, lane: 2.85, phase: 5.2, speed: -2, tiltX: 1.45, tiltZ: 0.1, color: 'objA' },
  ];
  const beads = beadDefs.map((def) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(def.radius, 24, 24),
      makePhysicalMaterial(p[def.color], {
        metalness: 0.65,
        roughness: 0.15,
        emissive: def.emissive,
        emissiveIntensity: def.emissive ? 0.35 : 0,
      }),
    );
    hero.add(mesh);
    return { def, mesh };
  });

  const tmp = new THREE.Vector3();
  const euler = new THREE.Euler();

  function update(time: number): void {
    const t = time % LOOP_DURATION;
    const phase = t * OMEGA;

    const pop = 0.2 + 0.8 * easeOutBack(enterProgress(t, 0.02, 0.74), 1.15);
    hero.scale.setScalar(heroScale * pop);

    mainKnot.rotation.y = 0.2 + phase;
    mainKnot.rotation.x = 0.35 + Math.sin(phase + 0.3) * 0.22;
    mainKnot.rotation.z = 0.1 + Math.sin(phase * 2) * 0.1;
    mainKnot.position.y = Math.sin(phase + 0.2) * 0.08;

    chromeKnot.rotation.y = 0.25 - phase;
    chromeKnot.rotation.x = 0.9 + Math.sin(phase + 1.2) * 0.2;
    chromeKnot.rotation.z = 0.2 + phase * 0.0;

    accentKnot.rotation.y = 0.6 + phase * 2;
    accentKnot.rotation.x = -0.4 + Math.sin(phase + 2.4) * 0.25;
    accentKnot.rotation.z = 0.3 + Math.sin(phase) * 0.2;

    for (const { def, mesh } of beads) {
      const angle = phase * def.speed + def.phase;
      euler.set(def.tiltX, 0, def.tiltZ);
      tmp.set(Math.cos(angle) * def.lane, Math.sin(angle) * def.lane, 0).applyEuler(euler);
      mesh.position.copy(tmp);
    }

    const glowPulse = 1 + 0.05 * Math.sin(phase * 2 + 0.4);
    glow.scale.set(8.8 * glowPulse, 8.8 * glowPulse, 1);

    const aBrand = easeOutCubic(enterProgress(t, 0.02, 0.34));
    setOpacity(brand.group, aBrand);
    brand.group.position.y = brandBase.y - 0.12 * (1 - easeOutQuint(enterProgress(t, 0.02, 0.4)));

    const aHead = easeOutQuint(enterProgress(t, 0.06, 0.48));
    setOpacity(headline.mesh, easeOutCubic(enterProgress(t, 0.06, 0.3)));
    headline.mesh.position.y = headlineTop - 0.34 * (1 - aHead);

    const aRule = easeOutQuint(enterProgress(t, 0.26, 0.44));
    setOpacity(rule, easeOutCubic(enterProgress(t, 0.26, 0.28)));
    rule.scale.x = Math.max(0.001, aRule);
    rule.position.y = ruleBase.y - 0.16 * (1 - aRule);

    const aSub = easeOutCubic(enterProgress(t, 0.36, 0.38));
    setOpacity(subline.mesh, aSub);
    subline.mesh.position.y = sublineTop - 0.2 * (1 - easeOutQuint(enterProgress(t, 0.36, 0.42)));

    const aHandle = easeOutCubic(enterProgress(t, 0.52, 0.36));
    setOpacity(handle.mesh, aHandle);
    handle.mesh.position.y = handleBase.y - 0.12 * (1 - easeOutQuint(enterProgress(t, 0.52, 0.4)));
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
