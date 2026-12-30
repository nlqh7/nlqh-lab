// Motion Atlas · Card Stack · deck
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":460,"angle":13};

// Each landscape is drawn in a separate SVG. A single button turns the stack.
function create({ view, on, $, p, state }) {
  const palettes = [
    ['#8eacac', '#e1edce', '#6c9794', '#376a67', '#154547'],
    ['#ffa48a', '#ffe9bd', '#ea9b64', '#bd644a', '#692f42'],
    ['#4a9dee', '#e2f6ff', '#76b3e3', '#3478bc', '#123e83'],
  ];
  function art(pal, i) {
    let seed = 73 + i * 8;
    const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
    function ridge(y, scale, k) {
      let a = 0,
        d = 'M0 200';
      for (let x = 0; x <= 260; x++) {
        a = 0.85 * a + noise() * 3;
        const peak =
          scale *
          (Math.cos(x / 40 + i * 4 + k) + 0.55 * Math.sin(x / 22 + k) + 0.2 * Math.cos(x / 6 + i));
        d += ' L' + x + ' ' + (y + a + peak).toFixed(1);
      }
      return d + ' L260 200Z';
    }
    return (
      '<svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 260 200"><defs><linearGradient id="sky' +
      i +
      '" x2="0" y2="1"><stop stop-color="' +
      pal[0] +
      '"/><stop offset=".58" stop-color="' +
      pal[1] +
      '"/></linearGradient></defs><path fill="url(#sky' +
      i +
      ')" d="M0 0H260V200H0Z"/><circle cx="172" cy="58" r="20" fill="#fffefd"/>' +
      [0, 1, 2]
        .map(
          (k) =>
            '<path d="' +
            ridge(95 + k * 33, 24 - 3 * k, k * 1.85) +
            '" fill="' +
            pal[2 + k] +
            '"/>',
        )
        .join('') +
      '</svg>'
    );
  }
  const names = ['Forest', 'Canyon', 'Alpine'];
  view(
    '<button>' +
      palettes
        .map(
          (pal, i) => '<span aria-hidden="true">' + art(pal, i) + '<b>' + names[i] + '</b></span>',
        )
        .join('') +
      '</button>',
    `
 section{background:linear-gradient(140deg,#edf2fa,#e6edf7);container-type:size}
 button{position:relative;width:min(46cqw,72cqh,310px);aspect-ratio:1.12}
 span{inset:0;position:absolute;background:white;box-shadow:0 12px 18px -8px #17366544,0 1px 4px #1d366023;display:flex;flex-direction:column;align-items:start;border-radius:5%;padding:4%;transform-origin:50% 82%;container-type:inline-size}
 svg{width:100%;height:80%;object-fit:cover;border-radius:4%;background:#8bb4df}
 b{font:italic 10cqw/1.5 Georgia,serif;letter-spacing:-.05em;margin-left:3%}`,
  );
  const cards = [...$('button').children];
  let top = 2;
  function layout(advance = false) {
    const old = top;
    if (advance) top = (top + 2) % 3;
    stackCards(cards, top, advance ? old : null, p.angle, state.reduce ? 0 : p.duration);
    $('button').ariaLabel = '当前 ' + names[top] + '，切换下一张';
  }
  on($('button'), 'click', () => layout(true));
  return { start: () => layout(), update: () => layout(true) };
}

// Three positioned siblings, indexed in stacking order. Use previous=null for initial layout.
// stackCards(cards, topIndex, previousIndex)
function stackCards(cards, top, previous = null, angle = 13, duration = 460) {
  if (cards.length !== 3) throw RangeError('Expected three cards');
  const animate =
    previous !== null && duration && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const p = { angle, duration };
  cards.forEach((el, i) => {
    const z = (i - top + 2 + 3) % 3;
    const angle = [-p.angle, p.angle, -3][z];
    const target = 'translateX(' + [-25, 25, 0][z] + '%) rotate(' + angle + 'deg)';
    const prev = animate ? getComputedStyle(el).transform : 'none';
    el.getAnimations()
      .filter((a) => a.id === 'atlas-stack')
      .forEach((a) => a.cancel());
    el.style.transform = target;
    el.style.zIndex = z;
    if (animate) {
      const keys =
        i === previous
          ? [
              { transform: prev, zIndex: 3 },
              { transform: 'translate(72%,-14%) rotate(18deg)', zIndex: 3, offset: 0.45 },
              { transform: target, zIndex: z },
            ]
          : [{ transform: prev }, { transform: target }];
      el.animate(keys, {
        id: 'atlas-stack',
        duration: p.duration,
        easing: 'cubic-bezier(.26,.7,.18,1)',
      });
    }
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
