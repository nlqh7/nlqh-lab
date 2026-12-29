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
    const credit=innerWidth<=760?document.querySelector('.mote-credit')?.getBoundingClientRect().bottom||0:0;
    toy.style.top = Math.round(Math.max(header.getBoundingClientRect().bottom+58,credit+78)) + 'px';
    const r = toy.getBoundingClientRect();
    bounds = r.width ? {x:r.left+r.width/2,y:r.top+r.height/2} : null;
  };
  const observer = new ResizeObserver(layout);
  observer.observe(header);
  observer.observe(toy);
  addEventListener('resize',layout);
  addEventListener('hashchange',()=>{inside=false;amount=0;last=0;toy.dataset.reaction='idle';requestAnimationFrame(layout)});
  let inside=false,amount=0,last=0,lookYaw=0;
  const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  const draw=Mote.Ink.prototype.draw;
  Mote.Ink.prototype.draw=function(ctx,p,yaw,x,y,size=40,bones=false){
    if(ctx.canvas.id!=='stage'||document.body.dataset.view!=='play'||bones||!bounds)
      return draw.call(this,ctx,p,yaw,x,y,size,bones);
    const now=performance.now(),dt=last?Math.min(.05,Math.max(0,(now-last)/1000)):0;last=now;
    const dist=Math.hypot(x-bounds.x,(y-size*.47)-bounds.y);
    const close=dist<Math.max(52,size*.99+14),far=dist>Math.max(78,innerWidth<=760?size*1.22+13:size*1.48+18);
    if(!inside&&close){inside=true;lookYaw=yaw;hissPlayed=false;}
    else if(inside&&far)inside=false;
    const k=reduced.matches?1:1-Math.exp(-dt/(inside?.075:.16));
    amount=mix(amount,inside?1:0,k);
    if(amount<.012&&!inside)amount=0;
    const state=inside?'arched':amount>0?'recovering':'idle';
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
    const w=ease(amount);
    const targetYaw=Math.atan2((bounds.y-(y-size*.40))/.37461,x-bounds.x);
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
    if(inside)lookYaw+=wrap(targetYaw-lookYaw)*(reduced.matches?1:1-Math.exp(-dt/.058));
    const facing=yaw+wrap(lookYaw-yaw)*w;
    // Borrow the grip action's lowered forequarters, then form a clear convex arch.
    // No fur, spikes, extra tail thickness or changes to the ordinary engine.
    const idle=Mote.pose('idle',0);
    const base={...p,...Mote.blend(p,idle,w*.88)};
    const shift=(v,d)=>v.map((n,i)=>n+d[i]);
    const joint=(v,target)=>Mote.lerp(v,target,w);
    const shoulder=joint(base.shoulder,[-16,0,22]);
    const hip=joint(base.hip,[19,0,44]);
    const q={...base,shoulder,hip,
      spine:joint(base.spine,[1,0,60]),head:joint(base.head,[-30,0,39]),
      pitch:mix(base.pitch||0,.10,w),headYaw:0,twirl:(base.twirl||0)*(1-w),
      bank:(base.bank||0)*(1-w),somersault:(base.somersault||0)*(1-w),
      seated:(base.seated||0)*(1-w),lift:(base.lift||0)*(1-w),reach:(base.reach||0)*(1-w),
      mouth:p.fx==='meow'?p.mouth:base.mouth,
      fx:p.fx==='meow'?'meow':undefined,bubble:p.fx==='meow'?p.bubble:0};
    const delta=(a,b)=>a.map((n,i)=>n-b[i]);
    const fore=delta(shoulder,base.shoulder),rear=delta(hip,base.hip);
    q.tail=base.tail.map((v,i)=>shift(v,rear.map(n=>n*(1-.75*i/(base.tail.length-1)))));
    q.legs=base.legs.map(leg=>({...leg,root:shift(leg.root,leg.front?fore:rear),
      pad:joint(leg.pad,[leg.front?-26:13,leg.side*(leg.front?11.7:11.15),Mote.padHeight]),
      roll:(leg.roll||0)*(1-w)}));
    draw.call(this,ctx,q,facing,x,y,size,bones);
    // Match the stock Meow bubble's white paper, black ink and two small thought dots.
    // Keep it below the toolbar, on the screen, and away from the cat's face.
    if(p.fx!=='meow'&&w>.025){
      const scale=size/99*(this.soft?317/306:1);
      const [px,py]=this.project(q.head),hx=x+px*scale,hy=y+py*scale;
      const bw=Math.max(44,Math.min(69,size*.62)),bh=bw*.45;
      const off=hx<x?-1:1;
      const bx=clamp(hx+off*(bw*.62+size*.14),bw*.55+5,ctx.canvas.clientWidth-bw*.55-5);
      const creditBottom=innerWidth<=760?document.querySelector(".mote-credit")?.getBoundingClientRect().bottom||0:0;
      const by=clamp(hy-size*.48,Math.max(header.getBoundingClientRect().bottom,creditBottom)+bh*.6+5,ctx.canvas.clientHeight-bh*.6-5);
      const opacity=ease(clamp(w*1.7));
      ctx.save();ctx.translate(bx,by);ctx.globalAlpha=opacity;ctx.fillStyle='#fff';ctx.strokeStyle='#080808';
      ctx.lineJoin='round';ctx.lineWidth=1.7;
      const h=bw/2,v=bh/2;
      ctx.beginPath();ctx.moveTo(-h*.75,-v*.85);ctx.bezierCurveTo(-h*.25,-v*1.2,h*.89,-v*1.15,h,0);
      ctx.bezierCurveTo(h*1.03,v*.97,h*.27,v*1.05,-h*.23,v*.98);
      ctx.bezierCurveTo(-h*.84,v*.95,-h*1.03,v*.52,-h,0);
      ctx.bezierCurveTo(-h*.95,-v*.85,-h*.8,-v*.85,-h*.75,-v*.85);ctx.closePath();
      ctx.fill();ctx.stroke();
      const dx=hx-bx,dy=hy-by,mag=Math.max(1,Math.hypot(dx,dy));
      for(const [distance,radius] of [[v+5,2.7],[v+12,1.6]]){
        ctx.beginPath();ctx.ellipse(dx/mag*distance,dy/mag*distance,radius,radius*.8,0,0,Math.PI*2);ctx.fill();ctx.lineWidth=1.15;ctx.stroke();
      }
      ctx.fillStyle='#080808';ctx.font='600 '+Math.round(bw*.255)+'px "Microsoft YaHei","PingFang SC",sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('老吴！',0,1);ctx.restore();
    }
  };
  requestAnimationFrame(layout);
})();