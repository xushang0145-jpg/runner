/**
 * 单键输入（Constitution II）
 * 唯一输入维度：按下 / 保持 / 松开。不提供方向控制或虚拟按键。
 */

/**
 * @param {import('../platform/adapter.js').PlatformAdapter} adapter
 */
export function createInput(adapter) {
  const raw = { pressed: false, released: false, held: false, x: 0, y: 0 };

  adapter.onTouchStart((point) => {
    // 仅在从「未按下」到「按下」时记一次 pressed
    if (!raw.held) raw.pressed = true;
    raw.held = true;
    // 记录触点供页面按钮命中检测（逻辑坐标换算由渲染层负责）
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
      raw.x = point.x;
      raw.y = point.y;
    }
  });

  adapter.onTouchEnd(() => {
    if (raw.held) raw.released = true;
    raw.held = false;
  });

  adapter.onTouchCancel(() => {
    if (raw.held) raw.released = true;
    raw.held = false;
  });

  return {
    /** 每个固定步长消费一次，消费后清空边沿标记 */
    consume() {
      const tapped = raw.pressed;
      const out = {
        jumpPressed: tapped,
        jumpReleased: raw.released,
        jumpHeld: raw.held,
        tapX: tapped ? raw.x : null,
        tapY: tapped ? raw.y : null,
      };
      raw.pressed = false;
      raw.released = false;
      return out;
    },
    /** 不消费地窥探当前输入（用于页面按钮判定） */
    peek() {
      return {
        jumpPressed: raw.pressed,
        jumpReleased: raw.released,
        jumpHeld: raw.held,
        tapX: raw.pressed ? raw.x : null,
        tapY: raw.pressed ? raw.y : null,
      };
    },
    clear() {
      raw.pressed = false;
      raw.released = false;
    },
  };
}
