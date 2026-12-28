// Public metadata and user-provided direct file URLs only. No login, proxy, stream bypass or music retrieval.
const hosts = {
  x: new Set(['x.com','www.x.com','twitter.com','www.twitter.com','mobile.twitter.com']),
  douyin: new Set(['douyin.com','www.douyin.com','v.douyin.com','www.iesdouyin.com','iesdouyin.com']),
  bilibili: new Set(['bilibili.com','www.bilibili.com','m.bilibili.com','b23.tv','www.b23.tv']),
};
const ext = /\.(?:mp4|webm|mov|gif)(?:$|\?)/i;
function cdn(host) {
  if (host === 'video.twimg.com') return 'x';
  if (host === 'douyinvod.com' || host.endsWith('.douyinvod.com')) return 'douyin';
  if (host === 'bilivideo.com' || host.endsWith('.bilivideo.com') || host.endsWith('.bilivideo.cn')) return 'bilibili';
  return null;
}
export function parseMediaLink(input) {
  const candidates = String(input).trim().match(/https?:\/\/[^\s<>"'，。！？；、（）\u3000]+/gi) || [];
  for (const candidate of candidates) {
    let url;
    try { url = new URL(candidate.replace(/[),.;!?]+$/, '')); } catch { continue; }
    if (!['https:','http:'].includes(url.protocol) || url.username || url.password || url.port) continue;
    url.protocol = 'https:';
    const domain = url.hostname.toLowerCase();
    const source = Object.entries(hosts).find(([, set]) => set.has(domain))?.[0];
    if (source === 'x') {
      const m = url.pathname.match(/^\/(?:([A-Za-z0-9_]{1,30})\/status|i\/web\/status)\/(\d{6,23})(?:\/(?:video|photo)\/(\d+))?\/?$/);
      if (m) return { platform:'x', kind:'post', handle:m[1] || 'i', id:m[2], index:m[3] ? Number(m[3]) : null, url:'https://x.com/' + (m[1] ? m[1] + '/status/' : 'i/web/status/') + m[2] };
    }
    if (source === 'douyin' && /^\/(?:video\/\d+|[A-Za-z0-9_-]{4,100})\/?$/.test(url.pathname)) {
      url.hash=''; return {platform:source,kind:'post',url:url.href};
    }
    if (source === 'bilibili' && (domain.endsWith('b23.tv') ? /^\/[A-Za-z0-9_-]{3,100}\/?$/.test(url.pathname) : /^\/video\/(?:BV[A-Za-z0-9]+|av\d+)\/?$/i.test(url.pathname))) {
      url.hash=''; return {platform:source,kind:'post',url:url.href};
    }
    const direct = cdn(domain);
    if (direct && ext.test(url.pathname)) return {platform:direct,kind:'direct',url:url.href};
  }
  throw new Error('请粘贴 X、抖音或哔哩哔哩的视频分享链接，或创作者提供的直链。');
}
export function safeVideoUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'video.twimg.com' && !url.username && !url.password && !url.port && /\.mp4$/i.test(url.pathname) ? url.href : null;
  } catch { return null; }
}
export function selectXMedia(payload, link) {
  if (payload?.code !== 200 || !payload.tweet || String(payload.tweet.id) !== link.id || payload.tweet.author?.protected) throw new Error('帖子不可用，请检查公开权限或原链接。');
  const list = payload.tweet.media?.all || payload.tweet.media?.videos || [];
  if (!Array.isArray(list)) throw new Error('未找到可用视频。');
  const media = (link.index ? [list[link.index - 1]] : list).filter(m => m && ['video','gif'].includes(m.type));
  return media.flatMap((m, i) => {
    const formats = [...(m.formats || []), ...(m.variants || []), {url:m.url, bitrate:0}]
      .map(f => ({url:safeVideoUrl(f.url), bitrate:Number(f.bitrate) || 0}))
      .filter(f => f.url);
    const unique = new Map();
    for (const item of formats) if (!unique.has(item.url) || unique.get(item.url).bitrate < item.bitrate) unique.set(item.url,item);
    return unique.size ? [{type:m.type, width:Number(m.width)||0,height:Number(m.height)||0, id:String(m.id||i+1), formats:[...unique.values()].sort((a,b)=>b.bitrate-a.bitrate)}] : [];
  });
}
export async function resolvePublicX(link, signal) {
  const response = await fetch('https://api.fxtwitter.com/' + encodeURIComponent(link.handle) + '/status/' + link.id,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if (!response.ok) throw new Error('公开元数据服务暂不可用（' + response.status + '）。');
  const media = selectXMedia(await response.json(),link);
  if (!media.length) throw new Error('这个帖子没有公开的视频或动图文件。');
  return media;
}
export function formatQuality(format, index) {
  const m = format.url.match(/\/(\d+)x(\d+)\//);
  if (m) return m[1] + ' × ' + m[2];
  return format.bitrate ? (format.bitrate / 1e6).toFixed(1) + ' Mbps' : index ? '备用版本' : '原始文件';
}
