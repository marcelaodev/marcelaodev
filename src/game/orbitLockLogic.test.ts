import { describe, expect, it } from 'vitest';
import {
  BASE_SPEED,
  BASE_TARGET_HALF,
  DIRECTION_FLIP_EVERY,
  MAX_SPEED,
  MIN_TARGET_HALF,
  START_LIVES,
  advance,
  attemptLock,
  createInitialState,
  difficultyForHits,
  isNewBest,
  pauseRun,
  pickNextTarget,
  resumeRun,
  startRun,
  wrapAngle,
} from './orbitLockLogic';

const fixedRng = (value = 0.5) => () => value;

function playingWith(overrides: Partial<ReturnType<typeof createInitialState>> = {}) {
  return { ...startRun(createInitialState()), ...overrides };
}

describe('Orbit Lock rules', () => {
  it('starts opposite the first target with three lives and a fresh score', () => {
    const state = startRun(createInitialState(12));
    expect(state.phase).toBe('playing');
    expect(state.score).toBe(0);
    expect(state.lives).toBe(START_LIVES);
    expect(state.best).toBe(12);
    expect(state.bestAtStart).toBe(12);
    expect(state.angle).toBe(0);
    expect(state.targetAngle).toBe(Math.PI);
    expect(state.speed).toBe(BASE_SPEED);
    expect(state.targetHalf).toBe(BASE_TARGET_HALF);
    expect(state.direction).toBe(1);
  });

  it('wraps differences across the -π/π boundary', () => {
    expect(wrapAngle(Math.PI + 0.1)).toBeCloseTo(-Math.PI + 0.1, 6);
    expect(wrapAngle(-Math.PI - 0.1)).toBeCloseTo(Math.PI - 0.1, 6);
    expect(wrapAngle(0)).toBe(0);
    expect(Math.abs(wrapAngle(100))).toBeLessThanOrEqual(Math.PI);
  });

  it('awards +1 for a normal hit and +2 for a perfect hit at the arc centre', () => {
    const edgeHit = attemptLock(playingWith({ angle: Math.PI - 0.4, targetHalf: 0.48, targetAngle: Math.PI }), fixedRng());
    expect(edgeHit.outcome).toBe('hit');
    expect(edgeHit.state.score).toBe(1);
    expect(edgeHit.state.combo).toBe(1);

    const perfect = attemptLock(playingWith({ angle: Math.PI + 0.05, targetHalf: 0.48, targetAngle: Math.PI }), fixedRng());
    expect(perfect.outcome).toBe('perfect');
    expect(perfect.state.score).toBe(2);
    expect(perfect.events).toEqual(['perfect']);
  });

  it('relocates the target away from the satellite after a hit', () => {
    const result = attemptLock(playingWith({ angle: Math.PI, targetAngle: Math.PI }), fixedRng(0.5));
    expect(result.state.targetAngle).toBeCloseTo(0, 5); // opposite the satellite at π
    expect(result.state.angle).toBe(Math.PI);
  });

  it('raises speed, shrinks the target and flips direction every 8 hits', () => {
    let state = playingWith({ hits: DIRECTION_FLIP_EVERY - 1, speed: 1.9, targetHalf: 0.41, angle: 1, targetAngle: 1, direction: 1 });
    const result = attemptLock(state, fixedRng(0.5));
    state = result.state;
    expect(state.hits).toBe(DIRECTION_FLIP_EVERY);
    expect(state.direction).toBe(-1);
    expect(result.events).toContain('flip');
    expect(state.speed).toBeCloseTo(difficultyForHits(8).speed, 6);
    expect(state.targetHalf).toBeCloseTo(difficultyForHits(8).targetHalf, 6);
    expect(state.targetHalf).toBeLessThan(0.42);

    const next = attemptLock({ ...state, angle: state.targetAngle }, fixedRng(0.5));
    expect(next.state.direction).toBe(-1);
    expect(next.events).not.toContain('flip');
  });

  it('caps speed and target shrinking at their limits', () => {
    expect(difficultyForHits(500).speed).toBe(MAX_SPEED);
    expect(difficultyForHits(500).targetHalf).toBe(MIN_TARGET_HALF);
    expect(difficultyForHits(-5)).toEqual({ speed: BASE_SPEED, targetHalf: BASE_TARGET_HALF });
  });

  it('a miss costs a life and resets the combo, and the third miss ends the run', () => {
    let state = playingWith({ combo: 7, hits: 7, score: 9, angle: 0, targetAngle: Math.PI });
    let result = attemptLock(state, fixedRng());
    expect(result.outcome).toBe('miss');
    expect(result.events).toEqual(['miss']);
    expect(result.state.lives).toBe(2);
    expect(result.state.combo).toBe(0);
    expect(result.state.score).toBe(9);
    expect(result.state.phase).toBe('playing');

    state = { ...result.state, angle: 0, targetAngle: Math.PI };
    result = attemptLock(state, fixedRng());
    expect(result.state.lives).toBe(1);

    state = { ...result.state, angle: 0, targetAngle: Math.PI };
    result = attemptLock(state, fixedRng());
    expect(result.state.lives).toBe(0);
    expect(result.state.phase).toBe('over');
    expect(result.events).toEqual(['miss', 'over']);
    expect(result.state.best).toBe(9);
  });

  it('tracks best score and detects a new record against the score at run start', () => {
    let state = playingWith({ best: 3, bestAtStart: 3 });
    const edgeHit = (input: typeof state) =>
      attemptLock({ ...input, angle: wrapAngle(input.targetAngle + input.targetHalf * 0.7) }, fixedRng()).state;
    expect(isNewBest(state)).toBe(false);
    state = edgeHit(state);
    state = edgeHit(state);
    expect(state.score).toBe(2);
    expect(state.best).toBe(3);
    expect(isNewBest(state)).toBe(false);
    state = edgeHit(state);
    expect(state.score).toBe(3);
    expect(isNewBest(state)).toBe(false);
    state = edgeHit(state);
    expect(state.score).toBe(4);
    expect(state.best).toBe(4);
    expect(isNewBest(state)).toBe(true);
  });

  it('ignores input outside the playing phase', () => {
    const ready = createInitialState();
    expect(attemptLock(ready).outcome).toBe('ignored');
    const paused = pauseRun(playingWith());
    expect(paused.phase).toBe('paused');
    expect(attemptLock(paused).outcome).toBe('ignored');
    expect(resumeRun(paused).phase).toBe('playing');
    expect(resumeRun(ready).phase).toBe('ready');
  });

  it('only advances time while playing and orbits in the current direction', () => {
    const playing = playingWith({ angle: 0, speed: 2, direction: 1 });
    expect(advance(playing, 0.5).angle).toBeCloseTo(1, 6);
    expect(advance(playing, 0.5).elapsed).toBeCloseTo(0.5, 6);
    const reversed = advance({ ...playing, direction: -1 }, 0.5);
    expect(reversed.angle).toBeCloseTo(-1, 6);
    expect(advance(pauseRun(playing), 1).angle).toBe(playing.angle);
    expect(advance(playing, 0)).toBe(playing);
  });

  it('always places the next target at least ~2.5 radians away from the satellite', () => {
    for (const r of [0, 0.25, 0.5, 0.75, 1]) {
      for (const angle of [-3, -1.5, 0, 1.5, 3]) {
        const target = pickNextTarget(angle, () => r);
        const distance = Math.abs(wrapAngle(target - angle));
        expect(distance).toBeGreaterThan(2.5);
        expect(distance).toBeLessThanOrEqual(Math.PI);
      }
    }
  });
});
