import { coastalWind } from './coastal-wind.js';
import { topics, visibleTopics, icon } from './catalog.js';
import './coast.css';

// Slots are coordinates in the sticker sheet, independent of catalog order.
const pins = ['documents', 'interfaces', 'discover', 'ielts', 'games', 'downloads'];
export function stamp(slug) {
  const i = pins.indexOf(slug);
  return i < 0
    ? ''
    : `<span aria-hidden="true" class="stamp" style="background-position:${(i % 3) * 50}% ${i > 2 ? 100 : 0}%"></span>`;
}
const plane = `<svg viewBox="0 0 66 44" width="66" height="44" aria-hidden="true" fill="currentColor">
<path d="M1 38C28 43 28 21 17 26C9 31 26 45 40 23" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 5" stroke-linecap="round" fill="none"/>
<path d="M20 14 64 2 48 33 38 22 57 7 33 19Z"/><path d="M34 21 45 14 36 22 36 29Z" opacity=".8"/></svg>`;
const sun = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
<g class="sun"><circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/></g>
<path class="moon" d="M20.5 14A8.9 8.9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg>`;

export function header(landing) {
  return `<header class="site-header">
    <a class="brand" href="#/" aria-label="NLQH Lab 首页">${plane}${landing ? '' : 'NLQH Lab'}</a>
    <nav class="main-nav" aria-label="主导航">
    ${landing ? `<button type="button" data-light>${sun}</button>` : `<a href="/pdf/">文档管理</a>`}
    <button class="site-mote-toggle" data-site-mote-toggle type="button" aria-label="猫咪光标" title="猫咪光标" aria-pressed="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 13V5l6 4 5 0 6-4v8a8.5 8.5 0 0 1-17 0Z"/><circle cx="9" cy="13" r="1.1" fill="currentColor"/><circle cx="15" cy="13" r="1.1" fill="currentColor"/></svg></button>
    <a href="https://github.com/nlqh7" target="_blank" rel="noopener noreferrer" aria-label="我的 GitHub">GitHub <span aria-hidden="true">↗</span></a>
    <button type="button" data-index="${landing ? 'search' : 'all'}" class="open-index" aria-label="搜索全部内容">${icon('search')}<span>${landing ? '搜索' : '全部内容'}</span><kbd>/</kbd></button>
    </nav>
  </header>`;
}

const signature = `<svg class="signature" viewBox="0 0 191 140" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
<path pathLength="1" d="M14 67C39 78 88 5 72 6C52 6 29 104 7 104C1 104 8 92 25 95Q73 106 86 99"/>
<path pathLength="1" d="M106 72C109 51 71 65 72 88C73 108 101 78 106 65C103 76 96 96 109 91Q139 77 154 25C161 0 132 27 122 86C143 49 167 53 151 74C134 96 112 80 141 80Q164 80 179 59"/>
<path pathLength="1" d="M45 123Q110 102 168 107" stroke-width="4"/>
</svg>`;

export function coast(returning) {
  const shortcuts = pins.filter(slug => visibleTopics.some(topic => topic.slug === slug)).map((slug, i) => {
    const { zh, href, short } = topics.find((t) => t.slug === slug);
    return `<a data-entry="${slug}" href="${href ?? '#/' + slug}" style="--i:${i}">
      <span class="dock-tip">${short}</span>${stamp(slug)}<span>${zh}</span>
    </a>`;
  });
  return `<main class="coast" data-return="${returning}" id="main-content">
    <div class="horizon" aria-hidden="true"><img src="/coast.webp" fetchpriority="high" alt=""><img data-src="/starlight.webp" fetchpriority="low" alt=""></div>
    <canvas aria-hidden="true"></canvas>
    <div class="wordmark">
      <h1 aria-label="NLQH Lab">NLQH${signature}</h1>
      <p>这里收藏我喜欢的东西，也展示我做的作品。</p>
      <button type="button" data-index="all">全部内容 ${icon('arrow')}</button>
    </div>
    <nav class="dock" aria-label="常用专题">${shortcuts.join('')}</nav>
  </main>`;
}

