import * as THREE from 'three';
import { Text } from 'troika-three-text';

export const FONTS = {
  bold: '/fonts/SpaceGrotesk-Bold.ttf',
  medium: '/fonts/SpaceGrotesk-Medium.ttf',
  regular: '/fonts/SpaceGrotesk-Regular.ttf',
  mono: '/fonts/JetBrainsMono-Medium.ttf',
  serif: '/fonts/InstrumentSerif-Italic.ttf',
} as const;

export type FontKey = keyof typeof FONTS;

/** Troika's runtime Text extends THREE.Mesh, but its published types do not declare it. */
export type TroikaText = Text & THREE.Mesh;

export interface FittedTextOptions {
  text: string;
  font: FontKey;
  color: string;
  maxWidth: number;
  maxHeight: number;
  wrapEm?: number;
  maxScale?: number;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  letterSpacing?: number;
}

export interface FittedText {
  mesh: TroikaText;
  width: number;
  height: number;
  material: THREE.Material & { opacity: number; userData: { baseOpacity?: number } };
}

function syncText(text: TroikaText): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      text.sync(() => resolve());
    } catch (error) {
      reject(error);
    }
  });
}

function getBounds(text: TroikaText): [number, number, number, number] {
  const raw = text.textRenderInfo?.blockBounds as number[] | undefined;
  if (raw && raw.length === 4 && raw.every((n) => Number.isFinite(n))) return raw as [number, number, number, number];
  // Conservative fallback: roughly 0.58em per character, 1.05em line height.
  const lines = Math.max(1, text.text.split('\n').length);
  const longest = Math.max(1, ...text.text.split('\n').map((line) => line.length));
  return [0, -lines * 1.05, longest * 0.58, 0];
}

/**
 * Creates SDF text at fontSize 1, lets troika wrap it to `wrapEm`, then scales the whole
 * block so it fits `maxWidth × maxHeight`. Origin is at the top-left (align left) or top-center
 * (align center/right) of the block. Text extends downward along -Y.
 */
export async function createFittedText(options: FittedTextOptions): Promise<FittedText> {
  const {
    text,
    font,
    color,
    maxWidth,
    maxHeight,
    wrapEm = 9,
    maxScale = 1.8,
    align = 'left',
    lineHeight = 0.92,
    letterSpacing = -0.025,
  } = options;

  const mesh = new Text() as unknown as TroikaText;
  mesh.text = (text || ' ').replace(/\r/g, '').trim() || ' ';
  mesh.font = FONTS[font];
  mesh.fontSize = 1;
  mesh.maxWidth = wrapEm;
  mesh.textAlign = align;
  mesh.anchorX = align;
  mesh.anchorY = 'top';
  mesh.color = color;
  (mesh as unknown as { lineHeight: number }).lineHeight = lineHeight;
  mesh.letterSpacing = letterSpacing;
  mesh.frustumCulled = false;

  await syncText(mesh);

  const material = mesh.material as THREE.Material & { opacity: number; userData: { baseOpacity?: number } };
  material.transparent = true;
  material.depthWrite = false;
  material.toneMapped = false;
  material.userData.baseOpacity = 1;

  const [x0, y0, x1, y1] = getBounds(mesh);
  const rawWidth = Math.max(0.001, x1 - x0);
  const rawHeight = Math.max(0.001, y1 - y0);
  const scale = Math.max(0.01, Math.min(maxWidth / rawWidth, maxHeight / rawHeight, maxScale));
  mesh.scale.setScalar(scale);

  return {
    mesh,
    width: rawWidth * scale,
    height: rawHeight * scale,
    material,
  };
}

