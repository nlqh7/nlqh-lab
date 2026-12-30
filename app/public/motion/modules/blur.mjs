// Motion Atlas · Progressive Blur · blur
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"radius":11};

function create({ view, p, state, $, on }) {
  const layer = view(
    '<div><i></i><i></i><i></i><i></i><i></i></div><b>Haze</b>',
    'section{background:radial-gradient(ellipse at 28% 45%,#fddaaf 0%,#e2b4a6 23%,transparent 52%),linear-gradient(140deg,#dbe2ee,#73889f);container-type:size;cursor:default}section:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(105deg,#162e55 0 1px,transparent 1px 6px);mask-image:radial-gradient(ellipse 52% 72% at 72% 57%,black,transparent 96%)}div{position:absolute;inset:var(--top,35%) 0 0;z-index:1;pointer-events:none}i{position:absolute;inset:0}b{font:italic min(33cqw,62cqh) Georgia;color:#fff9ed;letter-spacing:-.09em;transform:translate(-4%,-4%)}',
  );
  let y = 35,
    target = y;
  function paint() {
    blurLayers(5, p.radius).forEach((style, i) => Object.assign($('div').children[i].style, style));
  }
  on(layer, 'pointermove', (e) => {
    const r = layer.getBoundingClientRect();
    target = (100 * (e.clientY - r.top)) / r.height - 27;
    state.wake();
  });
  on(layer, 'pointerleave', () => {
    target = 35;
    state.wake();
  });
  return {
    start: paint,
    update: paint,
    frame(dt) {
      y += (target - y) * (state.reduce ? 1 : 1 - Math.exp(-dt * 13));
      layer.style.setProperty('--top', y + '%');
      return Math.abs(y - target) > 0.01;
    },
  };
}

// Stack decorative, pointer-transparent layers over the content. Layers cover its bottom edge.
// const styles = blurLayers(5,12); Object.assign(layer.style,styles[i])
function blurLayers(count = 5, maxBlur = 12) {
  const n = Math.max(1, Math.floor(count));
  return Array.from({ length: n }, (_, i) => {
    const filter = 'blur(' + (maxBlur * ((i + 1) / n) ** 2).toFixed(2) + 'px)';
    const mask =
      'linear-gradient(to bottom,transparent ' +
      (100 * i) / n +
      '%,black ' +
      (100 * (i + 1)) / n +
      '%)';
    return {
      maskImage: mask,
      webkitMaskImage: mask,
      backdropFilter: filter,
      webkitBackdropFilter: filter,
    };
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
