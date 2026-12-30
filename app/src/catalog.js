import { cover } from './covers.js';
import { contentItems } from './content-catalog.js';

export const topics = [
  {
    slug: 'documents',
    zh: '文档管理',
    href: '/pdf/',
    categories: ['工具'],
    short: 'PDF 合并、拆分与转换',
    keywords: '压缩 图片 签名 OCR 加密 编辑 word',
  },
  {
    slug: 'interfaces',
    zh: '动效实验室',
    categories: ['互动', '学习'],
    short: '动效试玩、调参与源码',
    shortcuts: [
      ['all', '界面示例', '界面示例 UI Lab'],
      ['pointer', '指针与触感', '透视倾斜 磁吸反馈 萤火互动 指针与触感'],
      ['layout', '展开与布局', '卡片展开 错峰入场 折叠过渡 展开与布局'],
      ['controls', '滑动选中态', '滑动选中态 控件 列表间距'],
      ['text', '文字揭示', '文字揭示'],
    ],
    keywords:
      'motion primitives 弹簧 雾团 谐波 背景 动效图谱 atlas 列表重排 源码 卡片 磁吸 透视 展开 折叠 滑动 倾斜',
  },
  {
    slug: 'discover',
    zh: '拆一包',
    categories: ['互动'],
    short: '随机发现站内作品、历史名人与游戏',
    keywords: '抽卡 箔面 cards-css 全息 卡包',
  },
  {
    slug: 'ielts',
    hidden: true,
    zh: '学习',
    categories: ['学习'],
    short: '口语计时、ZYZ 的雅思',
    keywords: '雅思 雅思练习室 ielts 英语 考试',
  },
  {
    slug: 'games',
    zh: '小游戏与玩具',
    categories: ['互动'],
    short: '能力挑战、Mote 微灵、翻牌配对',
    keywords: '游戏 记忆 反应力 打字 目标追击 数字 词汇 顺序 追光 Mote 微灵 猫咪 光标 鼠标',
  },
  {
    slug: 'downloads',
    zh: '小工具下载',
    categories: ['工具', '我的作品'],
    short: '视频下载、音频转换与桌面工具',
    keywords: '播放器 音乐 抖音 GitHub 桌面 SparkKeeper 视频 下载 X Twitter B站 哔哩哔哩 NCM MP3 FLAC WAV 音频 转换',
  },
];
export const visibleTopics = topics.filter(topic => !topic.hidden);
const categories = ['全部', ...new Set(contentItems.flatMap((topic) => topic.categories))];
const state = { category: '全部', search: '', layout: 'grid' };
const icons = {
  grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  list: '<path d="M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
};
export const icon = (name) =>
  `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none">${icons[name]}</svg>`;

export function entry({ slug, href, zh, short, art = slug }) {
  return `<a class="entry" href="${href ?? '#/' + slug}" data-topic="${slug}">
    ${cover(art)}
    <span class="entry-copy"><strong>${zh}</strong><span>${short}</span></span>
    ${icon('arrow')}
  </a>`;
}

function contentEntry({href,zh,short,mark,categories}) {
 return `<a class="entry content-entry" href="${href}" data-kind="${categories[0]}"><span class="content-mark" aria-hidden="true">${mark}</span><span class="entry-copy"><strong>${zh}</strong><span>${short}</span></span>${icon('arrow')}</a>`;
}
export function directory() {
  return `<dialog class="directory" aria-label="内容搜索">
    <div class="shelf-head">
      <label class="search">${icon('search')}<input type="search" aria-label="搜索内容" placeholder="搜索游戏、动效、工具…" autocomplete="off"></label><button data-dismiss aria-label="关闭目录">×</button>
    </div>
    <div class="toolbar">
      <nav aria-label="内容分类" class="filters">
        ${categories.map((c) => `<button type="button" data-category="${c}">${c}</button>`).join('')}
      </nav>
      <div class="layouts" role="group" aria-label="显示方式">
        ${['grid', 'list'].map((k) => `<button type="button" data-layout="${k}" aria-label="${k === 'grid' ? '网格' : '列表'}视图">${icon(k)}</button>`).join('')}
      </div>
    </div>
    <section class="collection" aria-label="内容">${contentItems.map(contentEntry).join('')}</section>
    <p class="result" role="status"></p>
    <button type="button" class="clear-search" hidden>查看全部</button>
  </dialog>`;
}

