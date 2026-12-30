// Motion Atlas · Morphing Dialog · dialog
// const fx = mount(emptyHost); fx.destroy() on unmount. Give the host an explicit height.
const defaults = {"duration":440};

function create({ view, on, state, p, $ }) {
  const cover = '<i aria-hidden="true"><b>Étude</b><small>NO. 08</small></i>';
  view(
    '<button class="open" aria-label="查看唱片 Étude"><em></em>' +
      cover +
      '</button><dialog aria-label="Étude 唱片详情">' +
      cover +
      '<footer><span>Étude <small>Side A · 03:48</small></span><button class="close" aria-label="关闭">×</button></footer></dialog>',
    'section{container-type:size;background:#ebe9e3}button.open{position:relative;width:min(46cqw,49cqh,246px);translate:-12% 0}i,em{display:block;aspect-ratio:1;box-shadow:0 12px 24px -10px #0b182f51,0 1px 3px #0002}em{position:absolute;inset:1%;translate:31% 0;border-radius:50%;background:radial-gradient(circle,#111 1%,#e4764d 1.4% 17%,transparent 17.5%),repeating-radial-gradient(circle,#ffffff17 0 .5px,transparent 1px 3px),conic-gradient(#0d1013,#44474a,#121316,#111,#434446,#101114);transition:translate .4s}.open:hover em{translate:45% 0}i{background:#123594;position:relative;isolation:isolate;overflow:hidden;container-type:inline-size;transform-origin:0 0;color:#fbf4d9;text-align:left}i:before{content:"";position:absolute;inset:33% -25% -80% -18%;border-radius:48%;background:repeating-radial-gradient(ellipse at 50% 100%,#f0eac9 0 1.1%,transparent 1.2% 2.5%);transform:rotate(28deg);z-index:-1}b{position:absolute;top:3%;left:6%;letter-spacing:-.065em;font:italic 26cqw Georgia}i small{position:absolute;right:6%;top:10%;font:4cqw monospace}dialog{position:fixed;inset:0;margin:auto;width:min(78vw,65dvh,430px);padding:0;border:0;background:transparent;overflow:visible;color:white}dialog::backdrop{background:#101318bd;backdrop-filter:blur(12px)}footer{display:flex;align-items:center;justify-content:space-between;padding:16px 0;font:600 20px system-ui}footer small{display:block;font:13px system-ui;color:#dfdfe5;margin-top:4px}.close{width:44px;height:44px;border-radius:50%;background:#ffffff20;font:25px system-ui}',
  );
  const dialog = $('dialog'),
    thumb = $('.open i'),
    big = $('dialog i');
  let run,
    closing = false;
  function play(reverse) {
    run?.cancel();
    if (!state.reduce)
      run = big.animate(
        sharedFrames(thumb.getBoundingClientRect(), big.getBoundingClientRect(), reverse),
        { duration: p.duration * (reverse ? 0.72 : 1), easing: 'cubic-bezier(.16,.83,.25,1)' },
      );
  }
  on($('.open'), 'click', () => {
    dialog.showModal();
    thumb.style.opacity = 0;
    play(false);
  });
  function close() {
    if (closing) return;
    closing = true;
    const finish = () => {
      dialog.close();
      thumb.style.opacity = 1;
      closing = false;
      thumb.parentElement?.focus({ preventScroll: true });
    };
    if (state.reduce) return finish();
    play(true);
    run.finished.then(finish, finish);
  }
  on(dialog, 'cancel', (e) => {
    e.preventDefault();
    close();
  });
  on(dialog, 'click', (e) => {
    if (e.target === dialog) close();
  });
  on($('.close'), 'click', close);
}

// FLIP a shared surface between two DOMRects. Set transform-origin to 0 0.
// cover.animate(sharedFrames(thumbRect,coverRect),{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'})
function sharedFrames(from, to, reverse = false) {
  const tx = from.left - to.left,
    ty = from.top - to.top;
  const sx = from.width / Math.max(1, to.width),
    sy = from.height / Math.max(1, to.height);
  const frames = [
    { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(' + sx + ',' + sy + ')' },
    { transform: 'none' },
  ];
  return reverse ? frames.reverse() : frames;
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
