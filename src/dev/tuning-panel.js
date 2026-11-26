/**
 * 开发版调参面板（T059）
 * 仅在浏览器调试环境加载，不进入抖音主包。
 * 目标：手感是调出来的——实时改值、立即生效，无需重新打包。
 */

const FIELDS = [
  { key: 'jumpVelocity', label: '跳跃初速', min: 600, max: 1300, step: 10, unit: 'px/s' },
  { key: 'jumpCutVelocity', label: '截断速度', min: 200, max: 700, step: 10, unit: 'px/s' },
  { key: 'gravityUp', label: '上升重力', min: 1600, max: 3600, step: 50, unit: '' },
  { key: 'gravityDown', label: '下落重力', min: 1600, max: 4000, step: 50, unit: '' },
  { key: 'runSpeedStart', label: '初速', min: 200, max: 500, step: 10, unit: 'px/s' },
  { key: 'runSpeedMax', label: '封顶速度', min: 400, max: 900, step: 10, unit: 'px/s' },
  { key: 'coyoteTime', label: '土狼时间', min: 0, max: 0.2, step: 0.01, unit: 's' },
  { key: 'jumpBufferTime', label: '跳跃缓冲', min: 0, max: 0.25, step: 0.01, unit: 's' },
];

const COLLAPSED_KEY = 'tuning_panel_collapsed';

/**
 * @param {{ tuning: any, onChange: (overrides: Record<string, number>) => void }} opts
 */
export function mountTuningPanel({ tuning, onChange }) {
  const overrides = {};

  const box = document.createElement('div');
  box.style.cssText = [
    'position:fixed',
    'right:12px',
    'top:12px',
    'width:236px',
    'padding:10px 12px',
    'background:rgba(29,20,48,.94)',
    'border:1px solid #3A2A57',
    'border-radius:8px',
    'color:#FFF4DC',
    'font:11px/1.5 ui-monospace,Menlo,monospace',
    'z-index:9999',
    'user-select:none',
  ].join(';');

  const header = document.createElement('button');
  header.type = 'button';
  header.style.cssText = [
    'display:flex',
    'align-items:center',
    'justify-content:space-between',
    'width:100%',
    'padding:0 0 8px',
    'margin:0',
    'background:none',
    'border:none',
    'color:#FFC940',
    'font:inherit',
    'font-weight:700',
    'letter-spacing:1px',
    'cursor:pointer',
    'text-align:left',
  ].join(';');

  const headerText = document.createElement('span');
  headerText.textContent = '调参面板（仅开发版）';
  const indicator = document.createElement('span');
  indicator.textContent = '▾';
  header.append(headerText, indicator);
  box.appendChild(header);

  const body = document.createElement('div');
  box.appendChild(body);

  for (const f of FIELDS) {
    const row = document.createElement('label');
    row.style.cssText = 'display:block;margin-bottom:6px';

    const head = document.createElement('span');
    head.style.cssText = 'display:flex;justify-content:space-between;color:#C9B8E8';
    const name = document.createElement('span');
    name.textContent = f.label;
    const val = document.createElement('b');
    val.textContent = String(tuning[f.key]);
    head.append(name, val);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(f.min);
    input.max = String(f.max);
    input.step = String(f.step);
    input.value = String(tuning[f.key]);
    input.style.cssText = 'width:100%;margin:2px 0 0';

    input.addEventListener('input', () => {
      const v = Number(input.value);
      overrides[f.key] = v;
      val.textContent = String(v);
      onChange({ ...overrides });
    });

    row.append(head, input);
    body.appendChild(row);
  }

  const reset = document.createElement('button');
  reset.textContent = '恢复默认';
  reset.style.cssText =
    'width:100%;margin-top:4px;padding:6px;background:#2A1E44;color:#FFF4DC;border:1px solid #453364;border-radius:4px;font:inherit;cursor:pointer';
  reset.addEventListener('click', () => {
    for (const k of Object.keys(overrides)) delete overrides[k];
    const inputs = box.querySelectorAll('input[type=range]');
    inputs.forEach((el, i) => {
      el.value = String(tuning[FIELDS[i].key]);
      el.previousSibling.lastChild.textContent = el.value;
    });
    onChange({});
  });
  body.appendChild(reset);

  // 收起 / 展开：点击标题切换，状态记在本地，刷新后保持
  let collapsed = false;
  try {
    collapsed = localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch (err) {
    collapsed = false;
  }

  function applyCollapsed() {
    body.style.display = collapsed ? 'none' : 'block';
    indicator.textContent = collapsed ? '▸' : '▾';
    header.style.paddingBottom = collapsed ? '0' : '8px';
    box.style.width = collapsed ? '200px' : '236px';
    header.setAttribute('aria-expanded', String(!collapsed));
    header.title = collapsed ? '展开调参面板' : '收起调参面板';
  }

  header.addEventListener('click', () => {
    collapsed = !collapsed;
    try {
      localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0');
    } catch (err) {
      // 存储不可用时仅本次生效，不影响调参
    }
    applyCollapsed();
  });

  applyCollapsed();
  document.body.appendChild(box);
}
