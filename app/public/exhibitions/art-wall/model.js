const schemes = new Set(['https:', 'http:']);
export function safeUrl(raw, base=location.href) {
  if (!raw || typeof raw!=='string') return '';
  try { const u=new URL(raw,base); return schemes.has(u.protocol) ? u.href : '' } catch { return '' }
}
export const canon=x=>String(x??'').toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim();
function yearOf(w) {
  if (Number.isFinite(w.year)) return w.year;
  const text=String(w.date||'');const m=text.match(/(?:^|\b)([12]\d{3})(?:\b|[^\d])/);
  return m? Number(m[1]):null;
}
export function readModel(data,base) {
  if(data.schemaVersion!==1||!Array.isArray(data.works))throw new Error('清单格式不支持');
  const periods=new Map((data.periods||[]).filter(p=>p&&p.id).map(p=>[String(p.id),String(p.label||p.id)]));
  const seen=new Set(),works=[];
  for (const src of data.works) {
    if(!src||!src.id||seen.has(src.id))continue;seen.add(src.id);
    const a=src.image||{},id=String(src.id),p=String(src.period||'unknown');
    const full=safeUrl(a.url||a.detailUrl||a.thumbnailUrl,base),th=safeUrl(a.thumbnailUrl,base),tiny=safeUrl(a.tinyUrl,base);
    const w={...src,id,period:p,periodLabel:periods.get(p)||p,title:String(src.title||id),artist:String(src.artist||'作者未详'),museum:String(src.museum||'未注明'),year:yearOf(src),date:String(src.date||src.year||'年代未详'),sourceUrl:safeUrl(src.sourceUrl,base),textSourceUrl:safeUrl(src.textSourceUrl,base),museumUrl:safeUrl(src.museumUrl,base),image:{...a,url:full,thumbnailUrl:th,tinyUrl:tiny,sourceUrl:safeUrl(a.sourceUrl,base),licenseUrl:safeUrl(a.licenseUrl,base),rightsReviewUrl:safeUrl(a.rightsReviewUrl,base),detailUrl:safeUrl(a.detailUrl,base),externalImageUrl:safeUrl(a.externalImageUrl,base),width:Number(a.width)||0,height:Number(a.height)||0,verified:a.status==='verified'&&Boolean(full||th)}};
    w.search=canon([w.title,w.titleOriginal,w.artist,w.artistOriginal,w.date,w.museum,w.periodLabel,w.period,w.medium,w.id].filter(Boolean).join(' '));
    works.push(w);if(!periods.has(p))periods.set(p,w.periodLabel);
  }
  return {exhibition:data.exhibition||{},works,periods,byId:new Map(works.map(w=>[w.id,w]))};
}
export const compareWorks=(a,b)=>(a.year??99999)-(b.year??99999)||a.title.localeCompare(b.title);
export const centuryFor=y=>Number.isFinite(y)?Math.floor((y-1)/100)+1:null;
export function searchMatch(w,q){return q.every(t=>w.search.includes(t))}
export function eligible(w,period,century){return (!period||w.period===period)&&(!century||centuryFor(w.year)===Number(century))}
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
