import {createGalleryNav} from './gallery-nav-motion.js?v=16';
// Original interface and transitions. Only measurements and public-domain works were used as visual references.
const by=k=>document.getElementById(k);
export function installMuseumUI(){
 const menu=by('museumMenu'),mark=by('mark'),hamb=by('menuToggle'),mast=mark.closest('.mast'),nav=menu.querySelector('.nav-choices');
 const period=by('period'),century=by('century'),tools=by('galleryTools'),other=by('otherOptions'),cent=by('centuryOptions');
 const known=new Set(['renaissance','baroque','rococo','impressionism']);
 const pick=(kind,v,target)=>{period.value=kind==='period'?v:'';century.value=kind==='century'?v:'';(kind==='century'?century:period).dispatchEvent(new Event('change'));refresh();motion.afterPick(target)};
 const optionButton=(label,kind,value)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset[kind]=value;b.onclick=()=>pick(kind,value,b);return b};
 for(const o of period.options)if(o.value&&!known.has(o.value))other.append(optionButton(o.textContent,'period',o.value));
 // The reference menu includes three unrepresented periods. Labels are explicit disabled states,
 // never invented collection records; omit them in the smaller independent Met collection.
 if([...period.options].filter(o=>o.value).length>=14){
   for(const [key,label,after] of [['neoclassicism','新古典主义','romanticism'],['realism','现实主义',''],['post-impressionism','后印象派','']]){
     if(other.querySelector('[data-period="'+key+'"]'))continue;
     const el=document.createElement('button');el.type='button';el.textContent=label;el.dataset.period=key;el.disabled=true;el.title='本展馆尚无已收录作品';
     const successor=after?other.querySelector('[data-period="'+after+'"]'):null;other.insertBefore(el,successor);
   }
 }

 for(const o of century.options)if(o.value){let n=Number(o.value);cent.append(optionButton(((n-1)*100)+'–'+(n*100),'century',o.value))}
 function refresh(){for(const b of nav.querySelectorAll('[data-filter]')){const f=b.dataset.filter;b.disabled=f!=='all'&&![...period.options].some(o=>o.value===f);b.setAttribute('aria-pressed',String(f==='all'?!period.value&&!century.value:f===period.value))}for(const b of other.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.period===period.value));for(const b of cent.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.century===century.value));by('otherFilter').setAttribute('aria-pressed',String(Boolean(period.value&&!known.has(period.value))));by('centuryFilter').setAttribute('aria-pressed',String(Boolean(century.value)))}
 const submenus=[[tools,by('toolsFilter')],[other,by('otherFilter')],[cent,by('centuryFilter')]];
 const motion=createGalleryNav({mast,mark,menu,nav,hamb,close:by('dismissMenu'),submenus});
 const set=(v)=>motion.set(v);
 for(const node of [mark,hamb,by('dismissMenu'),by('here')])node.addEventListener('click',motion.toggle);
 for(const b of nav.querySelectorAll('[data-filter]'))b.addEventListener('click',()=>pick('period',b.dataset.filter==='all'?'':b.dataset.filter,b));
 for(const [box,trigger]of submenus)trigger.onclick=()=>motion.choose(motion.active===box?null:box);
 document.addEventListener('pointerdown',e=>{if(motion.opened&&!e.target.closest('#museumMenu,.mast,#here'))set(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&motion.opened){const current=motion.active;if(current){motion.choose(null);submenus.find(([box])=>box===current)?.[1].focus({preventScroll:true})}else{set(false);hamb.focus({preventScroll:true})}e.preventDefault()}});
 for(const k of [period,century])k.addEventListener('change',refresh);
 by('openIndex').addEventListener('click',()=>set(false));refresh();
}
const essays={
'rococo/fetes-venitiennes':{source:'https://www.nationalgalleries.org/art-and-artists/5560/f%C3%AAtes-v%C3%A9nitiennes',label:'苏格兰国家美术馆 · 作品导览',body:'一场舞会藏在花园深处。白裙舞者站在画面中央；左边的男舞者向她转身，右边坐着的乐手用一种小风笛伴奏。衣料的亮色把三个人串在一起，视线却并没有落在同一个地方。\n\n据苏格兰国家美术馆的研究，华托可能把自己画成了乐手，也将好友、画家尼古拉·弗勒赫尔画成舞者。画面究竟指向怎样的一段私人故事，没有定论。'},
'northern-renaissance/the-harvesters':{source:'https://www.metmuseum.org/art/collection/search/435809',label:'大都会艺术博物馆 · 作品导览',body:'在前景，一片麦田同时容纳了劳作和午休：有人弯腰割麦，有人在树荫下围着食物坐下。远处的水面和田埂把这一小段日常延伸到地平线。\n\n大都会博物馆的馆藏记录说明：这是勃鲁盖尔为安特卫普一位商人绘制的六幅季节组画之一，原本悬挂在乡间宅邸的餐厅里。今天我们能看到的不是一幅孤立的风俗画，而是那套室内风景的一个片段。'}
};
export function curatorial(w){
 const wId=w.id.endsWith('/met-435809')?'northern-renaissance/the-harvesters':w.id;if(essays[wId])return essays[wId];
 if(w.id.includes('/met-'))return null;const museum=(w.museum&&!/^(未注明|unknown|unknown museum)$/i.test(w.museum))?w.museum:'';const medium=w.medium||'',place=w.region||'';const body=[place&&'创作地区：'+place,medium&&'媒介：'+medium,museum&&'现藏：'+museum].filter(Boolean).join('。');
 return body?{body:body+'。',source:w.textSourceUrl||w.sourceUrl,label:'查阅编目资料'}:null;
}
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let anim=null,timer=null,hero=null;
function clear(){if(timer)clearTimeout(timer);timer=null;if(anim){anim.onfinish=null;anim.cancel();anim=null}if(hero){hero.remove();hero=null}}
function fitted(w,h,box){const r=Math.min(box.width/w,box.height/h);const W=w*r,H=h*r;return{x:box.x+(box.width-W)/2,y:box.y+(box.height-H)/2,width:W,height:H}}
function artworkRect(tile){const im=tile.querySelector('img'),src=im?.getBoundingClientRect();if(!src||!im.naturalWidth)return null;return fitted(im.naturalWidth,im.naturalHeight,src)}
function stageRect(tile){const img=tile.querySelector('img'),host=by('lightbox').getBoundingClientRect(),phone=matchMedia('(max-width:680px)').matches,ix=phone?16:Math.min(64,host.width*.075),iy=phone?20:Math.min(64,host.height*.075);return fitted(img.naturalWidth,img.naturalHeight,{x:host.x+ix,y:host.y+iy,width:host.width-ix*2,height:host.height-iy*2})}
function flight(tile,detail,reverse,done){
 if(reduced()||!tile?.isConnected)return false;const a=artworkRect(tile);if(!a||!a.width||!a.height)return false;clear();detail.classList.toggle('entering',!reverse);detail.classList.toggle('outgoing',reverse);
 const b=stageRect(tile),from=reverse?b:a,to=reverse?a:b;hero=tile.querySelector('img').cloneNode();hero.className='flying-piece';hero.alt='';Object.assign(hero.style,{position:'fixed',left:from.x+'px',top:from.y+'px',width:from.width+'px',height:from.height+'px',zIndex:7,pointerEvents:'none',objectFit:'contain',transformOrigin:'0 0'});detail.append(hero);
 const duration=reverse?330:440, displacement='translate('+(to.x-from.x)+'px,'+(to.y-from.y)+'px) scale('+(to.width/from.width)+','+(to.height/from.height)+')';let end=false;const finish=()=>{if(end)return;end=true;clear();detail.classList.remove('entering');if(done)done()};
 anim=hero.animate([{transform:'translate(0,0) scale(1)'},{transform:displacement}],{duration,easing:'cubic-bezier(.22,.67,.16,1)',fill:'forwards'});anim.onfinish=finish;timer=setTimeout(finish,duration+80);return true;
}
export function transitionIn(tile,w,detail){if(detail.open)flight(tile,detail,false)}
export function transitionOut(tile,detail,done){return flight(tile,detail,true,done)}

