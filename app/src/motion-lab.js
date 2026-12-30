import { studioHead } from './gallery.js';
import { cover } from './covers.js';
import './motion-lab.css';
import { revealText, staggerCards } from './motion-lab-effects.js';
import effectsSource from './motion-lab-effects.js?raw';

const [textSource, groupSource] = effectsSource.trim().split(/(?=export function)/);
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

function codeDetails(source, code) {
  return `<details class="motion-code">
    <summary>查看实现</summary>
    <pre><code>${code.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</code></pre>
    ${source ? `<a href="https://motion-primitives.com/docs/${source}" target="_blank" rel="noopener noreferrer">Motion Primitives 原例 <span aria-hidden="true">↗</span></a>` : ''}
  </details>`;
}

function choices(name, title, options, initial) {
  return `<fieldset class="motion-choices">
    <legend>${title}</legend>
    <div class="motion-segments" data-choice="${name}" style="--selected: ${options.findIndex(([value]) => value === initial)}">
      ${options
        .map(
          ([value, label]) => `<label>
        <input type="radio" name="${name}" value="${value}" ${value === initial ? 'checked' : ''}>
        <span>${label}</span>
      </label>`,
        )
        .join('')}
    </div>
  </fieldset>`;
}

const replay =
  '<button class="motion-replay" type="button" data-replay><span aria-hidden="true">↻</span> 重播</button>';

const samples = [
  {
    id: 'text',
    category: 'text',
    name: '文字揭示',
    actions: replay,
    render: () => `<div class="motion-stage motion-stage--text" data-stage>
      <p class="motion-specimen"><span data-line>Blue</span><span data-line><span>Hour</span></span></p>
    </div>${codeDetails('text-effect', textSource)}`,
    play: (panel) => revealText(panel.querySelectorAll('[data-line]')),
  },
  {
    id: 'group',
    category: 'layout',
    name: '错峰入场',
    actions: replay,
    render: () => `<div class="motion-stage motion-stage--group" data-stage>
      <div class="motion-cards">
        <a href="/pdf/" data-card>${cover('documents')}<span>文档管理</span></a>
        <a href="#/games" data-card>${cover('games')}<span>小游戏</span></a>
        <a href="#/downloads" data-card>${cover('downloads')}<span>下载</span></a>
      </div>
      ${choices(
        'stagger-preset',
        '入场方式',
        [
          ['fade', '淡入'],
          ['slide', '上移'],
          ['scale', '缩放'],
        ],
        'slide',
      )}
    </div>${codeDetails('animated-group', groupSource)}`,
    play: (panel) =>
      staggerCards(panel.querySelectorAll('[data-card]'), panel.querySelector('input:checked').value),
  },
  {
    id: 'selection',
    category: 'controls',
    name: '滑动选中态',
    render: () => `<div class="motion-stage motion-stage--selection" data-stage>
      ${choices(
        'display-density',
        '列表间距',
        [
          ['compact', '紧凑'],
          ['regular', '默认'],
          ['roomy', '宽松'],
        ],
        'regular',
      )}
      <ul class="motion-density" data-density="regular">
        <li><i></i>Morning Tide<time>03:24</time></li><li><i></i>Sea Glass<time>02:18</time></li><li><i></i>Afterglow<time>04:05</time></li>
      </ul>
    </div>${codeDetails(
      'animated-background',
      `.motion-segments::before {
  width: calc((100% - 8px) / 3);
  translate: calc(var(--selected) * 100%) 0;
  transition: translate 260ms cubic-bezier(.22, 1, .36, 1);
}

/* 选项改变时，把 --selected 设置为它的索引（0–2）。 */`,
    )}`,
  },
  {
    id: 'tilt',
    category: 'pointer',
    name: '透视倾斜',
    render: () => `<div class="motion-stage motion-stage--tilt" data-pointer="tilt">
      <button class="motion-tilt-card" type="button" aria-label="倾斜卡片，方向键调整角度">
        <span class="micro">NLQH　✦　AIR MAIL</span>
        <strong>Coastline</strong><span>↔　移动 · 触摸 · 方向键</span>
      </button>
    </div><a class="motion-reference" href="https://motion-primitives.com/docs/tilt" target="_blank" rel="noopener noreferrer">参考 Tilt ↗</a>`,
  },
  {
    id: 'magnetic',
    category: 'pointer',
    name: '磁吸反馈',
    render: () => `<div class="motion-stage motion-stage--magnetic" data-pointer="magnetic">

      <button class="motion-magnet" type="button" aria-label="触发磁吸回弹">靠近一点<span aria-hidden="true">↗</span></button>
    </div><a class="motion-reference" href="https://motion-primitives.com/docs/magnetic" target="_blank" rel="noopener noreferrer">参考 Magnetic ↗</a>`,
  },
  {
    id: 'dialog',
    category: 'layout',
    name: '卡片展开',
    render: () => `<div class="motion-stage motion-stage--dialog">
      <button type="button" class="motion-note" data-open-note>
        <span class="micro">海岸邮局</span><strong>Dear You,</strong><span>拆信 <span aria-hidden="true">↗</span></span>
      </button>
      <dialog class="motion-dialog" aria-labelledby="motion-note-title">
        <button class="note-close" type="button" data-close-note aria-label="关闭随手记">×</button>
        <p class="micro">海岸邮局</p><h3 id="motion-note-title">Dear You,</h3>
        <p>天快黑的时候，天文台的灯亮了。站在山坡上，能看见海上有小船也亮了一盏。</p>

        <button class="note-done" type="button" data-close-note>收起信件 ↙</button>
      </dialog>
    </div><a class="motion-reference" href="https://motion-primitives.com/docs/morphing-dialog" target="_blank" rel="noopener noreferrer">参考 Morphing Dialog ↗</a>`,
  },
  {
    id: 'accordion',
    category: 'layout',
    name: '折叠过渡',
    render: () => `<div class="motion-stage motion-stage--accordion">
      <div class="motion-accordion">
        <button type="button" aria-expanded="false" aria-controls="motion-fold-contents">翻牌配对<span aria-hidden="true">+</span></button>
        <div id="motion-fold-contents" class="motion-fold" inert><div><a href="#/games/match">翻出六对相同的图案 →</a></div></div>
        <button type="button" aria-expanded="false" aria-controls="motion-fold-links">接着去哪里<span aria-hidden="true">+</span></button>
        <div id="motion-fold-links" class="motion-fold" inert><div><a href="#/discover">拆一包，随机发现 →</a></div></div>
      </div>
    </div><a class="motion-reference" href="https://motion-primitives.com/docs/accordion" target="_blank" rel="noopener noreferrer">参考 Accordion ↗</a>`,
  },
  {
    id: 'light',
    category: 'pointer',
    name: '萤火互动',
    render: (firefly) => firefly,
  },
];

