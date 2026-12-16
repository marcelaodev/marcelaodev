import type { LoopOptions, PaletteId, SceneId } from '../three/types';

export interface SamplePreset {
  id: SceneId;
  label: string;
  use: string;
  options: LoopOptions;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'orbit',
    label: 'Orbit',
    use: 'Lançamentos e versões',
    options: {
      scene: 'orbit',
      palette: 'ink',
      brand: 'Marcelão Dev',
      headline: 'Lança logo.\nCom estilo.',
      subline: 'Loops 3D para dev tools e SaaS',
      handle: 'marcelao.dev',
      format: '1:1',
    },
  },
  {
    id: 'kinetic',
    label: 'Kinetic Grid',
    use: 'Promessas ousadas e features',
    options: {
      scene: 'kinetic',
      palette: 'citrus',
      brand: 'Pulseboard',
      headline: 'Novo release.\nZero drama.',
      subline: 'Changelog que o time lê de verdade',
      handle: 'pulseboard.app',
      format: '1:1',
    },
  },
  {
    id: 'ribbon',
    label: 'Ribbon',
    use: 'Momentos de marca e anúncios',
    options: {
      scene: 'ribbon',
      palette: 'ocean',
      brand: 'Tidal',
      headline: 'Infra calma.\nLaunch barulhento.',
      subline: 'Infraestrutura dev sem dor de cabeça',
      handle: 'tidal.dev',
      format: '1:1',
    },
  },
];

export const DEFAULT_STUDIO_OPTIONS: LoopOptions = {
  ...SAMPLE_PRESETS[0].options,
  format: '9:16',
};

export const HERO_OPTIONS: LoopOptions = {
  ...SAMPLE_PRESETS[0].options,
  format: '9:16',
};

interface PalettePreset {
  scene: SceneId;
  palette: PaletteId;
  brand: string;
  headline: string;
  subline: string;
  handle: string;
}

const RANDOM_PRESETS: PalettePreset[] = [
  {
    scene: 'orbit',
    palette: 'ultraviolet',
    brand: 'Órbita',
    headline: 'Publica.\nSem medo.',
    subline: 'Loops de lançamento para times técnicos',
    handle: 'orbita.dev',
  },
  {
    scene: 'orbit',
    palette: 'paper',
    brand: 'Monospace',
    headline: 'Menos hype.\nMais entrega.',
    subline: 'Dev tools feitas com cuidado',
    handle: 'monospace.so',
  },
  {
    scene: 'kinetic',
    palette: 'ultraviolet',
    brand: 'Nightbuild',
    headline: 'Deploy de noite.\nZero ansiedade.',
    subline: 'CI que não deixa o time na mão',
    handle: 'nightbuild.io',
  },
  {
    scene: 'kinetic',
    palette: 'ink',
    brand: 'Parcel',
    headline: 'Novo release.\nSem novela.',
    subline: 'Deploys sem cerimônia',
    handle: 'parcel.sh',
  },
  {
    scene: 'ribbon',
    palette: 'ember',
    brand: 'Ember',
    headline: 'Dados quentes.\nCompute frio.',
    subline: 'Analytics para times que entregam',
    handle: 'ember.dev',
  },
  {
    scene: 'ribbon',
    palette: 'ultraviolet',
    brand: 'Halo',
    headline: 'Sua API,\nmas cinematográfica.',
    subline: 'Docs bonitas em minutos',
    handle: 'halo.build',
  },
  {
    scene: 'ribbon',
    palette: 'paper',
    brand: 'Fieldnote',
    headline: 'Notas que\nfecham o loop.',
    subline: 'Feedback de cliente organizado',
    handle: 'fieldnote.app',
  },
  {
    scene: 'kinetic',
    palette: 'ocean',
    brand: 'Drift',
    headline: 'Infra chata.\nLaunch animado.',
    subline: 'Filas gerenciadas para times indie',
    handle: 'drift.dev',
  },
];

export function randomOptions(format: LoopOptions['format']): LoopOptions {
  const preset = RANDOM_PRESETS[Math.floor(Math.random() * RANDOM_PRESETS.length)];
  return { ...preset, format };
}

export function sanitizeCopy(value: string, max: number): string {
  return value.replace(/\r/g, '').slice(0, max);
}

export const COPY_LIMITS = {
  brand: 28,
  headline: 64,
  subline: 48,
  handle: 34,
} as const;