let dark = false;
export function setupCoast(root) {
  const light = root.querySelector('[data-light]');
  const canvas = root.querySelector('.coast canvas');
  const ctx = canvas.getContext('2d');
  const smallMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const opts = { signal: controller.signal };
  let width,
    height,
    frame,
    previous = 0,
    blendUntil = 0,
    wind = 0;
  function paintScene() {
    root.dataset.sky = dark ? 'night' : 'day';
    light.setAttribute('aria-label', dark ? '切换到白昼' : '切换到星夜');
    light.title = light.ariaLabel;
  }
  // Only request the full night image after the visitor chooses night mode (including returning to a chosen mode).
  if (dark) {
    const night = root.querySelector('.horizon img:last-child');
    if (!night.getAttribute('src')) night.src = night.dataset.src;
  }
  paintScene();
  const dayImage = root.querySelector('.horizon img:first-child');
  const markDayReady = () => { if (dayImage.naturalWidth) root.dataset.coastReady = 'true'; };
  dayImage.addEventListener('load', markDayReady, opts);
  markDayReady();
  const dock = root.querySelector('.dock');
  // Keep hover hints above the horizontal scrollport rather than inside its clipping box.
  const coastStage = root.querySelector('.coast');
  const floatingTip = document.createElement('span');
  floatingTip.className = 'dock-tip dock-floating-tip';
  floatingTip.setAttribute('aria-hidden', 'true');
  coastStage.append(floatingTip);
  let tipAnchor = null;
  const hideTip = () => { tipAnchor = null; floatingTip.classList.remove('is-visible'); };
  const positionTip = () => {
    if (!tipAnchor) return;
    const anchorBox = tipAnchor.getBoundingClientRect();
    const dockBox = dock.getBoundingClientRect();
    const stageBox = coastStage.getBoundingClientRect();
    if (anchorBox.right <= dockBox.left || anchorBox.left >= dockBox.right) { hideTip(); return; }
    const center = anchorBox.left + anchorBox.width / 2 - stageBox.left;
    const left = Math.max(10, Math.min(stageBox.width - floatingTip.offsetWidth - 10, center - floatingTip.offsetWidth / 2));
    const top = Math.max(10, anchorBox.top - stageBox.top - floatingTip.offsetHeight - 30);
    floatingTip.style.left = `${left}px`;
    floatingTip.style.top = `${top}px`;
    floatingTip.style.setProperty('--tip-arrow-x', `${Math.max(14, Math.min(floatingTip.offsetWidth - 14, center - left))}px`);
  };
  const showTip = anchor => {
    if (!anchor || !matchMedia('(hover: hover)').matches) return;
    tipAnchor = anchor;
    floatingTip.textContent = anchor.querySelector('.dock-tip').textContent;
    positionTip();
    floatingTip.classList.add('is-visible');
  };
  const anchorOf = target => target instanceof Element ? target.closest('a[data-entry]') : null;
  dock.addEventListener('pointerover', event => {
    const anchor = anchorOf(event.target);
    if (anchor && anchor !== tipAnchor && event.pointerType !== 'touch') showTip(anchor);
  }, opts);
  dock.addEventListener('pointerout', event => {
    if (tipAnchor && anchorOf(event.relatedTarget) !== tipAnchor && !tipAnchor.matches(':focus-visible')) hideTip();
  }, opts);
  dock.addEventListener('focusin', event => { const anchor = anchorOf(event.target); if (anchor?.matches(':focus-visible')) showTip(anchor); }, opts);
  dock.addEventListener('focusout', event => { if (anchorOf(event.relatedTarget) !== tipAnchor) hideTip(); }, opts);
  dock.addEventListener('scroll', positionTip, { passive: true, signal: controller.signal });
  window.addEventListener('resize', positionTip, opts);
  const dockMeasure = () => { dock.dataset.overflow = String(dock.scrollWidth > dock.clientWidth + 2); };
  const dockObserver = new ResizeObserver(dockMeasure);
  dockObserver.observe(dock);
  dockMeasure();
  dock.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) >= Math.abs(event.deltaY) || event.ctrlKey || !event.deltaY) return;
    const max = dock.scrollWidth - dock.clientWidth;
    if (max <= 2) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? dock.clientWidth : 1);
    if (delta > 0 ? dock.scrollLeft < max - 1 : dock.scrollLeft > 1) {
      event.preventDefault();
      dock.scrollLeft += delta;
    }
  }, { passive: false, signal: controller.signal });
  light.onclick = async () => {
    const next = root.querySelector(dark ? '.horizon img:first-child' : '.horizon img:last-child');
    if (!next.getAttribute('src')) next.src = next.dataset.src;
    await next.decode().catch(() => {});
    if (!light.isConnected) return;
    blendUntil = performance.now() + 1250;
    dark = !dark;
    paintScene();
    wind = 1;
  };
  if (!ctx) return () => { controller.abort(); dockObserver.disconnect(); delete root.dataset.coastReady; };
  const nightSky = root.querySelector('.horizon img:last-child');
  const breeze = coastalWind(ctx, root.querySelector('.horizon img'));
  const brand = root.querySelector('.brand');
  brand.title = '放飞纸飞机';
  let flight;
  brand.addEventListener(
    'click',
    (event) => {
      if (smallMotion.matches || flight || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
        return;
      const bounds = brand.getBoundingClientRect();
      const mobile = width / height < 0.9;
      const high = height * (mobile ? 0.38 : 0.16);
      const x = width * (mobile ? 0.61 : 0.55);

      const points = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const curve = [
        'M',
        bounds.left + bounds.width * 0.7,
        bounds.top + bounds.height * 0.3,
        'C',
        x * 0.82,
        0,
        x * 0.65,
        high,
        x,
        high,
        'c',
        width * 0.18,
        0,
        width * 0.076,
        -height * 0.154,
        0,
        -height * 0.053,
        'S',
        width * 0.87,
        high + height * 0.13,
        width + 55,
        high - height * 0.15,
      ].join(' ');
      points.setAttribute('d', curve);
      const path = new Path2D(curve);
      flight = { path, points, length: points.getTotalLength(), start: performance.now() };
    },
    opts,
  );
  function launch(now) {
    const { points, path, length, start } = flight;
    const t = Math.min((now - start) / 2300, 1);
    const distance = length * (1 - (1 - t) ** 1.22);
    const head = points.getPointAtLength(distance);
    const next = points.getPointAtLength(distance + 2);
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 4);
    ctx.strokeStyle = '#fffdf2c9';
    ctx.lineWidth = 1.8;
    ctx.save();
    ctx.setLineDash([distance, length]);
    ctx.stroke(path);
    ctx.restore();
    ctx.translate(head.x, head.y);
    ctx.rotate(Math.atan2(next.y - head.y, next.x - head.x));
    const scale = (0.84 + 0.48 * Math.sin(t * Math.PI)) * Math.min(width / 550, 1);
    ctx.scale(scale, scale);
    ctx.shadowColor = '#24488a80';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#fffdf2';
    ctx.fill(new Path2D('M-22 -16L23 0 -22 17 -13 1Z'));
    ctx.fillStyle = '#b2d3fd';
    ctx.fill(new Path2D('M-13 1L23 0 -14 8Z'));
    ctx.restore();
    if (t === 1) flight = null;
  }
  const seeds = Array.from({ length: 40 }, () => [Math.random(), Math.random(), Math.random()]);
  const tau = 2 * Math.PI;
  // White gulls alternate flapping and gliding, and fly in loose formation.
  function gull(x, y, size, beat) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#fffdf1';
    ctx.beginPath();
    ctx.moveTo(-12, beat);
    ctx.quadraticCurveTo(-5, -4, 0, 0);
    ctx.quadraticCurveTo(5, -5, 12, beat - 2);
    ctx.quadraticCurveTo(6, beat * 0.3, 0, 3);
    ctx.quadraticCurveTo(-6, beat * 0.3, -12, beat);
    ctx.fill();
    ctx.restore();
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - previous < 30) return;
    previous = now;
    const t = now / 1000;
    wind *= 0.955;
    ctx.clearRect(0, 0, width, height);
    breeze.draw(t, now < blendUntil ? Number(getComputedStyle(nightSky).opacity) : Number(dark));
    if (flight) launch(now);
    if (dark) {
      const age = t % 8;
      if (age < 1.3) {
        ctx.save();
        const x = width * (0.63 - age * 0.38),
          y = height * (0.01 + age * 0.24);
        const tail = ctx.createLinearGradient(x, y, x + 110, y - 54);
        tail.addColorStop(0, '#fffde6');
        tail.addColorStop(1, '#fbffff00');
        ctx.globalAlpha = Math.sin((age * Math.PI) / 1.3);
        ctx.strokeStyle = tail;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 110, y - 54);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      for (let j = 0; j < 5; j++) {
        const u = (t * 0.025 + 0.45 + j * 0.026) % 1;
        const y =
          height *
          ((width <= 700 || width / height < 0.8 ? 0.43 : 0.122) +
            Math.sin(u * 8) * 0.029 +
            Math.sin(j * 5) * 0.023);
        gull(
          width * (1.1 - u * 1.2),
          y + Math.sin(t * 1.3 + j) * 6,
          (0.45 + j * 0.16) * Math.min(1, width / 700),
          -4 + Math.sin(t * 5 + j) * 5 * Math.max(0, Math.sin(t * 1.2 + j)),
        );
      }
    }
    seeds.forEach(([a, b, c], i) => {
      const x = width * ((a + t * (0.012 + c * 0.027)) % 1);
      const y = height * (0.97 - b * 0.54) + Math.sin(t * 1.7 + i) * 17;
      const pulse = Math.sin(i + t * 1.8);
      if (!dark && i > 14) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 2 + i);
      ctx.globalAlpha = 0.52 + pulse * 0.38;
      ctx.fillStyle = dark || i % 2 ? '#ffe474' : '#fffce7';
      if (dark) {
        ctx.shadowColor = '#ffd143';
        ctx.shadowBlur = 9;
      }
      const size = (dark ? 1.6 : 2.8) * (c + 0.42) * (1 + wind);
      ctx.beginPath();
      ctx.ellipse(0, 0, size, dark ? size : size * (0.5 + 0.35 * pulse), 0, 0, tau);
      ctx.fill();
      ctx.restore();
    });
  }
  function resize() {
    cancelAnimationFrame(frame);
    flight = null;
    const dpr = Math.min(devicePixelRatio, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    breeze.fit();
    if (!smallMotion.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }
  resize();
  window.addEventListener('resize', resize, opts);
  document.addEventListener('visibilitychange', resize, opts);
  smallMotion.addEventListener('change', resize, opts);
  return () => {
    controller.abort();
    dockObserver.disconnect();
    cancelAnimationFrame(frame);
    delete root.dataset.sky;
    delete root.dataset.coastReady;
  };
}
