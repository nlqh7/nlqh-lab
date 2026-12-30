// Motion Atlas · Staggered Reveal · reveal
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":460,"gap":45,"rise":90};

function create({ p, state, view, $, on }) {
  const title = 'Imagine';
  view(
    '<button aria-label="Imagine，重播">' +
      [...title].map((ch) => '<span aria-hidden="true"><i>' + ch + '</i></span>').join('') +
      '</button>',
    `
    section{background:#eaf3ff}
    button{font:italic clamp(38px,14cqw,126px)/1.2 Georgia,serif;letter-spacing:-.075em;color:#245de3;padding:.1em}
    span{display:inline-block;overflow:hidden;vertical-align:top}
    i{display:block;padding:0 .11em;margin:0 -.07em}span:first-child i{margin-left:0}span:last-child i{margin-right:0}`,
  );
  function play() {
    revealText($('button').querySelectorAll('i'), p, state.reduce);
  }
  on($('button'), 'click', play);
  return { start: play, update: play };
}

// Pass the inner nodes of clipped letters or words, with an accessible name on the parent.
// revealText(title.querySelectorAll('i'))
function revealText(
  nodes,
  { duration = 460, gap = 45, rise = 90 } = {},
  reduce = matchMedia('(prefers-reduced-motion: reduce)').matches,
) {
  const p = { duration, gap, rise };
  Array.from(nodes).forEach((el, i) => {
    el.getAnimations()
      .filter((a) => a.id === 'atlas-reveal')
      .forEach((a) => a.cancel());
    if (!reduce)
      el.animate(
        [
          { transform: 'translateY(' + p.rise + '%)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        {
          id: 'atlas-reveal',
          duration: p.duration,
          delay: i * p.gap,
          fill: 'backwards',
          easing: 'cubic-bezier(.18,.84,.25,1)',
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
      /* NLQH Lab */
   section{background:#194f3c;isolation:isolate}
   section:before,section:after{content:"";position:absolute;width:38%;aspect-ratio:1;background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20100%20100%22%3E%3Cg%20fill%3D%22%23c1d896%22%3E%3Cpath%20d%3D%22M4%20100Q8%2056%2098%202Q24%2062%209%20100M14%2078Q2%2066%207%2038Q20%2051%2014%2078M24%2065Q40%2065%2060%2053Q43%2074%2024%2065M37%2049Q23%2030%2037%2013Q43%2030%2037%2049M54%2033Q69%2025%2093%2029Q77%2039%2054%2033M65%2024Q63%205%2088%200Q73%2013%2065%2024M6%2098Q15%2082%2045%2082Q32%2095%206%2098%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E") center/contain;z-index:-1;opacity:.76}
   section:before{left:-9%;bottom:-13%;transform:rotate(-18deg)}
   section:after{right:-10%;top:-16%;transform:rotate(169deg)}
   button{color:#fff3c0;font-size:clamp(34px,13.8cqw,105px)}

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
