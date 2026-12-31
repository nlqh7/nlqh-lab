
// Independent kinetic render layer: reversible, frame-driven screen-space projection.
// Input/camera geometry is kept separately; artwork quads are transformed only for presentation.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}, ramp=(t,start,duration)=>smooth((t-start)/Math.max(1,duration));
const lerp=(a,b,t)=>a+(b-a)*t, RAD=Math.PI/2;
const identity='translate(-50%,-50%)';
const fmt=n=>Math.abs(n)<1e-8?'0':String(+n.toFixed(7));
export const reducedMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
// Unit square → convex four-sided surface, as a 4×4 CSS projective transform.
// A compositor can use normal DOM buttons for accurate focus and hit testing.
export function quadTransform(w,h,corners){
  const [a,b,c,d]=corners,ex=a.x-b.x+c.x-d.x,ey=a.y-b.y+c.y-d.y;
  const u=b.x-c.x,v=d.x-c.x,p=b.y-c.y,q=d.y-c.y,den=u*q-v*p;
  if(Math.abs(den)<1e-7||w<.001||h<.001)return identity;
  const G=(ex*q-v*ey)/den,H=(u*ey-ex*p)/den;
  const A=(b.x-a.x+G*b.x)/w,B=(b.y-a.y+G*b.y)/w,C=(d.x-a.x+H*d.x)/h,D=(d.y-a.y+H*d.y)/h;
  const matrix=[A,B,0,G/w,C,D,0,H/h,0,0,1,0,a.x,a.y,0,1];
  if(!matrix.every(Number.isFinite))return identity;
  return identity+' matrix3d('+matrix.map(fmt).join(',')+')';
}
export class GalleryMotion{
  constructor(profile){this.layout=profile.layout;this.p=profile.motion;this.mode='idle';this.since=0;this.sampled=null;this.strength=this.flowX=this.flowY=this.energy=0;this.scaleShock=0;this.chrome=1}
  get busy(){return this.mode==='out'}
  reset(view){this.sampled=view?{...view,t:performance.now()}:null;this.strength=this.flowX=this.flowY=this.energy=this.scaleShock=0}
  enter(type,now=performance.now()){this.mode=reducedMotion()?'idle':type==='boot'?'waiting':'in-wait';this.since=now;this.chrome=this.mode==='waiting'?0:1;this.reset()}
  leave(now=performance.now()){this.mode=reducedMotion()?'idle':'out';this.since=now;this.chrome=1;this.reset()}
  settle(){this.mode='idle';this.chrome=1}
  advance(now,view,centerReady){
    const {W,H,x,y,z}=view,old=this.sampled,dt=old?clamp(now-old.t,1,80):16.7;
    let speed=0,px=0,py=0,zoom=0;
    if(old&&now-old.t<160&&old.W===W&&old.H===H){
      px=(old.x-x)*z*16.7/dt;py=(old.y-y)*z*16.7/dt;
      speed=Math.hypot(px,py);zoom=Math.log(z/old.z)*16.7/dt;
      if(speed>Math.max(W,H)*.45||Math.abs(zoom)>.6){speed=px=py=zoom=0}
    }
    this.sampled={...view,t:now};const cfg=this.p.lens;
    const mobile=W<700?cfg.mobileFactor:1;
    const targetEnergy=reducedMotion()?0:Math.tanh(speed/(cfg.reference*Math.max(.7,W/1440)));
    const zoomPulse=reducedMotion()?0:Math.tanh(zoom/.045);
    const targetStrength=(targetEnergy*cfg.panMax-zoomPulse*cfg.zoomMax)*mobile;
    const bend=cfg.bendPx*Math.max(.6,W/1440)*mobile*targetEnergy,tx=speed>.001?-px/speed*bend:0,ty=speed>.001?-py/speed*bend:0;
    const respond=(v,d)=>lerp(v,d,1-Math.exp(-dt/(Math.abs(d)>Math.abs(v)?cfg.riseMs:cfg.fallMs)));
    this.energy=respond(this.energy,targetEnergy);this.strength=respond(this.strength,targetStrength);this.flowX=respond(this.flowX,tx);this.flowY=respond(this.flowY,ty);
    if(Math.abs(this.strength)<.00035&&Math.abs(targetStrength)<.0001)this.strength=0;if(Math.abs(this.flowX)<.08&&Math.abs(tx)<.01)this.flowX=0;if(Math.abs(this.flowY)<.08&&Math.abs(ty)<.01)this.flowY=0;if(this.energy<.003&&targetEnergy<.001)this.energy=0;
    if((this.mode==='waiting'||this.mode==='in-wait')&&centerReady){this.mode=this.mode==='waiting'?'boot':'in';this.since=now}
    let t=now-this.since;const e=this.p.entry;
    if(this.mode==='boot'){this.chrome=ramp(t,e.chromeStart,e.chromeMs);if(t>=e.duration){this.settle();t=0}}
    else if(this.mode==='in'&&t>=this.p.swap.inMs+240){this.settle();t=0}
    else if(this.mode!=='waiting')this.chrome=1;
    return {time:t,mode:this.mode,k:this.strength,bx:this.flowX,by:this.flowY,energy:this.energy,chrome:this.chrome,active:this.mode!=='idle'||this.strength!==0||this.flowX!==0||this.flowY!==0||this.energy!==0};
  }
  projectPoint(x,y,scene,view,extra=0,twist=0){
    const {W,H}=view,dx=x-W/2,dy=y-H/2,nx=dx/(W/2),ny=dy/(H/2);
    // A gentle elliptic lens with a bounded outer falloff. This independently models
    // measured edge movement; the centre remains anchored.
    const radius=Math.min(1.45,(nx*nx+ny*ny)*.46),k=(scene.k+extra)*radius;
    const local=twist?Math.min(1.85,(dx/(this.layout.cellW*view.z))**2+(dy/(this.layout.cellH*view.z))**2):0;
    return {x:x+dx*k+scene.bx*radius-dy*twist*local,y:y+dy*k+scene.by*radius+dx*twist*local};
  }
  tile(t,geometry,scene,view,now){
    const {X,Y,sz}=geometry,{W,H,z,x,y}=view;
    const dx=X-x,dy=Y-y,rx=dx/this.layout.cellW,ry=dy/this.layout.cellH,distance=Math.hypot(rx,ry);
    const center=distance<.22,cardinal=(Math.abs(Math.abs(rx)-1)<.15&&Math.abs(ry)<.15)||(Math.abs(Math.abs(ry)-1)<.15&&Math.abs(rx)<.15);
    const origX=W/2+dx*z,origY=H/2+dy*z;let cx=origX,cy=origY,s=1,alpha=1,extra=0,twist=0;
    const cfg=this.p.entry,tau=scene.time;
    if(scene.mode==='waiting'||scene.mode==='in-wait'){
      alpha=0;
    }else if(scene.mode==='boot'){
      if(center){
        const a=ramp(tau,0,cfg.centerMs);alpha=.2+.8*a;s=lerp(.9,1,a);
      }else if(cardinal){
        const final=Math.atan2(ry,rx),initial=final-RAD,axis=Math.abs(Math.sin(initial))>.5;
        const pull=ramp(tau,axis?cfg.verticalStart:cfg.sideStart,cfg.slideMs);
        const turn=ramp(tau,cfg.arcStart,cfg.arcMs),angle=initial+RAD*turn;
        // Sides emerge from behind the fixed center. Their orbit changes the actual screen position,
        // then each card expands to its own measured final slot. The pose always relates to its final identity.
        const inset=view.W<700?.86:1,span=lerp(pull*inset,1,turn);
        cx=W/2+Math.cos(angle)*this.layout.cellW*z*span;cy=H/2+Math.sin(angle)*this.layout.cellH*z*span;
        s=lerp(.43,1,turn);alpha=ramp(tau,axis?cfg.verticalStart:cfg.sideStart,235);
        extra=.014*Math.sin(Math.PI*turn)-.01*Math.sin(Math.PI*pull);twist=.057*Math.sin(Math.PI*turn);
      }else{
        const delay=cfg.outerStart+Math.min(350,Math.max(0,distance-1)*cfg.outerStep),r=ramp(tau,delay,cfg.outerMs);
        alpha=r;s=lerp(.975,1,r);cx=lerp(W/2+dx*z*.965,origX,r);cy=lerp(H/2+dy*z*.965,origY,r)
      }
    }else if(scene.mode==='out'){
      const e=ramp(tau,0,this.p.swap.outMs);alpha=1-e;s=1-.045*e;extra=-.027*Math.sin(Math.PI*e);
    }else if(scene.mode==='in'){
      const r=ramp(tau,Math.min(190,distance*this.p.swap.staggerMs),this.p.swap.inMs);alpha=r;s=lerp(.97,1,r);extra=.016*Math.sin(Math.PI*r)
    }else if(t.loadedAt&&now-t.loadedAt<this.p.lens.loadFadeMs&&scene.energy>.04){
      alpha*=ramp(now-t.loadedAt,0,this.p.lens.loadFadeMs)
    }
    const edge=Math.max(Math.abs((cx-W/2)/(W/2)),Math.abs((cy-H/2)/(H/2)));
    alpha*=1-this.p.lens.edgeFade*scene.energy*smooth((edge-.76)/.52);
    const changed=Math.abs(cx-origX)>.015||Math.abs(cy-origY)>.015||Math.abs(s-1)>.0002||scene.k!==0||scene.bx!==0||scene.by!==0||Math.abs(extra)>.0002||Math.abs(twist)>.0002;
    if(!changed)return {transform:identity,alpha,layer:center&&scene.mode==='boot'?4:cardinal&&scene.mode==='boot'?3:1,changed:false,loading:t.loadedAt&&now-t.loadedAt<this.p.lens.loadFadeMs&&scene.energy>.04}
    const baseLeft=origX-sz.width*z/2,baseTop=origY-sz.height*z/2,w=sz.width*z*s,h=sz.height*z*s,rect=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const corners=rect.map(([sx,sy])=>{const q=this.projectPoint(cx+sx*w/2,cy+sy*h/2,scene,view,extra,twist);return {x:(q.x-baseLeft)/z,y:(q.y-baseTop)/z}});
    return {transform:quadTransform(sz.width,sz.height,corners),alpha,layer:center&&scene.mode==='boot'?4:cardinal&&scene.mode==='boot'?3:1,changed:true,loading:false}
  }
}
