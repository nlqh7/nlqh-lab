// Motion Atlas · Cursor · pointer
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {};

function create({ view, on, $, state }) {
  view(
    '<button aria-label="切换画作"><span>' +
      landscape(2) +
      '</span><i aria-hidden="true">→</i></button>',
    'section{container-type:size;background:#f8f6f1}button{position:relative;width:min(85cqw,125cqh,640px);aspect-ratio:5/3}svg{display:block;width:100%}i{display:grid;place-items:center;position:absolute;top:50%;left:85%;transform:translate(-50%,-50%);background:white;color:#161616;width:44px;height:44px;border-radius:50%;pointer-events:none;font:24px Arial}',
  );
  const b = $('button'),
    badge = $('i');
  let index = 2,
    dir = 1;
  function move(e) {
    const { x, y, direction } = pointerBadge(b.getBoundingClientRect(), e);
    dir = direction;
    badge.textContent = dir === 1 ? '→' : '←';
    badge.style.left = state.reduce ? (dir === 1 ? '85%' : '15%') : x + 'px';
    badge.style.top = state.reduce ? '50%' : y + 'px';
  }
  on(b, 'pointermove', move);
  on(b, 'pointerdown', move);
  on(b, 'pointerleave', () => {
    dir = 1;
    badge.style.left = '85%';
    badge.style.top = '50%';
    badge.textContent = '→';
  });
  on(b, 'click', (e) => {
    index = (index + (e.detail ? dir : 1) + 3) % 3;
    $('span').innerHTML = landscape(index);
  });
}

// Pass the stationary container DOMRect and a PointerEvent. The follower ignores pointer events.
function pointerBadge(rect, event, inset = 24) {
  const x = event.clientX - rect.left,
    y = event.clientY - rect.top;
  const limit = (v, max) => (max < 2 * inset ? max / 2 : Math.min(max - inset, Math.max(inset, v)));
  return {
    x: limit(x, rect.width),
    y: limit(y, rect.height),
    direction: x < rect.width / 2 ? -1 : 1,
  };
}

// Procedural seascape. Each palette has an identical horizon for comparisons.
function landscape(i) {
  const [sky, base, far, near, sun] = [
    ['#829caa', '#eee2c9', '#537477', '#1c4041', '#f85a2a'],
    ['#172646', '#eb997d', '#535270', '#172238', '#fcde9d'],
    ['#d99a69', '#ffecc0', '#bc6a47', '#603832', '#fff6d5'],
  ][i];
  const id = 'dusk' + i;
  let seed = 781;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ridges = Array.from({ length: 4 }, (_, k) => {
    let path = 'M0 238',
      drift = 0;
    for (let x = 0; x <= 600; x += 2) {
      drift = 0.8 * drift + (noise() - 0.5) * 7;
      const y =
        118 +
        36 * k +
        30 * Math.sin(0.008 * x + k * 0.65) +
        18 * Math.sin(0.02 * x - 2 * k) +
        9 * Math.sin(0.045 * x + k) +
        drift;
      path += 'L' + x + ' ' + Math.min(239, Math.round(y));
    }
    return (
      '<path d="' +
      path +
      'V240H0Z" fill="' +
      (k === 3 ? near : far) +
      '" opacity="' +
      (0.3 + 0.22 * k) +
      '"/>'
    );
  }).join('');
  let strokes = '';
  for (let j = 0; j < 260; j++) {
    const x = Math.round(noise() * 600),
      y = Math.round(noise() * 120);
    strokes +=
      '<path d="M' +
      x +
      ' ' +
      (240 + y) +
      'h' +
      Math.round(noise() * 26) +
      '" stroke="' +
      (Math.abs(x - 207) < 36 ? sun : base) +
      '" opacity=".36"/>';
  }
  return (
    '<svg viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="' +
    id +
    '" x2="0" y2="1"><stop stop-color="' +
    sky +
    '"/><stop offset="1" stop-color="' +
    base +
    '"/></linearGradient></defs><path fill="url(#' +
    id +
    ')" d="M0 0H600V240H0z"/><circle cx="206" cy="103" r="56" fill="' +
    sun +
    '"/>' +
    ridges +
    '<path fill="' +
    far +
    '" d="M0 240h600v120H0z"/>' +
    strokes +
    '<path fill="#ffffee" d="M315 210v67h-26zM319 232v45h17z"/><path fill="' +
    near +
    '" d="M283 280h57l-8 7h-40z"/></svg>'
  );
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
