import { icon } from './atlas-icons.js';
import './atlas.css';

const params = () => new URLSearchParams(location.hash.split('?')[1]);
export const isAtlas = () => params().has('effect');
export const isGallery = () => !isAtlas() && !params().has('filter');
const registryUrl = '/motion/registry.json';
const storageKey = 'nlqh.motion.stars';
export const favorites = new Set();
// A given version of a module is evaluated at most once per document.
const modules = new Map();
try {
  for (const id of JSON.parse(localStorage.getItem(storageKey) || '[]')) favorites.add(id);
} catch {}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const button = (action, glyph, title, label = '') =>
  `<button type="button" data-fx="${action}" title="${title}" aria-label="${title}">${icon(glyph)}${label}</button>`;
export function atlasPage(stamp) {
  return `<main class="atlas" id="main-content">
  <aside class="atlas-left">
    <div class="hub-intro"><a href="#/" class="back-link">← 返回首页</a><h1>${stamp}动效实验室</h1></div>
    <button data-fx="menu" aria-expanded="false" aria-controls="atlas-nav">${icon('menu')}选择动效</button>
    <a class="to-samples" href="#/interfaces">${icon('dock')}动效总览</a>
  </aside>
  <section class="atlas-body" aria-label="交互动效">
   <header><h2 tabindex="-1"></h2><div>${button('star', 'star', '收藏')}${button('link', 'link', '复制参数链接')}</div></header>
   <div class="atlas-bar"><div role="group" aria-label="查看方式">
   ${['预览', '源码', '接入'].map((name, i) => `<button data-mode="${['live', 'code', 'usage'][i]}">${icon(['play', 'code', 'book'][i])}${name}</button>`).join('')}
   </div><div>${button('agent', 'bot', '复制给 Agent', '复制给 Agent')}${button('copy', 'copy', '复制代码', '复制代码')}</div></div>
   <div class="exhibit" data-pane="live">
     <div class="fx-host"></div>
     <div class="playback"><p></p><div>${button('pause', 'pause', '暂停')}${button('replay', 'replay', '重播')}${button('expand', 'expand', '放大预览')}</div></div>
   </div>
   <section class="code-sheet" hidden data-pane="code"><div><b></b>${button('save', 'save', '下载模块', '下载 .mjs')}</div><pre tabindex="0"></pre></section>
   <section class="code-sheet" hidden data-pane="usage"><div><b>HTML</b>${button('usage', 'copy', '复制接入示例', '复制示例')}</div><pre tabindex="0"></pre></section>
   <div class="tuning"><div><h3>调节参数</h3>${button('reset', 'reset', '恢复默认参数', '重置')}</div><div class="sliders"></div><a class="next-item"></a></div>
   <div class="atlas-detail"></div>
   <footer><a href="${registryUrl}" target="_blank" rel="noopener">${icon('code')} Agent 索引 ↗</a><a href="#/interfaces?filter=all">界面示例 ${icon('expand')}</a></footer>
  </section>
    <div id="atlas-nav">
      <div class="atlas-find"><label>${icon('search')}<input type="search" aria-label="搜索动效" placeholder="搜索动效" autocomplete="off"></label>${button('stars', 'star', '只看收藏')}</div>
      <nav aria-label="动效图谱" class="atlas-list"></nav>
    </div>
  <div class="fx-toast" role="status"></div>
  <dialog class="fx-manual"><button data-fx="dismiss">关闭</button><textarea readonly aria-label="手动复制"></textarea></dialog>
 </main>`;
}
const linkTo = (id) => '#/interfaces?effect=' + id;
const read = async (url, signal) => {
  const r = await fetch(url, { signal });
  if (!r.ok) throw Error(r.statusText);
  return r;
};
let atlasItems;
export async function readAtlas(signal) {
  if (!atlasItems) atlasItems = (await (await read(registryUrl, signal)).json()).items;
  return [...atlasItems];
}
export async function loadEffect(item, signal) {
  const url = '/motion/' + item.module + '?v=' + item.sha256.slice(0, 12);
  const cached = modules.get(url);
  const text = cached?.text ?? (await (await read(url, signal)).text());
  if (
    !text.startsWith('// Motion Atlas ') ||
    !text.includes('const defaults = ' + JSON.stringify(item.defaults))
  )
    throw Error('Module mismatch');
  signal.throwIfAborted();
  // Run the exact standalone module displayed in the source panel.
  if (!modules.has(url)) {
    const urlObject = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
    const ready = import(/* @vite-ignore */ urlObject)
      .catch((error) => {
        modules.delete(url);
        throw error;
      })
      .finally(() => URL.revokeObjectURL(urlObject));
    modules.set(url, { text, ready });
  }
  const code = await modules.get(url).ready;
  signal.throwIfAborted();

  return { code, text };
}

