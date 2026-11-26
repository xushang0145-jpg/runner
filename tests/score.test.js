import { describe, it, expect } from 'vitest';
import { tuning } from '../src/config/tuning.js';
import { calculateScore, readBestScore, saveBestScore } from '../src/systems/score.js';

function memoryAdapter() {
  const store = new Map();
  return {
    store,
    getStorage(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setStorage(key, value) {
      store.set(key, String(value));
    },
  };
}

describe('US3 计分规则', () => {
  it('距离分按每 10 设计像素 1 分计算', () => {
    expect(calculateScore({ distance: 1234, coins: 0, stomps: 0 }, tuning).distanceScore).toBe(123);
    expect(calculateScore({ distance: 9, coins: 0, stomps: 0 }, tuning).distanceScore).toBe(0);
    expect(calculateScore({ distance: 10, coins: 0, stomps: 0 }, tuning).distanceScore).toBe(1);
  });

  it('金币每个 10 分、踩杀每次 50 分', () => {
    const r = calculateScore({ distance: 500, coins: 3, stomps: 2 }, tuning);
    expect(r.coinScore).toBe(30);
    expect(r.stompScore).toBe(100);
  });

  it('距离分 + 金币分 + 踩杀分等于总分', () => {
    const r = calculateScore({ distance: 7777, coins: 6, stomps: 4 }, tuning);
    expect(r.total).toBe(r.distanceScore + r.coinScore + r.stompScore);
    expect(r.total).toBe(777 + 60 + 200);
  });

  it('空记录返回 0', () => {
    expect(calculateScore({}, tuning).total).toBe(0);
  });
});

describe('US3 最高分持久化', () => {
  it('写入后读回一致', () => {
    const adapter = memoryAdapter();
    saveBestScore(adapter, 321);
    expect(adapter.store.get('best_score')).toBe('321');
    expect(readBestScore(adapter)).toBe(321);
  });

  it('读取异常时按 0 处理且不抛错', () => {
    const broken = {
      getStorage() {
        throw new Error('storage unavailable');
      },
    };
    expect(() => readBestScore(broken)).not.toThrow();
    expect(readBestScore(broken)).toBe(0);
  });

  it('存储内容损坏时按 0 处理', () => {
    const adapter = memoryAdapter();
    adapter.store.set('best_score', 'not-a-number');
    expect(readBestScore(adapter)).toBe(0);
  });

  it('写入异常不抛错，也不影响游戏', () => {
    const broken = {
      setStorage() {
        throw new Error('quota exceeded');
      },
    };
    expect(() => saveBestScore(broken, 888)).not.toThrow();
  });
});
