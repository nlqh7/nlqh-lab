// Motion Atlas · Rolling Number · counter
// Give the host an explicit height. Call destroy() on unmount.
const defaults = {"duration":460,"delay":35};

function create({ view, state, p, $, on }) {
  const values = [1280, 3049, 9576];
  view(
    '<output aria-live="polite"></output><nav>' +
      values.map((v) => '<button>' + v + '</button>').join('') +
      '</nav>',
    `
    section{background:#151619;color:#f0f4e0}
    output{display:flex;font:500 clamp(54px,17cqw,120px)/1.15 system-ui;letter-spacing:-.055em;font-variant-numeric:tabular-nums}
    span{display:block;overflow:hidden;height:1.15em}
    b{display:block;font-weight:inherit}nav [aria-pressed=true]{background:#dbfb82;color:#171918}`,
  );
  let index = 0;
  const out = $('output'),
    buttons = [...$('nav').children];
  function set(i) {
    const old = values[index],
      next = values[i];
    index = i;
    out.setAttribute('aria-label', String(next));
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    out.replaceChildren();
    [...String(next)].forEach((ch, j) => {
      const cell = document.createElement('span'),
        strip = document.createElement('b');
      cell.setAttribute('aria-hidden', 'true');
      cell.append(strip);
      out.append(cell);
      const from = Number(String(old)[j]),
        to = Number(ch);
      const digits = Array.from(
        { length: Math.abs(to - from) + 1 },
        (_, k) => Math.min(from, to) + k,
      );
      strip.innerHTML = digits.join('<br>');
      const end = 'translateY(' + -1.15 * (digits.length - 1) + 'em)';
      strip.style.transform = from < to ? end : 'none';
      if (!state.reduce && from !== to)
        strip.animate(
          [{ transform: from < to ? 'none' : end }, { transform: strip.style.transform }],
          {
            duration: p.duration,
            delay: j * p.delay,
            fill: 'backwards',
            easing: 'cubic-bezier(.22,.78,.2,1)',
          },
        );
    });
  }
  buttons.forEach((b, i) => on(b, 'click', () => set(i)));
  return { start: () => set(1), update: () => set((index + 1) % 3) };
}

// One mount per host. The returned disposer releases events, observers and animation frames.
function mount(host, options = {}) {
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  if (root.childNodes.length)
    throw Error('Use an empty host or destroy the previous effect first.');
  const p = { ...defaults, ...options };
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const on = (el, event, fn) => el.addEventListener(event, fn, { signal: controller.signal });
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const state = { w: 0, h: 0, reduce: media.matches, t: 0, paused: false };
  function view(html, css = '') {
    root.innerHTML = `<style>
      :host{display:block;position:relative;overflow:hidden;isolation:isolate}
      *{box-sizing:border-box}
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
   section{background:#f45326;padding-top:30px;color:#fff8e9}
   output{font:bold clamp(48px,17cqw,102px)/1.15 'Arial',sans-serif;letter-spacing:0;gap:.06em;padding:.11em;background:#1c1a18;border-radius:.15em;box-shadow:0 .07em 0 #872309,0 .2em .4em #8f1b1645}
   span{width:.77em;text-align:center;background:linear-gradient(#464640,#2b2b2b 49%,#161616 51%,#30302e);box-shadow:inset 0 0 0 1px #fff2;border-radius:.075em;position:relative}
   span:after{content:"";position:absolute;top:50%;width:100%;height:2px;background:#181817;left:0}
   nav{margin-top:22px} nav button{min-height:34px;color:#fff;background:#97270855;font:600 13px monospace}
   nav [aria-pressed=true]{background:#fff4d6}
 
      @media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
    </style><section>${html}</section>`;
    return root.querySelector('section');
  }
  const $ = (selector) => root.querySelector(selector);
  const effect = create({ p, state, on, clamp, view, $ });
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
    state.reduce = media.matches;
    for (const a of root.querySelectorAll('*'))
      for (const anim of a.getAnimations()) {
        if (state.reduce) anim.cancel();
        else if (state.paused || !visible || document.hidden) anim.pause();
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
      dead = true;
      controller.abort();
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      root.replaceChildren();
    },
  };
}

export {mount, defaults};
