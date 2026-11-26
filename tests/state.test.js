import { describe, it, expect } from 'vitest';
import { GameMode, GameStateMachine } from '../src/core/state.js';
import { createRun, resetRun } from '../src/core/run.js';
import { createPlayer } from '../src/entities/player.js';
import { tuning } from '../src/config/tuning.js';

const GROUND = 1000;

function freshMachine() {
  return new GameStateMachine(GameMode.SPLASH).defineDefault();
}

describe('US4 状态机迁移', () => {
  it('首次启动：splash → tutorial → playing', () => {
    const sm = freshMachine();
    expect(sm.state).toBe(GameMode.SPLASH);
    expect(sm.dispatch('start', { seenTutorial: false })).toBe(true);
    expect(sm.state).toBe(GameMode.TUTORIAL);
    expect(sm.dispatch('tutorialEnd')).toBe(true);
    expect(sm.state).toBe(GameMode.PLAYING);
  });

  it('非首次启动：splash → playing，引导可跳过', () => {
    const sm = freshMachine();
    expect(sm.dispatch('start', { seenTutorial: true })).toBe(true);
    expect(sm.state).toBe(GameMode.PLAYING);

    const sm2 = freshMachine();
    sm2.dispatch('start', { seenTutorial: false });
    expect(sm2.dispatch('skipTutorial')).toBe(true);
    expect(sm2.state).toBe(GameMode.PLAYING);
  });

  it('死亡、暂停/继续、再来一局、返回首页迁移合法', () => {
    const sm = freshMachine();
    sm.dispatch('start', { seenTutorial: true });

    expect(sm.dispatch('hide')).toBe(true);
    expect(sm.state).toBe(GameMode.PAUSED);
    expect(sm.dispatch('resume')).toBe(true);
    expect(sm.state).toBe(GameMode.PLAYING);

    // 手动暂停按键
    expect(sm.dispatch('pause')).toBe(true);
    expect(sm.state).toBe(GameMode.PAUSED);
    expect(sm.dispatch('resume')).toBe(true);
    expect(sm.state).toBe(GameMode.PLAYING);

    expect(sm.dispatch('die')).toBe(true);
    expect(sm.state).toBe(GameMode.GAMEOVER);
    expect(sm.dispatch('restart')).toBe(true);
    expect(sm.state).toBe(GameMode.PLAYING);

    sm.dispatch('die');
    expect(sm.dispatch('home')).toBe(true);
    expect(sm.state).toBe(GameMode.SPLASH);
  });

  it('非法迁移返回 false 且不抛错', () => {
    const sm = freshMachine();
    expect(() => sm.dispatch('resume')).not.toThrow();
    expect(sm.dispatch('resume')).toBe(false);
    expect(sm.state).toBe(GameMode.SPLASH);

    sm.dispatch('start', { seenTutorial: true });
    expect(sm.dispatch('restart')).toBe(false);
    expect(sm.state).toBe(GameMode.PLAYING);
  });
});

describe('US4 每局完整重置', () => {
  it('gameover → playing 后分数、金币、世界与障碍列表全部归零', () => {
    const player = createPlayer(tuning, GROUND);
    const run = createRun(tuning);

    run.worldX = 4321;
    run.speed = 580;
    run.score = 999;
    run.coins = 7;
    run.stomps = 3;
    run.distanceScore = 500;
    run.coinScore = 70;
    run.stompScore = 150;
    run.endReason = 'collision';
    run.obstacles.push({ id: 'wall-1', type: 'wall', x: 4000, y: 900, w: 64, h: 96 });
    run.coinList.push({ id: 'coin-1', x: 4100, y: 900, taken: false });
    player.y = 800;
    player.vy = -200;
    player.onGround = false;

    resetRun(run, { tuning, player, groundY: GROUND });

    expect(run.worldX).toBe(0);
    expect(run.speed).toBe(tuning.runSpeedStart);
    expect(run.score).toBe(0);
    expect(run.coins).toBe(0);
    expect(run.stomps).toBe(0);
    expect(run.distanceScore + run.coinScore + run.stompScore).toBe(0);
    expect(run.endReason).toBe(null);
    expect(run.obstacles.length).toBe(0);
    expect(run.coinList.length).toBe(0);

    expect(player.y).toBe(GROUND);
    expect(player.vy).toBe(0);
    expect(player.onGround).toBe(true);
  });

  it('重置不覆盖历史最高分', () => {
    const player = createPlayer(tuning, GROUND);
    const run = createRun(tuning);
    run.bestScore = 5000;
    resetRun(run, { tuning, player, groundY: GROUND });
    expect(run.bestScore).toBe(5000);
  });
});