export function setupDirectory(app) {
  const root = app.querySelector('.directory');
  const open = (event) => {
    const all = event?.currentTarget?.dataset.index === 'all';
    if (all) {
      state.category = '全部';
      state.search = search.value = '';
      update();
    }
    // Browsing the full index should not pop up the mobile keyboard.
    search.autofocus = !all;
    const selected = root.querySelector('[data-category][aria-pressed=true]');
    selected.autofocus = all;
    root.showModal();
    if (all) {
      root.scrollTop = 0;
      selected.focus({ preventScroll: true });
    } else {
      search.focus();
      search.select();
    }
    selected.autofocus = false;
  };
  app.querySelectorAll('[data-index]').forEach((button) => (button.onclick = open));
  root.querySelector('[data-dismiss]').onclick = () => root.close();
  root.onclick = (e) => {
    if (e.target.closest('a')) root.close();
    if (e.target !== root) return;
    const bounds = root.getBoundingClientRect();
    if (
      e.clientX < bounds.left ||
      e.clientX > bounds.right ||
      e.clientY < bounds.top ||
      e.clientY > bounds.bottom
    )
      root.close();
  };
  const search = root.querySelector('[type=search]');
  const grid = root.querySelector('.collection');
  const filters = root.querySelectorAll('[data-category],button[data-layout]');
  const entries = Array.from(grid.children);
  const clear = root.querySelector('.clear-search');
  const controller = new AbortController();
  search.value = state.search;
  function update(animate = false) {
    const before = animate ? entries.map((el) => el.getBoundingClientRect()) : [];
    grid.dataset.layout = state.layout;
    filters.forEach((button) =>
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.category === state.category || button.dataset.layout === state.layout),
      ),
    );
    const query = state.search.toLowerCase().trim();
    let count = 0;
    entries.forEach((el, i) => {
      const { zh, categories, short, keywords, slug, shortcuts } = contentItems[i];
      const target =
        query &&
        !zh.toLowerCase().includes(query) &&
        shortcuts?.find(([, , terms]) => terms.toLowerCase().includes(query));
      if (shortcuts) {
        el.href = '#/' + slug + (target ? '?filter=' + target[0] : '');
        el.querySelector('strong').textContent = target ? target[1] : zh;
        el.querySelector('.entry-copy span').textContent = target ? zh : short;
      }
      el.hidden =
        (state.category !== '全部' && !categories.includes(state.category)) ||
        (!target && ![zh, short, keywords, slug, ...categories].join(' ').toLowerCase().includes(query));
      if (!el.hidden) count++;
    });
    root.querySelector('.result').textContent = count ? '' : '这个分类里没有匹配的内容';
    clear.hidden = count > 0;
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const after = entries.map((el) => el.getBoundingClientRect());
    let order = 0;
    entries.forEach((el, i) => {
      el.getAnimations().forEach((animation) => animation.cancel());
      if (el.hidden) return;
      const dx = before[i].left - after[i].left,
        dy = before[i].top - after[i].top;
      const move = before[i].width && before[i].width === after[i].width && Math.hypot(dx, dy) > 2;
      el.animate(
        [
          {
            transform: move
              ? `translate(${dx}px,${dy}px) rotate(-4deg)`
              : 'perspective(800px) rotateX(-36deg) translateY(22px)',
            opacity: move ? 1 : 0.25,
          },
          { transform: 'none', opacity: 1 },
        ],
        {
          duration: 370,
          delay: Math.min(order++, 6) * 32,
          easing: 'cubic-bezier(.2,.78,.22,1)',
          fill: 'backwards',
        },
      );
    });
  }
  update();
  search.oninput = () => {
    state.search = search.value;
    update();
  };
  filters.forEach(
    (button) =>
      (button.onclick = () => {
        if (button.dataset.category) state.category = button.dataset.category;
        else state.layout = button.dataset.layout;
        update(true);
      }),
  );
  clear.onclick = () => {
    state.category = '全部';
    state.search = search.value = '';
    update(true);
    search.focus();
  };
  document.addEventListener(
    'keydown',
    (event) => {
      if (
        event.key === '/' &&
        !event.target.closest('input,textarea,[contenteditable]') &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        event.preventDefault();
        if (!document.querySelector('dialog[open]')) open();
      }
      if (event.key === 'Enter' && event.target === search && !event.isComposing) {
        event.preventDefault();
        entries.find((el) => !el.hidden)?.click();
      }
    },
    { signal: controller.signal },
  );
  return () => {
    controller.abort();
    root.close();
  };
}
