import { packages } from './content';

export interface BriefForm {
  packageId: string;
  productName: string;
  productUrl: string;
  productDescription: string;
  keyMessage: string;
  launchDate: string;
  name: string;
  email: string;
  notes: string;
}

export type BriefErrors = Partial<Record<keyof BriefForm, string>>;

export const BRIEF_PACKAGE_OPTIONS = [
  ...packages.map((pkg) => ({ id: pkg.id, name: pkg.name, price: pkg.price, note: pkg.priceNote })),
  { id: 'unsure', name: 'Ainda não sei', price: 'Me conta o escopo', note: 'Te dirijo para o pacote certo' },
];

export function createEmptyBrief(packageId = 'launch-loop'): BriefForm {
  const valid = BRIEF_PACKAGE_OPTIONS.some((option) => option.id === packageId);
  return {
    packageId: valid ? packageId : 'launch-loop',
    productName: '',
    productUrl: '',
    productDescription: '',
    keyMessage: '',
    launchDate: '',
    name: '',
    email: '',
    notes: '',
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateBrief(form: BriefForm): BriefErrors {
  const errors: BriefErrors = {};
  if (!form.productName.trim()) errors.productName = 'Adicione o nome do produto ou empresa.';
  if (form.productUrl.trim() && !/^https?:\/\/\S+\.\S+/.test(form.productUrl.trim())) {
    errors.productUrl = 'Use uma URL completa começando com http:// ou https://';
  }
  if (form.productDescription.trim().length < 12) {
    errors.productDescription = 'Conte o que ele faz em uma ou duas frases (mínimo 12 caracteres).';
  }
  if (form.keyMessage.trim().length < 4) {
    errors.keyMessage = 'Qual é a única coisa que o loop precisa comunicar?';
  }
  if (!form.name.trim()) errors.name = 'Adicione seu nome.';
  if (!form.email.trim()) errors.email = 'Adicione um e-mail para eu responder.';
  else if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Esse e-mail não parece certo.';
  return errors;
}

export function packageLabel(packageId: string): string {
  const match = BRIEF_PACKAGE_OPTIONS.find((option) => option.id === packageId);
  return match ? `${match.name} (${match.price})` : 'Ainda não sei';
}

export function formatBrief(form: BriefForm): string {
  const lines = [
    'BRIEFING — MARCELÃO DEV',
    '────────────────────────────',
    `Pacote: ${packageLabel(form.packageId)}`,
    '',
    'O PRODUTO',
    `Nome: ${form.productName.trim()}`,
    `URL: ${form.productUrl.trim() || '—'}`,
    `O que faz: ${form.productDescription.trim()}`,
    '',
    'O LOOP',
    `Precisa comunicar: ${form.keyMessage.trim()}`,
    `Data de lançamento: ${form.launchDate || 'Flexível / não definida'}`,
    '',
    'MATERIAIS E OBSERVAÇÕES',
    form.notes.trim() || '—',
    '',
    'CONTATO',
    `${form.name.trim()} · ${form.email.trim()}`,
  ];
  return lines.join('\n');
}

export function buildMailto(form: BriefForm, contactEmail: string): string {
  const subject = `Briefing de projeto — ${form.productName.trim() || 'Novo lançamento'} (${packageLabel(form.packageId)})`;
  const body = formatBrief(form);
  return `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
