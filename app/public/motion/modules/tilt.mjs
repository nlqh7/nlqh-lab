// Motion Atlas · Tilt · tilt
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"angle":14};

// Original miniature landscape, drawn once at print resolution.
function alpinePrint(canvas) {
  canvas.width = 900;
  canvas.height = 1140;
  const c = canvas.getContext('2d');
  c.scale(3, 3);
  let seed = 443;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rect = (color, ...v) => {
    c.fillStyle = color;
    c.fillRect(...v);
  };
  const disk = (x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const line = (x, y, a, b, col, w) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  };
  const ink = '#122f43',
    paper = '#fcf6df',
    red = '#f24727';
  rect(paper, 0, 0, 300, 380);
  c.save();
  c.beginPath();
  c.rect(17, 17, 266, 303);
  c.clip();
  const sky = c.createLinearGradient(0, 0, 0, 225);
  sky.addColorStop(0, '#709cba');
  sky.addColorStop(1, '#f2e8ce');
  rect(sky, 0, 0, 300, 320);
  disk(89, 101, 45, red);
  for (let i = 0; i < 40; i++)
    rect('#fff8e13a', rnd() * 300, 99 + rnd() * 85, 12 + rnd() * 67, 0.65);
  for (let i = 0; i < 6; i++) {
    const x = 25 + i * 54;
    rect('#ffe9c69c', x, 153 + Math.sin(i) * 29, 52, 0.75);
  }
  function ridge(points, base, light, accent) {
    let noise = 0;
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1],
        [x1, y1] = points[i];
      for (let x = x0; x < x1; x += 0.45) {
        noise = 0.86 * noise + (rnd() - 0.5) * 3;
        const y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + noise;
        rect(base, x, y, 1, 330 - y);
        const span =
          (1 + Math.sin(x * 0.32) * 0.23 + Math.cos(x * 0.73) * 0.1) * (y0 > y1 ? 38 : 9);
        const len = span * (0.35 + rnd() * 0.9);
        line(x, y, x - len * 0.49, y + len, light, 0.65);
        if (rnd() > 0.6) line(x, y + len, x - 15, y + len + 30, accent, 0.45);
      }
    }
  }
  ridge(
    [
      [0, 155],
      [43, 126],
      [94, 185],
      [136, 157],
      [180, 204],
      [249, 137],
      [300, 152],
    ],
    '#648ba0',
    '#fff5d9',
    '#90abb3',
  );
  ridge(
    [
      [0, 235],
      [82, 202],
      [115, 163],
      [138, 151],
      [173, 100],
      [183, 94],
      [197, 64],
      [203, 60],
      [212, 111],
      [221, 139],
      [236, 162],
      [260, 181],
      [300, 234],
    ],
    '#25516e',
    paper,
    '#b9d4d3',
  );
  ridge(
    [
      [0, 202],
      [45, 181],
      [92, 221],
      [120, 235],
      [153, 249],
      [217, 202],
      [300, 154],
    ],
    '#183f58',
    '#59889f',
    '#6290a0',
  );
  for (let x = 0; x < 300; x += 1.25) {
    const y = 252 + 32 * Math.sin((x - 70) / 55);
    rect(ink, x, y, 2, 330 - y);
    const h = rnd() ** 3 * 46 + 3;
    for (let n = 0; n < h; n += 1)
      rect(ink, x - n * 0.12 * rnd(), y - h + n, n * 0.22 * rnd() + 0.7, 2);
  }
  for (let i = 0; i < 2; i++) line(0, 156 + i * 3, 300, 245 + i * 3, ink, 1.1);
  c.translate(111, 190);
  line(0, 0, 0, 19, ink, 2.6);
  rect(ink, -9, 0, 17, 4);
  rect(ink, -18, 16, 36, 4);
  rect(red, -17, 20, 34, 28);
  rect(ink, -17, 46, 34, 3);
  for (let i = -1; i < 2; i++) rect(ink, i * 10 - 4, 22, 8, 12);
  c.restore();
  c.fillStyle = paper;
  c.font = 'bold 35px Arial';
  c.fillText('90', 232, 55);
  c.fillStyle = ink;
  c.font = 'bold 24px Arial';
  c.fillText('HELVETIA', 18, 350);
  c.font = '11px Arial';
  c.fillText('ZERMATT', 229, 349);
  rect(red, 256, 296, 19, 18);
  rect(paper, 264, 299, 3, 12);
  rect(paper, 259.5, 303.5, 12, 3);
  const data = c.getImageData(0, 0, 900, 1140);
  for (let i = 0; i < data.data.length; i += 4) {
    const n = (rnd() - 0.5) * 33;
    for (let k = 0; k < 3; k++) data.data[i + k] += n;
  }
  c.putImageData(data, 0, 0);
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 300; i += 15) for (const j of [0, 380]) disk(i + 7.5, j, 4.9, ink);
  for (let i = 0; i < 380; i += 15.2) for (const j of [0, 300]) disk(j, i + 7.6, 4.9, ink);
}
function create({ view, state, p, on, $ }) {
  const layer = view(
    '<button aria-label="高山邮票，切换倾角"><span><canvas></canvas></span></button>',
    'section{container-type:size;background:linear-gradient(122deg,#eeefed,#e1e5e6);cursor:default}button{height:min(71cqh,83cqw,410px);aspect-ratio:300/380;transform:rotate(-8deg)}span{position:relative;display:block;width:100%;height:100%;will-change:transform}canvas{filter:drop-shadow(0 2px 1px #1723312b)}span:after{content:"";position:absolute;inset:4%;background:radial-gradient(ellipse 72% 88% at var(--x) var(--y),#fff6,transparent 88%);mix-blend-mode:soft-light}',
  );
  const card = $('span');
  alpinePrint($('canvas'));
  let x = -0.24,
    y = -0.12,
    tx = 0,
    ty = 0;
  on(layer, 'pointermove', (e) => {
    const r = layer.getBoundingClientRect();
    tx = (2 * (e.clientX - r.left)) / r.width - 1;
    ty = (2 * (e.clientY - r.top)) / r.height - 1;
    state.wake();
  });
  const reset = () => {
    tx = ty = 0;
    state.wake();
  };
  on(layer, 'pointerleave', reset);
  on(layer, 'pointercancel', reset);
  on($('button'), 'click', () => {
    tx = tx > 0 ? -0.8 : 0.8;
    ty = -0.48;
    state.wake();
  });
  return {
    frame(dt) {
      const a = 1 - Math.exp(-dt * 10);
      x += (tx - x) * a;
      y += (ty - y) * a;
      const pose = tiltPose(state.reduce ? 0 : x, state.reduce ? 0 : y, p.angle);
      card.style.transform = pose.transform;
      card.style.filter =
        'drop-shadow(' + pose.shadowX + 'px ' + pose.shadowY + 'px 14px #11233135)';
      card.style.setProperty('--x', pose.lightX + '%');
      card.style.setProperty('--y', pose.lightY + '%');
      return Math.abs(tx - x) + Math.abs(ty - y) > 0.001;
    },
  };
}

// Measure the stationary wrapper, not its transformed child. Input is normalized to [-1, 1].
// artwork.style.transform = tiltPose(x, y).transform
function tiltPose(x, y, degrees = 14, perspective = 920) {
  const u = Math.max(-1, Math.min(1, x)),
    v = Math.max(-1, Math.min(1, y));
  return {
    transform:
      'perspective(' +
      perspective +
      'px) rotateX(' +
      -v * degrees +
      'deg) rotateY(' +
      u * degrees +
      'deg)',
    lightX: 50 + 38 * u,
    lightY: 50 + 38 * v,
    shadowX: -12 * u,
    shadowY: 18 - 10 * v,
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
