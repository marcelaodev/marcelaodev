import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { LogoMark, Wordmark } from '../components/Logo';
import { useLoopEngine } from '../hooks/useLoopEngine';
import { FORMATS, LOOP_DURATION, formatIds } from '../three/layout';
import { paletteList, palettes } from '../three/palettes';
import type { FormatId, LoopOptions, PaletteId, SceneId } from '../three/types';
import {
  COPY_LIMITS,
  DEFAULT_STUDIO_OPTIONS,
  SAMPLE_PRESETS,
  randomOptions,
  type SamplePreset,
} from '../studio/presets';
import {
  buildExportName,
  recordLoop,
  slugify,
  triggerDownload,
  type RecordingResult,
} from '../export/recorder';

type ExportStatus =
  | { status: 'idle' }
  | { status: 'recording' }
  | { status: 'done'; result: RecordingResult; sizeMB: string }
  | { status: 'error'; message: string };

const playIcon = (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path d="M4 2.4v11.2L13.4 8 4 2.4Z" fill="currentColor" />
  </svg>
);

const pauseIcon = (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <rect x="3.2" y="2.4" width="3.4" height="11.2" rx="0.8" fill="currentColor" />
    <rect x="9.4" y="2.4" width="3.4" height="11.2" rx="0.8" fill="currentColor" />
  </svg>
);

const restartIcon = (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
    <path
      d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5M3.2 2.6v3h3"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SCENE_GLYPHS: Record<SceneId, string> = {
  orbit: 'glyph-orbit',
  kinetic: 'glyph-kinetic',
  ribbon: 'glyph-ribbon',
};

