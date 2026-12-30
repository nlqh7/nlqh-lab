// Motion Atlas · Animated Group · group
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":400};

function create({ view, on, $, state, p }) {
  view(
    '<button aria-label="重播封面入场">' +
      ['Forma', 'Objekt', 'Stille']
        .map((w, i) => '<span>0' + (i + 1) + '<i>' + w + '</i></span>')
        .join('') +
      '</button>',
    'section{background:#eae9e5;container-type:size}button{display:flex;gap:3%;width:min(86cqw,141cqh,655px)}span{display:flex;flex-direction:column;justify-content:space-between;align-items:start;width:31%;font:13px monospace;padding:3%;aspect-ratio:3/4;background:radial-gradient(circle at 83% 34%,#22211c 0 37%,transparent 37.5%),#e65228;box-shadow:0 10px 14px -10px #191e2b88;container-type:inline-size}span:nth-child(2){background:repeating-linear-gradient(135deg,#f8ebce 0 6%,#27281f 6% 10%) right top/70% 68% no-repeat,#f8ebce}span:last-child{background:radial-gradient(ellipse at 98% 0,#bcaee6 0 47%,transparent 47.5%),#233c90;color:white}i{font:italic 30cqw Georgia;letter-spacing:-.07em}',
  );
  const play = () => enterGroup($('button').children, p.delay, state.reduce);
  on($('button'), 'click', play);
  let played = false;
  return {
    frame() {
      if (!played) {
        play();
        played = true;
      }
    },
  };
}

// Pass children in reading order. Use delay in milliseconds.
function enterGroup(
  children,
  delay = 65,
  reduce = matchMedia('(prefers-reduced-motion: reduce)').matches,
) {
  return Array.from(children, (node, i) => {
    node
      .getAnimations()
      .filter((a) => a.id === 'group')
      .forEach((a) => a.cancel());
    if (reduce) return;
    return node.animate(
      [
        { opacity: 0, transform: 'translateY(22px) scale(.95)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        id: 'group',
        duration: 460,
        delay: i * delay,
        easing: 'cubic-bezier(.19,.8,.17,1)',
        fill: 'backwards',
      },
    );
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
