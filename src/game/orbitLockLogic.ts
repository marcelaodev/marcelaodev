/**
 * Orbit Lock — pure game rules, independent from Three.js and React.
 * The renderer owns timers/visuals; this module owns fairness, scoring and difficulty.
 */

export type GamePhase = 'ready' | 'playing' | 'paused' | 'over';

export type GameEventType = 'hit' | 'perfect' | 'miss' | 'flip' | 'over';

export interface GameState {
  phase: GamePhase;
  score: number;
  best: number;
  bestAtStart: number;
  lives: number;
  maxLives: number;
  combo: number;
  bestCombo: number;
  hits: number;
  speed: number;
  targetHalf: number;
  targetAngle: number;
  angle: number;
  direction: 1 | -1;
  elapsed: number;
}

export interface AttemptResult {
  outcome: 'hit' | 'perfect' | 'miss' | 'ignored';
  events: GameEventType[];
  state: GameState;
}

export type Rng = () => number;

export const START_LIVES = 3;
export const BASE_SPEED = 1.55;
export const MAX_SPEED = 3.15;
export const SPEED_STEP = 0.055;
export const BASE_TARGET_HALF = 0.48;
export const MIN_TARGET_HALF = 0.235;
export const TARGET_SHRINK_PER_HIT = 0.008;
export const PERFECT_ZONE = 0.32;
export const DIRECTION_FLIP_EVERY = 8;
export const TARGET_RELOCATE_DELAY = 0.24;
export const START_TARGET_ANGLE = Math.PI;

/** Wraps an angle to (-π, π]. */
export function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function difficultyForHits(hits: number): { speed: number; targetHalf: number } {
  const safeHits = Math.max(0, hits);
  return {
    speed: Math.min(MAX_SPEED, BASE_SPEED + safeHits * SPEED_STEP),
    targetHalf: Math.max(MIN_TARGET_HALF, BASE_TARGET_HALF - safeHits * TARGET_SHRINK_PER_HIT),
  };
}

export function createInitialState(best = 0): GameState {
  const safeBest = Math.max(0, Math.floor(best));
  return {
    phase: 'ready',
    score: 0,
    best: safeBest,
    bestAtStart: safeBest,
    lives: START_LIVES,
    maxLives: START_LIVES,
    combo: 0,
    bestCombo: 0,
    hits: 0,
    speed: BASE_SPEED,
    targetHalf: BASE_TARGET_HALF,
    targetAngle: START_TARGET_ANGLE,
    angle: 0,
    direction: 1,
    elapsed: 0,
  };
}

/** Places the next target roughly opposite the satellite so every round has a fair lead time. */
export function pickNextTarget(angle: number, rng: Rng = Math.random): number {
  const jitter = (rng() - 0.5) * 1.1; // ±0.55 rad around the opposite side
  return wrapAngle(angle + Math.PI + jitter);
}

export function startRun(previous: GameState): GameState {
  const base = createInitialState(previous.best);
  return {
    ...base,
    phase: 'playing',
    best: Math.max(previous.best, previous.score),
    bestAtStart: Math.max(previous.best, previous.score),
  };
}

export function pauseRun(state: GameState): GameState {
  return state.phase === 'playing' ? { ...state, phase: 'paused' } : state;
}

export function resumeRun(state: GameState): GameState {
  return state.phase === 'paused' ? { ...state, phase: 'playing' } : state;
}

/** Advances the satellite. Only the playing phase moves. */
export function advance(state: GameState, dt: number): GameState {
  if (state.phase !== 'playing' || dt <= 0) return state;
  return {
    ...state,
    angle: wrapAngle(state.angle + state.direction * state.speed * dt),
    elapsed: state.elapsed + dt,
  };
}

/**
 * Evaluates a tap/click/space press against the target arc.
 * - Within targetHalf: hit (+1) or perfect (+2) when inside the central perfect zone.
 * - Outside targetHalf: miss, loses one life, resets combo.
 * - A hit relocates the target, raises speed, shrinks the arc and flips direction every 8 hits.
 */
export function attemptLock(state: GameState, rng: Rng = Math.random): AttemptResult {
  if (state.phase !== 'playing') {
    return { outcome: 'ignored', events: [], state };
  }

  const distance = Math.abs(wrapAngle(state.angle - state.targetAngle));

  if (distance <= state.targetHalf) {
    const perfect = distance <= state.targetHalf * PERFECT_ZONE;
    const hits = state.hits + 1;
    const combo = state.combo + 1;
    const score = state.score + (perfect ? 2 : 1);
    const { speed, targetHalf } = difficultyForHits(hits);
    const flipped = hits % DIRECTION_FLIP_EVERY === 0;
    const direction = (flipped ? -state.direction : state.direction) as 1 | -1;
    const targetAngle = pickNextTarget(state.angle, rng);
    const events: GameEventType[] = [perfect ? 'perfect' : 'hit'];
    if (flipped) events.push('flip');
    return {
      outcome: perfect ? 'perfect' : 'hit',
      events,
      state: {
        ...state,
        score,
        best: Math.max(state.best, score),
        hits,
        combo,
        bestCombo: Math.max(state.bestCombo, combo),
        speed,
        targetHalf,
        direction,
        targetAngle,
      },
    };
  }

  const lives = state.lives - 1;
  if (lives <= 0) {
    return {
      outcome: 'miss',
      events: ['miss', 'over'],
      state: {
        ...state,
        lives: 0,
        combo: 0,
        phase: 'over',
        best: Math.max(state.best, state.score),
      },
    };
  }

  return {
    outcome: 'miss',
    events: ['miss'],
    state: { ...state, lives, combo: 0 },
  };
}

export function isNewBest(state: GameState): boolean {
  return state.score > 0 && state.score > state.bestAtStart;
}

export function bestComboLabel(combo: number): string {
  return combo >= 5 ? `COMBO ×${combo}` : '';
}
