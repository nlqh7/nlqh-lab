// Motion Atlas · Sliding Indicator · indicator
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":460,"inset":1};

function create({ view, $, on, p, state }) {
  view(
    '<div role="group" aria-label="范围"><i></i><button>全部</button><button>最近浏览</button><button>收藏</button></div>',
    `
    section{background:#f6f6f5}
    div{display:flex;position:relative;background:#e7e7e6;padding:4px;border-radius:15px}
    button{position:relative;min-height:42px;font-size:clamp(14px,4cqw,15px);padding:0 min(4cqw,24px)}
    i{position:absolute;left:0;top:0;background:white;box-shadow:0 2px 6px #1e27561c;border-radius:12px}`,
  );
  const buttons = [...$('div').querySelectorAll('button')];
  let active = 0;
  function select(i, animate = true) {
    active = i;
    moveIndicator($('i'), buttons[i], p.inset, state.reduce || !animate ? 0 : p.duration);
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  }
  buttons.forEach((b, i) => {
    on(b, 'click', () => select(i));
    on(b, 'keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      select((i + (e.key === 'ArrowRight' ? 1 : 2)) % 3);
      buttons[active].focus();
    });
  });
  return { resize: () => select(active, false), update: () => select((active + 1) % 3) };
}

// Marker and active item must share offsetParent. Call again on resize with duration 0.
// moveIndicator(underline, selectedTab, 1, 360)
function moveIndicator(marker, el, inset = 0, duration = 460) {
  const style = marker.style;
  style.transition =
    duration && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? ['transform', 'width', 'height']
          .map((k) => k + ' ' + duration + 'ms cubic-bezier(.2,.9,.24,1)')
          .join(',')
      : 'none';
  style.transform = 'translate(' + (el.offsetLeft + inset) + 'px,' + (el.offsetTop + inset) + 'px)';
  style.width = Math.max(0, el.offsetWidth - 2 * inset) + 'px';
  style.height = Math.max(0, el.offsetHeight - 2 * inset) + 'px';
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
   section{background:radial-gradient(#524d4040 .8px,transparent 1px) 50%/11px 11px,#fff2d6}
   div{border-radius:50px;padding:5px;background:#fffbf4;border:2px solid #231a15;box-shadow:0 5px #211c14}
   button{color:#171618;font-weight:650;min-height:44px}
   i{border-radius:32px;background:#a4eec4;box-shadow:inset 0 0 0 2px #1b1914}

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