export function motionLab(firefly, illustration) {
  return `<main id="main-content" class="playroom motion-workbench">
    ${studioHead(illustration, true)}
    <div class="studio-controls">
      <nav class="motion-filters" aria-label="筛选动效类型">
        ${[
          ['all', '全部'],
          ['text', '文字'],
          ['pointer', '指针与触感'],
          ['layout', '展开与布局'],
          ['controls', '控件'],
        ]
          .map(
            ([id, name]) =>
              `<button type="button" data-motion-filter="${id}" aria-pressed="${id === 'all'}">${name}</button>`,
          )
          .join('')}
      </nav><span class="sheet-count">界面示例 <b></b></span></div>
      <div class="motion-gallery">
        ${samples
          .map(
            (
              { id, name, category, actions, render },
              index,
            ) => `<article class="motion-panel" id="motion-panel-${id}" data-motion-category="${category}" aria-labelledby="motion-title-${id}">
          <div class="motion-panel-heading"><h2 id="motion-title-${id}"><small>0${index + 1}</small>${name}</h2>${actions ?? ''}</div>
          ${render(firefly)}
        </article>`,
          )
          .join('')}
      </div>
  </main>`;
}

export function setupMotionLab(root) {
  const lab = root.querySelector('.motion-workbench');
  const controller = new AbortController();
  const { signal } = controller;
  const animations = new Map();
  const panelFor = (sample) => lab.querySelector(`#motion-panel-${sample.id}`);
  const cancel = (panel) => {
    (animations.get(panel) ?? []).forEach((animation) => animation.cancel());
    animations.delete(panel);
  };
  const play = (sample) => {
    const panel = panelFor(sample);
    cancel(panel);
    if (!motionPreference.matches && sample.play) animations.set(panel, sample.play(panel));
  };
  const syncMotion = () => {
    if (motionPreference.matches) {
      animations.forEach((items) => items.forEach((animation) => animation.cancel()));
      animations.clear();
      lab.querySelectorAll('[data-pointer] button').forEach((button) => {
        button.style.transform = '';
      });
    }
    lab.querySelectorAll('[data-replay]').forEach((button) => {
      button.disabled = motionPreference.matches;
    });
  };
  motionPreference.addEventListener('change', syncMotion, { signal });
  syncMotion();

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const sample = samples.find((item) => panelFor(item) === entry.target);
        play(sample);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.2 },
  );
  samples.filter((sample) => sample.play).forEach((sample) => observer.observe(panelFor(sample)));

  lab.addEventListener(
    'click',
    (event) => {
      const filter = event.target.closest('[data-motion-filter]');
      if (filter) {
        lab
          .querySelectorAll('[data-motion-filter]')
          .forEach((button) => button.setAttribute('aria-pressed', String(button === filter)));
        const key = filter.dataset.motionFilter;
        if (location.hash.split('?')[1] !== 'filter=' + key)
          history.replaceState(history.state, '', '#/interfaces?filter=' + key);
        lab.dataset.filter = key;
        samples.forEach((sample) => {
          const panel = panelFor(sample);
          panel.hidden =
            filter.dataset.motionFilter !== 'all' && sample.category !== filter.dataset.motionFilter;
          if (panel.hidden) cancel(panel);
          else observer.observe(panel);
        });
        lab.querySelector('.sheet-count b').textContent = String(
          lab.querySelectorAll('.motion-panel:not([hidden])').length,
        ).padStart(2, '0');
      }
      const replay = event.target.closest('[data-replay]');
      if (replay) play(samples.find((sample) => panelFor(sample).contains(replay)));
    },
    { signal },
  );

  {
    const requestParams = new URLSearchParams(location.hash.split('?')[1]);
    const requested = requestParams.get('filter');
    const requestedSample = requestParams.get('sample');
    const button = Array.from(lab.querySelectorAll('[data-motion-filter]')).find(
      (item) => item.dataset.motionFilter === requested,
    );
    (button ?? lab.querySelector('[data-motion-filter="all"]')).click();
    if (samples.some(item=>item.id===requestedSample && (requested==='all'||item.category===requested))) {
      requestAnimationFrame(() => lab.querySelector('#motion-panel-'+requestedSample)?.scrollIntoView({ block: 'start', behavior: 'instant' }));
    }
  }

  lab.addEventListener(
    'change',
    (event) => {
      const radio = event.target;
      const segments = radio.closest('[data-choice]');
      if (!segments) return;
      segments.style.setProperty('--selected', Array.from(segments.querySelectorAll('input')).indexOf(radio));
      const panel = segments.closest('.motion-panel');
      if (radio.name === 'stagger-preset') play(samples.find((sample) => sample.id === 'group'));
      else panel.querySelector('[data-density]').dataset.density = radio.value;
    },
    { signal },
  );

  lab.querySelectorAll('[data-pointer]').forEach((stage) => {
    const target = stage.querySelector('button');
    const tilt = stage.dataset.pointer === 'tilt';
    const update = (x, y) => {
      if (motionPreference.matches) return;
      if (tilt) target.style.setProperty('--glint', 50 + x * 115 + '%');
      target.style.transform = tilt
        ? `perspective(700px) rotateX(${-y * 16}deg) rotateY(${x * 16}deg)`
        : `translate(${x * 42}px, ${y * 42}px)`;
    };
    const reset = () => {
      target.style.removeProperty('--glint');
      target.style.transform = '';
    };
    stage.addEventListener(
      'pointermove',
      (event) => {
        const rect = stage.getBoundingClientRect();
        update(
          (event.clientX - rect.left) / rect.width - 0.5,
          (event.clientY - rect.top) / rect.height - 0.5,
        );
      },
      { signal },
    );
    stage.addEventListener('pointerleave', reset, { signal });
    stage.addEventListener(
      'pointerup',
      (event) => {
        if (event.pointerType !== 'mouse') reset();
      },
      { signal },
    );
    stage.addEventListener('pointercancel', reset, { signal });
    target.addEventListener('blur', reset, { signal });
    target.addEventListener(
      'keydown',
      (event) => {
        const direction = {
          ArrowLeft: [-0.5, 0],
          ArrowRight: [0.5, 0],
          ArrowUp: [0, -0.5],
          ArrowDown: [0, 0.5],
        }[event.key];
        if (!direction) return;
        event.preventDefault();
        update(...direction);
      },
      { signal },
    );
    target.addEventListener('keyup', reset, { signal });
    if (!tilt)
      target.addEventListener(
        'click',
        () => {
          if (motionPreference.matches) return;
          cancel(stage);
          animations.set(stage, [
            target.animate(
              [
                { transform: 'scale(1)' },
                { transform: 'scale(.9)' },
                { transform: 'scale(1.04)' },
                { transform: 'scale(1)' },
              ],
              { duration: 450 },
            ),
          ]);
        },
        { signal },
      );
  });

  lab.querySelectorAll('.motion-accordion button').forEach((button) => {
    button.addEventListener(
      'click',
      () => {
        const expanded = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(expanded));
        lab.querySelector(`#${button.getAttribute('aria-controls')}`).inert = !expanded;
      },
      { signal },
    );
  });

  const dialog = lab.querySelector('dialog');
  const trigger = lab.querySelector('[data-open-note]');
  trigger.addEventListener(
    'click',
    () => {
      const before = trigger.getBoundingClientRect();
      dialog.showModal();
      if (motionPreference.matches) return;
      const after = dialog.getBoundingClientRect();
      cancel(dialog);
      animations.set(dialog, [
        dialog.animate(
          [
            {
              transform: `translate(${before.x - after.x}px, ${before.y - after.y}px) scale(${before.width / after.width}, ${before.height / after.height})`,
              opacity: 0.6,
            },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 350, easing: 'cubic-bezier(.22, 1, .36, 1)' },
        ),
      ]);
    },
    { signal },
  );
  dialog.querySelectorAll('[data-close-note]').forEach((button) => {
    button.addEventListener('click', () => dialog.close(), { signal });
  });
  dialog.addEventListener(
    'click',
    (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        dialog.close();
    },
    { signal },
  );

  return () => {
    observer.disconnect();
    animations.forEach((items) => items.forEach((animation) => animation.cancel()));
    if (dialog.open) dialog.close();
    controller.abort();
  };
}
