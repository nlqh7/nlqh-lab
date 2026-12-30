// Motion Atlas · Flight Path · route
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":2600,"bend":110};

// Quadratic Bezier position and analytic tangent. Illustrative, not location data.
function create({ view, $, on, state, p }) {
  let start = 0;
  const layer = view(
    '<button aria-label="重播航线"><svg viewBox="0 0 400 220" aria-hidden="true"><g class="terrain"></g><path class="base" fill="none" stroke="#91aacc" stroke-width="1.5" stroke-dasharray="4 5"/><path class="arc" fill="none" stroke="#2364f0" stroke-width="2" pathLength="1"/><g class="ends" stroke="white" stroke-width="3" fill="#2565f1"><circle cx="54" cy="152" r="6"/><circle cx="346" cy="78" r="6"/></g><g fill="#263d61" font-family="system-ui" font-size="15" font-weight="600"><text x="37" y="180">HND</text><text x="328" y="55">ZRH</text></g><g class="plane"><path d="M21 0 Q20 -3 15 -3 L4 -3 -7 -20 -11 -20 -6 -3 -15 -2 -19 -8 -21 -8 -19 0 -21 8 -19 8 -15 2 -6 3 -11 20 -7 20 4 3 15 3 Q20 3 21 0" fill="#fdfefe" stroke="#99abca" stroke-width=".7"/><path d="M20 0H-18L-14 2 12 3Z" fill="#d8e3f3"/><path d="M-8 0H-20" stroke="#2364ef" stroke-width="2"/></g></svg></button>',
    `
 section{background:linear-gradient(145deg,#f7faff,#deecff);container-type:size}
 button{width:min(100cqw,181cqh);line-height:0}
 svg{width:100%;overflow:visible}.plane{filter:drop-shadow(1px 5px 4px #2b456968)}`,
  );
  const hill = $('.terrain');
  for (let i = 0; i < 56; i++) {
    const paths = [
      [38, 24],
      [341, 231],
    ].map(([cx, cy], j) => {
      const r = 14 + 2.8 * i;
      let d = '';
      for (let k = 0; k <= 96; k++) {
        const a = (k * Math.PI) / 48,
          rr =
            r *
            (1 +
              0.12 * Math.sin(a * 4 + j + i * 0.022) +
              0.06 * Math.sin(a * 9) +
              0.024 * Math.cos(a * 17));
        d +=
          (k ? 'L' : 'M') +
          (cx + rr * 1.23 * Math.cos(a)).toFixed(1) +
          ' ' +
          (cy + rr * 0.74 * Math.sin(a)).toFixed(1);
      }
      return d + 'Z';
    });
    hill.insertAdjacentHTML(
      'beforeend',
      '<path fill="none" stroke="#afcaeb" stroke-opacity=".54" stroke-width=".6" d="' +
        paths.join('') +
        '"/>',
    );
  }
  function frame() {
    const progress = state.reduce ? 0.62 : Math.min(1, ((state.t - start) * 1000) / p.duration);
    const t = progress * progress * (3 - 2 * progress),
      cy = 115 - p.bend;
    const d = 'M54 152Q200 ' + cy + ' 346 78';
    $('.base').setAttribute('d', d);
    const { x: px, y: py, angle: rotation, path } = traceArc([54, 152], [200, cy], [346, 78], t);
    $('.arc').setAttribute('d', path);
    $('.plane').setAttribute(
      'transform',
      'translate(' + px + ' ' + py + ') rotate(' + rotation + ')',
    );
    return progress < 1;
  }
  function play() {
    start = state.t;
    state.wake();
  }
  on(layer, 'click', play);
  return { frame, update: play };
}

// Quadratic Bezier prefix and tangent angle in degrees, t in [0, 1].
// const {path, x, y, angle} = traceArc([0,80], [50,0], [100,80], 0.5)
function traceArc([ax, ay], [bx, by], [cx, cy], t) {
  const u = 1 - t,
    mx = u * ax + t * bx,
    my = u * ay + t * by;
  const dx = u * bx + t * cx - mx,
    dy = u * by + t * cy - my;
  const x = mx + t * dx,
    y = my + t * dy;
  return {
    x,
    y,
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
    path: ['M', ax, ay, 'Q', mx, my, x, y].join(' '),
  };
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
