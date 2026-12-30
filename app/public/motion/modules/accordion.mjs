// Motion Atlas · Accordion · accordion
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":400};

function create({ view, on, $, state, p }) {
  const entries = [
    ['纸张', '温白棉纸，保留纸面自然纹理。'],
    ['印刷', '三色套印，逐层叠加明暗。'],
    ['装裱', '细边木框，四周保留纸白。'],
  ];
  view(
    '<div>' +
      entries
        .map(
          ([a, b], i) =>
            '<button aria-controls="line' +
            i +
            '" aria-expanded="' +
            (i === 0) +
            '">' +
            a +
            '</button><section-x id="line' +
            i +
            '" ' +
            (i ? 'hidden inert' : '') +
            '><p>' +
            b +
            '</p></section-x>',
        )
        .join('') +
      '</div>',
    'section{background:#f6f5f1}div{width:min(80cqw,415px)}button{width:100%;display:flex;justify-content:space-between;padding:15px 0;border-top:1px solid #d6d4cf}button:after{content:"+"}button[aria-expanded=true]:after{content:"−"}section-x{display:block;overflow:hidden}p{font-size:14px;color:#635f57;margin:0;padding-bottom:18px}',
  );
  const buttons = $('div').querySelectorAll('button'),
    panels = $('div').querySelectorAll('section-x');
  let active = 0;
  buttons.forEach((b, i) =>
    on(b, 'click', () => {
      active = active === i ? -1 : i;
      accordionState(buttons, panels, active, state.reduce ? 0 : p.duration);
    }),
  );
}

// Pass parallel arrays. Use -1 to collapse all, connect buttons with aria-controls.
function accordionState(buttons, panels, active, duration = 280) {
  Array.from(buttons).forEach((button, i) => {
    const el = panels[i],
      open = i === active;
    if (open === !el.inert && !el.hidden === open) return;
    const height = el.getBoundingClientRect().height;
    el.getAnimations()
      .filter((a) => a.id === 'accordion')
      .forEach((a) => a.cancel());
    button.setAttribute('aria-expanded', open);
    el.hidden = false;
    el.inert = !open;
    if (!duration || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.hidden = !open;
      return;
    }
    const a = el.animate(
      [{ height: height + 'px' }, { height: (open ? el.scrollHeight : 0) + 'px' }],
      { id: 'accordion', duration, easing: 'cubic-bezier(.2,.75,.2,1)' },
    );
    a.onfinish = () => {
      if (el.inert) el.hidden = true;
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
