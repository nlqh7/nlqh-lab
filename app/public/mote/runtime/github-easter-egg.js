// Web playground-only easter egg. The desktop engine and normal cat poses are unchanged.
;(() => {
  const toy = document.getElementById('github-toy');
  const header = document.querySelector('header');
  if (!toy || !header || !Mote?.Ink) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Local, licensed recordings only. Browser sound starts after a genuine interaction.
  const audioRoot=new URL('sounds/',document.currentScript.src);
  let gesture=false, pendingMeow=null, lastMeow=-Infinity, lastHiss=-Infinity,hissPlayed=false;
  const clips={};
  function prepareAudio(){
    if(gesture)return;
    gesture=true;
    for(const [id,file] of Object.entries({hiss:'growl-hiss.mp3',meow:'meow.mp3'})){
      const a=new Audio(new URL(file,audioRoot));a.preload='auto';clips[id]=a;
      a.load();
    }
  }
  addEventListener('pointerdown',prepareAudio,{capture:true,once:true});
  addEventListener('keydown',prepareAudio,{capture:true,once:true});
  function stopAudio(){for(const a of Object.values(clips)){a.pause();a.currentTime=0}pendingMeow=null}
  addEventListener('hashchange',()=>{stopAudio();hissPlayed=false});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudio()});
  function level(){
    try{const v=localStorage.getItem('mote-demo-volume');if(v!==null)return Math.max(0,Math.min(1,Number(v)/100||0))}catch{}
    return .5
  }
  function playClip(id,loud){
    if(!gesture||document.hidden||document.body.dataset.view!=='play'||loud<=0||!clips[id])return false;
    const a=clips[id],other=clips[id==='meow'?'hiss':'meow'];
    if(other&&!other.paused)other.pause();
    a.volume=Math.min(.85,Math.max(0,loud*.78));a.currentTime=0;
    a.play().catch(()=>{});return true
  }
  const vocalize=Mote.Follower.prototype.vocalize;
  Mote.Follower.prototype.vocalize=function(loud){
    const result=vocalize.call(this,loud);
    if(document.body.dataset.view==='play'&&this.action?.kind==='meow')pendingMeow={level:loud,at:performance.now()};
    return result
  };
  let bounds = null;
  const layout = () => {
    toy.style.top = Math.round(header.getBoundingClientRect().bottom + 58) + 'px';
    const r = toy.getBoundingClientRect();
    bounds = r.width ? {x:r.left+r.width/2,y:r.top+r.height/2} : null;
  };
  const observer = new ResizeObserver(layout);
  observer.observe(header);
  observer.observe(toy);
  addEventListener('resize',layout);
  addEventListener('hashchange',()=>{inside=false;amount=0;last=0;toy.dataset.reaction='idle';requestAnimationFrame(layout)});
  let inside=false,amount=0,last=0,activated=0,lookYaw=0;
  const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  const fur = (ink,p,soft) => {
    const w=p.githubPuff||0;
    if(w<.02)return;
    // Use the same implicit field, contour and cream outline as the real cat.
    const tail=soft&&ink.softTail?.length===p.tail.length?ink.softTail:p.tail;
    const plume=tail.map((a,i)=>[...a,(1.83+3.55*(1-i/16)**.95)+w*(.75+3.65*Math.sin(Math.PI*i/16)**.72)]);
    ink.sweep(plume,Math.max(2.8,6.5-3*w));
    // Small tapered, alternating tufts follow the curved spine; no large spikes.
    for(let i=0;i<7;i++){
      const t=.16+i*.113;
      const root=t<.5?Mote.lerp(p.shoulder,p.spine,t*2):Mote.lerp(p.spine,p.hip,(t-.5)*2);
      const height=3.8+3.6*Math.sin(t*Math.PI)+.8*Math.sin(i*2.1);
      ink.sweep([[root[0],root[1],root[2]+13.2,3.2*w],[root[0]+2.5*w,root[1],root[2]+16+height*w,.45]],1.4);
    }
    // A bottlebrush tail has a fine irregular edge and a smaller, tapered tip.
    for(let i=3;i<15;i+=2){
      const point=tail[i],r=plume[i][3],side=i%4===3?1:-1;
      ink.sweep([[point[0]+side*r*.72,point[1],point[2],1.8*w],[point[0]+side*(r+2.8*w),point[1],point[2]+1.8*w,.45]],1.25);
    }
  };
  const body=Mote.Ink.prototype.body;
  Mote.Ink.prototype.body=function(p){body.call(this,p);if(p.githubPuff)fur(this,p,false)};
  let patchedSoft=null;
  function patchSoft(){
    if(typeof Mote.skinSoftStep!=='function'||Mote.skinSoftStep===patchedSoft)return;
    const old=Mote.skinSoftStep;
    patchedSoft=function(ink,p){old(ink,p);if(p.githubPuff)fur(ink,p,true)};
    Mote.skinSoftStep=patchedSoft;
  }
  const draw=Mote.Ink.prototype.draw;
  Mote.Ink.prototype.draw=function(ctx,p,yaw,x,y,size=40,bones=false){
    if(ctx.canvas.id!=='stage'||document.body.dataset.view!=='play'||bones||!bounds)
      return draw.call(this,ctx,p,yaw,x,y,size,bones);
    const now=performance.now(),dt=last?Math.min(.05,Math.max(0,(now-last)/1000)):0;last=now;
    const dist=Math.hypot(x-bounds.x,(y-size*.47)-bounds.y);
    const close=dist<Math.max(52,size*.99+14),far=dist>Math.max(78,size*1.48+18);
    if(!inside&&close){inside=true;activated=now;lookYaw=yaw;hissPlayed=false;}
    else if(inside&&far)inside=false;
    const k=reduced.matches?1:1-Math.exp(-dt/(inside?.075:.16));
    amount=mix(amount,inside?1:0,k);
    if(amount<.012&&!inside)amount=0;
    const state=inside?'puffed':amount>0?'recovering':'idle';
    if(toy.dataset.reaction!==state)toy.dataset.reaction=state;
    if(pendingMeow&&now-pendingMeow.at>650)pendingMeow=null;
    // Only play when the displayed pose has actually entered the speaking animation.
    if(pendingMeow&&p.fx==='meow'&&p.mouth>.035&&now-lastMeow>300){
      if(playClip('meow',pendingMeow.level)){lastMeow=now;hissPlayed=true}
      pendingMeow=null
    }
    if(inside&&amount>.32&&!hissPlayed&&!pendingMeow&&p.fx!=='meow'&&now-lastHiss>1800&&playClip('hiss',level())){
      hissPlayed=true;lastHiss=now
    }
    if(amount===0)return draw.call(this,ctx,p,yaw,x,y,size,bones);
    patchSoft();
    const w=ease(amount);
    const targetYaw=Math.atan2((bounds.y-(y-size*.40))/.37461,x-bounds.x);
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
    if(inside)lookYaw+=wrap(targetYaw-lookYaw)*(reduced.matches?1:1-Math.exp(-dt/.058));
    const facing=yaw+wrap(lookYaw-yaw)*w;
    // The shape is built from the existing pose rather than scaling a sprite.
    const raised=(a,z)=>[a[0],a[1],a[2]+z*w];
    const idle=Mote.pose('idle',0);
    const base={...p,...Mote.blend(p,idle,w*.82)};
    const q={...base,githubPuff:w,
      shoulder:raised(base.shoulder,-1.2),hip:raised(base.hip,4),
      spine:raised(base.spine,15.5),head:raised(base.head,-7.5),
      blink:mix(base.blink,0,w),ears:base.ears.map(v=>mix(v,1.06,w)),
      pitch:mix(base.pitch,-.15,w),mouth:p.fx==='meow'?p.mouth:Math.max(base.mouth||0,.55*w),
      tuck:mix(base.tuck||0,.46,w),smile:0,headYaw:0,twirl:(base.twirl||0)*(1-w),
      bank:(base.bank||0)*(1-w),somersault:(base.somersault||0)*(1-w),fx:p.fx==='meow'?'meow':undefined,bubble:p.fx==='meow'?p.bubble:0,hit:undefined
    };
    q.legs=base.legs.map(leg=>({...leg,root:raised(leg.root,leg.front?-1.2:4)}));
    q.tail=[raised(base.tail[0],4)];
    for(let i=1;i<base.tail.length;i++){
      const old=base.tail[i].map((v,j)=>v-base.tail[i-1][j]);
      const u=(i-.5)/16, ang=.95+.76*u;
      const nx=mix(old[0],Math.cos(ang)*4.02,w);
      const ny=mix(old[1],0.3*Math.sin(u*7),w);
      const nz=mix(old[2],Math.sin(ang)*4.02,w);
      const n=Math.hypot(nx,ny,nz)||1;
      const v=q.tail[i-1];
      q.tail.push([v[0]+nx*4.02/n,v[1]+ny*4.02/n,v[2]+nz*4.02/n]);
    }
    const burst=reduced.matches?0:Math.exp(-Math.max(0,now-activated)/180)*Math.sin((now-activated)/30)*w;
    return draw.call(this,ctx,q,facing,x+burst*size*.012,y-burst*size*.012,size,bones);
  };
  requestAnimationFrame(layout);
})();