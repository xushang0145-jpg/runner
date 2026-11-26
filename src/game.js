import { tuning as defaultTuning, createTuning } from './config/tuning.js';
import { TTAdapter } from './platform/tt-adapter.js';
import { WebStub } from './platform/web-stub.js';
import { Renderer, LOGICAL_W, LOGICAL_H } from './render/renderer.js';
import { GameLoop } from './core/loop.js';
import { GameMode, GameStateMachine } from './core/state.js';
import { createInput } from './core/input.js';
import { createProbe } from './core/probe.js';
import { createRun, resetRun, compactInPlace } from './core/run.js';
import { updatePhysics } from './systems/physics.js';
import { createPlayer, PlayerState } from './entities/player.js';
import { createObstacle, updateObstacle } from './entities/obstacle.js';
import {
  checkObstacleWithBox,
  coinTouches,
  playerBoxInto,
} from './systems/collision.js';
import { createSpawner } from './systems/spawner.js';
import { calculateScore, readBestScore, saveBestScore } from './systems/score.js';
import { drawHud, drawPauseButton, getPauseButton } from './render/hud.js';
import {
  drawSplash,
  drawTutorial,
  drawPause,
  drawGameOver,
  getLayout,
  hitTest,
} from './render/screens.js';
import { createAudioManager } from './audio/audio-manager.js';
import { createParticlePool } from './entities/particle.js';

/* global __DEV__ */
const DEV = typeof __DEV__ !== 'undefined' ? __DEV__ : true;

const GROUND_Y = 1000;
const FALL_LIMIT = LOGICAL_H + 240;
const TUTORIAL_TIME = 3;
const END_LOCK = 0.35;

// 开发版取证场景：?showcase=fireball,turtle，仅用于截图查看障碍实际绘制，不进入正式包
const SHOWCASE =
  DEV && typeof location !== 'undefined'
    ? (new URLSearchParams(location.search).get('showcase') || '')
        .split(',')
        .filter((t) => ['wall', 'gap', 'fireball', 'turtle'].includes(t))
    : [];

let tuning = defaultTuning;

function createAdapter() {
  if (typeof globalThis.tt !== 'undefined') return new TTAdapter();
  return new WebStub();
}