/** Measures an unwrapped, multi-line block at fontSize 1 so lines can share a font size. */
export async function measureTextBlock(
  text: string,
  font: FontKey,
  lineHeight = 0.9,
  letterSpacing = -0.04,
): Promise<{ width: number; height: number }> {
  const mesh = new Text() as unknown as TroikaText;
  mesh.text = (text || ' ').replace(/\r/g, '').trim() || ' ';
  mesh.font = FONTS[font];
  mesh.fontSize = 1;
  mesh.maxWidth = 1000;
  mesh.whiteSpace = 'nowrap';
  mesh.textAlign = 'left';
  mesh.anchorX = 'left';
  mesh.anchorY = 'top';
  mesh.color = '#ffffff';
  (mesh as unknown as { lineHeight: number }).lineHeight = lineHeight;
  mesh.letterSpacing = letterSpacing;
  mesh.frustumCulled = false;
  await syncText(mesh);
  const [x0, y0, x1, y1] = getBounds(mesh);
  mesh.dispose();
  const material = mesh.material as THREE.Material | undefined;
  material?.dispose();
  return { width: Math.max(0.001, x1 - x0), height: Math.max(0.001, y1 - y0) };
}

export interface LabelOptions {
  text: string;
  font?: FontKey;
  color: string;
  fontSize: number;
  maxWidth: number;
  align?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  uppercase?: boolean;
}

/** Fits a single-line label to `maxWidth`, shrinking if needed but never growing above fontSize. */
export async function createLabel(options: LabelOptions): Promise<FittedText> {
  const { text, font = 'mono', color, fontSize, maxWidth, align = 'left', letterSpacing = 0.04, uppercase = false } = options;
  const value = uppercase ? text.toUpperCase() : text;
  return createFittedText({
    text: value.replace(/\n/g, ' '),
    font,
    color,
    maxWidth,
    maxHeight: fontSize * 1.6,
    wrapEm: 60,
    maxScale: fontSize,
    align,
    lineHeight: 1,
    letterSpacing,
  });
}

export function roundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const r = Math.min(radius, height / 2, width / 2);
  const shape = new THREE.Shape();
  shape.moveTo(r, 0);
  shape.lineTo(width - r, 0);
  shape.quadraticCurveTo(width, 0, width, -r);
  shape.lineTo(width, -height + r);
  shape.quadraticCurveTo(width, -height, width - r, -height);
  shape.lineTo(r, -height);
  shape.quadraticCurveTo(0, -height, 0, -height + r);
  shape.lineTo(0, -r);
  shape.quadraticCurveTo(0, 0, r, 0);
  return shape;
}

export interface PillOptions {
  text: string;
  font: FontKey;
  color: string;
  fill: string;
  maxWidth: number;
  maxHeight: number;
  fontSize?: number;
  padX?: number;
  padY?: number;
  letterSpacing?: number;
}

export interface PillResult {
  group: THREE.Group;
  width: number;
  height: number;
  dispose: () => void;
}

/**
 * A rounded accent pill with single-line (wrapping if needed) text inside.
 * Group origin is the pill's top-left corner; the pill extends to +X and -Y.
 */
export async function createPill(options: PillOptions): Promise<PillResult> {
  const { text, font, color, fill, maxWidth, maxHeight, fontSize = 0.3, padX = 0.26, padY = 0.15, letterSpacing = 0.005 } = options;
  const innerMaxW = Math.max(0.4, maxWidth - padX * 2);
  const innerMaxH = Math.max(0.2, maxHeight - padY * 2);
  const fitted = await createFittedText({
    text,
    font,
    color,
    maxWidth: innerMaxW,
    maxHeight: innerMaxH,
    wrapEm: 42,
    maxScale: fontSize,
    align: 'left',
    lineHeight: 0.98,
    letterSpacing,
  });

  const width = fitted.width + padX * 2;
  const height = fitted.height + padY * 2;
  const shape = roundedRectShape(width, height, height * 0.5);
  const geometry = new THREE.ShapeGeometry(shape, 14);
  const material = new THREE.MeshBasicMaterial({
    color: fill,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  material.userData.baseOpacity = 1;

  const plate = new THREE.Mesh(geometry, material);
  plate.position.z = -0.02;
  plate.frustumCulled = false;

  fitted.mesh.position.set(padX, -padY, 0);
  fitted.mesh.renderOrder = 2;

  const group = new THREE.Group();
  group.add(plate, fitted.mesh);

  return {
    group,
    width,
    height,
    dispose() {
      geometry.dispose();
      material.dispose();
      fitted.mesh.dispose();
    },
  };
}