// Desktop follows the same physical strip interaction. Handheld touch remains the native scroller.
export function installRelatedDrag(strip){
 let p=null,glide=0,suppressUntil=0;
 const cancel=()=>{if(glide)cancelAnimationFrame(glide);glide=0};
 strip.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;cancel();suppressUntil=0;p={id:e.pointerId,x:e.clientX,origin:e.clientX,last:performance.now(),start:strip.scrollLeft,v:0,moved:false}});
 strip.addEventListener('pointermove',e=>{if(p?.id!==e.pointerId)return;const d=e.clientX-p.origin;if(!p.moved&&Math.abs(d)>6){p.moved=true;strip.setPointerCapture(e.pointerId);strip.classList.add('dragging')}if(!p.moved)return;e.preventDefault();const now=performance.now(),dt=Math.max(8,now-p.last);p.v=.4*p.v+.6*(p.x-e.clientX)/dt;p.x=e.clientX;p.last=now;strip.scrollLeft=p.start-d});
 const end=e=>{if(p?.id!==e.pointerId)return;const q=p;p=null;strip.classList.remove('dragging');if(q.moved){suppressUntil=performance.now()+700;const start=strip.scrollLeft,end=Math.max(0,Math.min(strip.scrollWidth-strip.clientWidth,start+(e.type==='pointerup'&&performance.now()-q.last<100?q.v*124:0)));if(!matchMedia('(prefers-reduced-motion: reduce)').matches){let time=performance.now();const tick=now=>{const u=Math.min(1,(now-time)/420);strip.scrollLeft=start+(end-start)*(1-(1-u)**3);if(u<1)glide=requestAnimationFrame(tick);else glide=0};glide=requestAnimationFrame(tick)}}};
 strip.addEventListener('pointerup',end);strip.addEventListener('pointercancel',end);strip.addEventListener('lostpointercapture',end);strip.addEventListener('pointerleave',e=>{if(p&&!p.moved)p=null});
 strip.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
 strip.addEventListener('dragstart',e=>e.preventDefault());strip.addEventListener('wheel',cancel,{passive:true});strip.addEventListener('touchstart',()=>{cancel();suppressUntil=0},{passive:true});
}
