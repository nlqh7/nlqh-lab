// Motion Atlas · Morphing Popover · popover
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":320};

function create({ view, on, state, p, $ }) {
  view(
    '<div><button aria-expanded="false">评价这首歌</button><aside hidden aria-label="评分"><span>听感如何？</span><div>' +
      Array.from(
        { length: 5 },
        (_, i) => '<button aria-label="' + (i + 1) + ' 星">★</button>',
      ).join('') +
      '</div></aside></div>',
    'section{background:#f3f4f6}section>div{display:grid;place-items:center}aside,section>div>button{grid-area:1/1;background:white;box-shadow:0 1px 3px #10243714,0 8px 24px -10px #24345130}section>div>button{height:48px;border-radius:28px;padding:0 23px;font-size:15px}aside{position:relative;padding:18px 16px 12px;text-align:center;border-radius:20px;font-size:14px}aside button{height:48px;width:44px;font:29px Arial;color:#9ca5b2}aside button:hover,aside button:has(~button:hover),aside button:focus-visible,aside button:has(~button:focus-visible){color:#e29418}',
  );
  const box = $('aside'),
    button = $('section>div>button');
  let anim;
  function change(open) {
    if (open === (button.getAttribute('aria-expanded') === 'true')) return;
    anim?.cancel();
    box.hidden = false;
    button.setAttribute('aria-expanded', open);
    button.inert = open;
    box.inert = !open;
    const finish = () => {
      box.hidden = !open;
      if (!open) button.focus({ preventScroll: true });
    };
    if (state.reduce) finish();
    else {
      anim = box.animate(
        pillReveal(button.getBoundingClientRect(), box.getBoundingClientRect(), !open),
        { duration: p.duration, easing: 'cubic-bezier(.22,.76,.25,1)' },
      );
      anim.onfinish = finish;
    }
    if (open) $('aside button').focus({ preventScroll: true });
  }
  on(button, 'click', () => change(true));
  [...$('aside div').children].forEach((el, i) =>
    on(el, 'click', () => {
      button.textContent = '已评 ' + (i + 1) + ' 星';
      change(false);
    }),
  );
  on($('section'), 'keydown', (e) => {
    if (e.key === 'Escape') change(false);
  });
  on($('section'), 'click', (e) => {
    if (e.target === $('section')) change(false);
  });
}

// Reveal a centered panel from a pill without stretching its contents.
// panel.animate(pillReveal(triggerRect,panelRect),{duration:320})
function pillReveal(trigger, panel, reverse = false) {
  const dy = (panel.height - trigger.height) / 2,
    dx = (panel.width - trigger.width) / 2;
  const frames = [
    { clipPath: 'inset(' + dy + 'px ' + dx + 'px round ' + trigger.height / 2 + 'px)' },
    { clipPath: 'inset(0px 0px round 20px)' },
  ];
  return reverse ? frames.reverse() : frames;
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
