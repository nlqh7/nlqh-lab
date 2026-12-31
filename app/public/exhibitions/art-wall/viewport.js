import {clamp} from './model.js';
import {resolveProfile} from './gallery-profiles.js?v=16';
import {buildLayout,openingCell,artworkSize,visibleCells} from './gallery-layout.js?v=16';
import {GalleryMotion,reducedMotion as reduceMotion} from './gallery-motion.js?v=16';
// The plane is virtually unbounded: only the nearest copy of a work may occupy the viewport.
// Work to find candidates depends on visible cells, not total records.
export class Viewport {
  constructor({host,world,open,change,bad,profile}) {
    Object.assign(this,{host,world,open,change,bad,items:[],cells:[],slots:[],rows:1,cols:1,shown:new Map(),queue:[],pending:0,pts:new Map(),x:0,y:0,z:1,epoch:0});
    this.profile=resolveProfile(profile);this.CW=this.profile.layout.cellW;this.CH=this.profile.layout.cellH;this.motion=new GalleryMotion(this.profile);this.layout={cells:this.cells,slots:this.slots,rows:1,cols:1,columnDates:[]};this.swap=null;
    this.small=()=>this.host.clientWidth<700;
    this.base=()=>this.small()?clamp(this.host.clientWidth/660,.48,.71):clamp(this.host.clientHeight/900,.66,1.2);
    this.resize=new ResizeObserver(()=>this.drawSoon());this.resize.observe(host);
    host.addEventListener('wheel',ev=>{ev.preventDefault();this.skipChoreography();const speed=ev.deltaMode===1?16:ev.deltaMode===2?this.host.clientHeight:1;const e=this.local(ev);if(ev.ctrlKey||ev.metaKey){this.stopInertia();this.zoomAt(clamp(this.z*Math.exp(-ev.deltaY*speed*.00165),.38,3),e.x,e.y)}else{this.wheelPan((ev.deltaX+(ev.shiftKey?ev.deltaY:0))*speed,(ev.shiftKey?0:ev.deltaY)*speed)}}, {passive:false});
    host.addEventListener('pointerdown',e=>this.down(e));
    host.addEventListener('pointermove',e=>this.move(e));
    host.addEventListener('pointerup',e=>this.up(e,false));
    host.addEventListener('pointercancel',e=>this.up(e,true));
    host.addEventListener('lostpointercapture',e=>{if(this.pts.has(e.pointerId))this.up(e,true)});
    // Touch now commits on the actual pointerup. Chromium may suppress its synthesized click
    // when a tap quickly follows a pan; waiting on click alone loses that genuine tap.
    // Only suppress the compatibility click from the exact already-committed touch gesture,
    // even when it arrives after the modal has opened, before any matching target can act.
    document.addEventListener('pointerdown',e=>{
      const q=this.touchCommit;if(!q)return;
      const compat=e.pointerType==='mouse'&&e.sourceCapabilities?.firesTouchEvents&&performance.now()<q.until&&Math.hypot(e.clientX-q.x,e.clientY-q.y)<24;
      if(!compat)this.touchCommit=null;
    },true);
    document.addEventListener('click',e=>{
      const q=this.touchCommit;if(!q)return;
      if(performance.now()>q.until){this.touchCommit=null;return}
      if((e.detail!==0||e.sourceCapabilities?.firesTouchEvents)&&Math.hypot(e.clientX-q.x,e.clientY-q.y)<24){this.touchCommit=null;e.preventDefault();e.stopImmediatePropagation()}
    },true);
    // Mouse buttons and assistive keyboard activation retain their normal native click flow.
    host.addEventListener('click',e=>{
      if(this.swap)return;const btn=e.target.closest('.piece');
      if(e.detail===0){if(btn){e.preventDefault();this.open(btn.dataset.id)}return}
      const q=this.tap;this.tap=null;if(q&&performance.now()-q.time<850&&Math.hypot(e.clientX-q.x,e.clientY-q.y)<16){e.preventDefault();e.stopPropagation();this.open(q.id)}
    });
    host.addEventListener('keyup',e=>{if(this.keyboard&&this.keyboard.key===e.key){const id=this.keyboard.id;this.keyboard=null;e.preventDefault();if(e.target.closest('.piece')?.dataset.id===id)this.open(id)}});
    host.addEventListener('keydown',e=>{
      if(this.swap)this.skipChoreography();const b=e.target.closest('.piece');if(b&&['Enter',' ','Spacebar'].includes(e.key)){e.preventDefault();if(!e.repeat)this.keyboard={id:b.dataset.id,key:e.key};return}

      if(e.key==='+'||e.key==='='){this.skipChoreography();e.preventDefault();this.zoomBy(1.25)}
      else if(e.key==='-'){this.skipChoreography();e.preventDefault();this.zoomBy(.8)}
      else if(e.key==='Home'){this.skipChoreography();e.preventDefault();this.defaultPosition()}
      else if(/^Arrow(Left|Right|Up|Down)$/.test(e.key)){this.skipChoreography();e.preventDefault();const q=(e.shiftKey?270:105)/this.z;this.x=this.boundX(this.x+(e.key==='ArrowLeft'?-q:e.key==='ArrowRight'?q:0));this.y+=(e.key==='ArrowUp'?-q:e.key==='ArrowDown'?q:0);this.drawSoon()}
    });
  }
  setItems(items,{entry}={}){
    const boot=this.items.length===0&&entry!=='in'&&entry!=='none';
    for(const tile of this.shown.values())this.drop(tile);
    this.shown.clear();this.world.replaceChildren();this.queue.length=0;this.items=items;this.epoch++;
    this.layout=buildLayout(items,this.profile.layout);Object.assign(this,this.layout);
    this.defaultPosition();
    if(items.length&&(boot||entry==='in'))this.motion.enter(boot?'boot':'in');else{this.motion.settle();this.motion.reset()}
    this.drawSoon()
  }
  transitionTo(commit){
    this.stopInertia();this.tap=null;
    if(reduceMotion()||!this.items.length){this.swap=null;commit();return}
    this.swap={commit,started:performance.now()};this.motion.leave(this.swap.started);this.drawSoon();
  }
  completeSwap(skip=false){const next=this.swap;if(!next)return;this.swap=null;next.commit();if(skip)this.motion.settle();this.drawSoon()}
  skipChoreography(){if(this.swap)this.completeSwap(true);if(this.motion.mode!=='idle'){this.motion.settle();this.drawSoon()}}
  cyclic(){return this.profile.layout.horizontalWrap&&this.cols>1}
  boundX(x){return Number.isFinite(x)?(this.cyclic()?x:clamp(x,0,Math.max(0,(this.cols-1)*this.CW))):this.x}
  nearCycle(x){const span=this.cols*this.CW;return this.cyclic()?x+Math.round((this.x-x)/span)*span:this.boundX(x)}
  wheelPan(dx,dy){
    if(reduceMotion()){this.stopInertia();this.x=this.boundX(this.x+dx/this.z);this.y+=dy/this.z;this.drawSoon();return}
    const prior=this.ease?.type==='wheel'?this.ease:null;
    const tx=(prior?.tx??this.x)+this.profile.physics.wheelGain*dx/this.z,ty=(prior?.ty??this.y)+this.profile.physics.wheelGain*dy/this.z;
    this.easePan(tx,ty,this.profile.physics.wheelMs,'wheel')
  }
  easePan(tx,ty,duration,type){
    tx=this.boundX(tx);
    if(this.glide)cancelAnimationFrame(this.glide);
    if(this.dragFrame)cancelAnimationFrame(this.dragFrame);this.dragFrame=0;
    if(reduceMotion()||Math.hypot(tx-this.x,ty-this.y)<.01){this.x=tx;this.y=ty;this.glide=0;this.ease=null;this.drawSoon();return}
    const x=this.x,y=this.y,start=performance.now();
    const active=this.ease={tx,ty,type};
    const tick=now=>{if(this.ease!==active)return;const u=clamp((now-start)/duration,0,1),k=1-(1-u)**3;this.x=x+(tx-x)*k;this.y=y+(ty-y)*k;this.drawSoon();if(u<1)this.glide=requestAnimationFrame(tick);else{this.glide=0;this.ease=null}};
    this.glide=requestAnimationFrame(tick)
  }
  stopInertia(){if(this.glide)cancelAnimationFrame(this.glide);if(this.dragFrame)cancelAnimationFrame(this.dragFrame);if(this.railFrame)cancelAnimationFrame(this.railFrame);this.glide=this.dragFrame=this.railFrame=0;this.railActive=false;this.ease=null;this.dragX=this.x;this.dragY=this.y;this.vx=this.vy=0}
  followDrag(){
    if(reduceMotion()){this.x=this.dragX;this.y=this.dragY;this.drawSoon();return}
    if(this.dragFrame)return;let stamp=performance.now();
    const tick=now=>{const k=1-Math.exp(-clamp(now-stamp,0,42)/(this.head?.touch?this.profile.physics.touchFollowMs:this.profile.physics.dragFollowMs));stamp=now;this.x+=(this.dragX-this.x)*k;this.y+=(this.dragY-this.y)*k;this.drawSoon();if(this.head?.moved&&this.pts.size===1&&Math.hypot(this.dragX-this.x,this.dragY-this.y)>.05)this.dragFrame=requestAnimationFrame(tick);else this.dragFrame=0};
    this.dragFrame=requestAnimationFrame(tick)
  }
  inertia(){
    const dt=performance.now()-this.lastMove,canFling=!reduceMotion()&&dt<100&&!this.head?.pinched;
    const vx=canFling?this.vx:0,vy=canFling?this.vy:0,gain=this.head?.touch?this.profile.physics.touchFlingMs:this.profile.physics.flingMs;
    this.easePan(this.dragX-vx*gain/this.z,this.dragY-vy*gain/this.z,canFling?this.profile.physics.releaseMs:230,'release')
  }
  beginRail(){this.skipChoreography();this.stopInertia();this.railActive=true;this.railTarget=this.x}
  railPan(dx){
    const delta=dx*this.profile.physics.railGain/this.z;
    if(this.railActive){
      this.railTarget=this.boundX(this.railTarget-delta);
      if(reduceMotion()){this.x=this.railTarget;this.drawSoon();return}
      if(this.railFrame)return;let stamp=performance.now();
      const tick=now=>{const k=1-Math.exp(-clamp(now-stamp,0,45)/62);stamp=now;this.x+=(this.railTarget-this.x)*k;this.drawSoon();if(this.railActive&&Math.abs(this.railTarget-this.x)>.06)this.railFrame=requestAnimationFrame(tick);else this.railFrame=0};
      this.railFrame=requestAnimationFrame(tick);return
    }
    this.skipChoreography();const target=this.boundX((this.ease?.type==='rail'?this.ease.tx:this.x)-delta);this.easePan(target,this.y,300,'rail')
  }
  endRail(){if(!this.railActive)return;this.railActive=false;if(this.railFrame)cancelAnimationFrame(this.railFrame);this.railFrame=0;this.easePan(this.railTarget,this.y,310,'rail') }

