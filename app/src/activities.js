import { poster } from './posters.js';
import { cover } from './covers.js';

export function heading(title, path = '#/', label = '返回首页', illustration = '', edition = '') {
  return `<div class="hub-intro"><a class="back-link" href="${path}"><span aria-hidden="true">←</span> ${label}</a>
    <div class="room-name"><h1 id="topic-title">${illustration}${title}</h1>${edition ? `<em aria-hidden="true">${edition}</em>` : ''}</div></div>`;
}

export function toolItem(item) {
  return `<article class="tool-item">
    ${poster(item.art)}
    <div class="tool-info"><h2>${item.name}</h2>
    <span class="tool-status">${item.zh} · ${item.status}</span>
    <p>${item.description}</p>
    <div class="tool-links">${item.links.map((link) => `<a class="tool-action" href="${link.url}" target="_blank" rel="noopener noreferrer">${link.label}<span aria-hidden="true">↗</span></a>`).join('')}</div></div>
  </article>`;
}

export function ieltsPage() {
  return `<div class="tool-list"><section class="timer">
    <div><h2>口语计时</h2><div class="timer-choices">
      <button data-time="60" aria-pressed="true">准备 1 分钟</button>
      <button data-time="120" aria-pressed="false">陈述 2 分钟</button>
    </div></div>
    <div class="dial"><time role="timer">01:00</time><div class="wave-bars" aria-hidden="true">${Array.from({ length: 19 }, (_, i) => `<i style="--i:${i};--height:${Math.round(8 + 14 * Math.abs(Math.sin(i * 0.72)))}px"></i>`).join('')}</div></div>
    <div class="tool-links"><button class="tool-action" data-start>开始</button><button class="tool-action" data-reset>重置</button></div>
    </section>
    ${toolItem({
      art: 'ielts',
      name: 'ZYZ 的雅思',
      zh: 'IELTS Atlas',
      status: '本地练习',
      description: '下载运行包后完整解压，打开 index.html 练习。',
      links: [
        {
          label: '获取原作者运行包',
          url: 'https://github.com/sallowayma-git/IELTS-practice/releases/latest',
        },
        { label: '使用说明', url: 'https://github.com/sallowayma-git/IELTS-practice#important-usage-notice' },
      ],
    })}
  </div>`;
}

export function setupTimer(root) {
  const start = root.querySelector('[data-start]');
  const clock = root.querySelector('time');
  const choices = root.querySelectorAll('[data-time]');
  let duration = 60,
    remaining = duration * 1000,
    until,
    interval;
  function paint() {
    clock.parentElement.classList.toggle('running', !!interval);
    const seconds = Math.ceil(remaining / 1000);
    clock.parentElement.style.setProperty('--progress', (remaining / (duration * 1000)) * 360 + 'deg');
    clock.textContent = [Math.floor(seconds / 60), seconds % 60]
      .map((n) => String(n).padStart(2, '0'))
      .join(':');
    start.textContent = interval
      ? '暂停'
      : !remaining
        ? '再来一次'
        : remaining === duration * 1000
          ? '开始'
          : '继续';
  }
  function stop() {
    clearInterval(interval);
    interval = null;
  }
  function tick() {
    remaining = Math.max(0, until - Date.now());
    if (!remaining) stop();
    paint();
  }
  function reset() {
    stop();
    remaining = duration * 1000;
    paint();
  }
  start.onclick = () => {
    if (interval) {
      stop();
      tick();
      return;
    }
    until = Date.now() + (remaining || duration * 1000);
    interval = setInterval(tick, 200);
    tick();
  };
  root.querySelector('[data-reset]').onclick = reset;
  choices.forEach(
    (choice) =>
      (choice.onclick = () => {
        duration = Number(choice.dataset.time);
        choices.forEach((button) => button.setAttribute('aria-pressed', String(choice === button)));
        reset();
      }),
  );
  return stop;
}

export function gamesPage(stamp) {
  return `<section class="game-options">
    <a href="/mote/index.html#play"><span class="mote-art" aria-hidden="true"><em>Mote</em><svg viewBox="0 0 44 44" fill="none"><path fill="#09090e" stroke="#faf9f3" stroke-width="2.2" d="M4 24Q2 11 6 4Q8 0 18 12Q22 11 26 12Q36 1 38 5Q41 13 39 24Q40 38 22 40Q4 39 4 24Z"/><g fill="#0c0a0b" stroke="#ffca48" stroke-width="2.1"><ellipse cx="15" cy="26" rx="3.6" ry="4.2"/><ellipse cx="29" cy="26" rx="3.6" ry="4.2"/></g></svg></span><strong>Mote 微灵 <span aria-hidden="true">↗</span></strong></a>
    <a href="#/games/match"><span class="play-art" aria-hidden="true"><em>Pairs</em>${['ielts', 'games', 'ielts'].map((k) => `<i>${stamp(k)}</i>`).join('')}</span><strong>翻牌配对 <span>↗</span></strong></a>
    <a href="#/games/firefly"><span class="night" aria-hidden="true"><em>Fireflies</em><i class="firefly-warm"></i></span><strong>萤火互动 <span>↗</span></strong></a>
  </section>`;
}

export function setupMatch(root, topics) {
  const board = root.querySelector('.board');
  const status = root.querySelector('[role=status]');
  let timeout;
  function deal() {
    clearTimeout(timeout);
    const deck = [...topics, ...topics];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    let first,
      turns = 0,
      pairs = 0,
      busy = false;
    const score = () => {
      status.textContent = `${pairs === topics.length ? '全部配对！' : '已配对 ' + pairs + ' / ' + topics.length + ' · '}${turns} 次翻牌`;
    };
    score();
    board.innerHTML = deck
      .map(
        ({ slug }, i) =>
          `<button type="button" aria-label="第 ${i + 1} 张" aria-pressed="false">${cover(slug)}</button>`,
      )
      .join('');
    Array.from(board.children).forEach((tile, index) => {
      tile.onclick = () => {
        if (busy || tile.ariaPressed === 'true') return;
        tile.ariaPressed = 'true';
        tile.ariaLabel = deck[index].zh;
        if (first === undefined) {
          first = index;
          return;
        }
        turns++;
        const other = first;
        first = undefined;
        if (deck[index] === deck[other]) {
          pairs++;
          [other, index].forEach((i) => board.children[i].setAttribute('aria-disabled', 'true'));
        } else {
          busy = true;
          timeout = setTimeout(() => {
            [other, index].forEach((i) => {
              board.children[i].ariaPressed = 'false';
              board.children[i].ariaLabel = `第 ${i + 1} 张`;
            });
            busy = false;
          }, 850);
        }
        score();
      };
    });
  }
  root.querySelector('[data-deal]').onclick = deal;
  deal();
  return () => clearTimeout(timeout);
}
