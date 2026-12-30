// Motion Atlas · Scroll Progress · progress
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {};

function create({ view, $, on }) {
  const lines = [
    '雨后，云层从山腰缓缓退去。',
    '山脚下，第一班缆车正在离站。',
    '车窗映出渐远的松林和红色屋顶。',
    '经过最后一根塔柱，雪线出现在眼前。',
    '风把新雪吹过山脊，一只鸟从上空飞过。',
    '下山时，屋顶上的灯已经亮了。',
  ];
  view(
    '<article><i></i><div tabindex="0" aria-label="滚动阅读山间短笺"><h3>Alpine Notes</h3>' +
      lines.map((s) => '<p>' + s + '</p>').join('') +
      '</div></article>',
    'section{background:#e8e8e4;container-type:size}article{background:#fefdf9;width:min(84cqw,417px);box-shadow:0 8px 30px -15px #24251844}i{display:block;height:3px;background:#cc512c;transform-origin:left}div{height:min(70cqh,255px);padding:24px;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}h3{margin:0;font:italic 29px Georgia}p{line-height:1.9;font-size:15px;margin:23px 0;color:#464842}',
  );
  function draw() {
    $('i').style.transform = 'scaleX(' + readingProgress($('div')) + ')';
  }
  on($('div'), 'scroll', draw);
  return { resize: draw };
}

// Track a scroll container, including resize and overscroll.
function readingProgress({ scrollHeight, clientHeight, scrollTop }) {
  const span = scrollHeight - clientHeight;
  return span <= 0 ? 1 : Math.max(0, Math.min(1, scrollTop / span));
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
