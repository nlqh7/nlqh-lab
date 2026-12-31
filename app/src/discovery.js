import './discovery.css';
import { visibleTopics } from './catalog.js';
import { makeSeal } from './pack-seal.js';
import { createSoundController } from './pack-audio.js';
import { people, games } from './discovery-pools.js';
import { paintings } from './discovery-paintings.js';
import { createPaintingDetails } from './discovery-painting-detail.js';
import './discovery-paintings.css';
import { drawDeck } from './draw-engine.js';

const foils = {
  holo: '全息',
  reverse: '逆闪',
  cosmos: '星空',
  glitter: '碎闪',
  aurora: '极光',
  rainbow: '彩虹',
  gold: '鎏金',
  prism: '棱镜',
  radiant: '辉光',
  crystal: '水晶',
  metal: '金属',
  oilslick: '油膜',
  sunburst: '日耀',
  mosaic: '马赛克',
};
const picks = [
  ['documents', '合并 PDF', '/pdf/merge-pdf'],
  ['documents', '拆分 PDF', '/pdf/split-pdf'],
  ['documents', '图片转 PDF', '/pdf/image-to-pdf'],
  ['documents', '压缩 PDF', '/pdf/compress-pdf'],
  ['interfaces', '动效实验室', '#/interfaces'],
  ['interfaces', '文字动效', '#/interfaces?filter=text'],
  ['interfaces', '指针动效', '#/interfaces?filter=pointer'],
  ['interfaces', '布局动效', '#/interfaces?filter=layout'],
  ['games', '翻牌配对', '#/games/match'],
  ['ielts', '口语计时', '#/ielts'],
  ['light', '萤火互动', '#/interfaces?filter=pointer&sample=light'],
].filter(([slug]) => slug === 'light' || visibleTopics.some(topic => topic.slug === slug));

