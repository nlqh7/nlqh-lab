import {installMuseumUI,installRelatedDrag,curatorial,transitionIn,transitionOut} from './museum.js?v=16';
import {readModel,eligible,compareWorks,centuryFor,canon,searchMatch,clamp} from './model.js?v=16';
import {Viewport} from './viewport.js?v=16';
const $=selector=>document.querySelector(selector), by=id=>document.getElementById(id);
const list=by('list'),cat=by('catalog'),detail=by('detail'),veil=by('notice');
const chinesePeriods={'gothic':'哥特艺术','northern-renaissance':'北方文艺复兴','renaissance':'文艺复兴','mannerism':'矫饰主义','baroque':'巴洛克','dutch-golden-age':'荷兰黄金时代','rococo':'洛可可','romanticism':'浪漫主义','impressionism':'印象派','post-impressionism':'后印象派','neoclassicism':'新古典主义','realism':'现实主义','symbolism':'象征主义','ukiyo-e':'浮世绘','hudson-river-school':'哈得孙河画派','pre-raphaelite':'拉斐尔前派','pre-raphaelites':'拉斐尔前派','art-nouveau':'新艺术','academic-art':'学院艺术','dutch-18th-century':'18世纪荷兰','british-18th-century':'18世纪英国','american-18th-century':'18世纪美国','view-painting':'城市风景画','still-life-and-daily-life':'静物与日常生活'};
const $txt=(id,txt)=>{const n=by(id);if(n.textContent!==String(txt||''))n.textContent=txt||''};
const btn=(txt,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=txt;b.onclick=fn;return b};
function option(s,value,txt){const o=new Option(txt,value);s.add(o)}
const params=new URLSearchParams(location.search),halls=JSON.parse(by('halls').textContent),hall=halls.find(h=>h.id===params.get('collection'))||halls[0],sample=!hall.seed,manifestUrl=new URL(hall.manifest,location.href);
let archiveLoaded=sample,archiveLoading=null;let model,sorted=[],pool=[],near=-1,focusedId=null,last=0,results=[],resultLimit=60,wallReturn=null,detailReturn='wall',zoom=1,ox=0,oy=0,detailGeneration=0,detailDrag=null,transitioning=false,initialHash=true,related=[];
let period=by('period'),century=by('century'),rail=by('timeRail');
let pruneTimer=0; const broken=new Set(),imgOK=w=>w.image.verified&&!broken.has(w.id);
const sortedIndex=new Map();
const wall=new Viewport({host:by('wall'),world:by('world'),profile:hall.profile,open:id=>openWork(id,'wall'),bad:id=>{if(broken.has(id))return;broken.add(id);clearTimeout(pruneTimer);pruneTimer=setTimeout(()=>{const camera=wall.camera();apply({camera});stats()},140)},change:(i,z,timeline)=>{
  $txt('scale',Math.round(z*100)+'%');by('minus').disabled=z<=.381;by('plus').disabled=z>=2.999;
  near=i;const yr=timeline.year,periodLabel=timeline.period;
  $txt('nearest',periodLabel||'未选作品');$txt('yr',yr??'—');rail.setAttribute('aria-valuenow',String(yr??0));rail.setAttribute('aria-valuetext',yr==null?'年代未详':String(yr)+' 年');
  by('ticks').style.setProperty('--tick-shift',((timeline.position%25+25)%25)+'px');
}});
function clearNotice(){veil.hidden=true;veil.replaceChildren()}
function blankNotice(text,actions){veil.hidden=false;veil.replaceChildren(document.createTextNode(text));const row=document.createElement('div');row.className='note-actions';for(const [label,fn] of actions)row.append(btn(label,fn));veil.append(row)}
function stats(){const n=model.works.filter(imgOK).length,all=model.indexTotal||model.works.length;$txt('nAll',all.toLocaleString('zh-CN'));$txt('imageStats',sample?hall.title+' · '+n+' 幅':n+' 幅可看 / '+all.toLocaleString('zh-CN')+' 条索引')}
function apply({camera,animate=false,entry}={}){
  if(animate){wall.transitionTo(()=>apply({entry:'in'}));return}
  sorted=model.works.filter(w=>eligible(w,period.value,century.value)).sort(compareWorks);
  pool=sorted.filter(imgOK);sortedIndex.clear();pool.forEach((w,i)=>sortedIndex.set(w.id,i));
  near=-2;wall.setItems(pool,{entry:camera||currentId()?'none':entry});if(camera)wall.restore(camera);
  const known=pool.filter(w=>w.year!=null);$txt('firstDate',known[0]?.year?.toString());$txt('lastDate',known.at(-1)?.year?.toString());
  rail.setAttribute('aria-valuemin',String(Math.round(wall.columnDates[0]?.min??wall.columnDates[0]?.year??0)));rail.setAttribute('aria-valuemax',String(Math.round(wall.columnDates.at(-1)?.max??wall.columnDates.at(-1)?.year??0)));rail.setAttribute('aria-disabled',String(wall.cols<2));rail.tabIndex=wall.cols<2?-1:0;
  if(pool.length)clearNotice();else blankNotice(!archiveLoaded?'这个范围尚未缓存展图。可查阅完整作品索引。':sorted.length?'这个范围有 '+sorted.length+' 条记录，暂没有核实可展示的图片。':'当前流派与世纪没有交集。',[['浏览作品索引',()=>openCatalog()],['清除筛选',()=>{period.value='';century.value='';writeFilters();apply()}]]);
}
function setFilters(){
  for(const [id,label] of model.periods){option(period,id,chinesePeriods[id]||label)}
  const c=[...new Set(model.works.map(w=>centuryFor(w.year)).filter(Boolean))].sort((a,b)=>a-b);
  const centuries=sample?c:[...new Set([...c,13,14,15,16,17,18,19])].sort((a,b)=>a-b);centuries.forEach(n=>option(century,String(n),String(n)+' 世纪'));period.value=[...period.options].some(o=>o.value===params.get('period'))?params.get('period'):'';century.value=[...century.options].some(o=>o.value===params.get('century'))?params.get('century'):'';period.onchange=century.onchange=()=>{writeFilters();apply({animate:true})};
}
async function openCatalog(keep=false){
  if(!keep){by('search').value='';by('onlyImages').checked=false;resultLimit=60;list.scrollTop=0}
  if(!cat.open)cat.showModal();if(!archiveLoaded){$txt('indexCount','正在打开完整索引…');try{await ensureFull()}catch(err){$txt('indexCount','完整索引暂不可用，可查本地馆藏。')}}if(!keep)refreshList();if(matchMedia('(pointer:fine)').matches)by('search').focus({preventScroll:true});
}
function refreshList(more=false){
  if(!more){const query=canon(by('search').value).split(/\s+/).filter(Boolean);results=sorted.filter(w=>(!by('onlyImages').checked||imgOK(w))&&searchMatch(w,query));resultLimit=60;list.replaceChildren();list.scrollTop=0}
  const start=list.querySelectorAll('.entry').length;
  $txt('indexCount',(period.value||century.value?'当前筛选 · ':'')+results.length.toLocaleString('zh-CN')+' 件作品');
  const frag=document.createDocumentFragment();
  for(const w of results.slice(start,resultLimit)){const li=document.createElement('li'),b=btn('',()=>openWork(w.id,'index'));b.className='entry';b.dataset.id=w.id;
    if(imgOK(w)&&w.image.thumbnailUrl){const im=new Image();im.alt='';im.decoding='async';im.loading='lazy';im.src=w.image.tinyUrl||w.image.thumbnailUrl;im.onerror=()=>{im.hidden=true};b.append(im)}
    else{const no=document.createElement('span');no.setAttribute('aria-hidden','true');no.className='noimg';no.textContent='◻';b.append(no)}
    const s=document.createElement('span'),t=document.createElement('strong'),a=document.createElement('small'),date=document.createElement('time');t.textContent=w.title;a.textContent=[w.artist,w.periodLabel].join(' · ');date.textContent=imgOK(w)?w.date:'仅索引 ↗';s.append(t,a);b.append(s,date);li.append(b);frag.append(li)}
  list.append(frag);if(results.length===0){const li=document.createElement('li');li.className='list-empty';li.textContent='没有匹配作品。可换一个词，或回到画墙清除流派和世纪筛选。';list.append(li)}
  by('more').hidden=resultLimit>=results.length;
}
function decorate(data){const m=readModel(data,manifestUrl);m.indexTotal=data.coverage?.totalIndexEntries||m.works.length;for(const w of m.works){w.periodLabel=chinesePeriods[w.period]||w.periodLabel;w.search+=' '+canon(w.periodLabel)}return m}
async function readCatalog(url,compressed=true){
  const plain=async()=>{const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
  if(!compressed||typeof DecompressionStream!=='function')return plain();
  try{const r=await fetch(String(url)+'.gz');if(!r.ok)return plain();const data=new Uint8Array(await r.arrayBuffer());
    if(data[0]!==31||data[1]!==139)return JSON.parse(new TextDecoder().decode(data));
    return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  }catch{return plain()}
}
async function ensureFull(){
 if(archiveLoaded||sample)return;if(archiveLoading)return archiveLoading;
 archiveLoading=(async()=>{
   const newer=decorate(await readCatalog(manifestUrl)),snapshot=wall.camera();
   // The first-layer index contains all verified local works and the identical geometry.
   // Enrich old objects in place rather than replacing a live wall or restarting detail zoom.
   const before=model.works.filter(w=>w.image.verified),after=newer.works.filter(w=>w.image.verified);
   const same=before.length===after.length&&after.every(w=>model.byId.get(w.id)?.image.thumbnailUrl===w.image.thumbnailUrl);
   if(same){
     newer.works=newer.works.map(w=>{const old=model.byId.get(w.id);return old?Object.assign(old,w):w});
     newer.byId=new Map(newer.works.map(w=>[w.id,w]));model=newer;archiveLoaded=true;
     sorted=model.works.filter(w=>eligible(w,period.value,century.value)).sort(compareWorks);
     if(detail.open&&focusedId){const full=model.byId.get(focusedId);if(full)fillMetadata(full)}
   }else{model=newer;archiveLoaded=true;apply({camera:snapshot})}
   stats()
 })();try{await archiveLoading}finally{archiveLoading=null}
}

function writeFilters(){const u=new URL(location.href);for(const [k,v] of [['period',period.value],['century',century.value]]){if(v)u.searchParams.set(k,v);else u.searchParams.delete(k)}history.replaceState(history.state,'',u.pathname+u.search+u.hash)}
function currentId(){if(!location.hash.startsWith('#work='))return null;try{return decodeURIComponent(location.hash.slice(6))}catch{return null}}
function openWork(id,from){if(!model.byId.has(id))return;wall.stopInertia?.();if(!detail.open){wallReturn={camera:wall.camera(),period:period.value,century:century.value};detailReturn=from;if(cat.open)cat.close()}
  const hash='#work='+encodeURIComponent(id);if(currentId()!==id){const state={wallWork:true};if(detail.open)history.replaceState(state,'',hash);else history.pushState(state,'',hash)}
  show(id)}
function link(el,url){el.hidden=!url;if(url)el.href=url;else el.removeAttribute('href')}
const notes={
  '437056':'两幅肖像相向而坐。看衣领和深色背景之间极细的明暗边界，再回到两个人并未相遇的目光。',
  '435809':'先从前景的树干往远处看：成熟的麦田分开两群人，收割与午休在同一片金色里发生。',
  '437329':'从举臂的人物出发，顺着身体的斜线看过去。阶梯和楼廊的水平线，反衬出前景人物的激烈动作。',
  '437397':'不妨先看脸颊和帽檐的交界。衣袍退入暗处，脸上的短笔触却一层层浮起来。',
  '436105':'视线可以沿着那只向上指的手移动，再回到递出的酒杯。两组手势把房间里的静与动连在一起。',
  '437153':'人物与斯芬克斯之间最紧张的地方不是爪子，而是相对的两双眼睛。竖长的幅面收窄了他们之间的空间。',
  '436121':'画面中央几乎全被花束占据，人物反倒坐在右侧边缘。留意空隙如何让花与人互相平衡。',
  '436532':'草帽周围的短笔触像一圈圈方向标。靠近看，脸部的颜色并非一块肤色，而由细碎的冷暖互相衬托。',
  '436533':'暗色皮革和明亮地面紧贴在一起。鞋带、折痕和投影给一件普通旧物留下了重量。',
  '459123':'沿衣袖和襁褓的轮廓观察，母亲与孩子构成一组紧凑的形状，背景色把它们托到眼前。',
  '436535':'云不是静止的背景。天空、麦浪、山脊的弧线彼此呼应，竖直的柏树让起伏的画面有了支点。',
  '436536':'树干、弯下的腰和伸出的手臂彼此呼应。近看笔触，远看动作，画里有两套不同的节奏。',
  '437980':'先看柏树如何越过地平线，再看树冠边缘。它与周围天空用的是不同方向的笔触。'
};
function neighbors(w,mode){
  const src=sorted.length?sorted:model.works,others=src.filter(x=>x.id!==w.id&&x.image.verified);
  const author=others.filter(x=>x.artist===w.artist&&!/^(unknown|artist unknown|作者未详)/i.test(x.artist)),periodWorks=others.filter(x=>x.period===w.period);
  const area=by('relatedArea'),strip=by('related');area.hidden=!others.length;if(!others.length)return;
  const key=mode||(author.length>=5?'author':periodWorks.length?'period':author.length?'author':'more');related=(key==='author'?author:key==='period'?periodWorks:others).slice(0,8);
  $txt('relatedTitle',key==='more'?'继续漫游':'相关作品');
  for(const [id,set,m] of [['relAuthor',author,'author'],['relPeriod',periodWorks,'period']]){const b=by(id);b.disabled=!set.length;b.setAttribute('aria-pressed',String(m===key));b.onclick=()=>neighbors(w,m)}
  strip.replaceChildren();for(const item of related){const b=btn('',()=>openWork(item.id,detailReturn));b.title=item.title;b.setAttribute('aria-label','查看相关作品：'+item.title);const a=new Image();a.alt='';a.draggable=false;a.loading='lazy';a.decoding='async';a.src=item.image.tinyUrl||item.image.thumbnailUrl||item.image.url;b.append(a);strip.append(b)}
}

function fillMetadata(w){
  $txt('detailTitle',w.title);$txt('original',w.titleOriginal&&w.titleOriginal!==w.title?w.titleOriginal:'');$txt('by',[w.artist,w.artistOriginal].filter(Boolean).join(' / '));
  $txt('detailYear',w.date);$txt('detailPeriod',w.periodLabel);$txt('date',w.date);$txt('museum',w.museum);$txt('medium',w.medium);by('mediumRow').hidden=!w.medium;const essay=curatorial(w);$txt('curator',essay?.body||notes[w.id.match(/met-(\d+)/)?.[1]]||'');link(by('essaySource'),essay?.source);by('essaySource').textContent=essay?essay.label+' ↗':'';
  $txt('rights',w.image.verified?[w.image.license||'开放馆藏',w.image.credit].filter(Boolean).join(' · '):w.image.rightsRestriction?'馆方图像使用有附加限制':w.image.externallyVerified?'已核验来源，展图尚未收录':'仅编目，未收录可展示图像');
  const originalTextUrl=w.image.rightsRestriction?w.museumUrl||w.sourceUrl:essay?.source||w.museumUrl||w.textSourceUrl||w.sourceUrl;link(by('source'),originalTextUrl);by('source').textContent=originalTextUrl?.includes('blick.gallery')?'参考作品页 ↗':originalTextUrl?.includes('wikipedia.org')?'百科资料 ↗':'馆方来源 ↗';link(by('mediaSource'),w.image.sourceUrl);by('mediaSource').textContent='图像出处 ↗';const lic=by('licenseSource');link(lic,w.image.licenseUrl||w.image.rightsReviewUrl);lic.textContent=w.image.rightsRestriction?'图像使用说明 ↗':'查看许可 ↗';const ext=by('externalImage');link(ext,w.image.externalImageUrl);
  const separate=w.sourceUrl&&w.textSourceUrl&&w.sourceUrl!==w.textSourceUrl;const e=by('referenceSource');link(e,separate?w.sourceUrl:null);
}
function show(id){
  const w=model.byId.get(id);if(!w)return;focusedId=id;detailGeneration++;const generation=detailGeneration;
  const opening=!detail.open;const tile=opening&&detailReturn==='wall'?[...by('world').children].find(e=>e.dataset.id===id&&e.classList.contains('ready')):null;if(opening)detail.showModal();detail.classList.remove('outgoing');by('provenance').open=false;fillMetadata(w);
  const stale=by('full');const im=new Image();im.id='full';im.alt=w.title+' · '+w.artist;im.decoding='async';im.draggable=false;stale.replaceWith(im);by('missing').hidden=true;
  const unavailable=txt=>{if(generation!==detailGeneration)return;im.hidden=true;by('missing').hidden=false;$txt('missing',txt);by('pixelRow').hidden=true;by('lens').hidden=true;};
  by('pixelRow').hidden=!imgOK(w);$txt('pixels','载入中…');zoom=1;ox=oy=0;by('lens').hidden=true;applyLens();
  if(imgOK(w)){im.hidden=true;im.onload=()=>{if(generation!==detailGeneration)return;im.hidden=false;by('missing').hidden=true;by('lens').hidden=false;const viaDetail=w.image.detailUrl&&im.src===w.image.detailUrl;const sz=im.naturalWidth+' × '+im.naturalHeight+' px';$txt('pixels',sz+(viaDetail?' · 独立细节图':w.image.url===w.image.thumbnailUrl?' · 当前为预览图':' · 馆方图像'));applyLens()};im.onerror=()=>{if(generation!==detailGeneration)return;const fallback=w.image.thumbnailUrl;if(fallback&&im.src!==fallback){im.src=fallback}else unavailable('图像暂时无法载入。仍可查看下方来源。')};im.src=w.image.url||w.image.thumbnailUrl}
  else unavailable(w.image.rightsRestriction?'该馆藏图像有附加使用条件，本展厅仅保留作品资料。可到馆方作品页观看。':'仅索引 · 此作品尚无核实可展示的本地图像。可在来源页观看。');
  const context=detailContext(w);let pos=context.findIndex(x=>x.id===id);if(pos<0)pos=0;
  by('prev').disabled=context.length<2;by('next').disabled=context.length<2;
  by('prev').onclick=()=>openWork(context[(pos-1+context.length)%context.length].id,detailReturn);
  by('next').onclick=()=>openWork(context[(pos+1)%context.length].id,detailReturn);
  neighbors(w);if(tile)transitionIn(tile,w,detail);if(!archiveLoaded&&!sample)ensureFull().catch(()=>{});
  detail.querySelector('.label').scrollTop=0;document.title=w.title+' · '+hall.title;
}
function detailContext(w){let c=detailReturn==='index'?results:pool;if(!c.length||!c.some(x=>x.id===w.id))c=model.works;return c}
function finishDetail(){
  if(!detail.open)return;detailGeneration++;detail.close();by('full').removeAttribute('src');document.title=hall.title+' · NLQH 展馆';const old=focusedId;focusedId=null;
  if(wallReturn){const r=wallReturn;if(period.value!==r.period||century.value!==r.century){period.value=r.period;century.value=r.century;apply({camera:r.camera})}else wall.restore(r.camera)}
  if(detailReturn==='index'){openCatalog(true);const match=[...list.querySelectorAll('.entry')].find(x=>x.dataset.id===old);(match||by('search')).focus({preventScroll:true})}
  else{const tile=[...by('world').children].find(e=>e.dataset.id===old);(tile||by('wall')).focus({preventScroll:true})}wallReturn=null;
}
function closeWork(){if(!detail.open||transitioning)return;const target=detailReturn==='wall'&&[...by('world').children].find(t=>t.dataset.id===focusedId);if(target&&!detail.classList.contains('outgoing')&&transitionOut(target,detail,()=>{transitioning=false;closeWork()})){transitioning=true;return}if(history.state?.wallWork){transitioning=true;history.back();setTimeout(()=>transitioning=false,250)}
  else{history.replaceState(null,'',location.pathname+location.search);finishDetail()}}
async function syncHash(){transitioning=false;const id=currentId();if(id&&model&&!model.byId.has(id)&&!archiveLoaded){try{await ensureFull()}catch{return}}if(id&&model?.byId.has(id)){if(!detail.open)detailReturn='wall';show(id)}else if(detail.open){const tile=detailReturn==='wall'&&[...by('world').children].find(t=>t.dataset.id===focusedId);if(detail.classList.contains('outgoing')||!tile||!transitionOut(tile,detail,finishDetail))finishDetail()}}
function applyLens(){const im=by('full'),lb=by('lightbox');const ratio=im.naturalWidth&&im.naturalHeight?Math.min(im.clientWidth/im.naturalWidth,im.clientHeight/im.naturalHeight):1;const mX=Math.max(0,((im.naturalWidth||im.clientWidth)*ratio*zoom-lb.clientWidth)/2),mY=Math.max(0,((im.naturalHeight||im.clientHeight)*ratio*zoom-lb.clientHeight)/2);ox=clamp(ox,-mX,mX);oy=clamp(oy,-mY,mY);im.style.transform='translate('+ox+'px,'+oy+'px) scale('+zoom+')';lb.classList.toggle('enlarged',zoom>1.01);$txt('lens',zoom>1.01?'⊡':'⛶');by('lens').setAttribute('aria-label',zoom>1.01?'还原全图':'放大展图')}
function setLens(v,x,y,nx=x,ny=y){if(by('full').hidden)return;const z=clamp(v,1,4);if(Number.isFinite(x)&&Number.isFinite(y)){const r=by('lightbox').getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2,k=z/zoom;ox=nx-cx-(x-cx-ox)*k;oy=ny-cy-(y-cy-oy)*k}zoom=z;if(zoom===1)ox=oy=0;applyLens()}
function events(){
  installMuseumUI();installRelatedDrag(by('related'));
  document.querySelector('.mast').addEventListener('pointerdown',()=>{if(wall.motion.mode==='boot'||wall.motion.mode==='waiting')wall.skipChoreography()},{capture:true});
  let movingRail=null;
  rail.onpointerdown=e=>{if(e.button!==0||rail.getAttribute('aria-disabled')==='true')return;e.preventDefault();wall.beginRail();movingRail={id:e.pointerId,x:e.clientX};rail.dataset.focusMode='pointer';rail.focus({preventScroll:true});rail.setPointerCapture(e.pointerId);rail.classList.add('dragging')};
  rail.onpointermove=e=>{if(movingRail?.id!==e.pointerId)return;wall.railPan(e.clientX-movingRail.x);movingRail.x=e.clientX};
  const endRail=e=>{if(movingRail?.id!==e.pointerId)return;movingRail=null;wall.endRail();rail.classList.remove('dragging')};
  rail.onpointerup=endRail;rail.onpointercancel=endRail;rail.onlostpointercapture=endRail;
  rail.addEventListener('wheel',e=>{if(rail.getAttribute('aria-disabled')==='true')return;e.preventDefault();const delta=e.deltaX||e.deltaY,m=e.deltaMode===1?16:1;wall.railPan(-delta*m/6.25)},{passive:false});
  rail.addEventListener('blur',()=>{delete rail.dataset.focusMode});
  document.addEventListener('keydown',e=>{if(e.key==='Tab')delete rail.dataset.focusMode},{capture:true});
  rail.onkeydown=e=>{if(rail.getAttribute('aria-disabled')==='true')return;rail.dataset.focusMode='keyboard';if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();wall.railPan((e.key==='ArrowLeft'?1:-1)*(e.shiftKey?54:18))}else if(e.key==='Home'||e.key==='End'){e.preventDefault();wall.goBoundary(e.key==='End')}};
  by('openIndex').onclick=()=>openCatalog();by('closeIndex').onclick=()=>cat.close();cat.addEventListener('click',e=>{if(e.target===cat)cat.close()});by('search').oninput=()=>refreshList();by('onlyImages').onchange=()=>refreshList();by('more').onclick=()=>{resultLimit+=60;refreshList(true)};
  by('minus').onclick=()=>wall.zoomBy(.8);by('plus').onclick=()=>wall.zoomBy(1.25);by('reset').onclick=()=>wall.defaultPosition();by('closeDetail').onclick=closeWork;
  addEventListener('hashchange',syncHash);addEventListener('popstate',()=>{if(model)syncHash()});detail.addEventListener('cancel',e=>{e.preventDefault();if(zoom>1.01)setLens(1);else closeWork()});
  by('lens').onclick=()=>setLens(zoom>1.01?1:2);const lb=by('lightbox');lb.ondblclick=e=>{if(!e.target.closest('button'))setLens(zoom>1.01?1:2,e.clientX,e.clientY)};
  lb.addEventListener('wheel',e=>{if(!by('full').hidden){e.preventDefault();setLens(zoom*Math.exp(-e.deltaY*.002),e.clientX,e.clientY)}},{passive:false});
  const touches=new Map();let lastTap=null;
  lb.onpointerdown=e=>{if(e.target.closest('button'))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,moved:touches.size>0});if(touches.size>=2){for(const t of touches.values())t.moved=true}lb.setPointerCapture(e.pointerId)};
  lb.onpointermove=e=>{const a=touches.get(e.pointerId);if(!a)return;const b=[...touches].find(([key])=>key!==e.pointerId)?.[1];const x=e.clientX,y=e.clientY;if(b){const before=Math.hypot(a.x-b.x,a.y-b.y),after=Math.hypot(x-b.x,y-b.y);if(before>0)setLens(zoom*after/before,(a.x+b.x)/2,(a.y+b.y)/2,(x+b.x)/2,(y+b.y)/2)}else if(zoom>1){ox+=x-a.x;oy+=y-a.y;applyLens()}if(Math.hypot(x-a.originX,y-a.originY)>7)a.moved=true;a.x=x;a.y=y};
  lb.onpointerup=e=>{const t=touches.get(e.pointerId);touches.delete(e.pointerId);if(t&&!t.moved&&e.pointerType==='touch'){const now=performance.now();if(lastTap&&now-lastTap.ts<330&&Math.hypot(t.x-lastTap.x,t.y-lastTap.y)<27){setLens(zoom>1.01?1:2,t.x,t.y);lastTap=null}else lastTap={x:t.x,y:t.y,ts:now}}};
  lb.onpointercancel=e=>touches.delete(e.pointerId);detail.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();by('prev').click()}if(e.key==='ArrowRight'){e.preventDefault();by('next').click()}if(e.key==='+'||e.key==='='){e.preventDefault();setLens(zoom*1.2)}if(e.key==='-'){e.preventDefault();setLens(zoom/1.2)}});
  for(const h of halls)option(by('collection'),h.id,h.label);by('collection').value=hall.id;by('collection').onchange=e=>{location.assign(location.pathname+(e.target.value===halls[0].id?'':'?collection='+encodeURIComponent(e.target.value)))};
}
try{
  $txt('hall',hall.title);$txt('hallEn',hall.english);document.title=hall.title+' · NLQH 展馆';model=decorate(await readCatalog(sample?manifestUrl:new URL(hall.seed,location.href),!sample));stats();setFilters();events();apply();if(currentId()){if(!model.byId.has(currentId())&&!sample)await ensureFull();if(model.byId.has(currentId()))syncHash();else blankNotice('没有找到这个作品编号。',[['浏览作品索引',()=>openCatalog()]])}
}catch(err){blankNotice('展览暂时无法载入：'+err.message,[['重试',()=>location.reload()],['返回实验室',()=>location.assign('/#/interfaces')]]);console.error('Gallery manifest:',err.message)}