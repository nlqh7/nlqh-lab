// Motion Atlas · Disclosure · disclosure
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":300};

function create({ view, on, $, state, p }) {
  view(
    '<div><button aria-controls="itinerary" aria-expanded="false"><span>HND <i>→</i> ZRH</span><b>＋</b></button><article id="itinerary" hidden><div><span>东京 · 羽田<time>10:35</time></span><span>苏黎世<time>17:20</time></span></div></article></div>',
    'section{background:#f1f4f6}section>div{width:min(80cqw,365px);border-radius:18px;box-shadow:0 14px 28px -15px #14273426,0 1px 2px #14273418;background:white}button{width:100%;display:flex;align-items:center;justify-content:space-between;padding:20px 24px;font:500 25px Arial;letter-spacing:-.04em}i{color:#8299b1;font-style:normal}b{font:400 20px system-ui;transition:transform .3s}button[aria-expanded=true] b{transform:rotate(45deg)}article{overflow:hidden}article div{border-top:1px solid #ebeef1;display:flex;justify-content:space-between;padding:18px 0 22px;margin:0 24px;color:#67717e;font-size:13px}article span:last-child{text-align:right}time{display:block;font:22px/1.6 Arial;color:#1c2a39}',
  );
  const b = $('button');
  on(b, 'click', () => {
    const next = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', next);
    setDisclosure($('article'), next, state.reduce ? 0 : p.duration);
  });
}

// Wrap content with a padding-free overflow:hidden block. Initial collapsed state uses hidden.
// setDisclosure(body,expanded,300)
const heights = new WeakMap();
function setDisclosure(body, expanded, duration = 300) {
  const start = body.getBoundingClientRect().height;
  heights.get(body)?.cancel();
  body.hidden = false;
  body.inert = !expanded;
  const end = expanded ? body.scrollHeight : 0;
  if (!duration || matchMedia('(prefers-reduced-motion: reduce)').matches || start === end) {
    body.hidden = !expanded;
    return;
  }
  const a = body.animate([{ height: start + 'px' }, { height: end + 'px' }], {
    duration,
    easing: 'cubic-bezier(.2,.75,.2,1)',
  });
  heights.set(body, a);
  a.onfinish = () => {
    if (heights.get(body) === a) {
      body.hidden = !expanded;
      heights.delete(body);
    }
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
