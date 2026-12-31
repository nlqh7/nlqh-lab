// Original measured gallery navigation motion, separate from painting motion.
// All menu actions use the same state; interruption resumes from the actual rendered dimensions.
const curve='cubic-bezier(.45,0,.15,1)';
const pixel=(n)=>Number.isFinite(n)?n+'px':'0px';
const prefers=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const compact=matchMedia('(max-width:900px)');
export function createGalleryNav({mast,mark,menu,nav,hamb,close,submenus}){
 const control=document.createElement('div');control.className='gallery-nav-control';
 const clip=document.createElement('div');clip.className='gallery-nav-clip';
 nav.before(clip);clip.append(nav);
 const icon=document.createElement('span');icon.className='gallery-nav-icon';icon.setAttribute('aria-hidden','true');
 for(let n=0;n<5;n++)icon.append(document.createElement('i'));
 hamb.replaceChildren();close.replaceChildren();control.append(hamb,close,icon);mast.append(control);
 mast.dataset.navMotion='closed';hamb.hidden=false;close.hidden=true;
 close.classList.add('menu-toggle');menu.hidden=true;menu.inert=true;
 menu.setAttribute('aria-hidden','true');hamb.setAttribute('aria-expanded','false');
 const records=new Map(submenus.map(([box,trigger])=>{
   const body=document.createElement('div');body.className='gallery-subbody';body.append(...box.childNodes);box.append(body);
   box.hidden=true;box.inert=true;box.setAttribute('aria-hidden','true');
   return [box,{box,trigger,body}];
 }));
 const running=new WeakMap();
 let opened=false, active=null, generation=0, resizeTimer=0;
 // WAAPI does real length interpolation; final inline value is installed before animation starts.
 // This lets reversal start from the currently composited value without state jumps.
 function tween(el,property,to,ms,done){
   let map=running.get(el);if(!map){map=new Map();running.set(el,map)}
   let from=getComputedStyle(el)[property];const old=map.get(property);
   if(old){old.cancel();map.delete(property)}
   el.style[property]=to;
   if(prefers()||!ms||from===to){done?.();return}
   const a=el.animate([{[property]:from},{[property]:to}],{duration:ms,easing:curve});map.set(property,a);
   a.finished.then(()=>{if(map.get(property)===a){map.delete(property);done?.()}},()=>{});
 }
 function fade(el,on,delay=0,shift=0){
   let map=running.get(el);if(!map){map=new Map();running.set(el,map)}
   const prev=map.get('caption');
   const cs=getComputedStyle(el),from={opacity:cs.opacity,filter:cs.filter,transform:cs.transform};
   if(prev){prev.cancel();map.delete('caption')}
   const to={opacity:on?'1':'0',filter:on?'none':'blur(1.5px)',transform:on?'none':'translate('+pixel(shift)+',0)'};
   Object.assign(el.style,to);
   if(prefers())return;
   const a=el.animate([from,to],{duration:on?580:390,delay:on?delay:0,easing:curve,fill:'backwards'});
   map.set('caption',a);a.finished.then(()=>{if(map.get('caption')===a)map.delete('caption')},()=>{});
 }
 function initialFade(el,shift=0){
   Object.assign(el.style,{opacity:'0',filter:'blur(1.5px)',transform:shift?'translateX('+pixel(shift)+')':'none'});
 }
 const mainItems=()=>[...nav.querySelectorAll(':scope>button')];
 function layout(){
   const phone=compact.matches;mast.dataset.navLayout=phone?'compact':'row';
   for(const {box,trigger}of records.values()){
      if(phone)trigger.after(box);else menu.append(box);
      box.style.left=phone?'':'50%';box.style.width='';
   }
 }
 function dropdownPosition(rec){
   if(compact.matches)return;
   const w=rec.trigger.getBoundingClientRect().width;
   const r=rec.trigger.getBoundingClientRect(), parent=menu.getBoundingClientRect();
   // Each panel hangs directly beneath its own trigger; its horizontal center doesn't jump when switching.
   rec.box.style.left=pixel(r.left+w/2-parent.left);
 }
 function syncPosition(){for(const record of records.values())if(!record.box.hidden)dropdownPosition(record)}
 function widthClosed(){
   const m=parseFloat(getComputedStyle(mark).minWidth)||89,c=control.getBoundingClientRect().width;
   return m+c-10;
 }
 function openCompactWidth(){return Math.min(460,window.innerWidth-48)}
 function mainHeight(){return Math.min(menu.scrollHeight,Math.max(120,window.innerHeight-mast.getBoundingClientRect().top-65))}
 function revealSub(box,on,immediate=false){
   const rec=records.get(box);if(!rec)return;
   rec.trigger.setAttribute('aria-expanded',String(on));rec.body.inert=!on;box.inert=false;box.setAttribute('aria-hidden',String(!on));
   const current=box.dataset.subMotion==='open'||box.dataset.subMotion==='opening';
   if(current===on&&!immediate)return;
   if(on){
      const wasHidden=box.hidden;box.hidden=false;
      if(wasHidden){box.style.height='0px';box.style.opacity='1';initialFade(rec.body)}
      dropdownPosition(rec);
      box.dataset.subMotion='opening';box.style.overflow='hidden';
      const target=rec.body.getBoundingClientRect().height;
      box.style.opacity='1';
      tween(box,'height',pixel(target),immediate?0:600,()=>{if(active===box){box.dataset.subMotion='open';box.style.height='auto';box.style.overflow='visible';if(!compact.matches)syncPosition()}});
      if(immediate){rec.body.style.opacity='1';rec.body.style.filter='none';rec.body.style.transform='none';}
      else fade(rec.body,true,90);
   }else{
      if(box.hidden)return;
      box.dataset.subMotion='closing';box.style.overflow='hidden';
      if(!immediate)fade(rec.body,false);
      box.style.opacity='1';
      tween(box,'height','0px',immediate?0:600,()=>{if(active!==box){box.hidden=true;box.dataset.subMotion='closed';initialFade(rec.body);box.style.height='0px';box.style.opacity='1'}});
   }
 }
 function choose(box,immediate=false){
   if(!opened&&box)return;
   const prev=active;active=box;
   if(prev&&prev!==box)revealSub(prev,false,immediate);
   if(box&&prev!==box)revealSub(box,true,immediate);
 }
 function syncMain(on,immediate=false){
   const phone=compact.matches; const ms=immediate?0:600;
   let id=++generation;
   if(on){
      const wasHidden=menu.hidden;
      menu.hidden=false;menu.inert=false;clip.inert=false;menu.setAttribute('aria-hidden','false');
      if(wasHidden){for(const el of mainItems())initialFade(el,phone?0:-6)}
      mast.dataset.navMotion='opening';menu.style.overflow=phone?'hidden':'visible';
      if(phone){
         menu.style.width='calc(100% - 40px)';if(wasHidden)menu.style.height='0px';
         tween(mast,'width',pixel(openCompactWidth()),ms);
         // All compact items have fixed touch heights; target length doesn't depend on the animated width.
         tween(menu,'height',pixel(mainHeight()),ms,()=>{if(generation===id){menu.style.height='auto';menu.style.overflow='auto';mast.dataset.navMotion='open'}});
      }else{
         mast.style.width='';menu.style.height='56px';if(wasHidden)menu.style.width='12px';
         tween(menu,'width',pixel(nav.scrollWidth),ms,()=>{if(generation===id){mast.dataset.navMotion='open';syncPosition()}});
      }
      mainItems().forEach((el,i)=>{
         if(immediate){Object.assign(el.style,{opacity:'1',filter:'none',transform:'none'});}
         else fade(el,true,90+Math.min(36,i*6),phone?0:-6);
      });
   }else{
      mast.dataset.navMotion='closing';clip.inert=true;menu.setAttribute('aria-hidden','true');
      if(phone){menu.style.overflow='hidden';tween(mast,'width',pixel(widthClosed()),ms);}
      else{mast.style.width='';menu.style.height='56px'}
      if(!immediate)mainItems().forEach(el=>fade(el,false,0,phone?0:-6));
      tween(menu,phone?'height':'width',phone?'0px':'12px',ms,()=>{if(generation===id&&!opened){menu.hidden=true;menu.inert=true;mast.dataset.navMotion='closed'}});
   }
 }
 function set(on,immediate=false){
   if(on===opened&&!immediate)return;
   opened=on;
   mark.setAttribute('aria-expanded',String(on));hamb.setAttribute('aria-expanded',String(on));close.setAttribute('aria-expanded',String(on));
   close.hidden=!on;hamb.hidden=on;mast.classList.toggle('expanded',on);
   if(!on)choose(null,immediate);
   syncMain(on,immediate);
 }
 function reflow(){
   const current=opened,sub=active;
   layout();mast.style.width=compact.matches?pixel(current?openCompactWidth():widthClosed()):'';
   menu.style.width=compact.matches?'calc(100% - 40px)':pixel(current?nav.scrollWidth:12);menu.style.height=compact.matches?(current?'auto':'0px'):'56px';
   if(current){syncMain(true,true);if(sub)revealSub(sub,true,true)}else{menu.hidden=true;menu.inert=true;mast.dataset.navMotion='closed'}
   syncPosition();
 }
 function afterPick(target){
   if(compact.matches){set(false);return}
   const kept=active && target && active.contains(target);
   if(!kept)choose(null);
 }
 // Focus won't vanish into the inert part of a moving panel. Pointer use never requests a keyboard ring.
 function focusToggle(e){if(e?.detail===0)(opened?close:hamb).focus({preventScroll:true})}
 layout();if(compact.matches)mast.style.width=pixel(widthClosed());else menu.style.width='12px';
 menu.style.height=compact.matches?'0px':'56px';
 compact.addEventListener('change',()=>{clearTimeout(resizeTimer);reflow()});
 window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(opened){if(compact.matches)mast.style.width=pixel(openCompactWidth());else menu.style.width=pixel(nav.scrollWidth);syncPosition()}},120)},{passive:true});
 document.fonts?.ready.then(()=>{if(opened&&!compact.matches){menu.style.width=pixel(nav.scrollWidth);syncPosition()}});
 return {set,toggle:e=>{set(!opened);focusToggle(e)},choose,focusToggle,afterPick,get opened(){return opened},get active(){return active},isCompact:()=>compact.matches};
}
