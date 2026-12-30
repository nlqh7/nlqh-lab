import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import './style.css';
import { discoveryPage, setupDiscovery } from './discovery.js';
import { motionLab, setupMotionLab } from './motion-lab.js';

import { directory, setupDirectory, topics } from './catalog.js';
import { coast, setupCoast, header, stamp } from './coast.js';
import './rooms.css';
import { galleryPage, setupGallery } from './gallery.js';
import { atlasPage, setupAtlas, isAtlas, isGallery } from './atlas.js';
import { heading, toolItem, ieltsPage, setupTimer, gamesPage, setupMatch, standaloneGamePage, setupStandaloneGame } from './activities.js';
import { mediaEntries, videoPage, audioPage, setupVideo, setupAudio } from './media-tools.js';
import { setupSiteMote } from './site-mote.js';
import { featuredGames } from './content-catalog.js';
import { benchmarkTests, benchmarkPage, setupBenchmark, setupBenchmarkShelf } from './benchmark.js';

const downloads = [
  {
    art: 'fire',
    name: '火花',
    zh: 'SparkKeeper',
    status: 'Windows x64 · v1.0.9',
    description: '桌面端抖音续火花工具，支持定时任务。',
    links: [
      {
        label: '下载 Windows 安装包',
        url: 'https://github.com/nlqh7/douyin-auto-fire/releases/download/v1.0.9/SparkKeeper-1.0.9-win-x64.exe',
      },
      { label: '版本说明', url: 'https://github.com/nlqh7/douyin-auto-fire/releases/tag/v1.0.9' },
      { label: '查看源码', url: 'https://github.com/nlqh7/douyin-auto-fire' },
    ],
  },
  {
    art: 'radio',
    name: 'Mineradio Aurora',
    zh: '桌面音乐播放器',
    status: '源码版',
    description: 'Mineradio 的个人改版，加入 Wallpaper Engine 壁纸背景和桌面透传模式。',
    links: [
      { label: '下载源码 ZIP', url: 'https://github.com/nlqh7/Mineradio-Aurora/archive/refs/heads/main.zip' },
      { label: '查看源码与运行说明', url: 'https://github.com/nlqh7/Mineradio-Aurora' },
    ],
  },
];

const app = document.querySelector('#app');
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderedPath,
  leaveRoute,
  lastEntry,
  homeScroll = 0;

const footer = `<footer class="site-footer">
  <a href="#/">NLQH Lab</a>
  <button type="button" data-action="top">回到顶部 ↑</button>
</footer>`;

function fireflyStage() {
  return `<section class="firefly-stage night" tabindex="0" aria-label="萤火互动" aria-describedby="firefly-guide">
    <div aria-hidden="true" class="firefly-drift">${Array.from({ length: 20 }, (_, i) => `<i style="left:${(i * 47 + 9) % 99}%;top:${((i * 31 + 11) % 54) + 37}%;animation-delay:-${i * 0.67}s"></i>`).join('')}</div>
    <div class="firefly-scene firefly-warm" aria-hidden="true"></div>
    <p id="firefly-guide">移动指针、触摸或用方向键点亮萤火</p>
  </section>`;
}

function currentPath() {
  const path = location.hash.slice(1).split('?')[0];
  if (!path || path === 'top') return '/';
  if (path === '/games/firefly') {
    history.replaceState(history.state, '', '#/interfaces?filter=pointer&sample=light');
    return '/interfaces';
  }
  return path === '/projects' ? '/downloads' : path;
}