  timeline(){
    if(!this.columnDates?.length||!this.items.length)return {year:null,period:'',position:0};
    const u=this.cyclic()?this.x/this.CW:clamp(this.x/this.CW,0,this.cols-1),column=Math.floor(u+.5);
    const i=this.cyclic()?((column%this.cols)+this.cols)%this.cols:clamp(column,0,this.cols-1),offset=clamp(u-column,-.5,.5);
    const a=this.columnDates[i],prev=this.columnDates[Math.max(0,i-1)],next=this.columnDates[Math.min(this.cols-1,i+1)];
    const blend=(y,z)=>Number.isFinite(y)&&Number.isFinite(z)?(y+z)/2:y??z;
    // The wall is periodic; chronology is real, not an unbounded invented calendar.
    // Interpolate only within the current column's genuine era; the seam resets to the opposite endpoint.
    const left=i>0?blend(a.year,prev.year):a.min??a.year,right=i<this.cols-1?blend(a.year,next.year):a.max??a.year;
    const target=offset<0?left:right,year=Number.isFinite(a.year)&&Number.isFinite(target)?a.year+(target-a.year)*Math.abs(offset)*2:a.year??target;
    return {year:Number.isFinite(year)?Math.round(year):null,period:a.period,position:-this.x*this.z/this.profile.physics.railGain}
  }
  defaultPosition(){this.stopInertia();this.z=this.base();const c=openingCell(this.items,this.profile.layout,this.layout);this.x=c?c.col*this.CW+c.dx:0;this.y=c?c.row*this.CH+c.dy:0;this.motion.reset();this.drawSoon()}
  camera() { return {x:this.x,y:this.y,z:this.z} }
  restore(c) { if(c&&[c.x,c.y,c.z].every(Number.isFinite)){this.stopInertia();this.x=this.boundX(c.x);this.y=c.y;this.z=clamp(c.z,.38,3);this.motion.settle();this.motion.reset();this.drawSoon()} }
  go(i) { this.skipChoreography();const c=this.cells[i];if(!c)return;this.stopInertia();const px=c.col*this.CW+c.dx,py=c.row*this.CH+c.dy;this.x=this.nearCycle(px);const spanY=this.CH*(this.layout.columnHeights?.[c.col]||this.rows);this.y=py+Math.round((this.y-py)/spanY)*spanY;this.motion.reset();this.drawSoon() }
  goBoundary(end){this.skipChoreography();this.stopInertia();const x=this.cyclic()?((end?this.cols-.500001:-.499999)*this.CW):(end?(this.cols-1)*this.CW:0);this.x=this.nearCycle(x);this.motion.reset();this.drawSoon()}
  local(e){const b=this.host.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top}}
  zoomAt(z,sx,sy){this.skipChoreography();const ax=sx-this.host.clientWidth/2,ay=sy-this.host.clientHeight/2;this.x=this.boundX(this.x+ax/this.z-ax/z);this.y+=ay/this.z-ay/z;this.z=z;this.drawSoon()}
  zoomBy(n){this.zoomAt(clamp(this.z*n,.38,3),this.host.clientWidth/2,this.host.clientHeight/2)}
  down(e) {
    if(this.swap){this.skipChoreography();return}
    if(e.button!==0&&e.pointerType==='mouse')return;this.tap=null;this.stopInertia();this.lastMove=performance.now();
    const p=this.local(e);this.pts.set(e.pointerId,p);
    if(this.pts.size===1){this.head={p:{...p},work:e.target.closest('.piece')?.dataset.id||null,moved:false,touch:e.pointerType==='touch'};this.host.focus({preventScroll:true})}
    else if(this.head){this.head.moved=true;this.head.pinched=true}
    this.host.setPointerCapture(e.pointerId);
  }
  move(e) {
    const last=this.pts.get(e.pointerId);if(!last)return;const p=this.local(e);this.pts.set(e.pointerId,p);
    if(this.pts.size===2){
      this.skipChoreography();const other=[...this.pts].find(([k])=>k!==e.pointerId)[1];
      const old=Math.hypot(last.x-other.x,last.y-other.y),now=Math.hypot(p.x-other.x,p.y-other.y);
      if(old>1&&now>1){const z=clamp(this.z*now/old,.38,3),cw=this.host.clientWidth/2,ch=this.host.clientHeight/2;
        this.x=this.boundX(this.x+((last.x+other.x)/2-cw)/this.z-((p.x+other.x)/2-cw)/z);
        this.y+=((last.y+other.y)/2-ch)/this.z-((p.y+other.y)/2-ch)/z;this.z=z;this.dragX=this.x;this.dragY=this.y;this.drawSoon()}
    }else if(this.pts.size===1&&this.head){const d=Math.hypot(p.x-this.head.p.x,p.y-this.head.p.y);
      if(d>6||this.head.moved){this.skipChoreography();const origin=this.head.moved?last:this.head.p;this.head.moved=true;const now=performance.now(),dt=clamp(now-this.lastMove,8,80);this.vx=.42*this.vx+.58*clamp((p.x-origin.x)/dt,-2.2,2.2);this.vy=.42*this.vy+.58*clamp((p.y-origin.y)/dt,-2.2,2.2);this.lastMove=now;this.host.classList.add('dragging');this.dragX=this.boundX(this.dragX-(p.x-origin.x)/this.z);this.dragY-=(p.y-origin.y)/this.z;this.followDrag()}}
  }
  up(e,cancel) {
    if(!this.pts.has(e.pointerId))return;
    const target=this.head?.work,tap=this.pts.size===1&&!this.head?.moved&&!cancel;
    this.pts.delete(e.pointerId);if(this.host.hasPointerCapture(e.pointerId))this.host.releasePointerCapture(e.pointerId);
    if(!this.pts.size){if(this.head?.moved&&!cancel)this.inertia();else if(cancel)this.stopInertia();this.head=null;this.host.classList.remove('dragging');if(tap&&target){
      if(e.pointerType==='touch'){
        this.tap=null;this.touchCommit={x:e.clientX,y:e.clientY,until:performance.now()+700};this.open(target)
      }else this.tap={id:target,x:e.clientX,y:e.clientY,time:performance.now()}
    }}
    else if(this.head){this.head.moved=true;this.head.pinched=true;this.dragX=this.x;this.dragY=this.y;this.lastMove=performance.now()}
  }
  size(c){return artworkSize(c)}
  make(c) {
    const button=document.createElement('button');button.className='piece';button.type='button';button.dataset.id=c.w.id;button.setAttribute('aria-label','打开 '+c.w.title+'，'+c.w.artist);
    const img=new Image();img.draggable=false;img.decoding='async';img.alt='';const tag=document.createElement('span');tag.className='tag';tag.textContent=c.w.title;button.append(img,tag);this.world.append(button);
    return {button,img,c,tag,dead:false,target:'',loaded:'',active:false,job:null};
  }
  drop(t) {t.dead=true;if(t.job){t.job.cancelled=true}t.button.remove()}
  tier(t) {
    const a=t.c.w.image;const sz=this.size(t.c);const px=Math.max(sz.width,sz.height)*this.z*Math.min(2,window.devicePixelRatio||1);
    // Reserve original image for the detail view by design.
    return (px<152?a.tinyUrl:'')||a.thumbnailUrl||a.url;
  }
  plan(t,url,dist) {
    if(!url||t.target===url)return;t.target=url;
    if(t.job)t.job.cancelled=true;
    const j={t,url,dist,cancelled:false};t.job=j;this.queue.push(j);
  }
  pump() {
    while(this.pending<5&&this.queue.length){
      const j=this.queue.shift(),t=j.t;if(j.cancelled||t.dead||t.job!==j)continue;
      this.pending++;const im=new Image();im.decoding='async';im.draggable=false;im.alt='';
      const done=ok=>{this.pending--;if(!t.dead&&t.job===j&&!j.cancelled){t.job=null;if(ok){
          t.loaded=j.url;if(!t.c.w.image.width&&im.naturalWidth){t.c.w.image.width=im.naturalWidth;t.c.w.image.height=im.naturalHeight;this.drawSoon()}
          t.img.replaceWith(im);t.img=im;t.loadedAt=performance.now();t.button.classList.add('ready');this.drawSoon();
        }else if(j.url!==t.c.w.image.thumbnailUrl&&t.c.w.image.thumbnailUrl){this.plan(t,t.c.w.image.thumbnailUrl,j.dist)}
        else{t.img.hidden=true;t.button.hidden=true;this.bad(t.c.w.id)}
      }this.pump()};
      im.onload=()=>done(true);im.onerror=()=>done(false);im.src=j.url;
    }
  }
  drawSoon() {if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw()})}
  draw(){
    const W=this.host.clientWidth,H=this.host.clientHeight;if(!W||!H)return;
    const now=performance.now();
    if(this.swap&&now-this.swap.started>=this.profile.motion.swap.outMs){this.completeSwap();return}
    const view={W,H,x:this.x,y:this.y,z:this.z};
    this.world.style.transform='translate('+Math.round((W/2-this.x*this.z)*100)/100+'px,'+Math.round((H/2-this.y*this.z)*100)/100+'px) scale('+this.z+')';
    const margin=this.motion.energy>.035?125:80;
    const {visible,index}=visibleCells(this.layout,this.profile.layout,view,margin),centerReady=!!this.shown.get(index)?.loaded;
    const scene=this.motion.advance(now,view,centerReady);
    this.world.dataset.motionState=scene.mode;this.world.dataset.lens=String(scene.k.toFixed(5));this.world.dataset.bend=String(Math.hypot(scene.bx,scene.by).toFixed(2));this.world.dataset.motionTime=String(Math.round(scene.time));
    const chrome=scene.chrome.toFixed(3);if(this.lastChrome!==chrome){this.lastChrome=chrome;document.documentElement.style.setProperty('--gallery-chrome',chrome);}
    for(const [i,t] of this.shown)if(!visible.has(i)){this.drop(t);this.shown.delete(i)}
    let q=0,pendingFade=false;
    for(const [i,g] of visible){const {X,Y,c,sz,dist}=g;let t=this.shown.get(i);if(!t){t=this.make(c);this.shown.set(i,t)}
      const key=[X,Y,sz.width,sz.height].join(',');if(t.geo!==key){Object.assign(t.button.style,{left:X+'px',top:Y+'px',width:sz.width+'px',height:sz.height+'px'});t.geo=key}
      const pose=this.motion.tile(t,g,scene,view,now),alpha=t.loaded?pose.alpha:0,clickable=alpha>.26&&!this.swap;
      const style=t.button.style;if(style.transform!==pose.transform)style.transform=pose.transform;
      const o=String(Math.round(alpha*1000)/1000);if(style.opacity!==o)style.opacity=o;
      const layer=String(pose.layer);if(style.zIndex!==layer)style.zIndex=layer;
      const interact=clickable?'auto':'none';if(style.pointerEvents!==interact)style.pointerEvents=interact;
      const tab=clickable?0:-1;if(t.button.tabIndex!==tab)t.button.tabIndex=tab;
      pendingFade||=Boolean(pose.loading);
      this.plan(t,this.tier(t),dist);q++;
    }
    this.queue=this.queue.filter(j=>!j.cancelled&&!j.t.dead).sort((a,b)=>a.dist-b.dist);this.pump();
    this.host.dataset.visible=String(q);this.change(index,this.z,this.timeline());
    if((scene.active&&scene.mode!=='waiting'&&scene.mode!=='in-wait')||pendingFade||this.swap)this.drawSoon()
  }
}
