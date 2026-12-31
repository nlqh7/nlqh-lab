import { icon } from './atlas-icons.js';
import { favorites, loadEffect, readAtlas } from './atlas.js';
import './gallery.css';

const order = [
  'harmonic',
  'spring',
  'counter',
  'dock',
  'fusion',
  'reveal',
  'orbit',
  'edge',
  'mist',
  'flip',
  'scramble',
  'indicator',
];
const state = { query: '', group: '全部', scroll: 0, active: null };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function studioHead(stamp, samples = false) {
  const switcher = samples
    ? '<a class="to-samples to-atlas" href="#/interfaces">← 动效总览</a>'
    : `<a class="to-samples" href="#/interfaces?filter=all">界面示例 ${icon('expand')}</a>`;
  return `<div class="studio-head">
      <div class="hub-intro"><h1>${stamp}动效实验室</h1>
        <span aria-hidden="true">${samples ? 'UI Lab' : 'Motion Lab'}<svg viewBox="0 0 80 60"><path d="M22 45C40 30 6 26 22 42S37 16 21 31S53 36 29 22S31 56 39 33S5 30 26 39M50 20L64 7M55 30L73 26M39 15l3-11"/></svg></span>
      </div>
      <div class="studio-tools"><a class="back-link" href="#/"><span aria-hidden="true">←</span> 返回首页</a>
        <a class="back-link" href="/exhibitions/art-wall/index.html">绘画漫游</a>
        ${switcher}
      </div>
    </div>`;
}

export function galleryPage(stamp) {
  return `<main class="playroom" id="main-content">
    ${studioHead(stamp)}
    <div class="studio-controls">
      <nav aria-label="动效分类"></nav>
      <label>${icon('search')}<input type="search" autocomplete="off" placeholder="搜索动效" aria-label="搜索动效"></label>
    </div>
    <section class="playwall" aria-label="动效总览" aria-busy="true"></section>
    <p class="studio-empty" hidden>没有匹配的动效 <button>查看全部</button></p>
    <a class="studio-index" href="/motion/registry.json" target="_blank" rel="noopener">${icon('code')} Agent 索引 ↗</a>
  </main>`;
}

export function setupGallery(app) {
  const main = app.querySelector('.playroom');
  const wall = main.querySelector('.playwall');
  const filters = main.querySelector('nav');
  const input = main.querySelector('input');
  const empty = main.querySelector('.studio-empty');
  const controller = new AbortController(),
    { signal } = controller;
  const instances = new Map();
  let items = [];
  const visible = new Set(), pending = new Set();
  const watch = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          visible.add(entry.target);
          start(entry.target);
        } else {
          visible.delete(entry.target);
          instances.get(entry.target)?.destroy();
          instances.delete(entry.target);
        }
    },
    { rootMargin: '140px' },
  );
  async function start(host) {
    if (pending.has(host) || instances.has(host)) return;
    pending.add(host);
    const item = items.find((r) => r.id === host.dataset.art);
    try {
      const { code } = await loadEffect(item, signal);
      if (signal.aborted || !visible.has(host)) return;
      const fx = code.mount(host);
      instances.set(host, fx);
    } catch {
      if (signal.aborted) return;
      host.innerHTML = '<button>重新加载</button>';
      host.querySelector('button').onclick = () => {
        host.replaceChildren();
        start(host);
      };
    } finally { pending.delete(host); }
  }
  function show(animate) {
    const q = input.value.trim().toLowerCase();
    state.query = input.value;
    for (const b of filters.children) b.setAttribute('aria-pressed', String(b.dataset.group === state.group));
    let count = 0;
    items.forEach((r, i) => {
      const tile = wall.children[i];
      tile.hidden =
        !(
          state.group === '全部' ||
          r.group === state.group ||
          (state.group === '收藏' && favorites.has(r.id))
        ) || ![r.name, r.id, r.en, r.keywords, r.group].join(' ').toLowerCase().includes(q);
      if (!tile.hidden) {
        if (animate && !reduced.matches)
          tile.animate(
            [
              { opacity: 0.3, transform: 'translateY(14px)' },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 310,
              delay: Math.min(5, count) * 34,
              fill: 'backwards',
              easing: 'cubic-bezier(.2,.8,.22,1)',
            },
          );
        count++;
      }
    });
    wall.classList.toggle('narrowed', count !== items.length);
    empty.hidden = count > 0;
  }
  input.value = state.query;
  input.oninput = () => show(false);
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      wall.querySelector('article:not([hidden]) a')?.click();
    }
  };
  filters.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state.group = b.dataset.group;
    show(true);
  };
  empty.querySelector('button').onclick = () => {
    input.value = '';
    state.group = '全部';
    show(true);
  };
  wall.onclick = (e) => {
    const link = e.target.closest('a');
    if (link) {
      state.active = link.closest('article').dataset.tile;
      state.scroll = scrollY;
    }
  };
  readAtlas(signal)
    .then((rows) => {
      if (signal.aborted) return;
      items = rows.sort((a, b) => (order.includes(a.id)?order.indexOf(a.id):order.length) - (order.includes(b.id)?order.indexOf(b.id):order.length));
      filters.innerHTML = ['全部', ...new Set(items.map((r) => r.group)), '收藏']
        .map((g) => `<button data-group="${g}">${g === '收藏' ? icon('star') : ''}${g}</button>`)
        .join('');
      wall.innerHTML = items
        .map(
          (r, i) => `<article data-tile="${r.id}">
      <div class="play-surface" data-art="${r.id}"></div>
      <a href="#/interfaces?effect=${r.id}" aria-label="${r.name}，调参与源码">
        <span><small>${String(i + 1).padStart(2, '0')}</small>${r.name}</span>
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>
      </a>
      <span class="play-hint">${r.hint}</span>
    </article>`,
        )
        .join('');
      show(false);
      wall.setAttribute('aria-busy', 'false');
      for (const el of wall.querySelectorAll('.play-surface')) watch.observe(el);
      if (state.active) {
        const last = wall.querySelector(`[data-tile="${state.active}"] a`);
        scrollTo({ top: state.scroll, behavior: 'instant' });
        last?.focus({ preventScroll: true });
        state.active = null;
      }
    })
    .catch(() => {
      if (!signal.aborted) wall.innerHTML = '<a href="">加载失败，刷新重试</a>';
    });
  return () => {
    controller.abort();
    watch.disconnect();
    instances.forEach((fx) => fx.destroy());
    instances.clear();
  };
}
