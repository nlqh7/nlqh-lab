// Motion Atlas · Transition Panel · panel
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":370};

function create({ view, on, $, p, state }) {
  const entries = [
    ['清晨', '06:30', '#c2d9e7', '#ffdbc2', '16°'],
    ['正午', '12:00', '#539ada', '#bdddea', '24°'],
    ['傍晚', '18:30', '#44487b', '#f98a62', '20°'],
  ];
  view(
    '<div>' +
      entries
        .map(
          ([label, t, a, b, v], i) =>
            '<article ' +
            (i ? 'hidden' : '') +
            ' style="background:linear-gradient(' +
            a +
            ',' +
            b +
            ');--h:' +
            [47, 17, 61][i] +
            '%"><time>' +
            t +
            '</time><strong>' +
            v +
            '</strong></article>',
        )
        .join('') +
      '</div><nav>' +
      entries
        .map(([s], i) => '<button aria-pressed="' + (i === 0) + '">' + s + '</button>')
        .join('') +
      '</nav>',
    'section{container-type:size;background:#f5f5f3}div{display:grid;width:min(76cqw,86cqh,370px);height:min(55cqh,203px);border-radius:18px;overflow:hidden;isolation:isolate}article{position:relative;grid-area:1/1;padding:19px 22px;color:#fff;display:flex;flex-direction:column;justify-content:space-between}article:before{content:"";position:absolute;top:var(--h);right:17%;width:17%;aspect-ratio:1;border-radius:50%;background:#fffde9;box-shadow:0 0 34px #fff6c996}strong{font:400 52px Arial;letter-spacing:-.06em}time{font:14px monospace}nav{margin-top:14px}nav button{background:transparent;color:#636973}nav [aria-pressed=true]{background:white;color:#172333;box-shadow:0 1px 3px #11233317}',
  );
  let index = 0;
  const buttons = [...$('nav').children];
  buttons.forEach((b, i) =>
    on(b, 'click', () => {
      if (i === index) return;
      switchPane($('div').children, i, index, state.reduce ? 0 : p.duration);
      index = i;
      buttons.forEach((el, j) => el.setAttribute('aria-pressed', j === i));
    }),
  );
}

// Use overlapping panes in a single grid area. Hide nonactive panes initially.
// switchPane(panes, nextIndex, previousIndex)
const slides = new WeakMap();
function switchPane(panes, next, previous, duration = 360) {
  const dir = next >= previous ? 1 : -1;
  const still =
    !duration || next === previous || matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.from(panes).forEach((pane, i) => {
    slides.get(pane)?.cancel();
    pane.inert = i !== next;
    pane.hidden = i !== next && (still || i !== previous);
    if (still || pane.hidden) return;
    const entering = i === next;
    const frames = [
      { opacity: 0, transform: 'translateX(' + (entering ? dir : -dir) * 36 + 'px)' },
      { opacity: 1, transform: 'none' },
    ];
    const a = pane.animate(entering ? frames : frames.reverse(), {
      duration: duration * (entering ? 1 : 0.55),
      easing: 'cubic-bezier(.2,.75,.2,1)',
    });
    slides.set(pane, a);
    a.onfinish = () => {
      if (slides.get(pane) === a) {
        pane.hidden = !entering;
        slides.delete(pane);
      }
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
