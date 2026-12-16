import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { OrbitGame, type GameToast, type PlayerSnapshot } from '../game/OrbitGame';
import { createInitialState, isNewBest } from '../game/orbitLockLogic';
import '../styles/game.css';

const initialSnapshot: PlayerSnapshot = { ...createInitialState(), muted: false };

const PauseIcon = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
    <rect x="3.4" y="2.6" width="3.2" height="10.8" rx="0.8" fill="currentColor" />
    <rect x="9.4" y="2.6" width="3.2" height="10.8" rx="0.8" fill="currentColor" />
  </svg>
);

const SoundOnIcon = () => (
  <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">
    <path d="M2.4 7v4h2.8l3.5 2.8V4.2L5.2 7H2.4Z" fill="currentColor" />
    <path
      d="M11.2 6.1a3.4 3.4 0 0 1 0 5.8M13.2 4a6.2 6.2 0 0 1 0 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

const SoundOffIcon = () => (
  <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">
    <path d="M2.4 7v4h2.8l3.5 2.8V4.2L5.2 7H2.4Z" fill="currentColor" />
    <path d="m11.4 6.8 3.8 4.4m0-4.4-3.8 4.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export function Play({ standalone = false }: { standalone?: boolean } = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<OrbitGame | null>(null);
  const toastTimer = useRef<number | null>(null);
  const snapshotRef = useRef<PlayerSnapshot>(initialSnapshot);
  const [snapshot, setSnapshot] = useState<PlayerSnapshot>(initialSnapshot);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<GameToast | null>(null);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const restartingRef = useRef(false);
  const hasPlayedRef = useRef(false);

  snapshotRef.current = snapshot;
  restartingRef.current = restarting;
  hasPlayedRef.current = hasPlayed;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Orbit Lock — um jogo grátis do Marcelão Dev';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!OrbitGame.isSupported()) {
      setError('WebGL não está disponível neste navegador. Tente uma versão recente do Chrome, Edge, Firefox ou Safari.');
      return;
    }

    let cancelled = false;
    const game = new OrbitGame(canvas, {
      callbacks: {
        onSnapshot: (next) => {
          if (!cancelled) setSnapshot(next);
        },
        onToast: (next) => {
          if (cancelled) return;
          setToast(next);
          if (toastTimer.current) window.clearTimeout(toastTimer.current);
          toastTimer.current = window.setTimeout(() => setToast(null), 1250);
        },
      },
    });
    gameRef.current = game;

    game
      .init()
      .then(() => {
        if (cancelled) return;
        setReady(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Não foi possível iniciar o jogo.');
      });

    return () => {
      cancelled = true;
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = null;
      game.dispose();
      gameRef.current = null;
    };
  }, []);

  const startGame = useCallback(async () => {
    const game = gameRef.current;
    if (!game || !ready || restartingRef.current) return;
    if (hasPlayedRef.current) {
      setRestarting(true);
      await game.commercialBreak();
      if (!gameRef.current) return;
      setRestarting(false);
    }
    setHasPlayed(true);
    setToast(null);
    game.start();
  }, [ready]);

  const handleTap = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    gameRef.current?.attempt();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      const isControl = tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || Boolean(target?.isContentEditable);
      const phase = snapshotRef.current.phase;
      const key = event.key.toLowerCase();

      if (event.code === 'Space' || key === 'enter') {
        if (isControl) return;
        if (phase === 'playing') {
          event.preventDefault();
          gameRef.current?.attempt();
        } else if (phase === 'ready' || phase === 'over') {
          event.preventDefault();
          void startGame();
        } else if (phase === 'paused' && event.code === 'Space') {
          event.preventDefault();
          gameRef.current?.resume();
        }
        return;
      }

      if (key === 'escape' || key === 'p') {
        if (phase === 'playing') {
          event.preventDefault();
          gameRef.current?.pause();
        } else if (phase === 'paused' && key === 'escape') {
          event.preventDefault();
          gameRef.current?.resume();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [startGame]);

  const phase = snapshot.phase;
  const newBest = phase === 'over' && isNewBest(snapshot);
  const showHud = phase === 'playing' || phase === 'paused';

  const SmartLink = ({
    to,
    className,
    children,
    testId,
  }: {
    to: string;
    className?: string;
    children: ReactNode;
    testId?: string;
  }) => {
    if (standalone) {
      return (
        <a href={`https://marcelao.dev${to}`} target="_blank" rel="noreferrer" className={className} data-testid={testId}>
          {children}
        </a>
      );
    }
    return (
      <Link to={to} className={className} data-testid={testId}>
        {children}
      </Link>
    );
  };

  return (
    <div className={`play-page${standalone ? ' play-page-portal' : ''}`}>
      <main
        className="game-stage"
        data-phase={phase}
        data-ready={ready ? 'true' : 'false'}
        data-testid="game-stage"
      >
        <canvas
          ref={canvasRef}
          className="game-canvas"
          role="img"
          aria-label="Cena 3D do jogo Orbit Lock: um cristal central, um anel orbital e um satélite laranja."
        />

        <div className="game-vignette" aria-hidden="true" />

        {showHud ? (
          <div className="game-hud" data-testid="game-hud">
            <div className="hud-score-block">
              <span className="hud-label">Pontos</span>
              <strong className="hud-score" data-testid="hud-score">
                {snapshot.score}
              </strong>
            </div>
            <div className="hud-right">
              <span className="hud-best">
                Melhor <strong>{snapshot.best}</strong>
              </span>
              <div className="hud-lives" data-testid="hud-lives" data-lives={snapshot.lives} aria-label={`${snapshot.lives} vidas`}>
                {Array.from({ length: snapshot.maxLives }).map((_, index) => (
                  <i key={index} className={index < snapshot.lives ? 'is-on' : ''} />
                ))}
              </div>
            </div>
            {snapshot.combo >= 2 ? (
              <span className="combo-pill" data-testid="combo-pill">
                Combo ×{snapshot.combo}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="game-top-actions">
          <button
            type="button"
            className="game-icon-btn"
            aria-label="Pausar jogo"
            data-testid="game-pause"
            disabled={phase !== 'playing'}
            onClick={() => gameRef.current?.pause()}
          >
            <PauseIcon />
          </button>
          <button
            type="button"
            className="game-icon-btn"
            aria-label={snapshot.muted ? 'Ativar som' : 'Silenciar'}
            data-testid="game-mute"
            onClick={() => gameRef.current?.toggleMuted()}
          >
            {snapshot.muted ? <SoundOffIcon /> : <SoundOnIcon />}
          </button>
        </div>

        {phase === 'playing' ? (
          <div
            className="game-tap-layer"
            data-testid="game-tap"
            onPointerDown={handleTap}
            onContextMenu={(event) => event.preventDefault()}
          />
        ) : null}

        {toast && phase === 'playing' ? (
          <div key={toast.id} className={`game-toast toast-${toast.tone}`} data-testid="game-toast" role="status">
            {toast.text}
          </div>
        ) : null}

        <div className="game-watermark" aria-hidden="true">
          ORBIT LOCK · MARCELÃO DEV
        </div>

        {error ? (
          <section className="game-overlay game-overlay-compact" role="alert">
            <p className="game-kicker">Ops</p>
            <h2 className="game-over-title">
              Não deu para <em>carregar o jogo.</em>
            </h2>
            <p className="game-tagline">{error}</p>
            <div className="overlay-actions">
              <SmartLink to="/" className="game-btn game-btn-primary">
                Voltar para o site <span aria-hidden="true">→</span>
              </SmartLink>
            </div>
          </section>
        ) : null}

        {!error && phase === 'ready' ? (
          <section className="game-overlay game-overlay-start" data-testid="game-start-screen">
            <div className="overlay-top">
              <p className="game-kicker">Marcelão Dev apresenta</p>
              <h1 className="game-title">
                Orbit <em>Lock</em>
              </h1>
              <p className="game-tagline">Trave o satélite no arco laranja. Acertou no centro? Vale 2.</p>
            </div>

            <div className="game-rules">
              <div className="game-rule">
                <span>01</span>
                <p>
                  Toque na tela — ou aperte <kbd>espaço</kbd> — quando o satélite cruzar o arco laranja.
                </p>
              </div>
              <div className="game-rule">
                <span>02</span>
                <p>
                  O centro do arco vale <strong>+2</strong>. Fora dele, você perde uma das 3 vidas.
                </p>
              </div>
              <div className="game-rule">
                <span>03</span>
                <p>A cada 8 acertos a órbita acelera, o arco encolhe e o sentido inverte.</p>
              </div>
            </div>

            <div className="overlay-actions">
              {snapshot.best > 0 ? (
                <p className="game-record">
                  Seu recorde: <strong>{snapshot.best}</strong>
                </p>
              ) : null}
              <button
                type="button"
                className="game-btn game-btn-primary"
                onClick={() => void startGame()}
                disabled={!ready}
                data-testid="game-start"
              >
                {ready ? 'Jogar' : 'Carregando…'} <span aria-hidden="true">→</span>
              </button>
              <p className="game-hint">Toque na tela ou aperte espaço</p>
            </div>
          </section>
        ) : null}

        {!error && phase === 'paused' ? (
          <section className="game-overlay game-overlay-compact" data-testid="game-pause-screen">
            <p className="game-kicker">Pausa</p>
            <h2 className="game-over-title">
              Respira.
              <br />
              <em>O satélite espera.</em>
            </h2>
            <div className="overlay-actions">
              <button
                type="button"
                className="game-btn game-btn-primary"
                onClick={() => gameRef.current?.resume()}
                data-testid="game-resume"
              >
                Continuar <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                className="game-btn game-btn-ghost"
                onClick={() => void startGame()}
                data-testid="game-restart-paused"
              >
                Recomeçar
              </button>
              <SmartLink to="/" className="game-text-link">
                Sair para o site
              </SmartLink>
            </div>
          </section>
        ) : null}

        {!error && phase === 'over' ? (
          <section className="game-overlay game-overlay-over" data-testid="game-over-screen">
            <div className="overlay-top">
              <p className="game-kicker">Fim de jogo</p>
              {newBest ? (
                <p className="game-newbest" data-testid="game-new-best">
                  ✦ Novo recorde!
                </p>
              ) : null}
              <div className="game-final-score">
                <strong data-testid="game-final-score">{snapshot.score}</strong>
                <span>{snapshot.score === 1 ? 'ponto' : 'pontos'}</span>
              </div>
              <p className="game-record">
                Recorde: <strong>{snapshot.best}</strong> · Acertos: <strong>{snapshot.hits}</strong> · Melhor combo:{' '}
                <strong>{snapshot.bestCombo}</strong>
              </p>
            </div>

            <div className="overlay-actions">
              <button
                type="button"
                className="game-btn game-btn-primary"
                onClick={() => void startGame()}
                disabled={restarting || !ready}
                data-testid="game-restart"
              >
                {restarting ? 'Preparando…' : 'Jogar de novo'} <span aria-hidden="true">↻</span>
              </button>
              <SmartLink to="/studio/" className="game-btn game-btn-ghost" testId="game-studio-link">
                Criar meu loop 3D grátis <span aria-hidden="true">→</span>
              </SmartLink>
              <SmartLink to="/" className="game-text-link">
                Voltar para marcelao.dev
              </SmartLink>
            </div>
          </section>
        ) : null}
      </main>

      {!standalone ? (
        <footer className="play-footer">
          <Link to="/">marcelão.dev</Link>
          <span>·</span>
          <span>Orbit Lock é um experimento grátis, sem cadastro e sem anúncios.</span>
          <span>·</span>
          <Link to="/studio/">Crie seu loop 3D</Link>
        </footer>
      ) : null}
    </div>
  );
}
