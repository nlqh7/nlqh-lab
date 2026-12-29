import './site-mote.css';

const SIZE = 64; // Mote v0.6.0 desktop standard preset, in CSS pixels.
const AX = Math.floor(SIZE * 1.65), AY = Math.floor(SIZE * 1.7);
const WIDTH = Math.ceil(SIZE * 3.3), HEIGHT = Math.ceil(SIZE * 2.48);
const STORAGE_KEY = 'nlqh-site-mote';
const pointerMedia = matchMedia('(any-hover: hover) and (any-pointer: fine)');
const quiet = matchMedia('(prefers-reduced-motion: reduce)');

export function setupSiteMote() {
  let enabled = !navigator.connection?.saveData;
  try { const preference = localStorage.getItem(STORAGE_KEY); if (preference) enabled = preference === 'on'; } catch {}
  const root = document.documentElement;
  const app = document.querySelector('#app');
  const layer = document.createElement('div');
  layer.className = 'site-mote-layer'; layer.hidden = true; layer.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.className = 'site-mote-cat'; canvas.style.width = `${WIDTH}px`; canvas.style.height = `${HEIGHT}px`;
  const hotspot = document.createElement('i'); hotspot.className = 'site-mote-hotspot';
  layer.append(canvas, hotspot); document.body.append(layer);
  const ctx = canvas.getContext('2d');
  if (!ctx) { layer.remove(); return; }
  let engine, loading, retryAt = 0, cat, ink, frame = 0, last = 0, pos, drawn = false, lastInput = 0, lastFrame = 0;
  const ready = () => enabled && pointerMedia.matches && !quiet.matches && !document.hidden && document.hasFocus();
  const sync = () => document.querySelectorAll('[data-site-mote-toggle]').forEach(b => { b.hidden = !pointerMedia.matches || quiet.matches; b.setAttribute('aria-pressed', String(enabled)); b.title = enabled ? '关闭猫咪光标' : '开启猫咪光标'; });
  const interactive = target => target instanceof Element && !target.closest('input,textarea,select,[contenteditable],dialog[open],iframe,[data-no-mote]');
  const wrap = () => { const dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.ceil(WIDTH*dpr); canvas.height = Math.ceil(HEIGHT*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); };
  wrap();
  const hide = () => { cancelAnimationFrame(frame); frame=0; last=0; cat=null; drawn=false; pos=null; layer.hidden=true; root.classList.remove('site-mote-active'); };
  function tick(now) {
    frame=0;
    if (!ready() || !pos || !engine) { hide(); return; }
    // Full-speed movement, inexpensive idle. Use the existing native-compatible Ink renderer in a tiny canvas.
    const active = now-lastInput < 800 || cat.action || Math.hypot(cat.vx,cat.vy)>1;
    const interval = active ? 1000/60 - 1 : 1000/24 - 1;
    if (!drawn || now-lastFrame >= interval) {
      const dt = last ? Math.min(.05, Math.max(0,(now-last)/1000)) : 0;
      last=now; lastFrame=now;
      cat.aim(pos.x*40/SIZE, pos.y*40/SIZE);
      const pose=dt ? cat.update(dt) : cat.pose;
      ctx.clearRect(0,0,WIDTH,HEIGHT);
      try { ink.draw(ctx, pose, cat.yaw, AX, AY, SIZE); } catch { hide(); return; }
      canvas.style.transform=`translate3d(${(cat.x*SIZE/40-AX).toFixed(2)}px,${(cat.y*SIZE/40-AY).toFixed(2)}px,0)`;
      if (!drawn) { drawn=true; layer.hidden=false; root.classList.add('site-mote-active'); }
    }
    frame=requestAnimationFrame(tick);
  }
  function start() {
    if (!engine || !pos || !ready() || frame) return;
    cat = new engine.Follower(pos.x*40/SIZE+19,pos.y*40/SIZE,0);
    ink = new engine.Ink(114);
    cat.unitCss = SIZE/40;
    frame = requestAnimationFrame(tick);
  }
  function onMove(event) {
    if (event.pointerType !== 'mouse' || !ready() || !interactive(event.target)) { if (drawn || frame) hide(); return; }
    pos={x:event.clientX,y:event.clientY}; lastInput=performance.now();
    hotspot.style.transform=`translate3d(${pos.x-2.5}px,${pos.y-2.5}px,0)`;
    if (engine) { start(); return; }
    if (!loading && performance.now() >= retryAt) loading=import('./site-mote-engine-v060.js').then(module=>{ engine=module.Mote; start(); }).catch(()=>{loading=null; retryAt=performance.now()+30000; hide();});
  }
  document.addEventListener('pointermove', onMove, {passive:true,capture:true});
  document.addEventListener('pointerdown',event=>{
    onMove(event);
    if (cat && pos && interactive(event.target)) cat.play(event.button===2?'pawRight':event.button===1?'pawBoth':'pawLeft');
  },{passive:true,capture:true});
  document.addEventListener('wheel',event=>{ if(cat && pos && ready() && interactive(event.target) && event.deltaY) { lastInput=performance.now(); cat.scrollRoll(event.deltaY>0?1:-1); } },{passive:true,capture:true});
  document.addEventListener('pointerout',event=>{ if(!event.relatedTarget)hide(); },{passive:true});
  window.addEventListener('blur',hide); document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
  window.addEventListener('resize',()=>{wrap();hide();});
  document.addEventListener('focusin',event=>{if(!interactive(event.target))hide();});
  pointerMedia.addEventListener('change',()=>{hide();sync();}); quiet.addEventListener('change',()=>{hide();sync();});
  document.addEventListener('click',event=>{if(!event.target.closest('[data-site-mote-toggle]'))return;enabled=!enabled;try{localStorage.setItem(STORAGE_KEY,enabled?'on':'off')}catch{}hide();sync();});
  new MutationObserver(sync).observe(app,{childList:true}); sync();
}