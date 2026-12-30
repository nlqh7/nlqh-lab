import { poster } from './posters.js';
import { cover } from './covers.js';
import { benchmarkShelf } from './benchmark.js';
import { featuredGames } from './content-catalog.js';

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
    <div class="mote-game-card"><a href="/mote/index.html#play"><span class="mote-art" aria-hidden="true"><em>Mote</em><svg viewBox="0 0 44 44" fill="none"><path fill="#09090e" stroke="#faf9f3" stroke-width="2.2" d="M4 24Q2 11 6 4Q8 0 18 12Q22 11 26 12Q36 1 38 5Q41 13 39 24Q40 38 22 40Q4 39 4 24Z"/><g fill="#0c0a0b" stroke="#ffca48" stroke-width="2.1"><ellipse cx="15" cy="26" rx="3.6" ry="4.2"/><ellipse cx="29" cy="26" rx="3.6" ry="4.2"/></g></svg></span><strong>Mote 微灵 <span aria-hidden="true">↗</span></strong></a><a class="mote-project-link" href="https://github.com/nlqh7/Mote" target="_blank" rel="noopener noreferrer" aria-label="Mote on GitHub"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.49c-2.22.48-2.69-.94-2.69-.94-.36-.92-.89-1.16-.89-1.16-.73-.5.06-.49.06-.49.8.06 1.22.82 1.22.82.71 1.22 1.87.87 2.32.67.07-.52.28-.87.5-1.07-1.77-.2-3.64-.89-3.64-3.95 0-.87.31-1.58.82-2.14-.08-.2-.36-1.01.08-2.11 0 0 .67-.22 2.2.82a7.65 7.65 0 0 1 4.01 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.91.08 2.11.51.56.82 1.27.82 2.14 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.18c0 .21.15.46.55.38A8 8 0 0 0 8 0Z"/></svg><span>GitHub</span></a></div>
    <a href="#/games/match"><span class="play-art" aria-hidden="true"><em>Pairs</em>${['ielts', 'games', 'ielts'].map((k) => `<i>${stamp(k)}</i>`).join('')}</span><strong>翻牌配对 <span>↗</span></strong></a>
    ${featuredGames.map(g => `<a href="${g.href}" class="arcade-entry" data-art="${g.art}"><span class="play-art arcade-art" aria-hidden="true"><em>${g.mark}</em></span><strong>${g.title}<span aria-hidden="true">↗</span></strong></a>`).join('')}
  </section>${benchmarkShelf()}`;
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
          `<button type="button" aria-label="第 ${i + 1} 张" aria-pressed="false"><span class="match-card-inner"><span class="match-card-back" aria-hidden="true"></span><span class="match-card-front" aria-hidden="true">${cover(slug)}</span></span></button>`,
      )
      .join('');
    Array.from(board.children).forEach((tile, index) => {
      tile.onclick = () => {
        if (busy || tile.getAttribute('aria-disabled') === 'true' || tile.ariaPressed === 'true') return;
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
          }, 520);
        }
        score();
      };
    });
  }
  root.querySelector('[data-deal]').onclick = deal;
  deal();
  return () => clearTimeout(timeout);
}

export function standaloneGamePage(game) {
 return `<section class="arcade-player" data-no-mote><iframe title="${game.title}" src="${game.runtime}?embedded=1" allow="camera; autoplay; fullscreen" allowfullscreen></iframe><div class="arcade-player-controls"><button type="button" class="tool-action" data-game-fullscreen>全屏体验</button><span>${game.desc}</span></div></section>`;
}
export function setupStandaloneGame(root) {
 const frame = root.querySelector('.arcade-player iframe');
 root.querySelector('[data-game-fullscreen]').onclick = () => { if(frame.requestFullscreen) frame.requestFullscreen().catch(()=>{}); };
}
