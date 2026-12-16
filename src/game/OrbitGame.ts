import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createBackground, type BackgroundHandle } from '../three/background';
import { CAMERA_FOV, CAMERA_Z } from '../three/layout';
import { palettes } from '../three/palettes';
import {
  addStudioLights,
  makeGlowSprite,
  makeGlowTexture,
  makePhysicalMaterial,
  seededRandom,
} from '../three/props';
import { clamp, disposeObject, easeOutCubic, lerp } from '../three/utils';
import { GameAudio } from './gameAudio';
import {
  TARGET_RELOCATE_DELAY,
  advance,
  attemptLock,
  createInitialState,
  pauseRun,
  resumeRun,
  startRun,
  type GamePhase,
  type GameState,
} from './orbitLockLogic';
import { createPortalBridge, type PortalBridge } from './portal';

export interface PlayerSnapshot extends GameState {
  muted: boolean;
}

export type ToastTone = 'hit' | 'perfect' | 'miss' | 'flip';

export interface GameToast {
  id: number;
  text: string;
  tone: ToastTone;
}

export interface GameCallbacks {
  onSnapshot?: (snapshot: PlayerSnapshot) => void;
  onToast?: (toast: GameToast) => void;
}

export interface GameOptions {
  callbacks?: GameCallbacks;
  /** Override portal auto-detection (used by tests or embeds). */
  portalSearch?: string;
  /** Disable audio entirely (tests / reduced sensory mode). */
  silent?: boolean;
  /** Override RNG for target relocation (tests). */
  rng?: () => number;
}

const TAU = Math.PI * 2;
const RING_RADIUS = 2.15;
const WORLD_HEIGHT = 2 * Math.tan((CAMERA_FOV * Math.PI) / 360) * CAMERA_Z;
const WORLD_BASE_Y = 0.12;
const BEST_KEY = 'orbit-lock-best-v1';
const MUTED_KEY = 'orbit-lock-muted-v1';
const PARTICLE_DURATION = 0.62;

const readStorage = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeStorage = (key: string, value: string): void => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode / storage disabled: the game still works for this session.
  }
};

class ParticleBurst {
  readonly points: THREE.Points;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.PointsMaterial;
  private readonly positions: Float32Array;
  private readonly velocities: Float32Array;
  private readonly count = 30;
  active = false;
  private life = 0;

  constructor() {
    this.positions = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count * 3);
    const colors = new Float32Array(this.count * 3);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.material = new THREE.PointsMaterial({
      size: 0.2,
      map: makeGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.points.renderOrder = 4;
  }

  spawn(origin: THREE.Vector3, palette: THREE.Color[], power = 1): void {
    this.active = true;
    this.life = 0;
    this.points.visible = true;
    const colorAttr = this.geometry.getAttribute('color') as THREE.BufferAttribute;
    const colorArray = colorAttr.array as Float32Array;
    for (let i = 0; i < this.count; i += 1) {
      const angle = Math.random() * TAU;
      const speed = (0.9 + Math.random() * 2.9) * power;
      this.positions[i * 3] = origin.x;
      this.positions[i * 3 + 1] = origin.y;
      this.positions[i * 3 + 2] = origin.z;
      this.velocities[i * 3] = Math.cos(angle) * speed;
      this.velocities[i * 3 + 1] = Math.sin(angle) * speed;
      this.velocities[i * 3 + 2] = (Math.random() - 0.5) * 1.8 * power;
      const color = palette[i % palette.length];
      colorArray[i * 3] = color.r;
      colorArray[i * 3 + 1] = color.g;
      colorArray[i * 3 + 2] = color.b;
    }
    this.geometry.getAttribute('position').needsUpdate = true;
    colorAttr.needsUpdate = true;
    this.material.opacity = 1;
  }

  update(dt: number): void {
    if (!this.active) return;
    this.life += dt;
    const progress = this.life / PARTICLE_DURATION;
    if (progress >= 1) {
      this.active = false;
      this.points.visible = false;
      return;
    }
    const drag = Math.exp(-2.1 * dt);
    for (let i = 0; i < this.count; i += 1) {
      this.velocities[i * 3] *= drag;
      this.velocities[i * 3 + 1] *= drag;
      this.velocities[i * 3 + 2] *= drag;
      this.positions[i * 3] += this.velocities[i * 3] * dt;
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;
    }
    this.geometry.getAttribute('position').needsUpdate = true;
    this.material.opacity = Math.pow(1 - progress, 1.45);
    this.material.size = lerp(0.24, 0.1, progress);
  }

  reset(): void {
    this.active = false;
    this.life = 0;
    this.points.visible = false;
    this.material.opacity = 0;
  }
}

interface Shockwave {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
  duration: number;
  from: number;
  to: number;
}

/**
 * Orbit Lock renderer + game loop.
 * Pure rules live in orbitLockLogic.ts; this class handles WebGL visuals, input timers,
 * sound cues, persistence and optional portal lifecycle hooks.
 */
export class OrbitGame {
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: GameCallbacks;
  private readonly options: GameOptions;
  private readonly audio = new GameAudio();
  private readonly rng: () => number;