function renderRoute(focus = false) {
  const path = currentPath();
  leaveRoute?.();
  leaveRoute = undefined;
  if (path === '/documents' || path === '/pdf-merge') {
    location.replace(path === '/documents' ? '/pdf/' : '/pdf/merge-pdf');
    return;
  }
  const topic = topics.find((t) => '/' + t.slug === path);
  const detail = path.startsWith('/games/');
  const benchmark = benchmarkTests.find(t => path === '/games/' + t.id);
  const standalone = featuredGames.find(g=>g.href === '#' + path);
  const mediaDetail = path.startsWith('/downloads/');
  const title =
    (path === '/interfaces' && !isGallery() && !isAtlas() ? '界面示例 · 动效实验室' : topic?.zh) ?? benchmark?.title ?? standalone?.title ??
    ({
      '/': '收藏与作品',
      '/games/match': '翻牌配对',
      '/downloads/video': '视频下载',
      '/downloads/audio': '音频转换',
      '/exam': '政治刷题',
      '/career': '求职工具',
    }[path] ||
      '页面不存在');
  const edition = { games: 'Arcade', ielts: 'Study', downloads: 'Downloads' }[topic?.slug];
  const page = (body) => `<main class="hub-main" id="main-content">
    ${detail ? heading(title, '#/games', '小游戏与玩具') : mediaDetail ? heading(title, '#/downloads', '小工具下载') : heading(title, '#/', '返回首页', stamp(topic?.slug), edition)}${body}</main>`;
  let content, setup;
  switch (path) {
    case '/':
      content = coast(focus);
      setup = setupCoast;
      break;
    case '/discover':
      content = discoveryPage();
      setup = setupDiscovery;
      break;
    case '/interfaces':
      if (isGallery()) {
        content = galleryPage(stamp(topic.slug));
        setup = setupGallery;
      } else if (isAtlas()) {
        content = atlasPage(stamp(topic.slug));
        setup = setupAtlas;
      } else {
        content = motionLab(fireflyStage(), stamp(topic.slug));
        setup = setupMotionLab;
      }
      break;
    case '/games':
      content = page(gamesPage(stamp));
      setup = setupBenchmarkShelf;
      break;
    case '/games/match':
      content = page(
        '<section class="match"><div class="score"><span role="status"></span><button class="tool-action" data-deal>重新发牌</button></div><div class="board"></div></section>',
      );
      setup = (root) => setupMatch(root, topics.slice(0, 6));
      break;
    case '/ielts':
      content = page(ieltsPage());
      setup = setupTimer;
      break;
    case '/downloads':
      content = page(`<div class="tool-list tool-shelf">${mediaEntries()}${downloads.map(toolItem).join('')}</div>`);
      break;
    case '/downloads/video':
      content = page(videoPage());
      setup = setupVideo;
      break;
    case '/downloads/audio':
      content = page(audioPage());
      setup = setupAudio;
      break;
    case '/exam':
    case '/career':
      content = page('<p>筹备中</p>');
      break;
    default:
      if (standalone) {
        content = page(standaloneGamePage(standalone));
        setup = setupStandaloneGame;
      } else if (benchmark) {
        content = page(benchmarkPage(benchmark));
        setup = root => setupBenchmark(root, benchmark);
      } else content = page('<a class="primary-link" href="#/">查看全部专题 →</a>');
  }
  const landing = path === '/';
  app.dataset.room = path.split('/')[1] || 'coast';
  app.innerHTML =
    path === '/discover' ? content : header(landing) + content + (landing ? '' : footer) + directory();
  const cleanup = setup?.(app);
  const close = path !== '/discover' && setupDirectory(app);
  leaveRoute = () => {
    cleanup?.();
    if (close) close();
  };
  const stopFirefly = setupFirefly();
  const previousCleanup = leaveRoute;
  leaveRoute = () => { stopFirefly?.(); previousCleanup?.(); };
  document.title = `${title} — NLQH Lab`;
  renderedPath = path;
  const current = Array.from(app.querySelectorAll('.main-nav a')).find((link) => link.hash === '#' + path);
  current?.setAttribute('aria-current', 'page');
  if (focus) {
    const source =
      path === '/' &&
      Array.from(app.querySelectorAll('[data-entry]')).find(
        (el) => el.dataset.entry === lastEntry && !el.hidden && el.getClientRects().length,
      );
    scrollTo({ top: source ? homeScroll : 0, behavior: 'instant' });
    const target = source || app.querySelector('h1');
    if (target.matches('h1')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}

function routeViewTransition(update) {
  const turn = document.startViewTransition(update);
  turn.ready.catch(error => {
    if (error?.name !== 'AbortError' && !String(error?.message).includes('Transition was skipped')) console.error(error);
  });
  return turn;
}

function transitionToRoute() {
  const path = currentPath();
  if (path === renderedPath) {
    if (path === '/interfaces' && !(app.querySelector('.atlas') && isAtlas())) {
      if (!document.startViewTransition || reduceMotion()) renderRoute(true);
      else {
        const html = document.documentElement;
        const switcher = isAtlas() ? null : app.querySelector('.studio-tools .to-samples');
        const origin = switcher?.getBoundingClientRect();
        const switching =
          origin &&
          origin.bottom > 0 &&
          origin.top < innerHeight &&
          Boolean(app.querySelector('.motion-workbench')) === isGallery();
        html.dataset.scene = switching ? 'switch-wall' : 'studio';
        html.dataset.direction = 'in';
        if (switching) {
          html.style.setProperty('--switch-x', origin.left + origin.width / 2 + 'px');
          html.style.setProperty('--switch-y', origin.top + origin.height / 2 + 'px');
        }
        // Keep the selected live sample in view as it opens into the editor.
        const sample =
          isAtlas() &&
          Array.from(app.querySelectorAll('.playwall a')).find((link) => link.hash === location.hash)
            ?.parentElement;
        if (sample) sample.style.viewTransitionName = 'live-sample';
        let destination;
        const turn = routeViewTransition(() => {
          renderRoute(true);
          if (sample) {
            destination = app.querySelector('.exhibit');
            if (destination) destination.style.viewTransitionName = 'live-sample';
          }
        });
        turn.finished.finally(() => destination?.style.removeProperty('view-transition-name'));
      }
    }
    return;
  }
  const returning = path === '/' || (path === '/games' && renderedPath.startsWith('/games/'));
  const theme = (returning ? renderedPath : path).split('/')[1];
  if (!document.startViewTransition || reduceMotion()) {
    renderRoute(true);
    return;
  }
  const html = document.documentElement;
  html.dataset.scene = theme;
  html.dataset.direction = returning ? 'back' : 'in';
  // Only the selected sticker leaves the page during the scene change.
  const sticker = () => {
    const el =
      renderedPath === '/'
        ? app.querySelector(`.dock [data-entry="${theme}"] .stamp`)
        : app.querySelector('.hub-intro .stamp');
    if (el) el.style.viewTransitionName = 'traveller';
    return el;
  };
  if (
    !topics.some((t) => t.slug === theme) ||
    theme === 'discover' ||
    (path !== '/' && renderedPath !== '/')
  ) {
    routeViewTransition(() => renderRoute(true));
    return;
  }
  const from = sticker();
  let to;
  const turn = routeViewTransition(() => {
    renderRoute(true);
    to = sticker();
  });
  turn.finished.finally(() => {
    from?.style.removeProperty('view-transition-name');
    to?.style.removeProperty('view-transition-name');
  });
}

function setupFirefly() {
  const stage = document.querySelector('.firefly-stage');
  if (!stage) return;
  let x = 50;
  let y = 50;
  const setLight = (nextX, nextY) => {
    x = Math.min(100, Math.max(0, nextX));
    y = Math.min(100, Math.max(0, nextY));
    stage.style.setProperty('--light-x', `${x}%`);
    stage.style.setProperty('--light-y', `${y}%`);
    stage.classList.add('has-pointer');
  };
  let frame = 0, pointerX, pointerY;
  const moveLight = (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const rect = stage.getBoundingClientRect();
      if (rect.width && rect.height) setLight(((pointerX - rect.left) / rect.width) * 100, ((pointerY - rect.top) / rect.height) * 100);
    });
  };
  stage.addEventListener('pointermove', moveLight);
  stage.addEventListener('pointerdown', moveLight);
  stage.addEventListener('keydown', (event) => {
    if (event.target !== stage) return;
    const step = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[event.key];
    if (!step) return;
    event.preventDefault();
    setLight(x + step[0], y + step[1]);
  });
  return () => cancelAnimationFrame(frame);
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('hashchange', transitionToRoute);
app.addEventListener('click', (event) => {
  if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button !== 0) return;
  const anchor = event.target.closest('a[href^="#/"]');
  if (event.target.closest('[data-action="top"]') || anchor?.hash === location.hash) {
    event.preventDefault();
    scrollTo({ top: 0, behavior: reduceMotion() ? 'instant' : 'smooth' });
    app.querySelector('.brand')?.focus({ preventScroll: true });
    return;
  }
  if (anchor && renderedPath === '/') {
    lastEntry = anchor.dataset.entry || anchor.dataset.topic;
    homeScroll = scrollY;
  }
});
renderRoute();
setupSiteMote();
