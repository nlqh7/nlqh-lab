// Motion Atlas · Pixel Orbit · orbit
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"speed":0.8,"count":14};

function create(api) {
  const { state, p, view, $, on } = api;
  view(
    '<canvas aria-hidden="true"></canvas><nav><button>思考</button><button>检索</button><button>生成</button></nav>',
    'section{background:#101115;color:white}nav{position:absolute;bottom:20%;justify-self:center}nav [aria-pressed=true]{background:white;color:black}',
  );
  const canvas = $('canvas'),
    c = canvas.getContext('2d');
  let mode = 0,
    t = 0;
  const buttons = [...$('nav').children];
  function select(i) {
    mode = i;
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    state.wake();
  }
  buttons.forEach((b, i) => on(b, 'click', () => select(i)));
  function resize() {
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = state.w * scale;
    canvas.height = state.h * scale;
  }
  function frame(dt) {
    t += dt * p.speed;
    drawOrbit(c, t, mode, p.count);
    return true;
  }
  return { resize, frame, start: () => select(0) };
}

// Draw one frame in backing pixels. Supply elapsed seconds, freeze the clock for reduced motion.
// drawOrbit(ctx, seconds)
function drawOrbit(c, t, mode = 0, n = 14) {
  const { width: w, height: h } = c.canvas;
  c.save();
  const r = Math.min(w, h) * 0.21;
  c.clearRect(0, 0, w, h);
  c.fillStyle = '#d0ff5a';
  for (let i = 0; i < n; i++)
    for (let j = 1; j < n / 2; j++) {
      const a = ((i + (j % 2) * 0.5) * Math.PI * 2) / n + t * (mode === 0 ? 0.6 : 1);
      const b = (j * 2 * Math.PI) / n;
      const z = Math.sin(b) * Math.cos(a);
      if (z <= 0) continue;
      const y = Math.cos(b),
        x = Math.sin(b) * Math.sin(a);
      const light =
        mode === 0
          ? 0.76 + 0.24 * Math.sin(a * 2 + t * 2)
          : mode === 1
            ? 0.15 + 0.85 * Math.exp(-8 * (x - Math.sin(t * 2)) ** 2)
            : 0.5 + 0.5 * Math.cos(5 * y - 4 * t);
      const s = (r * 3.4) / n;
      c.globalAlpha = (0.2 + 0.8 * z) * (0.15 + 0.85 * light);
      c.save();
      c.translate(0.5 * w + x * r, 0.35 * h + y * r);
      c.transform(Math.cos(a), 0, -Math.cos(b) * Math.sin(a), Math.sin(b), 0, 0);
      c.fillRect(-s / 2, -s / 2, s, s);
      c.restore();
    }
  c.restore();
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
      /* NLQH Lab */
   section{background-color:#171912;background-image:linear-gradient(#c4ff4910 1px,transparent 1px),linear-gradient(90deg,#c4ff4910 1px,transparent 1px);background-size:22px 22px}
   canvas{filter:drop-shadow(0 0 6px #a8ff4980);transform:translateY(7%)}
   nav{bottom:10%;gap:6px}
   nav button{border-radius:4px;color:#dffaaf;background:#2f381f;font:13px monospace;min-height:35px}
   nav [aria-pressed=true]{background:#cdff58}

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
