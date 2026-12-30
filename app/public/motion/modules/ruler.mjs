// Motion Atlas · Snap Ruler · ruler
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"interval":10,"band":18};

// Schmitt trigger: the direction reverses only after crossing an extra band.
function create({ view, $, on, p }) {
  view(
    '<output></output><div><span></span><input aria-label="刻度" type="range" min="0" max="100" step="0.1" value="50"></div>',
    `
 section{background:linear-gradient(180deg,#fafcff,#e5f0ff);color:#203352;gap:18px}
 output{font:400 clamp(40px,13cqw,90px)/1 system-ui;letter-spacing:-.08em;font-variant-numeric:tabular-nums}
 div{position:relative;width:min(72cqw,480px);height:52px;background:repeating-linear-gradient(90deg,#8fa5c7 0 1px,transparent 1px 2%) 0 center/100% 12px no-repeat,repeating-linear-gradient(90deg,#758baa 0 1px,transparent 1px 10%) 0 center/100% 26px no-repeat;border-right:1px solid transparent}
 span{position:absolute;top:4px;height:44px;width:4px;background:#246eff;border-radius:6px;transform:translateX(-50%);box-shadow:0 0 0 3px #e5f0ff;transition:left .15s ease-out}
 input{appearance:none;opacity:0;position:absolute;inset:0;margin:0;width:100%;height:100%;cursor:ew-resize}
 input::-webkit-slider-thumb{appearance:none;width:1px;height:44px}div:focus-within{outline:2px solid #4479c5;outline-offset:4px}`,
  );
  const input = $('input');
  let target = 50;
  function update() {
    const raw = input.valueAsNumber;
    target = snapValue(target, raw, p.interval, p.band / 100);
    $('span').style.left = target + '%';
    $('output').textContent = String(target);
    input.setAttribute('aria-valuetext', String(target));
  }
  on(input, 'input', update);
  on(input, 'keydown', (e) => {
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    input.value = target + dir * p.interval;
    update();
  });
  return {
    start: update,
    update: () => {
      target = Math.round(input.valueAsNumber / p.interval) * p.interval;
      update();
    },
  };
}

// band is the extra fraction of a step needed to switch detents.
// value = snapValue(value, pointerX, 10, 0.18, 0, 100)
function snapValue(previous, raw, step = 10, band = 0.18, min = 0, max = 100) {
  if (step <= 0 || max < min) throw RangeError('Invalid scale');
  if (raw <= min || raw >= max) return raw <= min ? min : max;
  const nearest = min + Math.round((raw - min) / step) * step;
  return Math.abs(previous - raw) < step * (0.5 + band)
    ? previous
    : Math.max(min, Math.min(max, nearest));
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
