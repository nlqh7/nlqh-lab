// Motion Atlas · Text Morph · morph
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":620};

function create({ view, on, $, state, p }) {
  const words = ['LISTEN', 'SILENT', 'ENLIST'];
  view(
    '<button></button>',
    'section{background:#eaece8;container-type:size}button{font:500 min(14cqw,35cqh) Arial;letter-spacing:-.065em;display:flex;color:#26352d;padding:.15em}span{display:inline-block}span[data-key]{color:#768579}',
  );
  const button = $('button');
  let word = '',
    index = 0;
  function render(next) {
    const old = [...button.children].map((el) => el.getBoundingClientRect().left);
    const source = matchGlyphs(word, next);
    button.replaceChildren(
      ...Array.from(next, (ch) => {
        const el = document.createElement('span');
        el.textContent = ch;
        if (ch === 'I') el.dataset.key = '';
        el.ariaHidden = true;
        return el;
      }),
    );
    button.ariaLabel = next + '，切换单词';
    word = next;
    if (state.reduce || !old.length) return;
    const nodes = [...button.children],
      to = nodes.map((el) => el.getBoundingClientRect().left);
    nodes.forEach((el, i) => {
      const dx = old[source[i]] - to[i];
      if (!Number.isFinite(dx)) return;
      el.animate(
        [
          { transform: 'translateX(' + dx + 'px)' },
          { transform: 'translate(' + dx * 0.45 + 'px,' + Math.sign(dx) * 0.24 + 'em)' },
          { transform: 'none' },
        ],
        { duration: p.duration, easing: 'cubic-bezier(.3,.02,.16,1)' },
      );
    });
  }
  on(button, 'click', () => {
    index = (index + 1) % words.length;
    render(words[index]);
  });
  return { start: () => render(words[0]) };
}

// Pairs repeated glyphs in order. Return source indices, -1 for a new glyph.
// const from = matchGlyphs('SILENT', 'LISTEN')
function matchGlyphs(before, after) {
  const positions = new Map();
  Array.from(before).forEach((ch, i) => {
    if (!positions.has(ch)) positions.set(ch, []);
    positions.get(ch).push(i);
  });
  return Array.from(after, (ch) => positions.get(ch)?.shift() ?? -1);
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