  private renderer: THREE.WebGLRenderer | null = null;
  private envMap: THREE.Texture | null = null;
  private background: BackgroundHandle | null = null;
  private bgAspect = 0;
  private readonly worldScene = new THREE.Scene();
  private readonly world = new THREE.Group();
  private readonly camera: THREE.PerspectiveCamera;
  private worldScale = 1;
  private resizeObserver: ResizeObserver | null = null;

  private portal: PortalBridge | null = null;
  private portalInGameplay = false;
  private state: GameState = createInitialState();
  private muted = false;
  private ready = false;
  private disposed = false;
  private raf = 0;
  private lastTs = 0;
  private ambient = 0;
  private toastSeq = 0;

  // Timers / feedback
  private inputLock = 0;
  private pendingTargetGeometry = false;
  private targetAlpha = 1;
  private targetAlphaTarget = 1;
  private hitFlash = 0;
  private missFlash = 0;
  private shake = 0;
  private orbitPulse = 0;

  // Scene objects
  private readonly palette = palettes.ink;
  private crystal!: THREE.Group;
  private centerGlow!: THREE.Sprite;
  private haloRing!: THREE.Mesh;
  private targetGlow!: THREE.Mesh;
  private targetCore!: THREE.Mesh;
  private targetMarker!: THREE.Mesh;
  private readonly targetGlowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FF7B1A'),
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  private readonly targetCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FF7B1A'),
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  private readonly targetMarkerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFF4E8'),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  private satellite!: THREE.Group;
  private satelliteMesh!: THREE.Mesh;
  private satelliteMat!: THREE.MeshPhysicalMaterial;
  private satelliteGlow!: THREE.Sprite;
  private trail!: THREE.Points;
  private trailGeometry!: THREE.BufferGeometry;
  private trailPositions!: Float32Array;
  private readonly trailCount = 26;
  private bursts: ParticleBurst[] = [];
  private hitWave!: Shockwave;
  private missWave!: Shockwave;
  private burstColors: THREE.Color[] = [];
  private missColors: THREE.Color[] = [];
  private glowTexture: THREE.Texture | null = null;

  constructor(canvas: HTMLCanvasElement, options: GameOptions = {}) {
    this.canvas = canvas;
    this.options = options;
    this.callbacks = options.callbacks ?? {};
    this.rng = options.rng ?? Math.random;
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, 9 / 16, 0.1, 100);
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
    if (this.disposed) return;
    this.muted = readStorage(MUTED_KEY) === '1';
    this.audio.setMuted(this.muted);
    const storedBest = Number(readStorage(BEST_KEY) ?? '0');
    this.state = createInitialState(Number.isFinite(storedBest) ? storedBest : 0);

    const portalPromise = createPortalBridge(this.options.portalSearch ?? window.location.search).catch(() => null);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.autoClear = false;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.035);
    this.envMap = target.texture;
    pmrem.dispose();
    (room as unknown as { dispose?: () => void }).dispose?.();

    this.buildScene();
    this.resize();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.portal = await portalPromise;
    if (this.disposed) return;
    this.portal?.loadingStart();
    this.portal?.loadingStop();

    this.ready = true;
    this.emit();
    this.lastTs = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  // --- Public controls ------------------------------------------------------

  start(): void {
    if (!this.ready || this.disposed) return;
    this.audio.unlock();
    if (this.options.silent) this.audio.setMuted(true);
    const wasPlaying = this.state.phase === 'playing';
    this.state = startRun(this.state);
    this.resetRunFeedback();
    this.audio.start();
    if (!wasPlaying) this.portalStartGameplay();
    this.emit();
  }