export function setupAtlas(root) {
  const main = root.querySelector('.atlas');
  const $ = (s) => main.querySelector(s);
  const all = (s) => [...main.querySelectorAll(s)];
  const action = (k) => $(`[data-fx="${k}"]`);
  const input = $('.atlas-find input');
  const host = $('.fx-host');
  const controller = new AbortController();
  const { signal } = controller;
  let records = [],
    item,
    values,
    module,
    src,
    fx,
    paused = false,
    onlyFav = false,
    version = 0,
    toastTimer;
  function menu(on) {
    main.classList.toggle('show-menu', on);
    action('menu').setAttribute('aria-expanded', String(on));
  }
  function list() {
    const q = input.value.toLowerCase().trim();
    const matches = records.filter(
      (r) =>
        (!onlyFav || favorites.has(r.id)) &&
        [r.id, r.group, r.name, r.en, r.keywords, r.use].join(' ').toLowerCase().includes(q),
    );
    $('.atlas-list').innerHTML =
      [...new Set(matches.map((r) => r.group))]
        .map(
          (g) =>
            `<h3>${g}</h3>` +
            matches
              .filter((r) => r.group === g)
              .map(
                (r) =>
                  `<a href="${linkTo(r.id)}" ${r === item ? 'aria-current="page"' : ''}>${icon(r.icon)}${r.name}${favorites.has(r.id) ? icon('star') : ''}</a>`,
              )
              .join(''),
        )
        .join('') ||
      `<p>${onlyFav ? '没有匹配的收藏' : '没找到这个动效'}</p><button data-fx="clear">显示全部</button>`;
    action('stars').setAttribute('aria-pressed', String(onlyFav));
    action('star').setAttribute('aria-pressed', String(favorites.has(item?.id)));
    action('star').ariaLabel = action('star').title = favorites.has(item?.id) ? '取消收藏' : '收藏';
  }
  function toast(msg) {
    clearTimeout(toastTimer);
    $('.fx-toast').textContent = msg;
    toastTimer = setTimeout(() => ($('.fx-toast').textContent = ''), 1700);
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      if (!signal.aborted) toast('已复制');
    } catch {
      if (signal.aborted) return;
      $('.fx-manual textarea').value = text;
      $('.fx-manual').showModal();
      $('.fx-manual textarea').select();
    }
  }
  function source() {
    return src.replace(
      'const defaults = ' + JSON.stringify(item.defaults),
      'const defaults = ' + JSON.stringify(values),
    );
  }
  function usage() {
    return `<div id="demo" style="height: 380px"></div>
<script type="module">
  import { mount } from './${item.id}.mjs';
  const fx = mount(document.querySelector('#demo'), ${JSON.stringify(values)});
  // 卸载时调用 fx.destroy()
</script>`;
  }
  function agent() {
    return [
      item.name + ' · ' + item.en,
      item.principle,
      item.use,
      location.href,
      '浏览器 ES 模块，无第三方依赖。保留键盘和减少动态支持。用 fx.update(options) 调参，卸载时调用 fx.destroy()。',
      '验收 · ' + item.check,
      '当前参数 ' + JSON.stringify(values),
      '~~~html',
      usage(),
      '~~~',
      item.id + '.mjs',
      '~~~js',
      source(),
      '~~~',
    ].join('\n');
  }
  function paintCode() {
    if (!src) return;
    if (!$('.code-sheet[data-pane=usage]').hidden) $('[data-pane=usage] pre').textContent = usage();
    if ($('[data-pane=code]').hidden) return;
    const pre = $('[data-pane=code] pre');
    const re =
      /(\/\/[^\n]*|'.*?'|".*?"|\x60[\s\S]*?\x60|\b(?:function|let|return|if|else|const|for|of|new|export|true|false|null|while)\b|\b\d+(?:\.\d+)?\b)/g;
    const result = document.createDocumentFragment();
    source()
      .split(re)
      .forEach((s, i) => {
        if (i % 2 === 0) {
          result.append(s);
          return;
        }
        const span = document.createElement('span');
        span.className = s.startsWith('//')
          ? 'comment'
          : /^['"\x60]/.test(s)
            ? 'string'
            : /^\d/.test(s)
              ? 'number'
              : 'keyword';
        span.textContent = s;
        result.append(span);
      });
    pre.replaceChildren(result);
  }
  function mode(name) {
    for (const b of all('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === name));
    for (const panel of all('[data-pane]')) panel.hidden = panel.dataset.pane !== name;
    paintCode();
  }
  function controls() {
    $('.sliders').innerHTML = item.params
      .map(
        (a) =>
          `<label>${a.label}<output></output><input type="range" name="${a.key}" aria-label="${a.label}" min="${a.min}" max="${a.max}" step="${a.step}" value="${values[a.key]}"></label>`,
      )
      .join('');
    const report = (el, a) => {
      values[a.key] = el.valueAsNumber;
      el.previousElementSibling.value = el.value + a.unit;
      el.style.setProperty('--filled', ((el.valueAsNumber - a.min) / (a.max - a.min)) * 100 + '%');
    };
    const sync = () => {
      const url = new URLSearchParams({ effect: item.id });
      for (const a of item.params) {
        const el = $(`.sliders input[name="${a.key}"]`);
        report(el, a);
        if (values[a.key] !== item.defaults[a.key]) url.set(a.key, el.value);
      }
      history.replaceState(history.state, '', '#/interfaces?' + url);
      fx?.update(values);
      paintCode();
    };
    for (const [i, el] of all('.sliders input').entries()) {
      report(el, item.params[i]);
      el.oninput = sync;
    }
  }
  function pause(value) {
    paused = value;
    fx?.pause(value);
    action('pause').innerHTML = icon(value ? 'play' : 'pause');
    action('pause').ariaLabel = action('pause').title = value ? '继续播放' : '暂停';
    action('pause').hidden = reduced.matches || !['harmonic', 'mist', 'fusion', 'orbit'].includes(item.id);
  }
  function restart() {
    fx?.destroy();
    fx = module.mount(host, values);
    pause(false);
  }
  function expand(on) {
    main.classList.toggle('expanded', on);
    action('expand').innerHTML = icon(on ? 'shrink' : 'expand');
    action('expand').ariaLabel = action('expand').title = on ? '退出放大' : '放大预览';
    for (const el of root.querySelectorAll(
      '.site-header,.site-footer,.atlas-left,#atlas-nav,.atlas-body > :not(.exhibit)',
    ))
      el.inert = on;
  }
  async function route() {
    if (signal.aborted || !records.length || !location.hash.startsWith('#/interfaces') || !isAtlas()) return;
    const token = ++version;
    fx?.destroy();
    fx = module = src = null;
    host.replaceChildren();
    const q = params();
    item = records.find((r) => r.id === q.get('effect')) ?? records[0];
    values = { ...item.defaults };
    for (const a of item.params) {
      const n = Number(q.get(a.key));
      if (q.has(a.key) && Number.isFinite(n)) values[a.key] = Math.max(a.min, Math.min(n, a.max));
    }
    menu(false);
    if (main.classList.contains('expanded')) expand(false);
    main.dataset.effect = item.id;
    list();
    const next = records[(records.indexOf(item) + 1) % records.length];
    $('.next-item').href = linkTo(next.id);
    $('.next-item').textContent = next.name + ' →';
    $('.atlas-body h2').innerHTML = `${item.name} <small>${item.en}</small>`;
    $('.playback p').textContent = item.hint;
    $('[data-pane=code] b').textContent = item.id + '.mjs';
    $('.atlas-detail').innerHTML =
      `<section><h3>适用场景</h3><p>${item.use}</p></section><section><h3>验收要点</h3><p>${item.check}</p></section>`;
    mode('live');
    controls();
    if (token > 1) {
      $('.atlas-body h2').focus({ preventScroll: true });
      scrollTo(0, 0);
    }
    $('.atlas-body').inert = true;
    try {
      const { code, text } = await loadEffect(item, signal);
      if (token !== version || signal.aborted) return;
      module = code;
      src = text;
      restart();
      if (!reduced.matches) host.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 320 });
    } catch {
      if (token !== version || signal.aborted) return;
      host.innerHTML = '<button data-fx="retry">加载失败，重试</button>';
    } finally {
      if (token === version && !signal.aborted) $('.atlas-body').inert = false;
    }
  }
  input.oninput = list;
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      $('.atlas-list a')?.click();
    }
  };
  main.onclick = (e) => {
    const a = e.target.closest('a');
    if (a && a.hash === location.hash) menu(false);
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.mode) {
      if (src) mode(b.dataset.mode);
      return;
    }
    const k = b.dataset.fx;
    if (k === 'menu') {
      const open = !main.classList.contains('show-menu');
      menu(open);
      if (open) input.focus({ preventScroll: true });
      return;
    }
    if (k === 'stars' || k === 'clear') {
      onlyFav = k === 'stars' && !onlyFav;
      if (k === 'clear') input.value = '';
      list();
      return;
    }
    if (k === 'retry') return route();
    if (k === 'dismiss') return $('.fx-manual').close();
    if (!fx) return;
    switch (k) {
      case 'star':
        if (favorites.has(item.id)) favorites.delete(item.id);
        else favorites.add(item.id);
        try {
          localStorage.setItem(storageKey, JSON.stringify([...favorites]));
        } catch {
          toast('仅本次有效');
        }
        list();
        break;
      case 'expand':
        expand(!main.classList.contains('expanded'));
        break;
      case 'pause':
        pause(!paused);
        break;
      case 'replay':
        restart();
        break;
      case 'reset':
        values = { ...item.defaults };
        history.replaceState(history.state, '', linkTo(item.id));
        controls();
        restart();
        paintCode();
        break;
      case 'copy':
        copy(source());
        break;
      case 'usage':
        copy(usage());
        break;
      case 'agent':
        copy(agent());
        break;
      case 'link':
        copy(location.href);
        break;
      case 'save': {
        const el = document.createElement('a');
        el.href = URL.createObjectURL(new Blob([source()], { type: 'text/javascript' }));
        el.download = item.id + '.mjs';
        el.click();
        setTimeout(() => URL.revokeObjectURL(el.href), 3000);
        break;
      }
    }
  };
  window.addEventListener('hashchange', route, { signal });
  reduced.addEventListener(
    'change',
    () => {
      if (fx) pause(false);
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        if (main.classList.contains('expanded')) expand(false);
        else menu(false);
      }
    },
    { signal },
  );
  readAtlas(signal)
    .then((items) => {
      records = items;
      return route();
    })
    .catch(() => {
      if (!signal.aborted) $('.atlas-body').innerHTML = '<a href="">索引加载失败，重新加载</a>';
    });
  return () => {
    ++version;
    controller.abort();
    clearTimeout(toastTimer);
    fx?.destroy();
    if (main.classList.contains('expanded')) expand(false);
  };
}
