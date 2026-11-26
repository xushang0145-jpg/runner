/**
 * 粒子对象池（Data Model §9，T058）
 *
 * 固定容量环形复用，不在每帧分配新对象。
 */

export function createParticlePool(capacity = 96) {
  const items = new Array(capacity);
  for (let i = 0; i < capacity; i += 1) {
    items[i] = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 6,
      rgb: '255,255,255',
    };
  }
  let cursor = 0;

  return {
    /**
     * @param {number} x
     * @param {number} y
     * @param {{ vx?:number, vy?:number, life?:number, size?:number, rgb?:string }} [opts]
     */
    spawn(x, y, { vx = 0, vy = 0, life = 0.4, size = 6, rgb = '255,255,255' } = {}) {
      const p = items[cursor];
      cursor = (cursor + 1) % capacity;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.life = life;
      p.maxLife = life;
      p.size = size;
      p.rgb = rgb;
      return p;
    },

    update(dt) {
      for (let i = 0; i < capacity; i += 1) {
        const p = items[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.vy += 900 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },

    /**
     * @param {import('../render/renderer.js').Renderer} r
     */
    render(r) {
      for (let i = 0; i < capacity; i += 1) {
        const p = items[i];
        if (!p.active) continue;
        const alpha = Math.max(0, p.life / p.maxLife);
        r.rect(p.x, p.y, p.size, p.size, `rgba(${p.rgb},${alpha.toFixed(2)})`);
      }
    },

    clear() {
      for (let i = 0; i < capacity; i += 1) items[i].active = false;
    },

    get activeCount() {
      let n = 0;
      for (let i = 0; i < capacity; i += 1) if (items[i].active) n += 1;
      return n;
    },
  };
}