  pause(): void {
    if (!this.ready || this.state.phase !== 'playing') return;
    this.state = pauseRun(this.state);
    this.portalStopGameplay();
    this.audio.click();
    this.emit();
  }

  resume(): void {
    if (!this.ready || this.state.phase !== 'paused') return;
    this.audio.unlock();
    this.state = resumeRun(this.state);
    this.portalStartGameplay();
    this.audio.click();
    this.lastTs = performance.now();
    this.emit();
  }

  togglePause(): void {
    if (this.state.phase === 'playing') this.pause();
    else if (this.state.phase === 'paused') this.resume();
  }

  toggleMuted(): void {
    if (!this.ready) return;
    this.muted = !this.muted;
    this.audio.unlock();
    this.audio.setMuted(this.muted || Boolean(this.options.silent));
    writeStorage(MUTED_KEY, this.muted ? '1' : '0');
    this.audio.click();
    this.emit();
  }

  /** Requests a portal ad break if an SDK is active; resolves immediately on the open web. */
  async commercialBreak(): Promise<void> {
    try {
      await this.portal?.commercialBreak();
    } catch {
      // Never block play on an ad failure.
    }
  }

  attempt(): void {
    if (!this.ready || this.disposed) return;
    if (this.state.phase !== 'playing' || this.inputLock > 0) return;
    const result = attemptLock(this.state, this.rng);
    if (result.outcome === 'ignored') return;
    this.state = result.state;
    const position = this.satellitePosition(this.state.angle);

    if (result.outcome === 'hit' || result.outcome === 'perfect') {
      const perfect = result.outcome === 'perfect';
      this.inputLock = TARGET_RELOCATE_DELAY;
      this.pendingTargetGeometry = true;
      this.targetAlphaTarget = 0;
      this.hitFlash = 1;
      this.orbitPulse = 1;
      this.spawnBurst(position, perfect ? 1.45 : 1, perfect);
      this.fireShockwave(this.hitWave, position);

      if (perfect) this.audio.perfect(this.state.combo);
      else this.audio.hit(this.state.combo);

      const flipped = result.events.includes('flip');
      if (flipped) this.audio.flip();
      if (perfect || flipped || this.state.combo % 5 === 0) this.portal?.happyTime();

      let text = perfect ? '+2 PERFEITO!' : '+1';
      if (flipped) text = perfect ? '+2 PERFEITO! · SENTIDO INVERTIDO' : '+1 · SENTIDO INVERTIDO';
      else if (this.state.combo >= 5) text += ` · COMBO ×${this.state.combo}`;
      this.emitToast(text, perfect ? 'perfect' : flipped ? 'flip' : 'hit');
    } else {
      this.missFlash = 1;
      this.shake = 1;
      this.spawnMissParticles(position);
      this.fireShockwave(this.missWave, position);
      this.audio.miss();

      if (result.events.includes('over')) {
        this.audio.gameOver();
        this.portalStopGameplay();
        writeStorage(BEST_KEY, String(this.state.best));
      } else {
        this.emitToast(
          `ERROU! ${this.state.lives} ${this.state.lives === 1 ? 'VIDA RESTANTE' : 'VIDAS RESTANTES'}`,
          'miss',
        );
      }
    }
    this.emit();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.portalStopGameplay();
    if (this.background) {
      this.background.dispose();
      this.background = null;
    }
    this.worldScene.environment = null;
    disposeObject(this.worldScene);
    this.worldScene.clear();
    if (this.envMap) {
      this.envMap.dispose();
      this.envMap = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.bursts = [];
  }

  // --- Scene construction ---------------------------------------------------

  private buildScene(): void {
    const p = this.palette;
    this.worldScene.environment = this.envMap;
    addStudioLights(this.worldScene, p);
    this.world.position.set(0, WORLD_BASE_Y, 0);
    this.worldScene.add(this.world);

    // Crystal centerpiece
    this.crystal = new THREE.Group();
    this.crystal.position.set(0, 0, -0.22);
    const gemGeo = new THREE.IcosahedronGeometry(0.82, 1);
    const gem = new THREE.Mesh(
      gemGeo,
      makePhysicalMaterial(p.objA, {
        metalness: 0.9,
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
      opacity: 0.32,
      toneMapped: false,
    });
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(gemGeo, 1), edgeMat);
    edges.scale.setScalar(1.006);
    this.crystal.add(gem, edges);
    this.world.add(this.crystal);

    this.centerGlow = makeGlowSprite(p.accent, 3.8, 0.3, true);
    this.centerGlow.position.set(0, 0, -0.6);
    this.world.add(this.centerGlow);

    // Base ring + subtle diamond markers
    const ringMat = makePhysicalMaterial(p.objA, { metalness: 1, roughness: 0.16, iridescence: 0.25 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RING_RADIUS, 0.024, 12, 220), ringMat);
    ring.position.z = 0.02;
    this.world.add(ring);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.009, 8, 180),
      makePhysicalMaterial(p.objC, { metalness: 0.7, roughness: 0.22, iridescence: 0.2, emissive: p.accent2, emissiveIntensity: 0.25 }),
    );
    innerRing.position.z = -0.05;
    this.world.add(innerRing);

