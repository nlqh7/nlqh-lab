// Motion Atlas · FLIP Reorder · flip
// Give the host an explicit height. Call destroy() on unmount.
const defaults = {"duration":460,"stagger":25};

function create({ p, state, view, $, on }) {
  const rows = [
    ['Atlas', '03:10', '#db5c37'],
    ['Drift', '04:25', '#7170df'],
    ['Halo', '02:18', '#e8a52d'],
    ['Pulse', '03:40', '#3ba888'],
  ];
  view(
    '<nav><button aria-pressed="true">名称</button><button aria-pressed="false">时长</button></nav><ol>' +
      rows
        .map(
          ([name, duration, color]) =>
            `<li><i style="background:${color}"></i>${name}<time>${duration}</time></li>`,
        )
        .join('') +
      '</ol>',
    `
    section{padding-bottom:42px}nav{margin:0 0 6px} ol{margin:0;padding:0;width:min(74cqw,330px)}
    li{display:flex;align-items:center;gap:12px;background:white;border-radius:10px;padding:7px 14px;margin:5px 0}
    i{width:24px;height:24px;border-radius:50%;border:6px double #fff7}
    time{margin-left:auto;font:14px monospace;color:#656674}`,
  );
  const list = $('ol'),
    items = [...list.children],
    buttons = [...$('nav').children];
  let order = 0;
  function sort(index) {
    order = index;
    const old = items.map((el) => el.getBoundingClientRect().top);
    const ids = items.map((_, i) => i).sort((a, b) => rows[a][index].localeCompare(rows[b][index]));
    items.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    list.append(...ids.map((i) => items[i]));
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === index));
    if (state.reduce) return;
    const delta = items.map((el, i) => old[i] - el.getBoundingClientRect().top);
    ids.forEach((id, i) =>
      items[id].animate([{ transform: 'translateY(' + delta[id] + 'px)' }, { transform: 'none' }], {
        duration: p.duration,
        delay: i * p.stagger,
        easing: 'cubic-bezier(.2,.8,.2,1)',
        fill: 'backwards',
      }),
    );
  }
  buttons.forEach((b, i) => on(b, 'click', () => sort(i)));
  return { update: () => sort(1 - order) };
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
   section{background:#e1d6ff;color:#231939;padding:40px 0 0}
   nav{gap:3px;margin-bottom:4px}
   nav button{font-size:12px;min-height:31px} nav [aria-pressed=true]{background:#42256e}
   li{border:1px solid #51368a28;box-shadow:0 2px 0 #5d3a9418;padding:5px 12px;margin:4px 0;background:#fffcf6;font:bold 17px Georgia}
   i{border:0;box-shadow:inset 0 0 0 6px #211b2d,inset 0 0 0 8px #554c67}
 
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