export function Studio() {
  const [searchParams] = useSearchParams();
  const presetId = searchParams.get('preset');
  const initialPreset = SAMPLE_PRESETS.find((preset) => preset.id === presetId);

  const [options, setOptions] = useState<LoopOptions>(() =>
    initialPreset ? { ...initialPreset.options } : { ...DEFAULT_STUDIO_OPTIONS },
  );
  const [withMusic, setWithMusic] = useState(true);
  const [exportStatus, setExportStatus] = useState<ExportStatus>({ status: 'idle' });
  const [posterStatus, setPosterStatus] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [lastExport, setLastExport] = useState<RecordingResult | null>(null);

  const busy = exportStatus.status === 'recording';
  const timelineRef = useRef<HTMLInputElement | null>(null);
  const timeLabelRef = useRef<HTMLSpanElement | null>(null);
  const recordFillRef = useRef<HTMLDivElement | null>(null);
  const recordCountRef = useRef<HTMLSpanElement | null>(null);
  const scrubbingRef = useRef(false);
  const playStateRef = useRef(false);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const handleTick = useCallback((time: number, isPlaying: boolean) => {
    const ratio = Math.max(0, Math.min(1, time / LOOP_DURATION));
    if (timeLabelRef.current) timeLabelRef.current.textContent = `${time.toFixed(1)}s / ${LOOP_DURATION.toFixed(1)}s`;
    if (timelineRef.current) {
      if (!scrubbingRef.current) timelineRef.current.value = String(time);
      timelineRef.current.style.setProperty('--fill', `${(ratio * 100).toFixed(2)}%`);
    }
    if (recordFillRef.current) recordFillRef.current.style.transform = `scaleX(${ratio})`;
    if (recordCountRef.current) recordCountRef.current.textContent = `${time.toFixed(1)} / ${LOOP_DURATION.toFixed(1)}s`;
    if (playStateRef.current !== isPlaying) {
      playStateRef.current = isPlaying;
      setPlaying(isPlaying);
    }
  }, []);

  const { canvasRef, engineRef, ready, error } = useLoopEngine(options, {
    autoPlay: true,
    onTick: handleTick,
  });

  useEffect(() => {
    if (!presetId) return;
    const preset = SAMPLE_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setOptions((prev) => ({ ...preset.options, format: prev.format }));
  }, [presetId]);

  const clearExport = () => {
    setExportStatus({ status: 'idle' });
    setLastExport(null);
    setPosterStatus(null);
  };

  const updateField = <K extends keyof LoopOptions>(key: K, value: LoopOptions[K]) => {
    if (busy) return;
    setOptions((prev) => ({ ...prev, [key]: value }));
    clearExport();
  };

  const applyPreset = (preset: SamplePreset) => {
    if (busy) return;
    setOptions((prev) => ({ ...preset.options, format: prev.format }));
    clearExport();
  };

  const handleSurprise = () => {
    if (busy) return;
    setOptions((prev) => randomOptions(prev.format));
    clearExport();
  };

  const handleReset = () => {
    if (busy) return;
    setOptions({ ...DEFAULT_STUDIO_OPTIONS });
    setWithMusic(true);
    clearExport();
  };

  const handleTogglePlay = () => {
    const engine = engineRef.current;
    if (!engine || !ready || busy || error) return;
    engine.toggle();
  };

  const handleRestart = () => {
    const engine = engineRef.current;
    if (!engine || !ready || busy || error) return;
    engine.restart();
  };

  const handleScrubStart = () => {
    scrubbingRef.current = true;
    const engine = engineRef.current;
    if (engine && ready && !busy) engine.pause();
  };

  const handleScrubEnd = () => {
    scrubbingRef.current = false;
  };

  const handleScrub = (event: ChangeEvent<HTMLInputElement>) => {
    const engine = engineRef.current;
    if (!engine || !ready || busy) return;
    scrubbingRef.current = false;
    engine.pause();
    engine.seek(Number(event.target.value));
  };

  const handleRecord = async () => {
    const engine = engineRef.current;
    if (!engine || !ready || busy) return;
    setPosterStatus(null);
    setLastExport(null);
    setExportStatus({ status: 'recording' });
    if (recordFillRef.current) recordFillRef.current.style.transform = 'scaleX(0)';
    if (recordCountRef.current) recordCountRef.current.textContent = `0.0 / ${LOOP_DURATION.toFixed(1)}s`;

    const current = optionsRef.current;
    try {
      await engine.setOptions(current);
      const baseName = buildExportName(current.brand || 'meu-loop', current.format, 'mp4').replace(/\.mp4$/, '');
      const result = await recordLoop({ engine, baseName, withMusic });
      triggerDownload(result.blob, result.fileName);
      setLastExport(result);
      setExportStatus({
        status: 'done',
        result,
        sizeMB: (result.blob.size / (1024 * 1024)).toFixed(1),
      });
    } catch (err) {
      setExportStatus({
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'A gravação falhou neste navegador. Tente o Chrome, Edge ou Firefox mais recente.',
      });
    }
  };

  const handlePoster = async () => {
    const engine = engineRef.current;
    if (!engine || !ready || busy) return;
    setPosterStatus(null);
    try {
      const blob = await engine.posterBlob('image/png');
      const fileName = `${slugify(optionsRef.current.brand || 'meu-loop')}-poster-${optionsRef.current.format.replace(':', 'x')}.png`;
      triggerDownload(blob, fileName);
      setPosterStatus(`Salvo: ${fileName}`);
    } catch {
      setPosterStatus('Não foi possível capturar o pôster. Tente de novo quando a cena carregar.');
    }
  };

  const viewInfo = FORMATS[options.format];

  return (
    <div className="page studio-page">
      <header className="studio-nav">
        <div className="studio-nav-inner">
          <Link to="/" className="brand" aria-label="Marcelão Dev — início">
            <LogoMark size={28} />
            <Wordmark />
          </Link>
          <span className="studio-nav-label">
            Loop Studio <span className="pill-tag">Grátis</span>
          </span>
          <div className="studio-nav-actions">
            <Link to="/#pricing" className="studio-nav-link">
              Preços
            </Link>
            <Link to="/brief" className="btn btn-small btn-accent">
              Quero uma cena sob medida <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="studio-intro container">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" /> Loop Studio / Grátis / Sem cadastro
            </p>
            <h1>
              Crie um loop de 6 segundos <em>agora mesmo.</em>
            </h1>
          </div>
          <p className="studio-intro-note">
            Digite seu texto, escolha uma cena e grave. Tudo renderiza localmente no seu navegador — nada é enviado,
            nada sai com marca d&apos;água.
          </p>
        </section>

        <div className="studio-workspace container">
          <div className="studio-grid">
            {/* Controls */}
            <fieldset className="controls-fieldset" disabled={busy}>
              <legend className="sr-only">Configurações do loop</legend>
              <div className="panel controls-panel">
                <div className="panel-block">
                  <div className="panel-heading">
                    <span className="panel-num">01</span>
                    <h2>Cena</h2>
                  </div>
                  <div className="scene-picker" role="group" aria-label="Cena">
                    {SAMPLE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className={`scene-option${options.scene === preset.id ? ' is-active' : ''}`}
                        aria-pressed={options.scene === preset.id}
                        onClick={() => applyPreset(preset)}
                      >
                        <span className={`scene-glyph ${SCENE_GLYPHS[preset.id]}`} aria-hidden="true">
                          <i />
                          <i />
                        </span>
                        <span className="scene-option-text">
                          <strong>{preset.label}</strong>
                          <small>{preset.use}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="field-hint">Escolher uma cena carrega o texto e a paleta de exemplo. Tudo continua editável.</p>
                </div>

                <div className="panel-block">
                  <div className="panel-heading">
                    <span className="panel-num">02</span>
                    <h2>Texto</h2>
                  </div>
                  <label className="field">
                    <span className="field-label">Marca / produto</span>
                    <input
                      type="text"
                      value={options.brand}
                      maxLength={COPY_LIMITS.brand}
                      spellCheck={false}
                      autoComplete="off"
                      onChange={(event) => updateField('brand', event.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">
                      Headline <em>use quebras de linha</em>
                    </span>
                    <textarea
                      rows={2}
                      value={options.headline}
                      maxLength={COPY_LIMITS.headline}
                      spellCheck={false}
                      onChange={(event) => updateField('headline', event.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">
                      Linha de apoio <em>o que é / chamada</em>
                    </span>
                    <input
                      type="text"
                      value={options.subline}
                      maxLength={COPY_LIMITS.subline}
                      spellCheck={false}
                      autoComplete="off"
                      onChange={(event) => updateField('subline', event.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Handle / URL</span>
                    <input
                      type="text"
                      value={options.handle}
                      maxLength={COPY_LIMITS.handle}
                      spellCheck={false}
                      autoComplete="off"
                      onChange={(event) => updateField('handle', event.target.value)}
                    />
                  </label>
                </div>

                <div className="panel-block">
                  <div className="panel-heading">
                    <span className="panel-num">03</span>
                    <h2>Visual e formato</h2>
                  </div>
                  <div className="palette-row" role="group" aria-label="Paleta">
                    {paletteList.map((palette) => (
                      <button
                        key={palette.id}
                        type="button"
                        className={`swatch${options.palette === palette.id ? ' is-active' : ''}`}
                        aria-pressed={options.palette === palette.id}
                        aria-label={`Paleta ${palette.name}`}
                        title={palette.name}
                        onClick={() => updateField('palette', palette.id as PaletteId)}
                      >
                        <span
                          className="swatch-chip"
                          style={
                            {
                              '--sw-bg': palette.bg,
                              '--sw-a': palette.accent,
                              '--sw-b': palette.accent2,
                            } as CSSProperties
                          }
                        >
                          <i />
                          <i />
                        </span>
                        <span className="swatch-name">{palette.name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="format-row" role="group" aria-label="Formato">
                    {formatIds.map((formatId: FormatId) => {
                      const info = FORMATS[formatId];
                      return (
                        <button
                          key={formatId}
                          type="button"
                          className={`format-option${options.format === formatId ? ' is-active' : ''}`}
                          aria-pressed={options.format === formatId}
                          onClick={() => updateField('format', formatId)}
                        >
                          <strong>{info.label}</strong>
                          <span>{info.note}</span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="toggle-row">
                    <span className="toggle-copy">
                      <strong>Trilha sonora</strong>
                      <small>Pulso sintetizado · 120 BPM · Lá menor → Fá → Sol. Entra só na exportação.</small>
                    </span>
                    <input
                      type="checkbox"
                      checked={withMusic}
                      onChange={(event) => {
                        setWithMusic(event.target.checked);
                        clearExport();
                      }}
                    />
                    <span className="toggle-ui" aria-hidden="true" />
                  </label>
                </div>
              </div>
            </fieldset>

            {/* Stage */}
            <section className="stage-panel" aria-label="Prévia ao vivo">
              <div className="stage-toolbar">
                <span className="stage-toolbar-left">
                  <i className="live-dot" aria-hidden="true" /> Prévia
                </span>
                <span>
                  {viewInfo.label} · {viewInfo.width}×{viewInfo.height} · 30 fps
                </span>
              </div>
              <div className={`stage-area stage-area-${options.format.replace(':', 'x')}`}>
                <div className="preview-shell" data-format={options.format}>
                  <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={`Prévia ao vivo do seu loop ${options.scene} para ${options.brand || 'seu produto'}`}
                    data-testid="loop-canvas"
                  />
                  {!ready && !error ? (
                    <div className="canvas-overlay" role="status">
                      <span className="canvas-spinner" aria-hidden="true" />
                      Preparando o renderer…
                    </div>
                  ) : null}
                  {error ? (
                    <div className="canvas-overlay canvas-overlay-error" role="alert">
                      {error}
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="transport">
                <button
                  type="button"
                  className="transport-btn transport-play"
                  onClick={handleTogglePlay}
                  disabled={!ready || busy || Boolean(error)}
                  aria-label={playing ? 'Pausar prévia' : 'Reproduzir prévia'}
                  data-testid="play-button"
                >
                  {playing ? pauseIcon : playIcon}
                  <span>{playing ? 'Pausar' : 'Reproduzir'}</span>
                </button>
                <button
                  type="button"
                  className="transport-btn transport-icon"
                  onClick={handleRestart}
                  disabled={!ready || busy || Boolean(error)}
                  aria-label="Reiniciar loop"
                >
                  {restartIcon}
                </button>
                <input
                  ref={timelineRef}
                  className="timeline"
                  type="range"
                  min={0}
                  max={LOOP_DURATION}
                  step={0.05}
                  defaultValue={0}
                  disabled={!ready || busy || Boolean(error)}
                  aria-label="Arrastar linha do tempo"
                  style={{ '--fill': '0%' } as CSSProperties}
                  onPointerDown={handleScrubStart}
                  onPointerUp={handleScrubEnd}
                  onPointerCancel={handleScrubEnd}
                  onTouchStart={handleScrubStart}
                  onTouchEnd={handleScrubEnd}
                  onChange={handleScrub}
                />
                <span ref={timeLabelRef} className="time-label" aria-hidden="true">
                  0.0s / 6.0s
                </span>
              </div>
            </section>

            {/* Export */}
            <aside className="panel export-panel" aria-label="Exportar">
              <div className="panel-heading">
                <span className="panel-num">04</span>
                <h2>Exportar</h2>
              </div>
              <p className="export-summary">
                {LOOP_DURATION.toFixed(1)} segundos · 30 fps · {viewInfo.width}×{viewInfo.height} ·{' '}
                {palettes[options.palette].name}
              </p>

              <button
                type="button"
                className={`btn btn-accent btn-record${busy ? ' is-recording' : ''}`}
                onClick={handleRecord}
                disabled={!ready || busy || Boolean(error)}
                data-testid="record-button"
              >
                {busy ? (
                  <>
                    <span className="record-spinner" aria-hidden="true" />
                    <span>
                      Gravando{' '}
                      <span ref={recordCountRef} className="record-count">
                        0.0 / 6.0s
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="record-dot" aria-hidden="true" />
                    Gravar loop de {LOOP_DURATION.toFixed(0)}s
                  </>
                )}
              </button>
              {busy ? (
                <div className="record-bar" aria-hidden="true">
                  <div ref={recordFillRef} className="record-bar-fill" />
                </div>
              ) : null}

              <button
                type="button"
                className="btn btn-outline btn-block"
                onClick={handlePoster}
                disabled={!ready || busy || Boolean(error)}
                data-testid="poster-button"
              >
                Salvar pôster PNG
              </button>
              {posterStatus ? (
                <p className="export-note" role="status">
                  {posterStatus}
                </p>
              ) : null}

              <div className="export-status" aria-live="polite">
                {exportStatus.status === 'done' ? (
                  <div className="export-success">
                    <span className="success-icon" aria-hidden="true">
                      ✓
                    </span>
                    <div className="export-success-copy">
                      <strong>{exportStatus.result.fileName}</strong>
                      <span>
                        {exportStatus.sizeMB} MB · {exportStatus.result.extension.toUpperCase()} ·{' '}
                        {exportStatus.result.hasAudio ? 'trilha sonora inclusa' : 'sem áudio'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="export-again"
                      onClick={() => {
                        if (lastExport) triggerDownload(lastExport.blob, lastExport.fileName);
                      }}
                    >
                      Baixar de novo
                    </button>
                  </div>
                ) : null}
                {exportStatus.status === 'error' ? (
                  <div className="export-error" role="alert">
                    <strong>A exportação não terminou.</strong>
                    <span>{exportStatus.message}</span>
                  </div>
                ) : null}
              </div>

              <div className="export-secondary-row">
                <button type="button" className="text-button" onClick={handleSurprise} disabled={busy}>
                  ✦ Surpreenda-me
                </button>
                <button type="button" className="text-button" onClick={handleReset} disabled={busy}>
                  Restaurar
                </button>
              </div>

              <p className="export-meta">
                Exporta em MP4 (H.264 + AAC) quando o navegador suporta; senão, WebM. Sem marca d&apos;água, sem
                conta, sem upload.
              </p>

              <div className="export-tip">
                <strong>O que fazer com isso</strong>
                <p>
                  Posta junto com o lançamento, coloca no README ou manda para um fundador com quem você adoraria
                  trabalhar. Quer uma cena sob medida para o seu produto?{' '}
                  <Link to="/brief" className="text-link">
                    Envie um briefing <span aria-hidden="true">→</span>
                  </Link>
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer showCta={false} />
    </div>
  );
}