    for (let i = 0; i < 4; i += 1) {
      const angle = (i / 4) * TAU + Math.PI / 4;
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 16, 16),
        makePhysicalMaterial(p.objC, { metalness: 0.65, roughness: 0.2, emissive: p.accent2, emissiveIntensity: 0.3 }),
      );
      marker.position.set(Math.cos(angle) * RING_RADIUS, Math.sin(angle) * RING_RADIUS, 0.03);
      this.world.add(marker);
    }

    // Decorative tilted halo behind the action plane
    this.haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.48, 0.012, 8, 200),
      makePhysicalMaterial(p.accent2, {
        metalness: 0.8,
        roughness: 0.24,
        iridescence: 0.2,
        emissive: p.accent2,
        emissiveIntensity: 0.3,
      }),
    );
    this.haloRing.position.set(0, 0, -0.85);
    this.haloRing.rotation.set(1.12, 0.18, 0.25);
    this.world.add(this.haloRing);

    // Target arc (geometries are rebuilt whenever the target changes)
    this.targetGlow = new THREE.Mesh(new THREE.BufferGeometry(), this.targetGlowMat);
    this.targetCore = new THREE.Mesh(new THREE.BufferGeometry(), this.targetCoreMat);
    this.targetMarker = new THREE.Mesh(new THREE.BufferGeometry(), this.targetMarkerMat);
    this.targetGlow.position.z = 0.012;
    this.targetCore.position.z = 0.028;
    this.targetMarker.position.z = 0.036;
    this.world.add(this.targetGlow, this.targetCore, this.targetMarker);
    this.applyTargetGeometry(this.state.targetAngle, this.state.targetHalf);

    // Satellite, glow, and trail
    this.satellite = new THREE.Group();
    this.satellite.position.z = 0.18;
    this.satelliteMat = makePhysicalMaterial(p.objB, {
      metalness: 0.55,
      roughness: 0.18,
      iridescence: 0.35,
      emissive: p.accent,
      emissiveIntensity: 0.65,
    });
    this.satelliteMesh = new THREE.Mesh(new THREE.SphereGeometry(0.165, 28, 28), this.satelliteMat);
    this.satelliteGlow = makeGlowSprite(p.accent, 1.25, 0.78, true);
    this.satelliteGlow.position.set(0, 0, -0.02);
    this.satellite.add(this.satelliteMesh, this.satelliteGlow);
    this.world.add(this.satellite);

    this.glowTexture = makeGlowTexture();
    this.trailPositions = new Float32Array(this.trailCount * 3);
    this.trailGeometry = new THREE.BufferGeometry();
    this.trailGeometry.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    const trailMat = new THREE.PointsMaterial({
      size: 0.21,
      map: this.glowTexture,
      color: new THREE.Color('#FF9A4D'),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.trail = new THREE.Points(this.trailGeometry, trailMat);
    this.trail.frustumCulled = false;
    this.trail.position.z = 0.14;
    this.trail.renderOrder = 2;
    this.world.add(this.trail);

    // Particle bursts & shockwaves
    this.burstColors = [
      new THREE.Color('#FF7B1A'),
      new THREE.Color('#FFB25C'),
      new THREE.Color('#4DA9FF'),
      new THREE.Color('#FFF4E8'),
    ];
    this.missColors = [new THREE.Color('#FF5A5A'), new THREE.Color('#FF8C6B')];
    for (let i = 0; i < 4; i += 1) {
      const burst = new ParticleBurst();
      this.bursts.push(burst);
      this.world.add(burst.points);
    }
    const waveGeo = new THREE.RingGeometry(0.93, 1.0, 64);
    this.hitWave = {
      mesh: new THREE.Mesh(
        waveGeo,
        new THREE.MeshBasicMaterial({
          color: new THREE.Color('#FFB25C'),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
      ),
      material: null as unknown as THREE.MeshBasicMaterial,
      active: false,
      life: 0,
      duration: 0.46,
      from: 0.35,
      to: 3.7,
    };
    this.hitWave.material = this.hitWave.mesh.material as THREE.MeshBasicMaterial;
    this.hitWave.mesh.visible = false;
    this.hitWave.mesh.position.z = 0.18;
    this.hitWave.mesh.renderOrder = 3;
    this.world.add(this.hitWave.mesh);

    this.missWave = {
      mesh: new THREE.Mesh(
        waveGeo.clone(),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color('#FF5A5A'),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
      ),
      material: null as unknown as THREE.MeshBasicMaterial,
      active: false,
      life: 0,
      duration: 0.34,
      from: 0.25,
      to: 2.1,
    };
    this.missWave.material = this.missWave.mesh.material as THREE.MeshBasicMaterial;
    this.missWave.mesh.visible = false;
    this.missWave.mesh.position.z = 0.18;
    this.missWave.mesh.renderOrder = 3;
    this.world.add(this.missWave.mesh);

    // Star dust for depth
    const rand = seededRandom(23);
    const count = 80;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const c1 = new THREE.Color(p.accent);
    const c2 = new THREE.Color(p.accent2);
    const c3 = new THREE.Color(p.ink);
    for (let i = 0; i < count; i += 1) {
      const r = 2.8 + rand() * 2.2;
      const theta = rand() * TAU;
      positions[i * 3] = Math.cos(theta) * r * 1.1;
      positions[i * 3 + 1] = Math.sin(theta) * r;
      positions[i * 3 + 2] = -1.6 - rand() * 2;
      const pick = rand();
      const c = pick < 0.45 ? c1 : pick < 0.75 ? c2 : c3;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.12,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.world.add(new THREE.Points(dustGeo, dustMat));
  }

  private applyTargetGeometry(angle: number, half: number): void {
    const swap = (mesh: THREE.Mesh, geometry: THREE.BufferGeometry) => {
      if (mesh.geometry && mesh.geometry !== geometry) mesh.geometry.dispose();
      mesh.geometry = geometry;
    };
    swap(this.targetGlow, new THREE.RingGeometry(1.8, 2.52, 64, 1, angle - half, half * 2));
    swap(this.targetCore, new THREE.RingGeometry(1.97, 2.33, 64, 1, angle - half, half * 2));
    swap(this.targetMarker, new THREE.RingGeometry(2.43, 2.56, 6, 1, angle - 0.032, 0.064));
  }

  private resetRunFeedback(): void {
    this.inputLock = 0;
    this.pendingTargetGeometry = false;
    this.targetAlpha = 1;
    this.targetAlphaTarget = 1;
    this.hitFlash = 0;
    this.missFlash = 0;
    this.shake = 0;
    this.orbitPulse = 0;
    this.applyTargetGeometry(this.state.targetAngle, this.state.targetHalf);
    for (const burst of this.bursts) burst.reset();
    this.hitWave.active = false;
    this.hitWave.mesh.visible = false;
    this.missWave.active = false;
    this.missWave.mesh.visible = false;
  }

  private satellitePosition(angle: number): THREE.Vector3 {
    return new THREE.Vector3(Math.cos(angle) * RING_RADIUS, Math.sin(angle) * RING_RADIUS, 0.18);
  }

  private spawnBurst(origin: THREE.Vector3, power: number, perfect: boolean): void {
    const burst = this.bursts.find((item) => !item.active) ?? this.bursts[0];
    burst.spawn(origin, this.burstColors, power);
    if (perfect) {
      const second = this.bursts.find((item) => !item.active);
      if (second) second.spawn(origin, this.burstColors, power * 0.7);
    }
  }

  private spawnMissParticles(origin: THREE.Vector3): void {
    const burst = this.bursts.find((item) => !item.active) ?? this.bursts[0];
    burst.spawn(origin, this.missColors, 0.8);
  }

  private fireShockwave(wave: Shockwave, origin: THREE.Vector3): void {
    wave.active = true;
    wave.life = 0;
    wave.mesh.position.set(origin.x, origin.y, 0.18);
    wave.mesh.scale.setScalar(wave.from);
    wave.mesh.visible = true;
    wave.material.opacity = 0.95;
  }

  // --- Frame loop -----------------------------------------------------------

  private frame = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.ambient += dt;

    if (this.state.phase === 'playing') {
      this.state = advance(this.state, dt);
      this.updatePlayingTimers(dt);
    } else if (this.state.phase !== 'paused') {
      this.updateCosmeticTimers(dt);
    }

    this.updateVisuals(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private updateCosmeticTimers(dt: number): void {
    this.hitFlash = Math.max(0, this.hitFlash - dt * 4.2);
    this.missFlash = Math.max(0, this.missFlash - dt * 4);
    this.shake = Math.max(0, this.shake - dt * 3.6);
    this.orbitPulse = Math.max(0, this.orbitPulse - dt * 3.1);
  }

  private updatePlayingTimers(dt: number): void {
    this.updateCosmeticTimers(dt);
    if (this.inputLock > 0) {
      this.inputLock = Math.max(0, this.inputLock - dt);
      if (this.pendingTargetGeometry && this.inputLock <= 0.07) {
        this.applyTargetGeometry(this.state.targetAngle, this.state.targetHalf);
        this.pendingTargetGeometry = false;
        this.targetAlphaTarget = 1;
      }
      if (this.inputLock === 0 && this.pendingTargetGeometry) {
        this.applyTargetGeometry(this.state.targetAngle, this.state.targetHalf);
        this.pendingTargetGeometry = false;
        this.targetAlphaTarget = 1;
      }
    }
    const speed = this.inputLock > 0.07 ? 18 : 11;
    this.targetAlpha += (this.targetAlphaTarget - this.targetAlpha) * Math.min(1, dt * speed);
  }

  private updateVisuals(dt: number): void {
    const p = this.palette;
    const t = this.ambient;
    const paused = this.state.phase === 'paused';

    // Crystal idle animation (keeps the scene alive on menus)
    this.crystal.rotation.y = t * 0.5 - 0.4;
    this.crystal.rotation.x = 0.24 + Math.sin(t * 0.55) * 0.16;
    this.crystal.rotation.z = Math.sin(t * 1.1) * 0.07;
    this.crystal.position.y = Math.sin(t * 0.9 + 0.4) * 0.08 - 0.02;

    this.haloRing.rotation.z = t * 0.16;
    this.haloRing.rotation.x = 1.12 + Math.sin(t * 0.4) * 0.08;

    const displayAngle =
      this.state.phase === 'ready' ? 0.9 + t * 0.48 : this.state.angle;

    const sx = Math.cos(displayAngle) * RING_RADIUS;
    const sy = Math.sin(displayAngle) * RING_RADIUS;
    this.satellite.position.set(sx, sy, 0.18);
    this.satelliteMesh.rotation.y = t * 1.6;
    const satPulse = 1 + 0.08 * Math.sin(t * 5.2);
    this.satelliteMesh.scale.setScalar(satPulse);
    this.satelliteGlow.scale.set(1.25 * satPulse, 1.25 * satPulse, 1);

    // Trail points follow recent angular history.
    const dir = this.state.direction;
    for (let i = 0; i < this.trailCount; i += 1) {
      const trailAngle = displayAngle - dir * (i + 1) * 0.052;
      const radius = RING_RADIUS + Math.sin(i * 0.7) * 0.015;
      this.trailPositions[i * 3] = Math.cos(trailAngle) * radius;
      this.trailPositions[i * 3 + 1] = Math.sin(trailAngle) * radius;
      this.trailPositions[i * 3 + 2] = 0;
    }
    this.trailGeometry.getAttribute('position').needsUpdate = true;

    // Target arc visuals
    const pulse = 0.86 + 0.14 * Math.sin(t * 5.4);
    const alpha = clamp(this.targetAlpha, 0, 1);
    const introFade = this.state.phase === 'over' ? 0.35 : 1;
    this.targetGlowMat.opacity = alpha * introFade * (0.3 + 0.08 * pulse + this.hitFlash * 0.5);
    this.targetCoreMat.opacity = alpha * introFade * (0.72 + 0.24 * pulse);
    this.targetMarkerMat.opacity = alpha * introFade * (0.74 + 0.26 * Math.sin(t * 5.4 + 0.8));
    const targetScale = 1 + this.hitFlash * 0.035;
    this.targetGlow.scale.setScalar(targetScale);
    this.targetCore.scale.setScalar(targetScale);

    // Shockwaves & particles keep animating after a miss ends the run (unless paused)
    if (!paused) {
      for (const burst of this.bursts) burst.update(dt);
      for (const wave of [this.hitWave, this.missWave]) {
        if (!wave.active) continue;
        wave.life += dt;
        const progress = wave.life / wave.duration;
        if (progress >= 1) {
          wave.active = false;
          wave.mesh.visible = false;
          wave.material.opacity = 0;
          continue;
        }
        const eased = easeOutCubic(progress);
        wave.mesh.scale.setScalar(lerp(wave.from, wave.to, eased));
        wave.material.opacity = Math.pow(1 - progress, 1.6) * 0.95;
      }
    }

    // Camera/world response: shake on miss, pulse on hit
    const shakeAmount = this.shake * 0.16;
    const shakeX = (Math.random() - 0.5) * shakeAmount * 2;
    const shakeY = (Math.random() - 0.5) * shakeAmount * 2;
    const scalePulse = 1 + this.hitFlash * 0.018 + this.orbitPulse * 0.012;
    this.world.position.set(shakeX, WORLD_BASE_Y + shakeY, 0);
    this.world.scale.setScalar(this.worldScale * scalePulse);

    // Center glow pulse
    const centerGlowScale = 3.8 * (1 + 0.05 * Math.sin(t * 2.4) + this.hitFlash * 0.18);
    this.centerGlow.scale.set(centerGlowScale, centerGlowScale, 1);

    // Subtle emissive shift on the satellite when a miss just happened
    this.satelliteMat.emissive.set(p.accent);
    if (this.missFlash > 0.01) {
      this.satelliteMat.emissive.lerp(new THREE.Color('#FF3B3B'), Math.min(1, this.missFlash));
    }
  }

  private draw(): void {
    if (!this.renderer) return;
    const renderer = this.renderer;
    renderer.clear();
    if (this.background) {
      this.background.update(this.ambient % 6, 'orbit');
      renderer.render(this.background.scene, this.background.camera);
      renderer.clearDepth();
    }
    renderer.render(this.worldScene, this.camera);
  }

  private resize(): void {
    if (!this.renderer) return;
    const width = Math.max(1, Math.round(this.canvas.clientWidth || 360));
    const height = Math.max(1, Math.round(this.canvas.clientHeight || 640));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    const visibleW = WORLD_HEIGHT * this.camera.aspect;
    this.worldScale = clamp((visibleW * 0.74) / (RING_RADIUS * 2), 0.45, 1.08);

    if (Math.abs(this.camera.aspect - this.bgAspect) > 0.002 || !this.background) {
      this.background?.dispose();
      this.background = createBackground(palettes.ink, this.camera.aspect, 'orbit');
      this.bgAspect = this.camera.aspect;
    }
  }

  // --- Events / helpers -----------------------------------------------------

  private onVisibilityChange = (): void => {
    if (document.hidden && this.state.phase === 'playing') this.pause();
  };

  private portalStartGameplay(): void {
    if (!this.portal) return;
    if (!this.portalInGameplay) {
      this.portal.gameplayStart();
      this.portalInGameplay = true;
    }
  }

  private portalStopGameplay(): void {
    if (!this.portal) return;
    if (this.portalInGameplay) {
      this.portal.gameplayStop();
      this.portalInGameplay = false;
    }
  }

  private emit(): void {
    this.callbacks.onSnapshot?.({ ...this.state, muted: this.muted });
  }

  private emitToast(text: string, tone: ToastTone): void {
    this.toastSeq += 1;
    this.callbacks.onToast?.({ id: this.toastSeq, text, tone });
  }

  getPhase(): GamePhase {
    return this.state.phase;
  }
}
