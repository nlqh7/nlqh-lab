// Motion Atlas · Infinite Slider · marquee
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"speed":48};

function create({ view, p, state, $, on }) {
  const words = ['Aperture', 'Folio', 'Strata', 'Forma', 'Intervals'];
  const group = '<span>' + words.map((w) => '<b>' + w + '</b>').join('') + '</span>';
  const layer = view(
    '<div role="img" aria-label="' +
      words.join(', ') +
      '">' +
      group +
      group.replace('<span>', '<span aria-hidden="true">') +
      '</div>',
    'section{background:#f8f8f6}div{display:flex;overflow:hidden;width:100cqw;mask-image:linear-gradient(to right,transparent,#000 13% 87%,transparent)}span{display:flex;flex-shrink:0;align-items:center;justify-content:space-around;min-width:100%;gap:clamp(40px,6cqw,84px);padding-right:clamp(40px,6cqw,84px);color:#20211f;font-size:clamp(32px,5.2cqw,68px)}b{letter-spacing:-.065em}b:nth-child(2){font:italic 1.25em Georgia;letter-spacing:-.07em}b:nth-child(3){font:600 .84em Arial;letter-spacing:-.05em;text-transform:uppercase}b:nth-child(4){font:1.08em Georgia;letter-spacing:-.08em}b:last-child{font-weight:300}@media(prefers-reduced-motion:reduce){div{overflow-x:auto;mask:none}span+span{display:none}}',
  );
  const strip = $('div'),
    groups = [...strip.children];
  let offset = 0,
    width = 1,
    over = false;
  on(layer, 'pointerenter', () => (over = true));
  on(layer, 'pointerleave', () => (over = false));
  return {
    resize() {
      width = groups[0].getBoundingClientRect().width;
    },
    frame(dt) {
      offset = state.reduce ? 0 : loopOffset(offset, dt, over ? p.speed * 0.2 : p.speed, width);
      for (const el of groups) el.style.transform = 'translateX(' + -offset + 'px)';
      return true;
    },
  };
}

// Render two or more repeats until the viewport is covered. Include the trailing gap in width.
// offset = loopOffset(offset, dtSeconds, 48, groupWidth)
function loopOffset(offset, dt, speed, width) {
  if (width <= 0) return 0;
  return (((offset + dt * speed) % width) + width) % width;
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