function boot() {
  const adapter = createAdapter();
  const systemInfo = adapter.getSystemInfo();
  const canvas = adapter.createCanvas();
  const renderer = new Renderer(canvas, systemInfo);
  const input = createInput(adapter);
  const spawner = createSpawner({ tuning, groundY: GROUND_Y });

  const player = createPlayer(tuning, GROUND_Y);
  const run = createRun(tuning);
  run.bestScore = readBestScore(adapter);

  let seenTutorial = adapter.getStorage('seen_tutorial') === '1';
  const audio = createAudioManager(adapter, {
    muted: adapter.getStorage('mute') === '1',
  });

  const machine = new GameStateMachine(GameMode.SPLASH).defineDefault();
  const particles = createParticlePool(96);
  const pbox = { x: 0, y: 0, w: 0, h: 0 };
  let tutorialTimer = 0;
  let endLock = 0;

  /** 新一局：清空上一局所有状态并生成初始场景（T051） */
  function startRun() {
    resetRun(run, { tuning, player, groundY: GROUND_Y });
    spawner.reset(900);
    const first = spawner.fill(0);
    if (first.obstacles.length) run.obstacles.push(...first.obstacles);
    if (first.coins.length) run.coinList.push(...first.coins);
    // 取证场景：固定摆出指定障碍，世界不推进，便于稳定截图
    for (let i = 0; i < SHOWCASE.length; i += 1) {
      run.obstacles.push(
        createObstacle(SHOWCASE[i], run.worldX + 470 + i * 150, { groundY: GROUND_Y }),
      );
    }
    endLock = 0;
    particles.clear();
    input.clear();
    audio.startMusic();
  }

  function fail(reason) {
    if (machine.state !== GameMode.PLAYING) return;
    run.endReason = reason;
    run.newRecord = run.score > run.bestScore;
    if (run.newRecord) {
      run.bestScore = saveBestScore(adapter, run.score);
    }
    player.state = PlayerState.HURT;
    audio.stopMusic();
    audio.play('fail');
    adapter.vibrateShort();
    endLock = END_LOCK;
    machine.dispatch('die');
  }

  function finishTutorial(skipped) {
    if (!seenTutorial) {
      seenTutorial = true;
      adapter.setStorage('seen_tutorial', '1');
    }
    machine.dispatch(skipped ? 'skipTutorial' : 'tutorialEnd');
    startRun();
  }

  function handleSplash(tap) {
    if (!tap) return;
    const action = hitTest(getLayout().splash, tap.x, tap.y);
    if (action === 'toggleMute') {
      audio.toggle();
      return;
    }
    if (action !== 'start') return;

    if (seenTutorial) {
      machine.dispatch('start', { seenTutorial: true });
      startRun();
    } else {
      machine.dispatch('start', { seenTutorial: false });
      tutorialTimer = TUTORIAL_TIME;
    }
  }

  function handlePaused(tap) {
    if (!tap) return;
    if (hitTest(getLayout().pause, tap.x, tap.y) === 'resume') {
      machine.dispatch('resume');
      input.clear();
      audio.startMusic();
    }
  }

  function handleGameOver(dt, tap) {
    particles.update(dt);
    if (endLock > 0) {
      endLock -= dt;
      return;
    }
    if (!tap) return;

    const action = hitTest(getLayout().gameover, tap.x, tap.y);
    if (action === 'restart') {
      machine.dispatch('restart');
      startRun();
    } else if (action === 'share') {
      adapter.shareAppMessage({
        title: `我在《跳跳大冒险》跑了 ${run.score} 分，来挑战我！`,
        query: `score=${run.score}`,
      });
    } else if (action === 'home') {
      machine.dispatch('home');
      audio.stopMusic();
      particles.clear();
    }
  }

  /** 玩家脚下是否有地面；位于沟壑上方时返回 null */
  function groundYAt(worldPx) {
    for (let i = 0; i < run.obstacles.length; i += 1) {
      const o = run.obstacles[i];
      if (o.type === 'gap' && !o.dead && worldPx > o.x && worldPx < o.x + o.w) return null;
    }
    return GROUND_Y;
  }

  function updatePlaying(dt, frame, tap) {
    frame.dt = dt;

    // 暂停按键优先于跳跃输入，命中后本帧不再推进
    if (tap) {
      const b = getPauseButton(renderer);
      if (tap.x >= b.x && tap.x <= b.x + b.w && tap.y >= b.y && tap.y <= b.y + b.h) {
        machine.dispatch('pause');
        audio.stopMusic();
        input.clear();
        return;
      }
    }

    if (SHOWCASE.length) {
      for (let i = 0; i < run.obstacles.length; i += 1) updateObstacle(run.obstacles[i], dt);
      particles.update(dt);
      return;
    }

    // 世界推进与跑速提升（FR-002）
    run.worldX += run.speed * dt;
    const ramp = Math.min(1, run.worldX / tuning.runSpeedRampDistance);
    run.speed = tuning.runSpeedStart + (tuning.runSpeedMax - tuning.runSpeedStart) * ramp;

    // 生成与回收
    const spawned = spawner.fill(run.worldX);
    if (spawned.obstacles.length) run.obstacles.push(...spawned.obstacles);
    if (spawned.coins.length) run.coinList.push(...spawned.coins);

    // 移动障碍只在屏幕附近更新，避免跨图案漂移造成不可解组合
    for (let i = 0; i < run.obstacles.length; i += 1) {
      const o = run.obstacles[i];
      const sx = o.x - run.worldX;
      if (sx > -200 && sx < LOGICAL_W + 200) updateObstacle(o, dt);
    }
    compactInPlace(run.obstacles, (o) => o.x - run.worldX + o.w > -240);
    compactInPlace(run.coinList, (c) => c.x - run.worldX > -120 && !c.taken);

    // 物理：地面高度受沟壑影响
    const ground = groundYAt(run.worldX + player.x);
    const next = updatePhysics(
      {
        y: player.y,
        vy: player.vy,
        onGround: player.onGround,
        coyoteTimer: player.coyoteTimer,
        jumpBufferTimer: player.jumpBufferTimer,
      },
      frame,
      tuning,
      ground,
    );
    player.y = next.y;
    player.vy = next.vy;
    player.onGround = next.onGround;
    player.coyoteTimer = next.coyoteTimer;
    player.jumpBufferTimer = next.jumpBufferTimer;

    if (next.jumped) {
      player.state = PlayerState.JUMP;
      audio.play('jump');
      adapter.vibrateShort();
      spawnDust(player.x + player.width / 2, player.y, 5);
    } else if (next.landed) {
      player.state = PlayerState.RUN;
      audio.play('land');
      adapter.vibrateShort();
      spawnDust(player.x + player.width / 2, player.y, 6);
    } else if (!player.onGround) {
      player.state = player.vy < 0 ? PlayerState.JUMP : PlayerState.FALL;
    } else {
      player.state = PlayerState.RUN;
    }

    // 碰撞：障碍统一换算到屏幕坐标判定（无临时对象分配）
    playerBoxInto(pbox, player, tuning);
    let death = false;
    let deathReason = 'collision';
    for (let i = 0; i < run.obstacles.length; i += 1) {
      const o = run.obstacles[i];
      const result = checkObstacleWithBox(pbox, player.vy, o, run.worldX);
      if (result === 'death') {
        death = true;
        break;
      }
      if (result === 'stomp') {
        o.dead = true;
        run.stomps += 1;
        player.vy = -420; // 踩杀小反弹
        player.onGround = false;
        player.state = PlayerState.JUMP;
        audio.play('stomp');
        adapter.vibrateShort();
        spawnDust(o.x - run.worldX + o.w / 2, o.y + o.h / 2, 8, '123,216,143');
      }
    }

    // 金币收集
    for (let i = 0; i < run.coinList.length; i += 1) {
      const c = run.coinList[i];
      if (coinTouches(pbox, c, run.worldX)) {
        c.taken = true;
        run.coins += 1;
        audio.play('coin');
        spawnDust(c.x - run.worldX + 14, c.y + 14, 4, '255,201,64');
      }
    }

    // 坠落沟壑
    if (player.y > FALL_LIMIT) {
      death = true;
      deathReason = 'fall';
    }

    // 计分（US3）
    const score = calculateScore(
      { distance: run.worldX, coins: run.coins, stomps: run.stomps },
      tuning,
    );
    run.distanceScore = score.distanceScore;
    run.coinScore = score.coinScore;
    run.stompScore = score.stompScore;
    run.score = score.total;

    particles.update(dt);

    if (death) fail(deathReason);
  }

  function update(dt) {
    const frame = input.consume();
    const tap =
      frame.jumpPressed && frame.tapX !== null
        ? renderer.toLogical(frame.tapX, frame.tapY)
        : null;

    switch (machine.state) {
      case GameMode.SPLASH:
        handleSplash(tap);
        return;
      case GameMode.TUTORIAL:
        tutorialTimer -= dt;
        particles.update(dt);
        if (tap || tutorialTimer <= 0) finishTutorial(Boolean(tap));
        return;
      case GameMode.PAUSED:
        handlePaused(tap);
        return;
      case GameMode.GAMEOVER:
        handleGameOver(dt, tap);
        return;
      default:
        updatePlaying(dt, frame, tap);
    }
  }

  function spawnDust(x, y, count, rgb = '255,244,220') {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * (i + 0.5)) / count;
      const speed = 80 + (i % 3) * 40;
      particles.spawn(x, y, {
        vx: Math.cos(angle) * speed - 40,
        vy: -Math.sin(angle) * speed,
        life: 0.28 + (i % 3) * 0.08,
        size: 4 + (i % 2) * 3,
        rgb,
      });
    }
  }

  function drawGround(x0, x1) {
    const w = x1 - x0;
    if (w <= 0) return;
    renderer.rect(x0, GROUND_Y, w, LOGICAL_H - GROUND_Y, '#C86B2E');
    renderer.rect(x0, GROUND_Y, w, 10, '#52A447');
    const off = run.worldX % 48;
    for (let x = x0 - off; x < x1; x += 48) {
      const cx = Math.max(x, x0);
      if (cx >= x1) break;
      renderer.rect(cx, GROUND_Y + 14, 3, LOGICAL_H - GROUND_Y - 14, 'rgba(120,58,20,.5)');
    }
  }

  function drawWorld() {
    renderer.begin('#5C94FC');

    // 地面：按沟壑切段绘制（生成顺序即 x 递增，无需排序）
    let cursorX = 0;
    for (let i = 0; i < run.obstacles.length; i += 1) {
      const o = run.obstacles[i];
      if (o.type !== 'gap') continue;
      const gx = o.x - run.worldX;
      if (gx > cursorX) drawGround(cursorX, Math.min(gx, LOGICAL_W));
      renderer.rect(Math.max(gx, 0), GROUND_Y, Math.min(o.w, LOGICAL_W), 24, '#4A2A14');
      cursorX = Math.max(cursorX, gx + o.w);
    }
    if (cursorX < LOGICAL_W) drawGround(cursorX, LOGICAL_W);

    // 障碍
    for (let i = 0; i < run.obstacles.length; i += 1) {
      const o = run.obstacles[i];
      const x = o.x - run.worldX;
      if (x + o.w < -40 || x > LOGICAL_W + 40) continue;
      if (o.type === 'wall') {
        renderer.rect(x, o.y, o.w, o.h, '#8A5A3C');
        renderer.rect(x, o.y, o.w, 6, '#A9744F');
      } else if (o.type === 'fireball') {
        const bob = Math.sin(o.phase) * 4;
        renderer.circle(x + o.w / 2, o.y + o.h / 2 + bob, o.w / 2, '#FF7A2F');
        renderer.circle(x + o.w / 2 - 8, o.y + o.h / 2 + bob - 8, 7, '#FFD25A');
      } else if (o.type === 'turtle') {
        if (o.dead) continue;
        renderer.rect(x, o.y + 8, o.w, o.h - 8, '#2E9E5B');
        renderer.rect(x + 6, o.y + 14, o.w - 12, o.h - 20, '#7BD88F');
        renderer.rect(x + o.w - 14, o.y, 18, 16, '#2E9E5B');
      }
    }

    // 金币
    for (let i = 0; i < run.coinList.length; i += 1) {
      const c = run.coinList[i];
      if (c.taken) continue;
      const x = c.x - run.worldX;
      if (x < -40 || x > LOGICAL_W + 40) continue;
      renderer.circle(x + 14, c.y + 14, 12, '#FFC940');
      renderer.circle(x + 14, c.y + 14, 6, '#FFF0A8');
    }

    particles.render(renderer);
    drawPlayer(renderer, player);
  }

  function render() {
    switch (machine.state) {
      case GameMode.SPLASH:
        renderer.begin('#241A2E');
        drawSplash(renderer, { bestScore: run.bestScore, muted: audio.muted });
        break;
      case GameMode.TUTORIAL:
        drawWorld();
        drawTutorial(renderer, { remaining: Math.max(0, tutorialTimer), total: TUTORIAL_TIME });
        break;
      case GameMode.PAUSED:
        drawWorld();
        drawHud(renderer, run);
        drawPause(renderer);
        break;
      case GameMode.GAMEOVER:
        drawWorld();
        drawGameOver(renderer, {
          score: run.score,
          coins: run.coins,
          stomps: run.stomps,
          bestScore: run.bestScore,
          endReason: run.endReason,
          newRecord: run.newRecord,
        });
        break;
      default:
        drawWorld();
        drawHud(renderer, run);
        drawPauseButton(renderer);
    }

    if (DEV) {
      renderer.text(
        `vy ${Math.round(player.vy)}  ground ${player.onGround ? 1 : 0}  x ${Math.round(run.worldX)}  ${machine.state}`,
        24,
        LOGICAL_H - 24,
        { size: 22, color: '#1B1033', weight: 'normal' },
      );
    }
    renderer.end();
  }

  const loop = new GameLoop({ update, render });

  // 前后台：切后台自动暂停，返回后停留暂停态（FR-028）
  adapter.onHide(() => {
    audio.onHide();
    if (machine.state === GameMode.PLAYING) machine.dispatch('hide');
  });
  adapter.onShow(() => {
    audio.onShow();
  });
  adapter.onResize(() => renderer.applySystemInfo(adapter.getSystemInfo()));

  loop.start();

  const getProbe = createProbe(() => ({
    score: run.score,
    onGround: player.onGround,
    vy: player.vy,
    fps: loop.fps,
    mode: machine.state,
    worldX: run.worldX,
    speed: run.speed,
    coins: run.coins,
    stomps: run.stomps,
    bestScore: run.bestScore,
  }));

  if (DEV) {
    globalThis.__GAME_PROBE__ = getProbe;
    globalThis.__TUNING_APPLY__ = (overrides) => {
      tuning = createTuning({ ...overrides });
      return {
        maxJumpHeight: tuning.maxJumpHeight,
        airTime: tuning.airTime,
        maxJumpDistance: tuning.maxJumpDistance,
      };
    };
    console.log('[mario-runner] v0.0.1 已启动，探针：window.__GAME_PROBE__()');

    if (typeof document !== 'undefined') {
      import('./dev/tuning-panel.js')
        .then((m) =>
          m.mountTuningPanel({
            tuning,
            onChange: (overrides) => globalThis.__TUNING_APPLY__(overrides),
          }),
        )
        .catch(() => {});
    }
  }
}

function drawPlayer(r, p) {
  const x = p.x;
  const feet = p.y;
  const top = feet - p.height;
  r.rect(x + 12, top, 40, 16, '#FFC940');
  r.rect(x + 16, top + 18, 32, 26, '#FFC79E');
  r.rect(x + 38, top + 26, 8, 8, '#241A2E');
  r.rect(x + 14, top + 44, 38, 26, '#2BB3A3');
  if (p.onGround) {
    r.rect(x + 14, top + 70, 15, 22, '#3B6FD4');
    r.rect(x + 37, top + 70, 15, 22, '#3B6FD4');
  } else {
    r.rect(x + 10, top + 66, 18, 16, '#3B6FD4');
    r.rect(x + 38, top + 62, 18, 16, '#3B6FD4');
  }
}

boot();
