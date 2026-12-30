// Motion Atlas · Toolbar Expandable · expand
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":400};

function create({ view, on, $, state, p }) {
  const labels = ['首页', '目录', '收藏', '设置'];
  const paths = [
    'M4 11 12 4l8 7v9H4Z',
    'M4 5h16v14H4z M9 5v14',
    'M5 4h14v17l-7-5-7 5Z',
    'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  ];
  view(
    '<div>' +
      paths
        .map(
          (path, i) =>
            '<button aria-label="' +
            labels[i] +
            '"><svg viewBox="0 0 24 24"><path d="' +
            path +
            '"/></svg><span> ' +
            labels[i] +
            '</span></button>',
        )
        .join('') +
      '</div>',
    'section{background:#f1f1ed}div{display:flex;padding:6px;border-radius:30px;background:white;box-shadow:0 6px 14px -8px #20273338}button{display:flex;height:44px;min-width:44px;padding:0 12px;align-items:center;border-radius:24px;transition:background .2s;color:#4f5855}button[aria-pressed=true]{color:white;background:#1f3831}span{overflow:hidden;white-space:nowrap;font-size:14px}svg{width:20px;stroke:currentColor;stroke-width:1.7;fill:none;stroke-linejoin:round}',
  );
  const items = [...$('div').children];
  items.forEach((b, i) =>
    on(b, 'click', () => expandTool(items, i, state.reduce ? 0 : p.duration)),
  );
  return { start: () => expandTool(items, 0, 0) };
}

// Each button has an icon and a span containing the visible label.
function expandTool(buttons, index, duration = 260) {
  Array.from(buttons).forEach((button, i) => {
    const node = button.querySelector('span');
    const start = node.getBoundingClientRect().width;
    node
      .getAnimations()
      .filter((a) => a.id === 'label')
      .forEach((a) => a.cancel());
    const chosen = i === index;
    button.setAttribute('aria-pressed', chosen);
    node.style.width = chosen ? 'auto' : '0px';
    const end = node.getBoundingClientRect().width;
    if (duration && start !== end && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      node.animate([{ width: start + 'px' }, { width: end + 'px' }], {
        id: 'label',
        duration,
        easing: 'cubic-bezier(.24,.78,.22,1)',
      });
  });
}

// One mount per host. The returned disposer releases events, observers and animation frames.
function mount(host, options = {}, { still = false } = {}) {
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  if (root.childNodes.length)
    throw Error('Use an empty host or destroy the previous effect first.');
  const p = { ...defaults, ...options };
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const on = (el, event, fn) => el.addEventListener(event, fn, { signal: controller.signal });
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const state = { w: 0, h: 0, reduce: still || media.matches, t: 0, paused: false };
  function view(html, css = '') {
    root.innerHTML = `<style>
      :host{display:block;position:relative;overflow:hidden;isolation:isolate}
      *{box-sizing:border-box}
      [hidden]{display:none!important}
      section{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;
        font:500 16px/1.4 system-ui,"Microsoft YaHei",sans-serif; container-type:inline-size;
        user-select:none;-webkit-user-select:none;color:#181821;background:#f0f1f6;color-scheme:light}
      button{font:inherit;cursor:pointer;border:0;background:none;color:inherit;padding:0}
      :focus-visible{outline:3px solid #8274ff;outline-offset:3px}
      nav{display:flex;gap:6px;margin-top:24px}
      nav button{padding:0 15px;min-height:44px;border-radius:24px;font-size:14px;background:#82829722}
      nav [aria-pressed=true]{background:#292835;color:white}
      canvas{position:absolute;inset:0;width:100%;height:100%}
      ${css}
      @media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
    </style><section>${html}</section>`;
    return root.querySelector('section');
  }
  const $ = (selector) => root.querySelector(selector);
  const effect = create({ p, state, on, clamp, view, $ }) ?? {};
  let raf = 0,
    last = 0,
    visible = true,
    dead = false;
  function draw(now) {
    raf = 0;
    if (dead || !visible || document.hidden || state.paused) {
      last = 0;
      return;
    }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!state.reduce) state.t += dt;
    const again = effect.frame?.(dt);
    if (again && !state.reduce) wake();
    else last = 0;
  }
  function wake() {
    if (!raf && !dead) raf = requestAnimationFrame(draw);
  }
  function size() {
    state.w = host.clientWidth;
    state.h = host.clientHeight;
    if (!state.paused) {
      effect.resize?.();
      wake();
    }
  }
  function sync() {
    state.reduce = still || media.matches;
    for (const a of root.querySelectorAll('*'))
      for (const anim of a.getAnimations()) {
        if (state.reduce) {
          if (Number.isFinite(anim.effect?.getComputedTiming().endTime)) anim.finish();
          else anim.cancel();
        } else if (state.paused || !visible || document.hidden) anim.pause();
        else if (anim.playState === 'paused') anim.play();
      }
    last = 0;
    effect.sync?.();
    wake();
  }
  state.wake = wake;
  const ro = new ResizeObserver(size);
  const io = new IntersectionObserver(([item]) => {
    visible = item.isIntersecting;
    sync();
  });
  ro.observe(host);
  io.observe(host);
  on(media, 'change', sync);
  on(document, 'visibilitychange', sync);
  size();
  effect.start?.();
  wake();
  return {
    update(values) {
      Object.assign(p, values);
      effect.update?.();
      wake();
    },
    pause(value = true) {
      if (state.paused === value) return;
      state.paused = value;
      if (!value) size();
      sync();
    },
    destroy() {
      if (dead) return;
      dead = true;
      effect.destroy?.();
      controller.abort();
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      root.replaceChildren();
    },
  };
}

export {mount, defaults};