function sample(items) {
  return items[Math.floor(Math.random() * items.length)];
}
function shuffle(items) {
  const values = [...items];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

// Sprite artwork and facial anchors from SimpleMkt's PRISM (MIT).
const anchors = {
  mascot: [
    [37.5, 45.5, 7.4],
    [54.5, 44.5, 7.4],
    [46.2, 52.5, 7.2],
  ],
  saturn: [
    [39, 49.5, 7.4],
    [54, 48.5, 7.4],
    [46.8, 56.8, 6.8],
  ],
  voxel: [
    [40.5, 46.5, 8.2],
    [58.5, 45, 8.2],
    [50, 54.8, 7.6],
  ],
  mochi: [
    [35.5, 49, 8.6],
    [55.5, 49, 8.6],
    [46.2, 58, 8.2],
  ],
  cloudy: [
    [37.5, 50.5, 7.8],
    [54.5, 50.5, 7.8],
    [46.5, 58.5, 7.2],
  ],
  amethyst: [
    [38.5, 47, 8.2],
    [56.5, 46, 8.2],
    [48, 55.5, 7.4],
  ],
  sprout: [
    [38, 52, 8],
    [55, 52, 8],
    [47, 60.5, 7.4],
  ],
  helios: [
    [38.5, 47.5, 7.6],
    [55, 47, 7.6],
    [47, 55.5, 7.2],
  ],
  ripple: [
    [39.5, 47.5, 7.4],
    [53.5, 47.5, 7.4],
    [46.8, 55.2, 6.8],
  ],
  blaze: [
    [38.5, 53.5, 7.8],
    [54.5, 53.5, 7.8],
    [47, 61.5, 7],
  ],
  astral: [
    [42, 47.5, 6.4],
    [53, 47.5, 6.4],
    [47.6, 54.5, 5.8],
  ],
  nebula: [
    [41.5, 46.5, 6.8],
    [53, 46.5, 6.8],
    [47.5, 53.8, 6.2],
  ],
};
function sprite(id) {
  const [left, right, mouth] = anchors[id];
  const part = ([x, y, w], type) => `<i class="${type}" style="left:${x}%;top:${y}%;width:${w}%"></i>`;
  return `<span class="sprite" aria-hidden="true"><img draggable="false" src="/foil/${id}.png" alt="">
    ${part(left, 'eye left')}${part(right, 'eye right')}${part(mouth, 'smile')}</span>`;
}

export function discoveryPage() {
  return `<main id="main-content" class="discovery-main">
   <header class="pack-top"><a class="back-link" href="#/">← 返回首页</a><h1 id="topic-title">拆一包</h1>
     <button class="speaker" type="button" aria-label="音效"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path fill="currentColor" d="M3 10h3l5-4v12l-5-4H3z"/><path class="sound-on" d="M15 9q3 3 0 6m3-9q6 6 0 12"/><path class="sound-off" d="m15 10 5 5m0-5-5 5"/></svg></button>
   </header>
   <section class="discovery-scene" data-pack-stage aria-label="闪卡包">
    <nav class="draw-pools" aria-label="卡池"><button type="button" data-pool="lab" aria-pressed="true">站内探索</button><button type="button" data-pool="people" aria-pressed="false">历史名人</button><button type="button" data-pool="games" aria-pressed="false">游戏</button><button type="button" data-pool="paintings" aria-pressed="false">名画</button></nav>
    <div class="foil-orbit" aria-hidden="true">
       ${['sprout', 'helios', 'mochi', 'saturn'].map((id) => `<span class="planet">${sprite(id)}</span>`).join('')}
       <svg viewBox="0 0 1000 550" fill="none" stroke="#6b4829" stroke-width="2.4" stroke-linecap="round">
         <ellipse cx="500" cy="270" rx="472" ry="154" transform="rotate(-16 500 270)" stroke-dasharray="4 10" opacity=".52"/>
         <path d="M265 118l-23-18m40 6-9-29m-22 59-26-1M729 432l25 24m-42-11 8 30m21-65 29 7" stroke-width="6" stroke="#fa522e"/>
         <path fill="#fff" d="M131 64q-1 30 24 35-24 0-25 30-2-29-24-31 22-5 25-34M902 335q0 31 28 37-27 1-29 36-1-34-29-37 27-6 30-36M340 424q0 18 14 21-14 0-15 19-1-18-15-20 14-3 16-20"/>
       </svg>
    </div>
    <button class="foil-pack" type="button" data-pack-open aria-label="拆开卡包">
      <svg class="foil-jet" aria-hidden="true" viewBox="0 0 100 144"></svg>
      <span class="pouch-face front" data-wrapper aria-hidden="true">
        <span class="tear-label">撕开 ⟶</span>
        <span class="folio-cover"><b>画中有画</b><i>THE PAINTING FOLIO · 01</i><span class="folio-plate"></span><small>十二幅馆藏 · 第一辑</small></span><span class="pack-title">NLQH <i>Lab</i></span>
        ${sprite('mascot')}
        <span class="pack-bottom"><span data-pool-caption>收藏与作品</span><span>随机闪卡</span></span>
        <i class="foil-lip"></i>
      </span>
      <span class="tear-flap" aria-hidden="true"></span>
    </button>
      <div class="discovery-pull" data-pull hidden>
        <div class="hand" data-card-slot></div>
        <div class="discovery-controls">
          <button class="draw-again" type="button" data-pack-reset>再拆一包 <span aria-hidden="true">↻</span></button>
        </div>
      </div>
      <p role="status" data-pack-status>横向拖动封口，或点按卡包</p>
    </section>
  </main>`;
}

export function setupDiscovery(root) {
  const stage = root.querySelector('[data-pack-stage]');
  const opener = stage.querySelector('[data-pack-open]');
  const pull = stage.querySelector('[data-pull]');
  const hand = stage.querySelector('[data-card-slot]');
  const status = stage.querySelector('[data-pack-status]');
  const paintingDetail = createPaintingDetails(root);
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const library = Promise.all([import('@kongyo2/cards-css'), import('@kongyo2/cards-css/styles.css')])
    .then(([mod]) => mod.createHoloCard)
    .catch(() => null);
  let cards = [],
    pool = 'lab',
    lastDraw = {},
    opening = false,
    departed = false;
  const sound = createSoundController();
  const speaker = root.querySelector('.speaker');
  function syncSound() {
    speaker.setAttribute('aria-pressed', String(!sound.muted));
  }
  syncSound();
  speaker.onclick = () => {
    sound.toggle();
    syncSound();
  };
  const colors = ['#204ddb', '#05876d', '#d43474', '#6430c6', '#ef6329'];
  function clear() {
    cards.forEach((card) => card.holo?.destroy());
    cards = [];
    hand.replaceChildren();
  }

  const pools = {
    lab: { title: '收藏与作品', color: '#214ce1', cards: picks.map(([art,title,href])=>({id:href,art,title,href})) },
    people: { title: '历史名人', color: '#80552f', cards: people },
    paintings: { title: '名画手札', color: '#23463c', cards: paintings },
    games: { title: '游戏发现', color: '#28675c', cards: games },
  };
  // Original symbolic artwork, not copied cover art from the game stores.
  const marks = {
    farm:'<path d="M18 73h84M46 73V36l20-15 20 15v37M59 73V52h14v21M13 62q12-19 24 0M23 49v24"/>',
    world:'<path d="m14 69 22-29 20 15 22-34 29 48ZM20 69h85M78 21v48M61 50l17 19"/><circle cx="27" cy="24" r="7"/>',
    factory:'<path d="M17 76V41l25 15V35l25 15V28l24 14v34ZM17 76h90M29 64h8m20 0h8m20 0h8"/>',
    action:'<path d="M58 12 39 48l17 4-6 27 31-40-20-4Z"/><circle cx="60" cy="45" r="34" opacity=".35"/>',
    cards:'<rect x="30" y="19" width="47" height="63" rx="6" transform="rotate(-13 54 51)"/><rect x="48" y="15" width="47" height="63" rx="6" transform="rotate(11 72 46)"/><path d="m71 31 12 15-12 15-12-15Z"/>',
    portal:'<ellipse cx="36" cy="45" rx="16" ry="31"/><ellipse cx="86" cy="45" rx="16" ry="31"/><path d="M46 45h30m-8-7 8 7-8 7"/>',
    mountain:'<path d="m13 75 36-59 31 46 15-22 13 35ZM35 39l14-23 18 27-15-5-8 7Z"/>',
    cave:'<path d="M15 76V47Q15 13 60 13t45 34v29M33 76V50q0-27 27-27t27 27v26M13 76h94"/><path d="M43 59h34M60 46v26"/>',
    orbit:'<circle cx="60" cy="46" r="19"/><ellipse cx="60" cy="46" rx="47" ry="16" transform="rotate(-27 60 46)"/><circle cx="95" cy="23" r="5"/>',
  };
  function deal(createHoloCard) {
    const deck = drawDeck(pools[pool].cards, lastDraw[pool]);
    lastDraw[pool] = deck[0].id;
    hand.dataset.count = String(deck.length);
    const effects = shuffle(Object.keys(foils));
    const spirits = shuffle(Object.keys(anchors).slice(1));
    const hues = shuffle([16,43,162,212,258,310]);
    cards = deck.map((item, index) => {
      const foil = effects[index];
      const button=document.createElement(pool==='paintings'?'button':'a');
      if(pool==='paintings'){
        button.type='button';
        button.setAttribute('aria-haspopup','dialog');
        button.addEventListener('click',()=>paintingDetail.open(item,button));
      }else{
        button.href=item.href;
        if(item.href.startsWith('https://')){button.target='_blank';button.rel='noopener noreferrer';}
      }
      button.className = 'trading-card';
      button.dataset.drawId = item.id;
      button.dataset.pool = pool;
      button.style.setProperty('--order', index);
      button.style.setProperty('--center', (deck.length - 1) / 2);
      button.setAttribute('aria-label', `${item.title}${button.target ? '（新窗口打开）' : ''}`);
      const face = document.createElement('div');
      face.className = 'discovery-face';
      face.style.setProperty('--h', pool === 'people' ? [31,28,39][index%3] : hues[index]);
      const artwork = pool === 'paintings' ? `<img class="folio-art" src="${item.image}" alt="" draggable="false">` : pool === 'people' ? `<img class="archive-portrait" src="${item.image}" alt="" draggable="false">` : pool === 'games' ? `<svg class="game-mark" viewBox="0 0 120 94" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${marks[item.art] ?? marks.world}</svg>` : sprite(spirits[index]);
      face.innerHTML = `<div class="portrait">${artwork}</div><div class="draw-copy"><strong>${item.title}</strong>${item.subtitle ? `<small>${item.subtitle}</small>` : ''}${item.detail ? `<span class="draw-detail">${item.detail}</span>` : ''}</div><span>${pool === 'paintings' ? '馆藏 '+item.folio+' / 12' : pool === 'people' ? '人物档案' : pool === 'games' ? 'STEAM' : 'NLQH'}<span aria-hidden="true">↗</span></span>`;
      button.addEventListener('animationend', event => { if(event.target===button) sound.play('cardLand',index); });
      const holo=createHoloCard?.({content:face,effect:foil,aspectRatio:0.71,gyroscope:false,interactive:!quiet.matches,depth:quiet.matches?false:{shadow:0.12},textureSeed:317+index,visual:{shineOpacity:pool==='paintings'?.09:pool==='people'?.24:.62,glareOpacity:pool==='paintings'?.06:pool==='people'?.12:.3},showcase:false});
      button.append(holo?.element ?? face);
      hand.append(button);
      button.addEventListener('click',()=>sound.play('click'));
      return { button, holo };
    });
    status.textContent = deck.length > 1 ? `这次抽到 ${deck.length} 张` : '';
    cards[0].button.focus({preventScroll:true});
  }

  function burst() {
    if (quiet.matches) return;
    for (let i = 0; i < 42; i++) {
      const bit = document.createElement('i');
      bit.className = 'confetti';
      bit.style.background = sample([...colors, '#ffca2c', '#ff7847']);
      stage.append(bit);
      const x = Math.random() * 110 - 55;
      const motion = bit.animate(
        [
          { translate: '0 0' },
          { translate: `${x * 0.55}vw ${-120 - Math.random() * 170}px`, offset: 0.38 },
          { translate: `${x}vw 340px`, rotate: `${400 + Math.random() * 450}deg`, opacity: 0 },
        ],
        { duration: 920 + Math.random() * 640, easing: 'ease-out' },
      );
      motion.onfinish = () => bit.remove();
    }
  }
  async function openPack() {
    if (opening || !pull.hidden) return;
    opening = true;
    stage.dataset.state = 'opening';
    status.textContent = '';
    sound.play('burst', false);
    opener.setAttribute('aria-disabled', 'true');
    const [create] = await Promise.all([
      library,
      quiet.matches ? null : new Promise((resolve) => setTimeout(resolve, 230)),
    ]);
    if (departed) return;
    opener.disabled = true;
    pull.hidden = false;
    stage.dataset.state = 'revealed';
    deal(create);
    if (cards.length > 1) burst();
    opening = false;
  }
  const seal = makeSeal(opener, sound, quiet, openPack);
  function resetPack() {
    clear();
    stage.style.setProperty('--pack', pools[pool].color);
    stage.dataset.collection = pool;
    if (pool === 'paintings') stage.querySelector('.folio-plate').style.backgroundImage = 'url(' + paintings[6].image + ')';
    stage.querySelector('[data-pool-caption]').textContent=pools[pool].title;
    seal.reset();
    opener.disabled = false;
    opener.removeAttribute('aria-disabled');
    pull.hidden = true;
    opener.hidden = false;
    delete stage.dataset.state;
    status.textContent = '横向拖动封口，或点按卡包';
    opener.focus({ preventScroll: true });
  }
  stage.querySelector('[data-pack-reset]').onclick=resetPack;
  stage.querySelectorAll('[data-pool]').forEach(button=>button.onclick=()=>{
    if(opening || pool===button.dataset.pool)return;
    pool=button.dataset.pool;
    stage.querySelectorAll('[data-pool]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    resetPack();
    button.focus({preventScroll:true});
  });
  return () => {
    departed = true;
    paintingDetail.destroy();
    seal.destroy();
    sound.destroy();
    clear();
  };
}
