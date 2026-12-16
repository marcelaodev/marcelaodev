import { useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Nav } from '../components/Nav';
import { Footer } from '../components/Footer';
import { siteConfig } from '../config';
import {
  BRIEF_PACKAGE_OPTIONS,
  buildMailto,
  createEmptyBrief,
  formatBrief,
  validateBrief,
  type BriefErrors,
  type BriefForm,
} from '../brief';

interface SubmitResult {
  mode: 'prepared' | 'sent';
  text: string;
  mailto: string;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

const FIELD_ORDER: (keyof BriefForm)[] = ['productName', 'productDescription', 'keyMessage', 'name', 'email'];

export function Brief() {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState<BriefForm>(() => createEmptyBrief(searchParams.get('package') || 'launch-loop'));
  const [errors, setErrors] = useState<BriefErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const update = <K extends keyof BriefForm>(key: K, value: BriefForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSubmitError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validateBrief(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstKey = FIELD_ORDER.find((key) => nextErrors[key]);
      if (firstKey) document.getElementById(firstKey)?.focus();
      return;
    }

    const text = formatBrief(form);
    const mailto = buildMailto(form, siteConfig.email);
    setSubmitting(true);
    setSubmitError(null);

    try {
      if (siteConfig.formEndpoint) {
        const response = await fetch(siteConfig.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...form, brief: text, source: 'marcelao.dev' }),
        });
        if (!response.ok) throw new Error(`O serviço de formulário respondeu com erro ${response.status}.`);
        setResult({ mode: 'sent', text, mailto });
        setCopied(false);
      } else {
        const didCopy = await copyText(text);
        setResult({ mode: 'prepared', text, mailto });
        setCopied(didCopy);
      }
      requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? `${err.message} Você pode copiar o briefing ou escrever direto para ${siteConfig.email}.`
          : `Algo deu errado ao enviar o briefing. Escreva direto para ${siteConfig.email}.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const ok = await copyText(result.text);
    setCopied(ok);
  };

  return (
    <div className="page brief-page">
      <a className="skip-link" href="#main">
        Pular para o conteúdo
      </a>
      <Nav />
      <main id="main" className="brief-main">
        <div className="container">
          <header className="brief-header">
            <p className="eyebrow">
              <span className="eyebrow-dot" /> Começar um projeto
            </p>
            <h1>
              Me conta o que você está <em>lançando.</em>
            </h1>
            <p className="brief-lead">
              Dois minutos, sem reunião. Eu leio cada briefing pessoalmente e respondo em até um dia útil com
              próximos passos, orçamento fechado e a primeira vaga disponível.
            </p>
          </header>

          <div className="brief-grid">
            {result ? (
              <div className="brief-card brief-result" ref={resultRef} data-testid="brief-result">
                <p className="eyebrow">
                  <span className="eyebrow-dot" />
                  {result.mode === 'sent' ? 'Briefing enviado' : copied ? 'Briefing copiado' : 'Briefing pronto'}
                </p>
                <h2>
                  {result.mode === 'sent' ? (
                    <>
                      Recebido. Já <em>respondo.</em>
                    </>
                  ) : (
                    <>
                      Seu briefing está pronto <em>para enviar.</em>
                    </>
                  )}
                </h2>
                <p className="brief-result-lead">
                  {result.mode === 'sent' ? (
                    <>
                      Seu briefing chegou aqui. Espere uma resposta de{' '}
                      <a href={`mailto:${siteConfig.email}`} className="text-link">
                        {siteConfig.email}
                      </a>{' '}
                      em até um dia útil com orçamento fechado e a próxima vaga disponível.
                    </>
                  ) : copied ? (
                    <>
                      Copiei para a sua área de transferência. Cole em um e-mail para{' '}
                      <a href={`mailto:${siteConfig.email}`} className="text-link">
                        {siteConfig.email}
                      </a>{' '}
                      ou abra o rascunho já preenchido abaixo. Nada é enviado até você apertar enviar.
                    </>
                  ) : (
                    <>
                      O navegador bloqueou a área de transferência. Selecione o briefing abaixo e cole em um e-mail
                      para{' '}
                      <a href={`mailto:${siteConfig.email}`} className="text-link">
                        {siteConfig.email}
                      </a>
                      , ou abra o rascunho abaixo.
                    </>
                  )}
                </p>

                <div className="brief-result-actions">
                  {result.mode === 'prepared' ? (
                    <a href={result.mailto} className="btn btn-accent btn-large" data-testid="brief-mailto">
                      Abrir rascunho de e-mail <span aria-hidden="true">→</span>
                    </a>
                  ) : null}
                  <button type="button" className="btn btn-outline btn-large" onClick={handleCopy} data-testid="brief-copy">
                    {copied ? 'Copiado ✓' : 'Copiar briefing'}
                  </button>
                </div>

                <label className="field brief-preview-field">
                  <span className="field-label">Seu briefing</span>
                  <textarea
                    className="brief-preview"
                    readOnly
                    rows={17}
                    value={result.text}
                    onFocus={(event) => event.currentTarget.select()}
                    data-testid="brief-preview"
                  />
                </label>

                <button
                  type="button"
                  className="text-button brief-edit"
                  onClick={() => {
                    setResult(null);
                    setCopied(false);
                  }}
                >
                  ← Editar briefing
                </button>
              </div>
            ) : (
              <form className="brief-card" onSubmit={handleSubmit} noValidate data-testid="brief-form">
                <div className="field-group">
                  <span className="field-label" id="package-label">
                    O que você precisa? <span className="req">*</span>
                  </span>
                  <div className="package-picker" role="radiogroup" aria-labelledby="package-label">
                    {BRIEF_PACKAGE_OPTIONS.map((option) => {
                      const active = form.packageId === option.id;
                      return (
                        <label key={option.id} className={`package-option${active ? ' is-active' : ''}`}>
                          <input
                            type="radio"
                            name="package"
                            value={option.id}
                            checked={active}
                            onChange={() => update('packageId', option.id)}
                          />
                          <span className="package-option-radio" aria-hidden="true" />
                          <span className="package-option-copy">
                            <strong>{option.name}</strong>
                            <small>{option.price}</small>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="field-divider" />

                <div className="field-row">
                  <label className="field" htmlFor="productName">
                    <span className="field-label">
                      Nome do produto ou empresa <span className="req">*</span>
                    </span>
                    <input
                      id="productName"
                      className={`field-input${errors.productName ? ' has-error' : ''}`}
                      type="text"
                      value={form.productName}
                      maxLength={80}
                      autoComplete="organization"
                      placeholder="ex.: Pulseboard"
                      aria-invalid={Boolean(errors.productName)}
                      aria-describedby={errors.productName ? 'err-productName' : undefined}
                      onChange={(event) => update('productName', event.target.value)}
                    />
                    {errors.productName ? (
                      <span className="field-error" role="alert" id="err-productName">
                        {errors.productName}
                      </span>
                    ) : null}
                  </label>
                  <label className="field" htmlFor="productUrl">
                    <span className="field-label">
                      URL do produto <em>opcional</em>
                    </span>
                    <input
                      id="productUrl"
                      className={`field-input${errors.productUrl ? ' has-error' : ''}`}
                      type="url"
                      value={form.productUrl}
                      maxLength={160}
                      autoComplete="url"
                      placeholder="https://seuproduto.com"
                      aria-invalid={Boolean(errors.productUrl)}
                      aria-describedby={errors.productUrl ? 'err-productUrl' : undefined}
                      onChange={(event) => update('productUrl', event.target.value)}
                    />
                    {errors.productUrl ? (
                      <span className="field-error" role="alert" id="err-productUrl">
                        {errors.productUrl}
                      </span>
                    ) : null}
                  </label>
                </div>

                <label className="field" htmlFor="productDescription">
                  <span className="field-label">
                    O que ele faz? <span className="req">*</span>
                  </span>
                  <textarea
                    id="productDescription"
                    className={`field-input${errors.productDescription ? ' has-error' : ''}`}
                    rows={3}
                    value={form.productDescription}
                    maxLength={600}
                    placeholder="Linguagem simples, uma ou duas frases. Ex.: Uma CLI que transforma qualquer repo do GitHub em um changelog hospedado em 60 segundos."
                    aria-invalid={Boolean(errors.productDescription)}
                    aria-describedby={errors.productDescription ? 'err-productDescription' : undefined}
                    onChange={(event) => update('productDescription', event.target.value)}
                  />
                  {errors.productDescription ? (
                    <span className="field-error" role="alert" id="err-productDescription">
                      {errors.productDescription}
                    </span>
                  ) : null}
                </label>

                <label className="field" htmlFor="keyMessage">
                  <span className="field-label">
                    A única coisa que o loop precisa comunicar <span className="req">*</span>
                  </span>
                  <textarea
                    id="keyMessage"
                    className={`field-input${errors.keyMessage ? ' has-error' : ''}`}
                    rows={2}
                    value={form.keyMessage}
                    maxLength={240}
                    placeholder="Ex.: Um changelog que as pessoas realmente leem."
                    aria-invalid={Boolean(errors.keyMessage)}
                    aria-describedby={errors.keyMessage ? 'err-keyMessage' : undefined}
                    onChange={(event) => update('keyMessage', event.target.value)}
                  />
                  {errors.keyMessage ? (
                    <span className="field-error" role="alert" id="err-keyMessage">
                      {errors.keyMessage}
                    </span>
                  ) : null}
                </label>

                <div className="field-row">
                  <label className="field" htmlFor="launchDate">
                    <span className="field-label">
                      Data de lançamento <em>opcional</em>
                    </span>
                    <input
                      id="launchDate"
                      className="field-input"
                      type="date"
                      value={form.launchDate}
                      onChange={(event) => update('launchDate', event.target.value)}
                    />
                  </label>
                  <label className="field" htmlFor="notes">
                    <span className="field-label">
                      Marca / referências <em>opcional</em>
                    </span>
                    <input
                      id="notes"
                      className="field-input"
                      type="text"
                      value={form.notes}
                      maxLength={240}
                      placeholder="Cores, link do logo, uma vibe que você curte"
                      onChange={(event) => update('notes', event.target.value)}
                    />
                  </label>
                </div>

                <div className="field-divider" />

                <div className="field-row">
                  <label className="field" htmlFor="name">
                    <span className="field-label">
                      Seu nome <span className="req">*</span>
                    </span>
                    <input
                      id="name"
                      className={`field-input${errors.name ? ' has-error' : ''}`}
                      type="text"
                      value={form.name}
                      maxLength={80}
                      autoComplete="name"
                      placeholder="Ada Lovelace"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'err-name' : undefined}
                      onChange={(event) => update('name', event.target.value)}
                    />
                    {errors.name ? (
                      <span className="field-error" role="alert" id="err-name">
                        {errors.name}
                      </span>
                    ) : null}
                  </label>
                  <label className="field" htmlFor="email">
                    <span className="field-label">
                      Email <span className="req">*</span>
                    </span>
                    <input
                      id="email"
                      className={`field-input${errors.email ? ' has-error' : ''}`}
                      type="email"
                      value={form.email}
                      maxLength={120}
                      autoComplete="email"
                      placeholder="voce@empresa.com"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'err-email' : undefined}
                      onChange={(event) => update('email', event.target.value)}
                    />
                    {errors.email ? (
                      <span className="field-error" role="alert" id="err-email">
                        {errors.email}
                      </span>
                    ) : null}
                  </label>
                </div>

                {submitError ? (
                  <div className="brief-submit-error" role="alert">
                    {submitError}
                  </div>
                ) : null}

                <div className="brief-submit-row">
                  <button
                    type="submit"
                    className="btn btn-accent btn-large"
                    disabled={submitting}
                    data-testid="brief-submit"
                  >
                    {submitting
                      ? 'Preparando…'
                      : siteConfig.formEndpoint
                        ? 'Enviar meu briefing'
                        : 'Preparar meu briefing'}{' '}
                    {!submitting ? <span aria-hidden="true">→</span> : null}
                  </button>
                  <p className="brief-submit-note">
                    Sem pagamento agora, sem compromisso. Você revisa tudo antes de qualquer cobrança.
                  </p>
                </div>
              </form>
            )}

            <aside className="brief-side">
              <div className="brief-side-card">
                <p className="eyebrow">
                  <span className="eyebrow-dot" /> O que acontece depois
                </p>
                <ol className="next-steps">
                  <li>
                    <span>01</span>
                    <div>
                      <strong>Eu leio o seu briefing.</strong>
                      <p>Resposta de verdade em até um dia útil — normalmente antes.</p>
                    </div>
                  </li>
                  <li>
                    <span>02</span>
                    <div>
                      <strong>Você recebe orçamento e vaga.</strong>
                      <p>Escopo, preço e prazo. No máximo duas perguntas, sem call de descoberta.</p>
                    </div>
                  </li>
                  <li>
                    <span>03</span>
                    <div>
                      <strong>50% reserva. Primeiro corte em 48h.</strong>
                      <p>Revisão por timestamp, ajustes, publicação. Pronto.</p>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="brief-side-card brief-side-terms">
                <span className="slots-badge">
                  <i className="live-dot" aria-hidden="true" />
                  {siteConfig.foundingSlots} vagas de fundador abertas
                </span>
                <p>
                  Valores de fundador para os cinco primeiros projetos. Preço fechado, 50% antecipado e 50% na
                  entrega, direitos comerciais completos no pagamento final.
                </p>
              </div>

              <div className="brief-side-card brief-side-email">
                <span className="footer-col-title">Prefere e-mail comum?</span>
                <p>
                  Pula o formulário e escreve para{' '}
                  <a href={`mailto:${siteConfig.email}`} className="text-link">
                    {siteConfig.email}
                  </a>
                  . Conta o que você está lançando e quando.
                </p>
                <p className="brief-side-small">Assíncrono por padrão. Chamada opcional, nunca obrigatória.</p>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer showCta={false} />
    </div>
  );
}
