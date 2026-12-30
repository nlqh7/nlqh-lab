// Motion Atlas · Rubber Band · edge
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"limit":46,"damping":22};

function create(api) {
  api.view(
    '<div class="track"><div class="handle" role="slider" tabindex="0" aria-label="横向位置" aria-valuemin="0" aria-valuemax="100"></div></div>',
    `
    section{background:#e8e6df}.track{cursor:pointer}
    .track{position:relative;height:150px;width:min(36cqw,340px);border-inline:1px dashed #998e7c}
    .handle{position:absolute;top:50%;translate:-50% -50%;width:clamp(88px,22cqw,130px);aspect-ratio:3/4;
      display:grid;place-items:center;color:white;font:italic 80px Georgia;background:radial-gradient(ellipse at 87% 105%,#fb913b,transparent 56%),linear-gradient(145deg,#ac2723,#ef4e21);touch-action:pan-y;cursor:grab;
      box-shadow:0 20px 25px -15px #7e301a80;border-radius:6px}
    .handle:after{content:"DRAG";position:absolute;bottom:10px;font:12px monospace;letter-spacing:3px}
    .handle:active{cursor:grabbing}`,
  );
  return gesture(api, true);
}

// dt in seconds. Carry x and v into the next frame when target changes.
// [x, v] = springStep(x, v, target, dt)
function springStep(x, v, target, dt, stiffness = 240, damping = 19) {
  for (let left = Math.min(dt, 0.1); left > 0; ) {
    const h = Math.min(left, 1 / 120);
    v += (stiffness * (target - x) - damping * v) * h;
    x += v * h;
    left -= h;
  }
  return [x, v];
}

// Add the result to the nearest boundary. Keep both arguments in the same unit.
// const offset = rubberBand(pointerX - rightEdge, 46)
function rubberBand(distance, limit = 46) {
  return limit > 0 ? distance / (1 + Math.abs(distance) / limit) : 0;
}

// Pointer deltas are normalized by track width. Integrate the unit-mass spring at <= 1/120 s.
function gesture({ state, p, $, on, clamp }, edge) {
  const track = $('.track'),
    handle = $('.handle');
  let committed = 0.5;
  let x = 0.5,
    v = 0,
    target = 0.5,
    active = null,
    anchor = 0,
    last = 0,
    width = 1;
  // Use the same resistance in both demos. Reserve room for the handle on small screens.
  function stretchLimit() {
    const space = (state.w - width - handle.offsetWidth) / 2 - 5;
    return Math.max(1, Math.min(p.limit ?? 58, space)) / width;
  }
  function place() {
    handle.style.left = x * 100 + '%';
    handle.style.setProperty('--turn', (x-.5)*86+'deg');
    handle.style.setProperty('--tilt', clamp((x-.5)*16 + v*3,-18,18)+'deg');
    const i = Math.round(clamp(target, 0, 1) * 4);
    handle.setAttribute('aria-valuenow', edge ? Math.round(clamp(target, 0, 1) * 100) : i + 1);
    handle.textContent = edge ? ['O', 'R', 'B', 'I', 'T'][i] : i + 1;
  }
  function settle(to) {
    target = clamp(to, 0, 1);
    committed = target;
    if (state.reduce) {
      x = target;
      v = 0;
    }
    place();
    state.wake();
  }
  function resize() {
    width = Math.max(1, track.clientWidth);
    place();
  }
  on(handle, 'pointerdown', (e) => {
    if (active !== null || e.button !== 0) return;
    active = e.pointerId;
    handle.setPointerCapture(active);
    anchor = e.clientX - x * width;
    if (x < 0 || x > 1) {
      const bound = clamp(x, 0, 1),
        d = x - bound;
      anchor =
        e.clientX - width * (bound + d / Math.max(0.01, 1 - Math.abs(d) / stretchLimit()));
    }
    last = e.timeStamp;
    v = 0;
  });
  on(handle, 'pointermove', (e) => {
    if (active !== e.pointerId) return;
    const raw = (e.clientX - anchor) / width,
      bound = clamp(raw, 0, 1);
    const next = bound + rubberBand(raw - bound, stretchLimit());
    const ms = e.timeStamp - last;
    if (ms > 0) v = clamp(0.35 * v + (0.65 * (next - x) * 1000) / ms, -4, 4);
    last = e.timeStamp;
    x = next;
    target = bound;
    place();
  });
  function release(e) {
    if (active !== e.pointerId) return;
    active = null;
    if (e.type !== 'pointerup' || e.timeStamp - last > 75) v = 0;
    if (edge && x >= 0 && x <= 1) v = 0;
    if (e.type !== 'pointerup') {
      settle(committed);
      return;
    }
    if (x < 0 || x > 1) {
      // Release outside always returns to that end, even when reversing direction.
      v = clamp(v, -1, 1);
      settle(x);
      return;
    }
    settle(edge ? x : Math.round((x + (v * p.lead) / 1000) * 4) / 4);
  }
  for (const key of ['pointerup', 'pointercancel', 'lostpointercapture']) on(handle, key, release);
  on(track, 'click', (e) => {
    if (e.target === handle || active !== null) return;
    const to = clamp((e.clientX - track.getBoundingClientRect().left) / width, 0, 1);
    settle(edge ? to : Math.round(to * 4) / 4);
    handle.focus({ preventScroll: true });
  });
  on(handle, 'keydown', (e) => {
    const to = {
      Home: 0,
      End: 1,
      ArrowLeft: target - 0.25,
      ArrowRight: target + 0.25,
      ArrowDown: target - 0.25,
      ArrowUp: target + 0.25,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    settle(to);
  });
  function frame(dt) {
    if (active !== null) return false;
    if (state.reduce) {
      x = target;
      v = 0;
    }
    [x, v] = springStep(x, v, target, dt, p.stiffness ?? 270, p.damping);
    if (Math.abs(v) < 0.001 && Math.abs(target - x) < 0.0002) {
      x = target;
      v = 0;
    }
    const margin = Math.max(0, (state.w - width - handle.offsetWidth) / (2 * width));
    x = clamp(x, -margin, 1 + margin);
    place();
    return x !== target || !!v;
  }
  return { frame, resize };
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
   section{background:repeating-linear-gradient(90deg,#4145ce 0 28px,#464bd4 28px 56px)}
   .track{border-color:#ffffff80;height:63%;top:9%}
   .handle{rotate:var(--tilt);background:#ffeacb;color:#293bb8;font:italic bold 65px Georgia;box-shadow:0 14px 30px #1014675e;outline:1px solid #2538a5;outline-offset:-7px;top:48%;width:clamp(95px,26cqw,136px)}
   .handle:before{content:"";position:absolute;inset:10% 13% auto;height:12%;background:repeating-linear-gradient(90deg,#2431b1 0 1px,transparent 1px 3px,#2431b1 3px 5px,transparent 5px 6px)}
   .handle:after{content:"↔";font:bold 22px Georgia;bottom:7%}
   .handle:focus-visible{outline:3px solid #ff782e}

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
