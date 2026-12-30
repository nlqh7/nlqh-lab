// Motion Atlas · FLIP Reorder · flip
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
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
    section{padding:0;background:#f3f3f1}nav{margin:0 0 6px} ol{margin:0;padding:0;width:min(74cqw,330px)}
    li{display:flex;align-items:center;gap:12px;background:white;border-radius:10px;padding:7px 14px;margin:5px 0}
    i{width:24px;height:24px;border-radius:50%;background-image:repeating-radial-gradient(circle,#fff7 0 1px,transparent 1px 3px)!important;border:5px solid #26262b}
    time{margin-left:auto;font:14px monospace;color:#656674}`,
  );
  const list = $('ol'),
    items = [...list.children],
    buttons = [...$('nav').children];
  let order = 0;
  function sort(index) {
    order = index;
    const sorted = items
      .map((_, i) => i)
      .sort((a, b) => rows[a][index].localeCompare(rows[b][index]))
      .map((i) => items[i]);
    flipLayout(sorted, () => list.append(...sorted), state.reduce ? 0 : p.duration, p.stagger);
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === index));
  }
  buttons.forEach((b, i) => on(b, 'click', () => sort(i)));
  return { update: () => sort(1 - order) };
}

// Pass existing untransformed nodes in final order. Commit synchronously.
// flipLayout(sorted, () => list.append(...sorted))
const moves = new WeakMap();
function flipLayout(nodes, commit, duration = 460, stagger = 25) {
  const items = Array.from(nodes);
  const before = items.map((el) => el.getBoundingClientRect());
  items.forEach((el) => moves.get(el)?.cancel());
  commit();
  if (!duration || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const after = items.map((el) => el.getBoundingClientRect());
  items.forEach((el, i) => {
    const x = before[i].left - after[i].left,
      y = before[i].top - after[i].top;
    if (x || y)
      moves.set(
        el,
        el.animate([{ transform: 'translate(' + x + 'px,' + y + 'px)' }, { transform: 'none' }], {
          duration,
          delay: i * stagger,
          easing: 'cubic-bezier(.2,.8,.2,1)',
          fill: 'backwards',
        }),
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
