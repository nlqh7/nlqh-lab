// Motion Atlas · Fisheye Dock · dock
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"zoom":1.5,"spread":60};

function create({ state, p, view, $, on }) {
  const icons = [
    'M4 12 12 4l8 8v8H4Z',
    'M4 5h16v14H4z M4 9h16',
    'M12 3v18M3 12h18',
    'M4 7h16v12H4zM8 4h8',
    'M5 4h14v17l-7-5-7 5Z',
  ];
  const names = ['首页', '日程', '新建', '文件', '收藏'];
  const colors = ['#323d46', '#7f8a87', '#dc542d', '#445975', '#34483d'];
  view(
    '<output>首页</output><div>' +
      icons
        .map(
          (d, i) =>
            `<button aria-label="${names[i]}"><span style="background:${colors[i]}"><svg viewBox="0 0 24 24"><path d="${d}" stroke="white" fill="none" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg></span></button>`,
        )
        .join('') +
      '</div>',
    `
    section{background:linear-gradient(150deg,#dedfdc,#f8f6ef)}
    div{background:#ffffff80;display:flex;gap:6px;border:1px solid white;padding:11px;border-radius:24px}
    button{position:relative;width:clamp(44px,13cqw,66px);aspect-ratio:1}
    span{display:grid;place-items:center;width:100%;height:100%;border-radius:26%;transform-origin:bottom;pointer-events:none;
      transition:transform .16s ease-out;box-shadow:inset 0 2px 4px #fff5,0 5px 12px #37256517}
    svg{width:55%}output{margin-bottom:58px}button[aria-pressed=true]:after{content:"";position:absolute;bottom:-9px;left:47%;width:5px;height:5px;border-radius:50%;background:#161624}`,
  );
  const items = [...$('div').children];
  let pos = null;
  const center = (b) => {
    const r = b.getBoundingClientRect();
    return r.x + r.width / 2;
  };
  function paint(x) {
    pos = x;
    items.forEach((b) => {
      const pose = dockPose(x === null || state.reduce ? null : x - center(b), p.zoom, p.spread);
      b.firstChild.style.transform = pose.transform;
      b.style.zIndex = pose.zIndex;
    });
  }
  on($('div'), 'pointermove', (e) => paint(e.clientX));
  on($('div'), 'pointerleave', () => paint(null));
  items.forEach((b, i) => {
    on(b, 'focus', () => paint(center(b)));
    on(b, 'blur', () => paint(null));
    on(b, 'click', () => {
      items.forEach((a) => a.setAttribute('aria-pressed', a === b));
      $('output').textContent = names[i];
    });
  });
  return { start: () => items[0].click(), update: () => paint(pos), sync: () => paint(pos) };
}

// Distance from the pointer to the fixed hit target, in CSS pixels.
// icon.style.transform = dockPose(pointerX - centerX).transform
function dockPose(distance, zoom = 1.5, spread = 60) {
  const d = distance === null ? 0 : distance / spread,
    a = distance === null ? 0 : Math.exp(-d * d);
  return {
    transform: 'translateX(' + -d * a * 24 + 'px) scale(' + (1 + (zoom - 1) * a) + ')',
    zIndex: Math.round(a * 100),
  };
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
   section{background:linear-gradient(#4993ef,#9edbff 70%);isolation:isolate;padding-top:26px}
   section:before,section:after{content:"";position:absolute;bottom:-4%;background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20200%20100%22%3E%3Cpath%20d%3D%22M-5%2075Q12%2063%2028%2064Q30%2049%2049%2045C50%2017%2082%203%20103%2028C119%2017%20141%2026%20149%2046Q178%2034%20184%2067L210%2086V100H-5Z%22%20fill%3D%22%23fffef7%22%2F%3E%3Cpath%20d%3D%22M-5%2096Q25%2070%2068%2079Q115%2031%20144%2074Q165%2060%20205%2088V100H-5Z%22%20fill%3D%22%23e7f2ff%22%2F%3E%3C%2Fsvg%3E") center/100% 100% no-repeat;width:72%;aspect-ratio:2;z-index:-1;max-height:92%}
   section:before{left:-25%;bottom:0}section:after{right:-16%;transform:scaleX(-1)}
   div{background:#ecf7ffa8;border-color:#fffc;box-shadow:0 12px 26px #1e4c8730,inset 0 -4px 6px #fff6;gap:3px;padding:10px}
   output{font:600 14px system-ui;color:#17304e;margin-bottom:39px;background:#fffef9;padding:6px 18px;border-radius:20px;box-shadow:0 4px 12px #184e8f22}
   button{width:clamp(40px,13.8cqw,73px)}span{box-shadow:inset 0 3px 4px #fffa,inset 0 -7px 9px #191e423b,0 4px 6px #25275938}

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
