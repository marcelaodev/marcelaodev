import { describe, expect, it } from 'vitest';
import {
  BRIEF_PACKAGE_OPTIONS,
  buildMailto,
  createEmptyBrief,
  formatBrief,
  packageLabel,
  validateBrief,
  type BriefForm,
} from './brief';

const validForm = (): BriefForm => ({
  ...createEmptyBrief('launch-loop'),
  productName: 'Pulseboard',
  productUrl: 'https://pulseboard.app',
  productDescription: 'Um changelog hospedado que transforma releases do GitHub em posts prontos.',
  keyMessage: 'Novo release. Zero drama.',
  launchDate: '2027-01-20',
  name: 'Marcelo',
  email: 'marcelo@example.com',
  notes: 'Laranja #FF6B1A e azul #2F9BFF',
});

describe('brief form', () => {
  it('falls back to Launch Loop for unknown package ids', () => {
    expect(createEmptyBrief('does-not-exist').packageId).toBe('launch-loop');
    expect(createEmptyBrief('launch-kit').packageId).toBe('launch-kit');
  });

  it('offers every package plus an "unsure" option', () => {
    const ids = BRIEF_PACKAGE_OPTIONS.map((option) => option.id);
    expect(ids).toEqual(['spec-loop', 'launch-loop', 'launch-kit', 'webgl-hero', 'unsure']);
  });

  it('requires product, message, name and a valid email', () => {
    const errors = validateBrief(createEmptyBrief());
    expect(Object.keys(errors).sort()).toEqual(['email', 'keyMessage', 'name', 'productDescription', 'productName']);
    const badEmail = validateBrief({ ...validForm(), email: 'not-an-email' });
    expect(badEmail.email).toMatch(/não parece certo/);
    const badUrl = validateBrief({ ...validForm(), productUrl: 'pulseboard.app' });
    expect(badUrl.productUrl).toMatch(/https?:\/\//);
  });

  it('accepts a complete brief', () => {
    expect(validateBrief(validForm())).toEqual({});
  });

  it('formats a readable Portuguese brief with every important field', () => {
    const text = formatBrief(validForm());
    expect(text).toContain('BRIEFING — MARCELÃO DEV');
    expect(text).toContain('Pacote: Launch Loop (US$ 950)');
    expect(text).toContain('Nome: Pulseboard');
    expect(text).toContain('Precisa comunicar: Novo release. Zero drama.');
    expect(text).toContain('Data de lançamento: 2027-01-20');
    expect(text).toContain('Marcelo · marcelo@example.com');
  });

  it('labels packages with their price', () => {
    expect(packageLabel('spec-loop')).toBe('Spec Loop (US$ 450)');
    expect(packageLabel('webgl-hero')).toBe('WebGL Hero (US$ 2.800)');
    expect(packageLabel('unsure')).toBe('Ainda não sei (Me conta o escopo)');
  });

  it('builds an encoded mailto link with subject and body', () => {
    const mailto = buildMailto(validForm(), 'hello@marcelao.dev');
    expect(mailto.startsWith('mailto:hello@marcelao.dev?subject=')).toBe(true);
    expect(mailto).toContain(encodeURIComponent('Briefing de projeto — Pulseboard (Launch Loop (US$ 950))'));
    expect(mailto).toContain(encodeURIComponent('BRIEFING — MARCELÃO DEV'));
  });
});
