// Runtime snapshot: public Mote v0.6.0 Ink default (installed bytes verified).
// pose: 35043507399265358ca7bddd487c8cee4f1548e58bfc2a6bde7a5c1c0db029a1, ink: 4fe3820ed63a38eb5ec86b1931d59f20f93e201151a9c350021735d944e0a8ad, follow: 1144f8195812193eef89edfa8bed2dbfdf80beee4912b24469532912aa61d007
// Local space in hundredths of a standing cat. +x rump, +y far side, +z up.
const Mote = (() => {
  const tau = Math.PI*2, sin = t => Math.sin(t*tau), cos = t => Math.cos(t*tau)
  const clamp = t => Math.min(1,Math.max(0,t)), mix = (a,b,t) => a+(b-a)*t
  const lerp = (a,b,t) => a.map((v,i)=>mix(v,b[i],t))
  const cycle = t => t-Math.floor(t)
  const smooth = t => clamp(t)**2*(3-2*clamp(t))
  function hermite(a,b,u,v,t) {
    return mix(a,b,smooth(t))+t*(1-t)*((1-t)*u-t*v)
  }
  // Cyclic Hermite animation with nonuniform timing, continuous across frame 0.
  function spline(keys,t) {
    const n=keys.length, at=i=>keys[(i+n)%n], time=i=>at(i)[0]+Math.floor(i/n)
    let k=0
    while(k<n-1 && time(k+1)<=t) k++
    const h=time(k+1)-time(k)
    return at(k).slice(1).map((a,j)=>{
      const slope=i=>h*(at(i+1)[j+1]-at(i-1)[j+1])/(time(i+1)-time(i-1))
      return hermite(a,at(k+1)[j+1],slope(k),slope(k+1),(t-time(k))/h)
    })
  }
  // shoulder x,z · pelvis x,z · lumbar arch · skull x,z · pitch in radians.
  const gallop=[
    [0,   -14,31, 13,36, 2.4, -26,55,-.04],
    [.14, -17,33, 17,32, 1.2, -28,57, .014],
    [.30, -22,39, 22,29,  .4, -34,62, .175],
    [.44, -22,37, 23,30, -.6, -33.6,60, .28],
    [.58, -20,33, 20,34, -.2, -32,56, .215],
    [.71, -16,29, 15,38, 1.6, -28,52, .113],
    [.86, -13,30, 12,40, 2.75,-25,53, .026]
  ]
  const periods={idle:4,walk:.72,run:.44}
  const strides={idle:0,walk:45,run:154}
  const padHeight=6.7
  function foot(kind,p,front,side) {
    const run=kind==='run', near=side<0
    const duty=run?(front?.305:.246):.593
    const offset=run?(front?.49:.006)+(near?.021:-.021):(front?.244:.976)+(near?0:.5)
    const q=cycle(p-offset), stride=strides[kind]
    const home=front?-18.8:15.8
    const start=run?(front?-51:-7.1)+(near?-2.3:2.3):home-stride*duty/2
    const swing=(q-duty)/(1-duty), air=kind!=='idle' && swing>0
    let x=home,z=padHeight,roll=0
    if(kind!=='idle') x=start+q*stride
    if(air) {
      // Lift the wrist first. Let the hind toes trail through push-off.
      const lift=run?(front?12.5:11.3):7.7
      const split=run?(front?.155:.13):(front?.216:.305)
      const reach=run?(front?-9:32.6):start+duty*stride+.9
      const peak=run?(front?.85:.785):.89
      const back=run?start-2:start-.35
      const a=swing, L=stride*(1-duty)
      if(a<split) x=hermite(start+duty*stride,reach,L*split,0,a/split)
      else if(a<peak) x=mix(reach,back,smooth((a-split)/(peak-split)))
      else x=hermite(back,start,0,L*(1-peak),(a-peak)/(1-peak))
      z+=lift*Math.sin(Math.PI*a)**(run?1.62:1.37)*(1+(run?.1:.15)*sin(a))
      roll=(front?1:-1)*Math.sin(Math.PI*a)**2*(run?1:.76)
    }
    return {front,side,air,q,roll,pad:[x,side*(run?(front?8.9:9.7):(front?11.7:11.15)),z]}
  }
  function pose(kind,phase) {
    const p=cycle(phase),run=kind==='run', walk=kind==='walk'
    const wave=cos(2*p-.16), breath=sin(p)
    const [sx,sz,hx,hz,arch,x,z,pitch]=run?spline(gallop,p):
      walk?[-18.5-.95*sin(2*p),35.5+2.1*wave,19.5,33.3-1.8*wave,.7+.6*sin(2*p),-27.8-.82*sin(2*p),61+1.78*cos(2*p-.26),.012+.031*sin(2*p)]:
        [-18,35+.62*breath,19,33.3,.75,-26.8,61+.87*breath,.012*sin(p-.18)]
    const shoulder=[sx,0,sz], hip=[hx,0,hz], head=[x,0,z]
    const spine=lerp(shoulder,hip,.53)
    spine[2]+=arch
    if(walk){
      shoulder[1]=1.65*sin(p+.19)
      hip[1]=-1.9*sin(p+.1)
      head[1]=1.25*sin(p+.135)
    }
    const legs=[]
    for(const side of [-1,1]) for(const front of [true,false]) {
      const leg=foot(kind,p,front,side)
      const root=(front?shoulder:hip).slice()
      root[1]=side*(front?5.8:6.8)+.48*root[1]
      root[0]+=(leg.pad[0]-root[0])*(front?.14:.18)
      root[2]-=2+(walk?side*1.45*sin(p+(front?0:.38)):0)
      legs.push({...leg,root})
    }
    // Integrate tangent angles so that the tail cannot change length on a turn.
    const tail=[[hx+10,0,hz+3]]
    for(let i=0;i<16;i++) {
      const u=(i+.5)/16, delay=p-.255*u+(run?.137:walk?.49:0)
      const angle=run?.36+.153*cos(delay-.225)+.175*u+.233*sin(delay-.175)*u-.116*sin(u*.83):
        .488+1.39*(1-(1-u)**1.45)+(walk?.20*cos(2*p-.31*u+.215):.082*sin(delay+.24))
      const sway=run?.235*sin(delay+.12)*(.42+.58*u):walk?.295*sin(p-.19*u+.18)*u:(.23+.28*u)*sin(delay+.42)*u+.042
      const [a,b,c]=tail[i], len=4.02
      tail.push([a+len*Math.cos(angle)*Math.cos(sway),b+len*Math.sin(sway),c+len*Math.sin(angle)*Math.cos(sway)])
    }
    const resting=kind==='idle'
    const pulse=(center,width)=>Math.exp(-(((p-center)/width)**2))
    const ears=resting?[pulse(.44,.019)+.48*pulse(.508,.015),.62*pulse(.47,.024)]:[0,0]
    const blink=resting?smooth((p-.632)/.021)*(1-smooth((p-.664)/.036)):0
    if(resting){
      head[1]=.95*sin(p)
      head[2]-=blink*.15
    }
    return {shoulder,spine,hip,head,pitch,legs,tail,blink,ears,gallop:run?1:0,seated:0,headYaw:resting?.042*sin(p):0}
  }
  function blend(a,b,t) {
    const out={}
    for(const k of ['head','shoulder','spine','hip']) out[k]=lerp(a[k],b[k],t)
    for(const k of ['pitch','blink','gallop','seated']) out[k]=mix(a[k],b[k],t)
    for(const k of ['curl','lift','swipe','reach','smile','lids','tuck'])out[k]=mix(a[k]||0,b[k]||0,t)
    out.ears=lerp(a.ears,b.ears,t)
    out.tail=a.tail.map((v,i)=>lerp(v,b.tail[i],t))
    out.legs=a.legs.map((l,i)=>{
      const r=b.legs[i]
      return {...(t<.5?l:r),pad:lerp(l.pad,r.pad,t),root:lerp(l.root,r.root,t),roll:mix(l.roll,r.roll,t)}
    })
    return out
  }
  return {pose,blend,periods,strides,lerp,mix,smooth,clamp,cycle,tau,padHeight}
})()

// Additional motions share the same spine, feet, head and tail as locomotion.
;(() => {
  const {smooth,clamp,tau,lerp,pose}=Mote
  Object.assign(Mote.periods,{sit:4,loading:3.2,lieDown:2.1,sleep:3.6,wake:2.8,
    pawLeft:.42,pawRight:.42,pawBoth:.52,spinFall:3.6,purr360:2.6,stretch:2.8,meow:1.1,roll:.64})
  function rest(p,sit,curl,reach,t) {
    const wave=Math.sin(t*tau)
    const shape=(v,a,b,c)=>lerp(lerp(lerp(v,a,sit),b,curl),c,reach)
    p.curl=curl*(1-reach)
    p.reach=reach
    p.seated=sit*(1-curl)*(1-reach)
    p.shoulder=shape(p.shoulder,[-12,0,39],[-16,0,15],[-12,0,19])
    p.spine=shape(p.spine,[.5,0,32],[1,2,18.6+wave*.78],[4,0,26])
    p.hip=shape(p.hip,[14,0,13.75],[16,1,13.9+wave*.32],[22,0,39])
    p.head=shape(p.head,[-15,0,71+wave],[-25,1,20+wave*.55],[-24,0,32+wave])
    if(p.curl)p.twirl=(p.twirl||0)-.29*p.curl
    p.headYaw+=p.curl*.83+p.seated*.39
    p.pitch+=-.19*p.curl+.29*reach
    if(p.curl)p.ears=[.65*p.curl,.08*p.curl]
    for(const l of p.legs){
      const f=l.front,s=l.side
      l.root=(f?p.shoulder:p.hip).slice();l.root[1]+=s*6.4
      l.pad=shape(l.pad,[f?-17:-1,s*10.5,6.7],[f?-12:7,s*7,6.7],[f?-50:17,s*10,6.7])
    }
    const low=Math.max(sit,curl)*(1-reach)
    const base=p.tail
    p.tail=[[p.hip[0]+9,p.hip[1]-2,p.hip[2]+3]]
    for(let i=1;i<=16;i++){
      const u=(i-.5)/16
      const sweep=-u*(1.29+.105*wave+1.99*curl)-.51-.78*curl
      const drop=-.92*smooth(((.525-.165*curl)-u)/.42)+(.62-.37*curl)*smooth((u-.69)*3)+.066*wave*u*u
      const angle=.85+1.04*(1-(1-u)**2)+.25*Math.sin((t-u*.22)*tau)*u
      const d=shape(base[i].map((v,j)=>v-base[i-1][j]),
        [4.02*Math.cos(drop)*Math.cos(sweep),4.02*Math.cos(drop)*Math.sin(sweep),4.02*Math.sin(drop)],
        [4.02*Math.cos(drop)*Math.cos(sweep),4.02*Math.cos(drop)*Math.sin(sweep),4.02*Math.sin(drop)],
        [4*Math.cos(angle),.36*wave,4*Math.sin(angle)])
      const prev=p.tail[i-1],len=4.02/Math.hypot(...d)
      if(low>.7&&prev[2]+len*d[2]<3.4)d[2]=Math.min(0,(3.4-prev[2])/len)
      p.tail.push(prev.map((v,j)=>v+4.02*d[j]/Math.hypot(...d)))
    }
  }
  Mote.meow=function(p,t,volume=1){
    const rise=smooth(t/.20),fade=1-smooth((t-.68)/.29)
    const open=rise*fade,amount=.45+.55*volume
    const smile=smooth((t-.085)/.105)*(1-smooth((t-.69)/.14))
    p.pitch+=.49*open*amount
    p.head[2]+=3.3*open*amount
    p.head[0]+=2.8*open
    p.blink=Math.max(p.blink,smile)
    p.smile=smile
    p.mouth=open*(.38+.62*volume)
    p.bubble=(.66+.34*volume)*smooth((t-.018)/.165)*(1-smooth((t-.745)/.225))
    p.loud=volume
    p.ears=p.ears.map(f=>f+.24*open)
    if(p.bubble>.01)p.fx='meow'
    return p
  }
  Mote.clip=function(kind,phase,yaw=0,volume=1){
    // Turn the chin outwards in resting poses. Mirror the shoulder wind-up
    // on the far side of the camera while keeping the requested paw.
    if(Math.cos(yaw)<0&&(kind.startsWith('paw')||['sleep','wake','lieDown','sit','loading','spinFall'].includes(kind))){
      const other=kind==='pawLeft'?'pawRight':kind==='pawRight'?'pawLeft':kind
      const p=Mote.clip(other,phase,Math.asin(Math.sin(yaw)))
      if(p.hand)p.hand*=-1
      for(const a of [p.head,p.hip,p.spine,p.shoulder,...p.tail])a[1]*=-1
      p.ears.reverse()
      p.legs=[2,3,0,1].map(i=>{
        const l=p.legs[i]
        l.side*=-1;l.root[1]*=-1;l.pad[1]*=-1
        return l
      })
      p.twirl=-(p.twirl||0);p.bank=-(p.bank||0);p.headYaw*=-1
      return p
    }
    if(kind in Mote.strides)return pose(kind,phase)
    const t=clamp(phase),r=(a,b)=>smooth((t-a)/(b-a))
    const window=(a,b,c,d)=>r(a,b)*(1-r(c,d))
    const wave=Math.sin(t*tau), p=pose('idle',t)
    p.blink=0
    if(kind==='sit'||kind==='loading'){
      rest(p,1,0,0,t)
      p.blink=window(.58,.606,.618,.65)
      p.headYaw+=.12*wave
      if(kind==='loading'){
        p.head[2]+=1.8*Math.cos(t*tau*2)
        p.headYaw+=.065*Math.sin(t*tau*2)
        p.fx='loading'
      }
    }else if(['sleep','lieDown','wake','stretch','roll'].includes(kind)){
      const rise=kind==='wake',down=kind==='lieDown'
      if(kind==='roll'){
        // Roll forward around the lateral axis with the paws tucked inside.
        rest(p,0,1,0,t)
        p.tuck=1;p.twirl=0
        p.somersault=tau*t-.115*wave
        p.pitch=-.43
        p.headYaw=.12
        p.head=[-12,-1,21];p.spine=[4,0,34];p.hip=[12,1,24];p.shoulder=[-7,0,18]
        for(const l of p.legs){
          l.root=[l.front?-6:8,l.side*6,20]
          l.pad=[l.front?-7:4,l.side*7,10]
        }
        p.tail=p.tail.map((_,i)=>{
          const a=2.92*i/16
          return [22*Math.cos(a),-16*Math.sin(a),27-18*Math.sin(a)]
        })
        p.blink=window(.1,.19,.56,.74)
      }else{
        const curl=rise?1-r(.218,.397):down?r(.43,.735):kind==='sleep'?1:0
        const stretch=rise?window(.333,.48,.645,.817):kind==='stretch'?1:0
        rest(p,down?r(.045,.27):0,curl,stretch,t)
        if(down){
          // First settle on the haunches, then lower the chest, then the chin.
          p.blink=window(.183,.225,.245,.307)+r(.71,.86)
          p.head[2]+=5*window(.475,.65,.68,.84)
          p.head[0]-=5*window(.41,.57,.61,.735)
          p.shoulder[2]-=4*window(.43,.58,.63,.74)
          p.lids=r(.68,.86)
        }else if(rise){
          p.head[2]+=9*window(.04,.185,.22,.39)-3.5*stretch
          p.headYaw-=.21*window(.06,.19,.24,.38)
          p.blink=1-r(.012,.107)+window(.395,.495,.62,.752)
          p.hip[2]+=3.5*stretch
          p.pitch+=.09*stretch
          p.lids=1-r(0,.1)
        }else if(kind==='stretch'){
          p.head[0]-=2.4*wave
          p.head[2]-=2*wave
          p.hip[2]+=2*wave
          p.blink=window(.486,.524,.545,.591)
        }else{
          p.blink=1;p.lids=1
        }
        if(p.lids>.01)p.fx='sleep'
      }
    }else if(kind.startsWith('paw')){
      const both=kind==='pawBoth',hand=both?0:kind==='pawLeft'?-1:1
      const up=window(0,.252,.29,.47),strike=window(.29,.465,.55,.93)
      const push=window(.04,.285,.31,.48)
      const load=window(.355,.506,.552,.976),rebound=window(.58,.8,.81,1)
      p.lift=up;p.swipe=strike;p.hand=hand
      p.shoulder[0]+=5*push-10*load
      p.shoulder[1]-=hand*4.4*up
      p.shoulder[2]+=(both?19:7)*push-11*load
      p.spine[1]-=hand*2.7*up
      p.spine[2]+=6*push-4*load
      p.hip[2]-=3*push-1.8*load
      p.head[0]+=4*push-8*load
      p.head[1]-=hand*4.2*up
      p.head[2]+=(both?15:7)*push-(both?17:14)*load+2*rebound
      const oblique=smooth(Math.abs(Math.cos(yaw))*1.8)
      p.twirl=(both?.38*oblique:-hand*.16)*up
      p.headYaw+=hand*.14*up
      p.pitch+=.105*push-.135*load
      p.ears=[.33*load,.38*load]
      for(const l of p.legs){
        const side=l.side
        if(!l.front){l.root[2]-=3*push;continue}
        l.root=[p.shoulder[0],p.shoulder[1]+side*7,p.shoulder[2]-1]
        if(hand&&side!==hand)continue
        const scoop=window(.01,.18,.25,.46)
        const high=window(.052,.265,.28,.454)
        l.pad[0]-=(both?4:hand<0?-6:14)*up+34*strike+9*window(.27,.372,.375,.456)
        l.pad[1]+=side*((both?31:35)*high+(both?-3:-6)*strike)
        l.pad[2]+=(both?60:hand<0?55:48)*high+6*scoop+6*window(.60,.68,.73,.92)
        l.roll=.62*up+.3*rebound
      }
      // Bend from the base with a lag at the tip, conserving each link.
      const restTail=p.tail
      p.tail=[[p.hip[0]+10,0,p.hip[2]+3]]
      for(let i=1;i<=16;i++){
        const u=i/16,a=restTail[i],b=restTail[i-1]
        const swing=.32*window(.02+.09*u,.246+.07*u,.28+.09*u,.48+.09*u)
          -.32*window(.32+.074*u,.49+.08*u,.54+.08*u,.915+.07*u)
        const angle=Math.atan2(a[2]-b[2],a[0]-b[0])-swing-(both?.67*(1-oblique)*up:0)
        const bank=(both?.43*oblique:hand<0?.76*oblique:.16)*up*(.45+.55*u)
        const [x,y,z]=p.tail[i-1]
        p.tail.push([x+4.02*Math.cos(angle)*Math.cos(bank),y+4.02*Math.sin(bank),z+4.02*Math.sin(angle)*Math.cos(bank)])
      }
      p.hit=window(.427,.466,.539,.685)
    }else if(kind==='meow'){
      Mote.meow(p,t,volume)
    }else if(kind==='purr360'||kind==='spinFall'){
      const fall=kind==='spinFall'
      const spin=fall?r(.025,.44):r(.12,.74)
      p.twirl=tau*spin*(fall?2:1)
      const action=fall?window(.02,.19,.38,.46):window(.04,.15,.78,.95)
      const step=pose('walk',spin*3)
      for(let i=0;i<4;i++){
        const l=p.legs[i]
        l.pad=lerp(l.pad,step.legs[i].pad,action*.7)
        l.pad[2]+=action*(fall?8:2)
      }
      p.headYaw+=action*.24
      p.head[1]+=3.2*Math.sin(t*tau*11)*action
      p.blink=fall?window(.78,.865,.89,.96):action
      p.smile=fall?0:action
      if(fall){
        const flop=window(.45,.575,.754,.915)
        rest(p,0,flop,0,t)
        p.twirl-=.33*flop
        p.bank=flop*(2.77+.14*Math.sin(t*tau*5))
        p.head[2]+=flop*5
        p.headYaw-=flop*1.68
        p.pitch-=.08*flop
        p.tail=p.tail.map((a,i)=>lerp(a,[p.hip[0]+7+i*3.95,0,25+4*Math.sin(i*.22+t*16)],flop))
        for(const l of p.legs){
          const kick=Math.sin(t*tau*7+l.side*1.4+(l.front?0:2))
          l.pad[0]+=flop*(l.front?-9:15)+6*flop*kick
          l.pad[2]-=flop*(16+6*kick)
        }
        if(t>.195&&t<.87)p.fx=flop>.34?'stars':'dizzy'
      }else if(action>.2)p.fx='heart'
    }
    p.fxTime=t
    return p
  }
})()

;
// Build a silhouette from swept, tapering sections in orthographic projection.
// A section chain has one distance buffer. Only anatomical joins are softened.
Mote.Ink=class {
  constructor(resolution=72) {
    this.s=resolution/100
    this.w=Math.ceil(2.32*resolution)
    this.h=Math.ceil(1.67*resolution)
    this.ox=Math.floor(this.w/2)
    this.oy=Math.floor(resolution*1.24)
    this.field=new Float32Array(this.w*this.h)
    this.part=new Float32Array(this.field.length).fill(1000)
    this.filtered=new Float32Array(this.field.length)
    this.links=new Int32Array(this.field.length*2)
    this.vertices=new Float32Array(this.field.length*4)
    this.bounds()
  }
  bounds(){
    this.x0=this.w; this.y0=this.h; this.x1=this.y1=0
  }
  section(a,b) {
    const [x,y,r]=a, dx=b[0]-x,dy=b[1]-y,dr=b[2]-r
    const len2=dx*dx+dy*dy, denom=len2-dr*dr
    if(denom<=0 && len2+dr*dr>0) return this.section(dr>0?b:a,dr>0?b:a)
    const ext=Math.max(r,b[2])+this.margin
    const l=Math.max(0,Math.floor(Math.min(x,b[0])-ext)), right=Math.min(this.w-1,Math.ceil(Math.max(x,b[0])+ext))
    const top=Math.max(0,Math.floor(Math.min(y,b[1])-ext)),bot=Math.min(this.h-1,Math.ceil(Math.max(y,b[1])+ext))
    this.x0=Math.min(l,this.x0);this.x1=Math.max(right,this.x1)
    this.y0=Math.min(top,this.y0);this.y1=Math.max(bot,this.y1)
    const f=this.part, slope=denom>0?dr/Math.sqrt(denom):0, inv=len2?1/len2:0
    for(let j=top;j<=bot;j++){
      const v=j-y
      for(let i=l,n=j*this.w+l;i<=right;i++,n++){
        const u=i-x
        const t=Math.max(0,Math.min(1,(dx*u+dy*v+slope*Math.abs(dx*v-dy*u))*inv))
        const X=u-t*dx,Y=v-t*dy
        const d=Math.sqrt(X*X+Y*Y)-r-dr*t
        if(d<f[n])f[n]=d
      }
    }
  }
  sweep(points,softness) {
    if(this.occluders){
      // Keep a short 3D profile only for overlap tests on moving paws.
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i]
        const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/3)||1
        for(let j=i===1?0:1;j<=n;j++){
          const q=Mote.lerp(a,b,j/n)
          this.occluders.push([...this.project(q),q[3]*q[3],this.depth(q)])
        }
      }
    }
    const k=softness*this.s
    this.margin=k+1.5
    const pts=points.map(p=>{
      const [x,y]=this.project(p)
      return [this.ox+x*this.s,this.oy+y*this.s,p[3]*this.s]
    })
    for(let i=1;i<pts.length;i++)this.section(pts[i-1],pts[i])
    const a=this.field,b=this.part
    for(let j=this.y0;j<=this.y1;j++) {
      for(let i=j*this.w+this.x0,end=j*this.w+this.x1;i<=end;i++){
        const h=Math.max(0,k-Math.abs(a[i]-b[i]))
        a[i]=Math.min(a[i],b[i])-.25*h*h/k
        b[i]=1000
      }
    }
    this.bounds()
  }
  // Round local creases before tracing, never blur the final alpha or rim.
  round() {
    const w=this.w,f=this.field,b=this.filtered
    const passes=Math.max(2,Math.round(4.3*this.s*this.s))
    for(let pass=0;pass<passes;pass++){
      for(let n=w;n<f.length-w;n++) b[n]=(f[n-1]+2*f[n]+f[n+1])*.25
      for(let n=2*w;n<f.length-2*w;n++) f[n]=(b[n-w]+2*b[n]+b[n+w])*.25
    }
  }
  // Directed edge crossings. Trace every closed loop (including negative space).
  contours(ctx) {
    const f=this.field,w=this.w,L=this.links,V=this.vertices,s=this.s
    L.fill(-1)
    let first=L.length,last=0
    for(let j=0;j<this.h-1;j++)for(let i=0,n=j*w;i<w-1;i++,n++){
      const a=f[n],b=f[n+1],c=f[n+w+1],d=f[n+w]
      const mask=(a<0)|((b<0)<<1)|((c<0)<<2)|((d<0)<<3)
      if(!mask||mask===15)continue
      const top=2*n,left=top+1,right=top+3,bottom=top+2*w
      first=Math.min(first,top); last=Math.max(last,bottom)
      if((a<0)!==(b<0)){V[top*2]=(i+a/(a-b)-this.ox)/s;V[top*2+1]=(j-this.oy)/s}
      if((a<0)!==(d<0)){V[left*2]=(i-this.ox)/s;V[left*2+1]=(j+a/(a-d)-this.oy)/s}
      switch(mask){
        case 1:L[top]=left;break
        case 2:L[right]=top;break
        case 3:L[right]=left;break
        case 4:L[bottom]=right;break
        case 5:case 10:{
          const separate=a*c<=b*d
          if(mask===5){L[top]=separate?left:right;L[bottom]=separate?right:left}
          else{L[left]=separate?top:bottom;L[right]=separate?bottom:top}
          break
        }
        case 6:L[bottom]=top;break
        case 7:L[bottom]=left;break
        case 8:L[left]=bottom;break
        case 9:L[top]=bottom;break
        case 11:L[right]=bottom;break
        case 12:L[left]=right;break
        case 13:L[top]=right;break
        case 14:L[left]=top;break
      }
    }
    ctx.beginPath()
    this.areas=[]
    for(let seed=first;seed<=last;seed++){
      if(L[seed]<0)continue
      const second=L[seed]*2
      let i=seed,area=0
      do{
        const next=L[i]
        if(next<0)throw Error('Open silhouette at viewport edge')
        const x=V[2*i],y=V[2*i+1],u=V[2*next],v=V[2*next+1]
        if(i===seed)ctx.moveTo((x+u)/2,(y+v)/2)
        else ctx.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2)
        area+=x*v-y*u
        L[i]=-1
        i=next
      }while(i!==seed)
      const p=seed*2
      ctx.quadraticCurveTo(V[p],V[p+1],(V[p]+V[second])/2,(V[p+1]+V[second+1])/2)
      ctx.closePath()
      this.areas.push(area/2)
    }
  }
  body(p) {
    const {lerp}=Mote,{head,hip,spine,shoulder,legs}=p
    const add=(a,x,y,z,r)=>[a[0]+x,a[1]+y,a[2]+z,r]
    const curl=p.curl||0
    this.sweep([[...shoulder,16.1],[...spine,16.15+1.8*curl],[...hip,17.85-1.6*curl]],7)
    this.sweep([add(shoulder,-2,0,2,14.75),add(lerp(shoulder,head,.53),-1,0,0,14),[...head,16]],10)
    if(p.seated>.01){
      const r=p.seated
      this.sweep([add(hip,-5,-4,-1,14.4*r),add(hip,-13,-8,-3,13.15*r),add(shoulder,-3,-5,-26*r,12.7*r)],7)
      this.sweep([add(shoulder,0,0,-1,12*r),add(shoulder,-5,2,-26*r,13.6*r)],5.5)
    }
    // The lateral cheek span is independent of the skull's profile radius.
    const skull=this.skull
    this.sweep([skull(-.6,-3.85,-2,20.2),skull(-.6,3.85,-2,20.2)],6)
    for(const side of [-1,1]) {
      const f=p.ears[side<0?0:1]
      const ear=(x,y,z,r)=>skull(x+f*2,side*(y+f*4),z*(1-.28*(p.tuck||0)-.11*curl)-f*3,r)
      this.sweep([skull(0,side*10,8,11.4),ear(.55,12.2,16,9.3),
        ear(1.55,13,23,6.9),ear(2.2,13.6,29,4.2),ear(2.45,13.75,34,1.5)],3.5)
    }
    const tail=p.tail.map((a,i)=>[...a,1.83+3.55*(1-i/16)**.95])
    this.sweep(tail,6.5)
    this.backdrop=this.occluders;this.occluders=null
    this.paths=[]
    for(const leg of legs) {
      const {front,root,pad,roll}=leg
      const dx=pad[0]-root[0],lift=Math.max(0,pad[2]-Mote.padHeight)
      const flex=Math.max(.15,1-Math.abs(dx)/32)
      const joint=lerp(root,pad,.54)
      joint[0]+=(front?1:-1)*(3.5+.32*Math.min(14,lift))*flex+1.2
      joint[2]+=front?-1:1.4
      const extended=p.gallop*Mote.smooth((-dx-5)/14)
      const folded=p.gallop*Mote.smooth((dx+2)/13)
      const wrist=add(pad,roll*1.15-dx*.095+(front?1.25:2.8)+extended*3.2,0,
        3.5+Math.abs(roll)*1.9-extended*2,6.18)
      if(!front)joint[0]+=3.6*folded
      const toe=add(pad,(front?-4.42:4.75)+roll*1.2+(front?0:folded*2.2),0,.76+Math.abs(roll)*2.45-extended*.68,6.13-extended*.41)
      if(front)joint[2]-=extended*2.1
      const heel=add(pad,front?0:-folded*2.55,0,.2,6.52+(front?0:folded*.72))
      const strength=front&&(!p.hand||leg.side===p.hand)?p.lift||0:0
      if(strength){
        joint[0]-=strength*8
        joint[2]-=strength*4
        wrist[0]+=strength*2
        wrist[1]-=leg.side*strength*4
        wrist[2]-=strength*6
        toe[0]+=strength*3.8
        toe[1]+=leg.side*strength*1.65
      }
      if(front&&p.reach){
        joint[2]-=3.6*p.reach
        joint[0]+=2*p.reach
      }
      const chain=[[...root,front?9.85:11.35],[...joint,front?7.65:8.2],wrist,heel,toe]
      this.paths.push(chain)
      this.sweep(chain,front?5.2:5.8)
    }
  }
  // Short occlusion strokes follow projected joint tangents. Fade into the
  // body at either end, and disappear when the limb faces away.
  contourLine(ctx,pts,width,opacity){
    if(opacity<.01)return
    const sides=[[],[]]
    for(let i=0;i<pts.length;i++){
      const [x,y]=pts[i],a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)]
      const dx=b[0]-a[0],dy=b[1]-a[1]
      const w=width*Math.sin(i*Math.PI/(pts.length-1))/Math.max(.01,Math.hypot(dx,dy))*.5
      sides[0].push([x-dy*w,y+dx*w])
      sides[1].unshift([x+dy*w,y-dx*w])
    }
    ctx.beginPath()
    for(const list of sides){
      ctx.lineTo(...list[0])
      for(let i=1;i<list.length-1;i++){
        const [x,y]=list[i],[a,b]=list[i+1]
        ctx.quadraticCurveTo(x,y,(x+a)*.5,(y+b)*.5)
      }
      ctx.lineTo(...list.at(-1))
    }
    ctx.fillStyle=(this.ginger?'rgba(103,43,10,':'rgba(254,249,242,')+opacity+')'
    ctx.fill()
  }
  pawEdge(ctx,chain,weight){
    const centers=chain.map(a=>[...this.project(a),a[3],this.depth(a)])
    const samples=[]
    for(let i=1;i<centers.length;i++){
      const a=centers[i-1],b=centers[i]
      const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.5))
      for(let j=0;j<n;j++)samples.push(Mote.lerp(a,b,j/n))
    }
    samples.push(centers.at(-1))
    for(const sign of [-1,1]){
      let run=[]
      const finish=()=>{
        if(run.length>=4)this.contourLine(ctx,run,1.45,.39*weight)
        run=[]
      }
      for(let i=0;i<samples.length;i++){
        const [x,y,r,d]=samples[i]
        const a=samples[Math.max(0,i-2)],b=samples[Math.min(i+2,samples.length-1)]
        const k=sign*r/Math.max(.01,Math.hypot(b[0]-a[0],b[1]-a[1]))
        const u=x+k*(b[1]-a[1]),v=y-k*(b[0]-a[0])
        let depth=-Infinity
        for(const [cx,cy,r2,z] of this.backdrop){
          const h=r2-(u-cx)**2-(v-cy)**2
          if(h>0)depth=Math.max(depth,z+Math.sqrt(h))
        }
        if(Number.isFinite(depth)&&d+3>depth)run.push([u,v])
        else finish()
      }
      finish()
    }
  }
  accents(ctx,p,yaw){
    const head=yaw+(p.headYaw||0),front=Math.sin(yaw),side=Math.cos(yaw),f=Math.sin(head),s=Math.cos(head)
    const [x,y]=this.project(this.skull(-.6,0,-2))
    const arc=(x,y,w,h,a,b,alpha)=>this.contourLine(ctx,Array.from({length:13},(_,i)=>{
      const t=Mote.mix(a,b,i/12)
      return [x+w*Math.cos(t),y+h*Math.sin(t)]
    }),1.16,alpha)
    if(f>0){
      for(const side of [-1,1]){
        const a=side===1?0:Math.PI
        arc(x,y,20+3.8*f,20,a-.42*side,a+1.27*side,.27*Mote.smooth((f+.54*side*s-.3)*2))
      }
      arc(x,y,18,18,-2.08,-1.06,.25*Mote.smooth((f-.85)*7))
    }
    if(front<0){
      const points=(this.soft?this.softTail:p.tail).map(this.project)
      for(const sign of [-1,1]){
        const line=points.map(([x,y],i)=>{
          const a=points[Math.max(i-1,0)],b=points[Math.min(i+1,16)]
          const u=b[0]-a[0],v=b[1]-a[1]
          const k=sign*(5.48-.22*i)/Math.max(.2,Math.hypot(u,v))
          return [x-v*k,y+u*k]
        })
        this.contourLine(ctx,line,1.08,.27*Mote.smooth(-front*1.7))
      }
      const [u,v]=points[16]
      arc(u,v,2,2,Math.PI,Math.PI*2,.2*Mote.smooth(-front*1.7))
    }
    if(this.soft)return
    p.legs.forEach((l,i)=>{
      if(this.backdrop&&l.front&&(!p.hand||p.hand===l.side)){
        this.pawEdge(ctx,this.paths[i],Math.max(p.lift,p.swipe))
        return
      }
      const strength=Mote.smooth((-side*l.side-.1)*1.8)*(l.front?1:1-p.seated)*(1-(p.curl||0))
      if(!strength)return
      const chain=this.paths[i]
      const [a,b,c,d]=chain.map(this.project)
      const inner=(l.front?1:-1)*Math.sign(side)
      const k=(front*(l.front?1:-1)>.1?1:-1)*inner
      const edge=(A,B,r)=>{
        const dx=B[0]-A[0],dy=B[1]-A[1],w=k*r/Math.max(1,Math.hypot(dx,dy))
        return [(A[0]+B[0])*.5+w*dy,(A[1]+B[1])*.5-w*dx]
      }
      const pts=[edge(a,b,9.1),edge(b,c,7.5),edge(c,d,6.6),[d[0]+k*5.5,d[1]+2.4]]
      const other=p.legs[(i+2)%4]
      const overlap=Mote.smooth(1.2-Math.abs(l.pad[0]-other.pad[0])*.058)
      this.contourLine(ctx,pts,1.16,.28*strength*(1-.8*p.gallop)*Mote.smooth(Math.abs(front*(l.front?1:-1)-.1)*8)*Math.max(overlap*.8,Math.abs(front)))
    })
  }
  face(ctx,p,yaw,size){
    const front=Math.sin(yaw),side=Math.cos(yaw)
    const ink=this.ginger?'#291306':'#070707'
    for(const sign of [-1,1]){
      const visible=p.somersault||p.bank?this.depth(this.skull(-.926,sign*.439,0))-this.depth(p.head):
        .926*front-sign*.439*(side*Math.cos(p.bank||0)+.4*Math.sin(p.bank||0))
      if(visible<.07)continue
      const [x,y]=this.project(this.soft?this.skull(Mote.softEye[0]+1.45*Math.abs(side),-sign*Mote.softEye[1],Mote.softEye[2]):this.skull(-17.95,sign*8.8,-.55))
      const open=1-p.blink
      ctx.save()
      ctx.translate(x,this.soft||p.somersault||p.bank?y:y+Math.abs(side)*(3.45+10*p.pitch)+sign*side*front*(1+2.85*p.seated))
      ctx.rotate(side*p.pitch*.6-sign*.12*front*(1-(p.smile||0))-(p.bank||0)*front+(p.somersault||0)*side)
      const width=Math.max(.8,5.88*visible), height=5.37*open+.23
      ctx.globalAlpha=Mote.smooth((visible-.07)/.24)
      ctx.fillStyle=this.ginger?'#fff3c7':'#f7be35'
      if(p.fx==='stars'||p.fx==='dizzy'){
        ctx.beginPath()
        for(let i=0;i<=32;i++){
          const a=i*.38
          ctx.lineTo(width*i/32*Math.cos(a),5*i/32*Math.sin(a))
        }
        ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.96;ctx.stroke();ctx.restore()
        continue
      }
      // The ring closes into a curved lid with the same end points.
      const lid=Mote.smooth((.48-open)/.45)
      if(lid<1){
        ctx.globalAlpha*=1-lid
        ctx.beginPath();ctx.ellipse(0,0,width,height,0,0,Math.PI*2);ctx.fill()
        ctx.beginPath()
        ctx.ellipse(.04,0,width*(size<=55?.52:.72),height*.77*Math.sqrt(open),0,0,Math.PI*2)
        ctx.fillStyle=ink;ctx.fill()
      }
      if(lid>0){
        ctx.globalAlpha=Mote.smooth((visible-.07)/.24)*lid
        const curve=1-2.8*(p.smile||0)
        ctx.beginPath()
        ctx.moveTo(-width*.88,-.62*curve)
        ctx.bezierCurveTo(-width*.74,1.88*curve,width*.74,1.88*curve,width*.88,-.62*curve)
        ctx.strokeStyle=this.ginger?'#46260e':'#ffca57'
        ctx.lineWidth=size<=55?2.05:1.55+.34*(p.smile||0)
        ctx.lineCap='round';ctx.stroke()
      }
      ctx.restore()
    }
    if(p.mouth>.02&&front>.12){
      const [u,v]=this.project(this.skull(-18.2,0,-8.8))
      ctx.save();ctx.translate(u+side*2.1,v+1.25+(this.soft?1.3:Math.abs(side)*(4+10*p.pitch)))
      ctx.rotate(side*.64)
      ctx.scale(.34+.66*front,p.mouth)
      ctx.beginPath()
      ctx.moveTo(-6.5,-3.1)
      ctx.bezierCurveTo(-6.5,-5.7,6.5,-5.7,6.5,-3.1)
      ctx.bezierCurveTo(6.1,8.9,-6.1,8.9,-6.5,-3.1)
      ctx.fillStyle='#aa2537';ctx.fill();ctx.clip()
      ctx.beginPath();ctx.ellipse(.1,4.2,4.1,2.34,0,0,Mote.tau)
      ctx.fillStyle='#f78189';ctx.fill()
      if(size>48){
        ctx.fillStyle='#fffcf5'
        for(const d of [-1,1]){
          ctx.beginPath();ctx.moveTo(d*2.25,-5.2);ctx.lineTo(d*3.2,-.76);ctx.lineTo(d*5.5,-5.1);ctx.fill()
        }
      }
      ctx.restore()
    }
    if(Math.abs(side)>.4&&!p.bank&&!p.somersault){
      const sign=side>0?-1:1
      const ear=(a,b)=>this.project(this.skull(a,sign*11.2,b+5))
      const k=p.ears[sign<0?0:1]
      this.contourLine(ctx,[ear(-8,12),ear(-5,13),ear(-2,23-3*k),ear(2+2*k,27-3*k),ear(5,22-3*k),ear(7,13),ear(10,12)],1.16,.28*Mote.smooth((Math.abs(side)-.63)/.35))
    }
  }
  stripes(ctx,p,yaw){
    ctx.save()
    const stripe='#bf611e'
    ctx.fillStyle=stripe
    const head=yaw+(p.headYaw||0),side=Math.cos(yaw),f=Math.sin(head)
    const point=(x,y,z)=>this.project(this.skull(x,y,z))
    const leaf=(a,b,c,w)=>{
      const dx=c[0]-a[0],dy=c[1]-a[1],r=w/Math.max(2,Math.hypot(dx,dy))
      ctx.beginPath();ctx.moveTo(...a)
      ctx.quadraticCurveTo(b[0]-dy*r,b[1]+dx*r,...c)
      ctx.quadraticCurveTo(b[0]+dy*r,b[1]-dx*r,...a)
      ctx.fill()
    }
    ctx.globalAlpha=Mote.smooth((f+.26)*2.6)
    for(const i of [-1,0,1]){
      const v=6*i
      leaf(point(-8,v,17),point(-17.6,v,11),point(-20,v,i?6:4),3.6)
    }
    const sign=-Math.sign(Math.cos(head))
    ctx.globalAlpha=Mote.smooth((Math.abs(Math.cos(head))-.19)*2.3)*Mote.smooth((f+.78)*3)
    for(const z of [-3,-7]){
      leaf(point(5,sign*23,z+2),point(-1,sign*23,z-1),point(-8,sign*20,z),2.85)
    }
    if(!p.bank){
      const near=-Math.sign(side)
      ctx.globalAlpha=Mote.smooth((Math.abs(side)-.28)*2.8)*Mote.smooth((p.hip[2]-18)/10)
      for(const k of [.4,.62,.83,1.02]){
        const [x,y,z]=Mote.lerp(p.shoulder,p.hip,k)
        if(z<23)continue
        const at=(a,b,c)=>this.project([x+a,y+near*b,z+c])
        const [a,b]=at(-1,0,18.5),[u,v]=at(3,17,8)
        ctx.beginPath();ctx.moveTo(a-2.3*side,b)
        ctx.quadraticCurveTo(u-1*side,v,...at(3,17,-4))
        ctx.quadraticCurveTo(u+4*side,v,a+2.6*side,b)
        ctx.fill()
      }
      for(const l of p.legs){
        if(l.side!==near||l.pad[2]>13||l.root[2]<29)continue
        const [a,b]=this.project(l.pad)
        const dir=Math.sign(side)*(l.front?1:-1)
        for(const v of [b-4,b-10]){
          leaf([a+dir*8,v],[a+dir*3,v+2.3],[a-dir*5,v-1],3)
        }
      }
      ctx.globalAlpha=Mote.smooth((.96-Math.sin(yaw))*3)*Mote.smooth((p.hip[2]-18)/10)
      ctx.strokeStyle=stripe
      for(const i of [4,7,10,13,16]){
        const [x,y]=this.project(p.tail[i]),[a,b]=this.project(p.tail[i-1])
        const w=5.6-i*.22,h=w/Math.max(.9,Math.hypot(x-a,y-b))
        ctx.beginPath();ctx.moveTo(x+(y-b)*h,y-(x-a)*h);ctx.lineTo(x-(y-b)*h,y+(x-a)*h)
        ctx.lineWidth=3.6;ctx.stroke()
      }
    }
    ctx.restore()
  }
  effect(ctx,p,size){
    const t=p.fxTime,[x,y]=this.project(p.head)
    ctx.save()
    ctx.lineCap='round';ctx.lineJoin='round'
    ctx.fillStyle='#f6ae28';ctx.strokeStyle='#fffefa';ctx.lineWidth=2.5
    const disc=(a,b,r)=>{
      ctx.beginPath();ctx.arc(a,b,r,0,Mote.tau);ctx.stroke();ctx.fill()
    }
    if(p.hit){
      ctx.strokeStyle='#181617';ctx.lineWidth=1.65
      const [cx,cy]=this.project(p.shoulder)
      for(const l of p.legs){
        if(!l.front||p.hand&&l.side!==p.hand)continue
        const [a,b]=this.project(l.pad)
        ctx.save();ctx.translate(a,b+1)
        ctx.rotate(Math.atan2((b-cy)*.42,a-cx))
        ctx.globalAlpha=p.hit
        for(const d of [-.65,0,.65]){
          ctx.rotate(d);ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(14+p.hit*(d?3:5),0);ctx.stroke();ctx.rotate(-d)
        }
        ctx.restore()
      }
    }
    if(p.fx==='loading'){
      const [u,v]=this.project(this.skull(-16,0,12))
      ctx.translate(u,v)
      ctx.fillStyle='white'
      for(let i=0;i<9;i++){
        ctx.rotate(Mote.tau/9)
        ctx.globalAlpha=.15+.85*Mote.cycle(i/9-t*4)
        ctx.beginPath();ctx.ellipse(0,-5.6,1.15,1.88,0,0,Mote.tau);ctx.fill()
      }
    }else if(p.fx==='sleep'){
      ctx.translate(x+22,y-22)
      ctx.font='bold italic 14px Arial'
      ctx.fillStyle='#393736'
      for(let i=0;i<3;i++){
        const q=Mote.cycle(t*2+i/3),u=12*q+2*Math.sin(6*q),v=-22*q
        ctx.globalAlpha=(p.lids??1)*.98*Mote.smooth(q*5)*Mote.smooth(4*(1-q))
        ctx.strokeText('Z',u,v);ctx.fillText('Z',u,v)
      }
    }else if(p.fx==='meow'){
      const side=this.project(this.skull(1,0,0))[0]-x
      const k=p.bubble||0
      ctx.translate(x-15*side,Math.max(-112,y-53)-6*k)
      ctx.scale(k,k)
      ctx.globalAlpha=Mote.smooth(k*2.1)
      ctx.fillStyle='#fff';ctx.strokeStyle='#080808'
      for(const i of [0,1]){
        ctx.beginPath()
        ctx.ellipse(side*(14-i*6),20+i*6,4.3-2*i,2.9-i,-.15+.4*side,0,Mote.tau)
        ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke()
        ctx.fill();ctx.strokeStyle='#080808';ctx.lineWidth=1.28;ctx.stroke()
      }
      ctx.beginPath()
      ctx.moveTo(-28,-11)
      ctx.bezierCurveTo(-8,-17,39,-16.5,40,0)
      ctx.bezierCurveTo(41,14,13,15.7,-11,14.7)
      ctx.bezierCurveTo(-32,14.2,-41,9.7,-40,-1)
      ctx.bezierCurveTo(-39,-14,-21,-14,-9,-14.7)
      ctx.fill();ctx.lineWidth=2.25;ctx.stroke()
      // Hand-letter on a single baseline with individually tilted strokes.
      // Original yV rule: loud > 0.5 writes "MEOW!", quieter writes "MEOW" (no exclamation).
      const shout=(p.loud??1)>.5
      ctx.save()
      ctx.translate(shout?0:2.5,0)
      ctx.beginPath()
      ctx.moveTo(-28,6);ctx.lineTo(-29,-5);ctx.lineTo(-24,1);ctx.lineTo(-20,-6);ctx.lineTo(-18,5)
      ctx.moveTo(-8,-5);ctx.lineTo(-14,-5.5);ctx.lineTo(-15,4.2);ctx.lineTo(-8,5.3)
      ctx.moveTo(-14.6,-.4);ctx.lineTo(-10,-.1)
      ctx.moveTo(1,-4.8);ctx.bezierCurveTo(-6,-6.1,-7,5.4,0,5.6);ctx.bezierCurveTo(7,5.8,6,-4.1,1,-4.8)
      ctx.moveTo(9,-6);ctx.lineTo(11,5.5);ctx.lineTo(15.5,-2);ctx.lineTo(19,5);ctx.lineTo(23.7,-6)
      ctx.lineWidth=2.45;ctx.stroke()
      ctx.restore()
      if(shout){
        ctx.beginPath();ctx.moveTo(29,-6);ctx.lineTo(27,.75);ctx.lineWidth=2.45;ctx.stroke()
        ctx.fillStyle='#080808';ctx.beginPath();ctx.arc(26,5,1.45,0,Mote.tau);ctx.fill()
      }
    }else if(p.fx==='heart'){
      for(const sign of [-1,1]){
        ctx.strokeStyle='rgba(50,43,37,.36)';ctx.lineWidth=1.2
        for(let j=0;j<2;j++){
          const u=sign*(54+j*4+2*Math.sin(t*Mote.tau*12))
          ctx.beginPath();ctx.moveTo(u,-50);ctx.quadraticCurveTo(u+sign*4,-39,u,-29);ctx.stroke()
        }
      }
      ctx.strokeStyle='#fffefa';ctx.lineWidth=2.6
      for(let i=0;i<2;i++){
        const q=Mote.cycle(t*3+i*.5)
        ctx.save();ctx.translate(x+26+6*Math.sin(q*7),y-18-q*34)
        ctx.scale(.43+.44*q,.43+.44*q)
        ctx.globalAlpha=Mote.smooth(q*5)*Mote.smooth((1-q)*4)
        ctx.beginPath();ctx.moveTo(0,6)
        ctx.bezierCurveTo(-21,-7,-5,-14,0,-7);ctx.bezierCurveTo(5,-14,21,-7,0,6)
        ctx.stroke();ctx.fill();ctx.restore()
      }
    }else if(p.fx==='stars'){
      for(let i=0;i<4;i++){
        const a=Mote.tau*(t*3+i/4)
        ctx.save();ctx.translate(x+24*Math.cos(a),y-31+7*Math.sin(a));ctx.rotate(a)
        ctx.beginPath()
        for(let j=0;j<10;j++){
          const r=j%2?2.45:5.8
          ctx.lineTo(r*Math.cos(j*Math.PI/5),r*Math.sin(j*Math.PI/5))
        }
        ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
      }
    }
    ctx.restore()
  }
  draw(ctx,p,yaw,x,y,size=40,bones=false) {
    yaw+=p.twirl||0
    const C=Math.cos(yaw),S=Math.sin(yaw), angle=p.pitch
    const c=Math.cos(angle),s=Math.sin(angle)
    const bank=p.bank||0, cb=Math.cos(bank),sb=Math.sin(bank)
    const floor=(a,b,z)=>[a*C-b*S,-.92718*z-.37461*(a*S+b*C)]
    const rotation=p.somersault||0,cr=Math.cos(rotation),sr=Math.sin(rotation)
    const center=26*(p.tuck||0)
    const world=([a,b,z])=>{
      if(bank){
        const offset=z-18
        z=18+offset*cb+b*sb+5.5*(1-cb)
        b=b*cb-offset*sb
      }
      return rotation?[a*cr-(z-center)*sr,b,center+(z-center)*cr+a*sr]:[a,b,z]
    }
    this.project=bank||rotation?a=>floor(...world(a)):([a,b,z])=>floor(a,b,z)
    this.depth=point=>{
      const [a,b,z]=world(point)
      return .37461*z-.92718*(a*S+b*C)
    }
    this.occluders=Math.max(p.lift||0,p.swipe||0)>.015?[]:null
    const headYaw=p.headYaw||0, ch=Math.cos(headYaw),sh=Math.sin(headYaw)
    this.skull=(a,b,z,r)=>[p.head[0]+(a*c+z*s)*ch-b*sh,p.head[1]+(a*c+z*s)*sh+b*ch,p.head[2]-a*s+z*c,r]
    // Equal side-idle silhouette height at both scales. Never fit individual poses.
    const scale=size/99*(this.soft?317/306:1)
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
    this.field.fill(12*this.s)
    if(this.soft)Mote.skinSoftStep(this,p)
    else this.body(p)
    this.round()
    // A single diffused body shadow keeps the ground readable between contacts.
    const [u0,v0]=floor(p.shoulder[0],p.shoulder[1],0)
    const [u1,v1]=floor(p.hip[0],p.hip[1],0)
    const airborne=bank||rotation?0:Math.min(...p.legs.map(l=>Math.max(0,l.pad[2]-Mote.padHeight)))
    ctx.save()
    ctx.translate((u0+u1)/2,(v0+v1)/2)
    ctx.rotate(Math.atan2((v1-v0)*Math.sign(C),Math.abs(u1-u0))*Math.abs(C)*.48)
    ctx.scale(42+Math.abs(u1-u0)*.61,13+Math.abs(v1-v0)*.73)
    const pool=ctx.createRadialGradient(0,0,0,0,0,1)
    pool.addColorStop(0,'rgba(41,30,26,'+(.22*Math.exp(-airborne*.08))+')')
    pool.addColorStop(.46,'rgba(41,30,26,'+(.095*Math.exp(-airborne*.08))+')')
    pool.addColorStop(1,'rgba(41,30,26,0)')
    ctx.fillStyle=pool;ctx.fillRect(-1,-1,2,2);ctx.restore()
    if(!rotation&&!bank)for(const {pad} of p.legs){
      const [u,v]=floor(pad[0],pad[1],0)
      const alpha=(.15+.08*cb)*Math.exp(Math.min(0,Mote.padHeight-pad[2])*.11)
      ctx.save();ctx.translate(u,v);ctx.scale(1,.32)
      const g=ctx.createRadialGradient(0,0,0,0,0,19)
      g.addColorStop(0,'rgba(45,32,27,'+alpha+')');g.addColorStop(1,'rgba(45,32,27,0)')
      ctx.fillStyle=g;ctx.fillRect(-20,-20,40,40);ctx.restore()
    }
    this.contours(ctx)
    ctx.lineJoin='round';ctx.lineWidth=this.soft?4.4:6.45
    ctx.strokeStyle='#faf9f6';ctx.stroke()
    ctx.fillStyle=this.ginger?'#ed9036':'#070707';ctx.fill('evenodd')
    ctx.save()
    ctx.clip('evenodd')
    if(this.ginger)this.stripes(ctx,p,yaw)
    if(!bank&&!rotation)this.accents(ctx,p,yaw)
    this.face(ctx,p,yaw+headYaw,size)
    ctx.restore()
    if(p.fx||p.hit)this.effect(ctx,p,size)
    if(bones){
      const line=(pts,color)=>{
        ctx.beginPath();for(const a of pts)ctx.lineTo(...this.project(a))
        ctx.lineWidth=1.15;ctx.strokeStyle=color;ctx.stroke()
        ctx.fillStyle='white'
        for(const a of pts){ctx.beginPath();ctx.arc(...this.project(a),1.1,0,Math.PI*2);ctx.fill()}
      }
      line([this.skull(4,0,30),p.head,p.shoulder,p.spine,p.hip],'#ffd275')
      line(this.soft?this.softTail:p.tail,'#b599f9')
      this.paths.forEach((pts,i)=>line(pts,p.legs[i].side<0?'#6de0ff':'#ff7d9f'))
    }
    ctx.restore()
  }
}

;
// Coordinates in 40px preview units. The screen is a projection of the floor.
;(() => {
  const {cycle,smooth,mix,clamp,pose,blend,strides,padHeight}=Mote
  const tilt=.37461, unit=40/99, reach=19.1
  const limit=(x,m)=>Math.max(-m,Math.min(m,x))
  const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
  const length=Math.hypot
  const tracks={}
  // Shake detection in screen CSS pixels (unitCss converts Follower units to CSS px).
  // Segments motion at true turning points and keeps only immediate straight reversals,
  // then judges hard vs soft shakes on separate criteria instead of windowed travel sum.
  class ShakeSense {
    constructor(){this.reset()}
    reset(){
      this.anchor=null;this.seg=null;this.strokes=[]
      this.lastSampleMs=null;this.lastChainMs=-1e9
    }
    point(x,y,ms){
      if(!this.anchor){
        this.anchor={x,y,t:ms};this.seg={px:x,py:y,pt:ms,ex:x,ey:y,et:ms,path:0,pathE:0}
        return
      }
      const a=this.anchor,dx=x-a.x,dy=y-a.y,step=Math.hypot(dx,dy),s=this.seg
      if(step<2.5){
        if(Math.hypot(s.ex-s.px,s.ey-s.py)<4)s.pt=ms
        return
      }
      this.anchor={x,y,t:ms};s.path+=step
      const lx=s.ex-s.px,ly=s.ey-s.py,len=Math.hypot(lx,ly)
      if(len<4){s.ex=x;s.ey=y;s.et=ms;s.pathE=s.path;return}
      const back=((x-s.ex)*lx+(y-s.ey)*ly)/len
      if(back>=0){s.ex=x;s.ey=y;s.et=ms;s.pathE=s.path;return}
      if(-back<Math.max(5,.1*len))return
      this.strokes.push({len,dur:Math.max(4,s.et-s.pt),path:s.pathE,ux:lx/len,uy:ly/len,t0:s.pt,t:s.et,mx:(s.ex+s.px)/2,my:(s.ey+s.py)/2})
      if(this.strokes.length>24)this.strokes.shift()
      const nx=x-s.ex,ny=y-s.ey,nl=Math.hypot(nx,ny)
      this.seg={px:s.ex,py:s.ey,pt:s.et,ex:x,ey:y,et:ms,path:nl,pathE:nl}
    }
    chain(lenMin=7){
      const out=[]
      for(let i=this.strokes.length-1;i>=0;i--){
        const c=this.strokes[i],prev=out[out.length-1]
        if(c.len<lenMin||c.dur>600||c.path/c.len>1.27+(c.len<32?4.5:1.5)/c.len)break
        if(prev&&(c.ux*prev.ux+c.uy*prev.uy>-.78||prev.t0-c.t>60))break
        out.push(c)
      }
      return out
    }
    read(ms){
      const raw=this.chain(7),chain=(raw.length&&ms-raw[0].t<420)?raw:[]
      const out={kind:null,n:chain.length,len:0}
      if(!chain.length)return out
      const sum=(a,f)=>a.reduce((t,v)=>t+f(v),0)
      const even=a=>Math.min(...a.map(s=>s.len))/Math.max(...a.map(s=>s.len))
      const speed=a=>sum(a,s=>s.len)/Math.max(1,sum(a,s=>s.dur))*1000
      for(const s of chain.slice(0,2))out.len=Math.max(out.len,s.len)
      // Hard shake: latest 4 long, fast strokes. Only path to dizziness (spinFall).
      if(chain.length>=4){
        const q=chain.slice(0,4),len=sum(q,s=>s.len),dur=sum(q,s=>s.dur)
        if(dur<=1000&&len/4>=55&&len/Math.max(1,dur)*1000>=1100&&q.every(s=>s.len/Math.max(4,s.dur)*1000>=420)&&even(q)>=.25){
          out.kind='hard';return out
        }
      }
      // Soft shake: gentle steady rhythm, explicitly speed-capped below hard range
      // and suppressed while accelerating so light wiggles never flip into hard ones.
      const p=[]
      for(const s of chain){if(ms-s.t0<2600&&s.len>=12&&s.len<=200&&s.dur>=60)p.push(s);else break}
      if(p.length<3)return out
      const len=sum(p,s=>s.len),dur=sum(p,s=>s.dur),n=p.length,v=speed(p)
      const r0=p[0],r2=p[Math.min(2,n-1)]
      const drift=Math.hypot(r0.mx-r2.mx,r0.my-r2.my)
      const cur=this.seg,curLen=cur?Math.hypot(cur.ex-cur.px,cur.ey-cur.py):0
      const curSpeed=curLen/Math.max(30,cur?cur.et-cur.pt:30)*1000
      const growing=speed(p.slice(0,2))>1.5*speed(p.slice(2))||(curLen>.6*p[0].len&&curSpeed>1.875*v)
      if(ms-p[n-1].t0>=450&&dur/n<=360&&v>=40&&v<1100&&speed(p.slice(0,2))<1100&&even(p.slice(0,Math.min(3,n)))>=.3&&drift<1.1*len/n&&!growing){
        out.kind='soft'
      }
      return out
    }
  }
  function entry(kind,legs){
    const samples=tracks[kind]??=Array.from({length:36},(_,i)=>pose(kind,i/36).legs)
    let min=Infinity,phase=0
    samples.forEach((set,i)=>{
      let err=0
      for(let j=0;j<4;j++){
        const a=set[j].pad,b=legs[j].pad
        err+=(a[0]-b[0])**2+2*(a[2]-b[2])**2
      }
      if(err<min){min=err;phase=i/samples.length}
    })
    return phase
  }

  Mote.Follower=class {
    constructor(x,y,angle=.7){
      this.x=x;this.y=y;this.yaw=angle;this.goal=null
      this.vx=this.vy=this.ux=this.uy=this.turn=this.rate=0
      this.lastInput=-10;this.dash=0;this.heading=angle;this.sign=1
      this.speed=0;this.time=0;this.phase=0;this.move=0;this.run=0
      this.jumps=0;this.feet=[];this.contacts=4
      this.blinkAt=2.27;this.blinkIndex=0;this.tailWave=0
      this.kind='idle';this.pose=pose('idle',0);this.still=0
      this.neck=0;this.lean=0;this.action=null;this.grip=null
      this.sense=new ShakeSense();this.unitCss=1;this.shakeArmed=true;this.softLatch=false;this.shakeHardCdUntilMs=-1e9;this.shakeSoftCdUntilMs=-1e9;this.purrFarMs=0;this.purrOriginCss=null;this.purrLenCss=40;this.lastCssPos=null
    }
    reframe(x,y){
      // A viewport change translates the entire in-flight step, including
      // its lift-off point. The pointer is reacquired on the next input.
      const dx=x-this.x,dy=y-this.y
      this.x=x;this.y=y
      for(const f of this.feet){
        f.x+=dx;f.y+=dy
        if(f.step){f.startX+=dx;f.startY+=dy}
      }
      for(const a of [this.action,this.action?.next]){
        if(a?.point)a.point={x:a.point.x+dx,y:a.point.y+dy}
      }
      this.goal=this.anchor=null
      this.resetShake()
    }
    play(kind,dir=1,wheelDelta=0){
      if(!Object.hasOwn(Mote.periods,kind))return
      // Shake reactions run their course: clicks/wheel never cut short spinFall or purr360.
      if(this.action&&(this.action.kind==='spinFall'||this.action.kind==='purr360'))return
      if(kind==='roll'&&Number.isFinite(wheelDelta)&&wheelDelta){this.scrollRoll(wheelDelta);return}
      const a=this.action, paw=kind.startsWith('paw')
      if(a&&((paw&&a.kind.startsWith('paw'))||(kind==='roll'&&a.kind==='roll'))){
        // Finish the impact before taking the latest repeated input.
        a.next={kind,dir,point:this.goal,time:this.time}
        return
      }
      const point=this.goal
      this.action={kind,start:this.time,dir,point,approach:paw&&point&&length(point.x-this.x,point.y-this.y)>32}
      this.still=0
    }
    vocalize(level){
      const loud=Math.max(0,Math.min(1,level))
      const a=this.action
      // Priority matches original K(t): spinFall, early paw impacts and grip/stretch outrank meow,
      // and purr360 keeps its shake guard. Never write fields onto a non-meow action.
      if(this.grip?.active)return
      if(a&&a.kind!=='meow'){
        const earlyPaw=a.kind.startsWith('paw')&&this.time-a.start<Mote.periods[a.kind]*.62
        if(a.kind==='spinFall'||a.kind==='purr360'||a.kind==='stretch'||earlyPaw)return
      }
      if(a?.kind!=='meow'){
        this.play('meow')
        if(this.action?.kind!=='meow')return
        this.loud=loud
      }else{
        // Repeated slider input holds the expression open without restarting the rise.
        this.action.start=Math.max(this.action.start,this.time-.52*Mote.periods.meow)
        this.action.point=this.goal
      }
      this.action.loud=loud
      this.action.volumeHold=this.time+.24
    }
    // A wheel gesture is one continuous motion, not a queue of full clips.
    scrollRoll(delta){
      const dir=Math.sign(delta),old=this.action
      if(!old?.wheel){
        const rolling=this.kind==='roll'
        const phase=rolling?(this.pose.somersault||0)/Mote.tau:0
        this.action={kind:'roll',start:this.time,dir,point:this.goal,wheel:{
          phase,velocity:rolling?(old?.dir||dir)/Mote.periods.roll:0,
          energy:0,dir,last:this.time,stop:null}}
      }
      const w=this.action.wheel
      if(w.dir!==dir)w.energy*=.2
      w.dir=dir;w.last=this.time;w.stop=null
      w.energy=Math.min(3,w.energy+Math.min(300,Math.abs(delta))/100)
      this.still=0;this.resetShake()
    }
    advanceRoll(a,dt){
      const w=a.wheel
      w.energy*=Math.exp(-dt/.125)
      const active=this.time-w.last<.135
      if(active){
        const target=w.dir*(0.85+1.76*(1-Math.exp(-w.energy*.57)))
        // Responsive acceleration, and a genuine zero crossing on reversal.
        w.velocity+=(target-w.velocity)*(1-Math.exp(-dt/(target*w.velocity<0?.042:.037)))
      }else{
        if(w.stop===null){
          const direction=Math.sign(w.velocity)||w.dir
          w.stop=direction>0?Math.ceil(w.phase):Math.floor(w.phase)
        }
        // Complete the nearest forward revolution with a damped landing.
        // This also lets a new wheel event immediately release the landing.
        const remaining=w.stop-w.phase
        const cap=4.4+.55*smooth((this.time-a.start-.15)/.35)
        w.velocity=limit(w.velocity+dt*(34*34*remaining-68*w.velocity),cap)
      }
      w.phase+=w.velocity*dt
      if(!active&&Math.abs(w.stop-w.phase)<.009&&Math.abs(w.velocity)<.15){
        this.action=null;this.still=0
        return false
      }
      return true
    }
    // A grip follows an actual object contact, not a fixed stretch/attack clip.
    grasp(x,y,radius,kind,latched=false){
      if(this.action&&this.action.kind==='spinFall')return
      let g=this.grip
      if(!g?.active){
        if(this.action&&this.action.kind==='purr360')this.shakeSoftCdUntilMs=this.time*1000+1200
        this.action=null;this.resetShake()
        g=this.grip={active:true,weight:g?.weight||0}
      }
      const height=kind==='yarn'?Math.max(15,Math.min(27,radius/unit*1.12)):9
      const dx=this.x-x,dy=this.y-.92718*height*unit-y
      const n=length(dx,dy)
      // Once the toy is held, turn with its intended travel, rather than
      // walking backward forever. The attachment travels around the body
      // as the shoulders turn; the raw mouse goal does not snap the toy.
      if(latched&&g.cx!=null){
        const mx=x-g.cx,my=(y-g.cy)/tilt
        if(length(mx,my)>.28){
          const angle=Math.atan2(my,-mx)
          g.travelYaw=g.travelYaw==null?angle:g.travelYaw+wrap(angle-g.travelYaw)*.58
          g.travelAt=this.time
        }
      }
      const ux=latched?Math.cos(this.yaw):n>1?dx/n:Math.cos(this.yaw)
      const uy=latched?-Math.sin(this.yaw):n>1?dy/n:-Math.sin(this.yaw)
      Object.assign(g,{active:true,cx:x,cy:y,x:x+ux*radius*.68,y:y+uy*radius*.46-(kind==='yarn'?radius*.23:0),radius,kind,height,latched})
      this.aim(g.x,g.y+.92718*g.height*unit)
      this.still=0
    }
    dropGrip(){
      if(this.grip)this.grip.active=false
    }
    applyGrip(p,dt){
      const g=this.grip
      if(!g)return
      const yaw=this.yaw+(p.twirl||0),c=Math.cos(yaw),s=Math.sin(yaw)
      const dx=(g.x-this.x)/unit
      const dy=((this.y-g.y)/unit-.92718*g.height)/tilt
      const ax=dx*c+dy*s,ay=dy*c-dx*s
      // Extend the forelimbs as the cat arrives. If the object outruns leg
      // reach, use a reaching pose until the body catches up; never stretch
      // a paw arbitrarily across the screen.
      const room=Math.hypot(ax+14,ay,g.height-24)
      const reach=smooth((69-room)/29)*smooth((-ax-12)/16)
      const goal=g.active?mix(g.latched?.76:.31,1,reach):0
      g.weight+=(goal-g.weight)*(1-Math.exp(-dt/(g.active?.052:.085)))
      if(!g.active&&g.weight<.012){this.grip=null;return}
      const w=g.weight
      // The head stays over the low chest instead of chasing the held paw.
      // A longer forelimb reach and a low spine put the weight on the hind feet.
      const shoulder=Mote.lerp(p.shoulder,[-14,p.shoulder[1]*.45,24],w)
      const hip=Mote.lerp(p.hip,[22,p.hip[1]*.65,31],w)
      const ds=shoulder.map((v,i)=>v-p.shoulder[i]),dh=hip.map((v,i)=>v-p.hip[i])
      p.shoulder=shoulder;p.hip=hip
      p.spine=Mote.lerp(p.spine,[3,0,27.5],w)
      p.head=Mote.lerp(p.head,[-15.5,0,51],w)
      p.pitch=mix(p.pitch,.025,w)
      p.headYaw=mix(p.headYaw||0,limit(ay*.008,.16),w)
      p.tail=p.tail.map(pt=>pt.map((v,i)=>v+dh[i]))
      p.reach=Math.max(p.reach||0,.88*w)
      p.lift=Math.max(p.lift||0,.24*w)
      const spread=Math.max(5.6,Math.min(7.8,g.radius/unit*.35))
      let error=0,n=0,sumX=0,sumY=0
      for(const l of p.legs){
        const shift=l.front?ds:dh
        l.root=l.root.map((v,i)=>v+shift[i])
        if(!l.front)continue
        const desired=[Math.min(l.root[0]-7,ax),ay+l.side*spread,g.height]
        const delta=desired.map((v,i)=>v-l.root[i])
        const ratio=Math.min(1,42/Math.max(.01,Math.hypot(...delta)))
        const bounded=l.root.map((v,i)=>v+delta[i]*ratio)
        l.pad=Mote.lerp(l.pad,bounded,w);l.roll*=1-w
        const [a,b,z]=l.pad
        const sx=this.x+unit*(a*c-b*s),sy=this.y-unit*(tilt*(a*s+b*c)+.92718*z)
        error+=length(sx-g.x,sy-g.y);sumX+=sx;sumY+=sy;n++
      }
      // Diagnostic contact point in projection units; no visible marker.
      p.gripWeight=w;p.gripError=error/Math.max(1,n);p.gripPoint=[g.x,g.y];p.gripCenter=[sumX/Math.max(1,n),sumY/Math.max(1,n)];p.gripActive=g.active
    }
    aim(x,y){
      if(x===this.goal?.x&&y===this.goal.y)return
      if(!this.goal){
        this.px=this.x-Math.cos(this.yaw)*reach
        this.py=this.y+Math.sin(this.yaw)*reach*tilt
      }
      const shakeAct=this.action&&(this.action.kind==='spinFall'||this.action.kind==='purr360')
      const gap=length(x-this.px,y-this.py)
      if(!shakeAct){
        if(gap>125 && (this.time-this.lastInput>.065 || gap>300)){
          this.dash=.285
          this.bound=gap*5.4
          this.ux=this.uy=0
        }else if(this.dash && length(x-this.x,y-this.y)<55)this.dash=0
      }else this.dash=0
      const asleep=(this.kind==='sleep'||this.kind==='lieDown'&&this.phase>.72)&&!this.action
      this.goal={x,y}
      // spinFall is never cut by pointer travel (original rule); purr360 early-exit is
      // handled by continuous far-time in shakeSample. Other clips keep point-follow cancel.
      if(this.action&&!shakeAct){
        const a=this.action, origin=a.point
        const distance=origin?length(x-origin.x,y-origin.y):Infinity
        if(a.wheel)a.point=this.goal
        else if((distance>14&&!(a.kind==='meow'&&a.volumeHold>this.time)) || (a.kind==='stretch' && distance>3)){
          this.action=null
        }
      }
      if(!this.anchor||length(x-this.anchor.x,y-this.anchor.y)>1.5){
        if(asleep&&gap<16)this.play('wake')
        this.anchor={x,y};this.still=0
      }
      this.lastInput=this.time
    }
    update(dt){
      if(!(dt>0))return this.pose
      const n=Math.ceil(dt*165),a=this.px,b=this.py
      const dx=this.goal?this.goal.x-a:0,dy=this.goal?this.goal.y-b:0
      const u=1-Math.exp(-dt/.042)
      this.ux+=((this.dash?0:dx/dt)-this.ux)*u
      this.uy+=((this.dash?0:dy/dt)-this.uy)*u
      for(let i=1;i<=n;i++){
        if(this.goal){this.px=a+dx*i/n;this.py=b+dy*i/n}
        this.step(dt/n)
      }
      this.shakeSample(dt*1000)
      return this.pose
    }
    steer(dt){
      const ease=t=>1-Math.exp(-dt/t)
      const dx=this.px-this.x,dy=(this.py-this.y)/tilt
      const flow=length(this.ux,this.uy/tilt)
      const gap=length(dx,dy)
      const back=(Math.cos(this.yaw)*this.ux-Math.sin(this.yaw)*this.uy/tilt)/(flow+1)
      const lead=Math.min(.058,27/(flow+1))*(1-smooth(back)*smooth((gap-4)/14))
      const near=smooth((20-gap)/15)
      const pivot=near*12
      let ax=dx+lead*this.ux,ay=dy+lead*this.uy/tilt+pivot
      const holding=this.grip?.active
      const hold=this.action&&!this.action.approach&&(gap<32||this.action.kind==='purr360'||this.action.kind==='spinFall')
      if(holding){
        const grip=this.grip
        if(grip.latched&&grip.travelYaw!=null)this.heading=grip.travelYaw
        else if(gap>3)this.heading=Math.atan2(dy,-dx)
      }
      else if(hold)this.heading=this.yaw
      else if(this.goal && length(ax,ay)>3 && this.still<.40){
        const bearing=Math.atan2(ay,-ax)
        const course=Math.atan2(this.uy/tilt,-this.ux)
        const weight=smooth((flow-14)/32)*(1-smooth(back*1.25))
        let arc=wrap(course-bearing)
        if(Math.abs(arc)>3)arc=Math.sign(Math.cos(this.yaw))*Math.abs(arc)
        this.heading=bearing+arc*weight*.66
      }
      if(!hold && this.goal && this.still>=.40){
        // Rotate towards the viewer about the point in front of the paws.
        this.heading=Math.cos(this.yaw)<0?2.25:.89
      }
      let delta=wrap(this.heading-this.yaw)
      if(Math.abs(delta)>2.75){
        if(Math.abs(this.rate)<.5)this.sign=Math.cos(this.yaw)<0?-1:1
        delta=this.sign*Math.abs(delta)
      }
      else if(Math.abs(delta)>.2)this.sign=Math.sign(delta)
      const omega=this.still>.40?13:14+17*smooth((flow-115)/215)+7*smooth((Math.abs(delta)-1.3)/1.2)
      this.rate+=dt*(delta*omega*omega-2*omega*this.rate)
      this.rate=limit(this.rate,21)
      this.yaw+=this.rate*dt
      this.turn+=(this.rate-this.turn)*ease(.082)
      this.neck+=(limit(delta*.44,.48)-this.neck)*ease(.047)
      const c=Math.cos(this.yaw),s=Math.sin(this.yaw)
      // Yield instead of backing away when a pointer crosses the muzzle.
      const open=smooth((gap-13)/7)
      const follow=mix(open,1,smooth((this.still-.32)/.5))
      const radius=Math.min(reach,gap+smooth((this.still-.32)/.5)*reach)
      const across=smooth((Math.abs(dx)-8)/12)
      const along=mix(across,1,Math.max(smooth((this.still-.32)/.5),smooth((Math.abs(dy)-21)/15)))
      const turnIn=smooth((-c*dx+3)/12)
      const gripReach=this.grip?.kind==='yarn'?22.4:20.3
      const tx=this.goal?(holding?this.px+c*gripReach:mix(this.x,this.px+c*radius*turnIn,along)):this.x
      const ty=this.goal?(holding?this.py-s*gripReach*tilt:mix(this.y,this.py-s*reach*tilt,Math.max(follow,near*s*s))):this.y
      // The same damped integrator handles isolated jumps and dense input.
      // Never assign a destination directly, even after a long frame.
      const w=holding?68:mix(56,16,smooth(this.dash/.18))
      const oldSpeed=this.speed
      if(this.action&&this.action.kind==='spinFall'){
        // Dizziness plays out where the cat fell; body does not chase cursor mid-fall.
        this.vx=0;this.vy=0
      }else{
      this.vx+=dt*(w*w*(tx-this.x)-2*w*this.vx)
      this.vy+=dt*(w*w*(ty-this.y)-2*w*this.vy)
      if(this.dash&&!holding){
        const cap=this.bound/length(this.vx,this.vy)
        if(cap<1){this.vx*=cap;this.vy*=cap}
      }
      this.x+=this.vx*dt;this.y+=this.vy*dt
      }
      this.speed=length(this.vx,this.vy)
      this.drive=length(this.vx,this.vy/tilt)
      this.lean+=(limit((this.speed-oldSpeed)/dt/3300,1)-this.lean)*ease(.07)
      this.rateOfTravel??=0
      this.rateOfTravel+=(this.drive-this.rateOfTravel)*ease(.053)
      // During a reversal, body-centre motion includes the arc about the paws.
      // Only sustained forward travel should trigger a gallop.
      const forward=Math.max(0,-this.vx*c+this.vy*s/tilt)
      this.forwardSpeed??=0
      this.forwardSpeed+=(forward-this.forwardSpeed)*ease(.078)
    }
    transition(kind,duration,restart=false){
      if(this.kind===kind&&!restart)return
      this.from=this.pose;this.elapsed=0;this.duration=duration
      this.kind=kind
      this.sideYaw=this.yaw
      this.phase=strides[kind]?entry(kind,this.pose.legs):0
    }
    resetShake(){this.sense.reset()}
    inShakeAction(){
      if(this.action){if(this.action.kind==='spinFall')return 'spinFall';if(this.action.kind==='purr360')return 'purr360'}
      if(this.kind==='spinFall')return 'spinFall'
      if(this.kind==='purr360')return 'purr360'
      return null
    }
    startShake(kind){
      this.action={kind,start:this.time,dir:1,point:this.goal,approach:false}
      this.still=0
    }
    // Runs once per input frame (not per physics substep) on real elapsed clock (this.time).
    shakeSample(frameMs){
      if(!this.goal){this.resetShake();return}
      const now=this.time*1000,k=this.unitCss||1,gx=this.goal.x*k,gy=this.goal.y*k
      // purr360 early exit only when cursor stays far continuously >140ms (original far rule).
      if(this.action&&this.action.kind==='purr360'){
        const ox=this.purrOriginCss?this.purrOriginCss.x:gx,oy=this.purrOriginCss?this.purrOriginCss.y:gy
        const farDist=Math.max(80,(this.purrLenCss||40)*1.2)
        this.purrFarMs=Math.hypot(gx-ox,gy-oy)>farDist?this.purrFarMs+frameMs:0
        if(this.purrFarMs>140){
          this.action=null;this.purrFarMs=0;this.shakeSoftCdUntilMs=now+1200;this.softLatch=true
          this.transition('idle',.1,true)
        }
      }
      // Feed ShakeSense on cursor samples (skip while left-button dragging, on teleports after idle).
      const prev=this.lastCssPos
      const stepCss=prev?Math.hypot(gx-prev.x,gy-prev.y):0
      const gapMs=prev?now-prev.ms:1e9
      if(!prev||stepCss>0)this.lastCssPos={x:gx,y:gy,ms:now}
      const teleport=stepCss>150&&gapMs>70
      if(this.grip?.active||teleport){this.resetShake()}
      else{
        if(gapMs>300)this.resetShake()
        this.sense.point(gx,gy,now)
      }
      const r=this.sense.read(now)
      if(r.n>=2)this.sense.lastChainMs=now
      const curShake=this.inShakeAction()
      // Re-arm (original rA/s): 350ms chain quiet, past hard cooldown, not in a shake clip.
      if(now-this.sense.lastChainMs>350&&now>=this.shakeHardCdUntilMs&&!curShake){
        this.shakeArmed=true;this.softLatch=false
      }
      const meow=this.action&&this.action.kind==='meow'
      if(curShake==='spinFall'||meow||!this.shakeArmed||now<this.shakeHardCdUntilMs)return
      if(r.kind==='hard'){
        // Hard shake can take over immediately even from purr360.
        this.shakeArmed=false;this.softLatch=true;this.resetShake()
        this.startShake('spinFall')
      }else if(r.kind==='soft'&&!(this.softLatch||now<this.shakeSoftCdUntilMs||curShake==='purr360')){
        this.softLatch=true;this.shakeArmed=true;this.purrFarMs=0
        this.purrLenCss=r.len||40;this.purrOriginCss={x:gx,y:gy}
        this.startShake('purr360')
      }
    }
    select(gait,dt){
      const a=this.action
      if(a?.wheel){
        if(this.advanceRoll(a,dt))return ['roll',cycle(a.wheel.phase)]
      }else if(a){
        if(a.approach){
          if(length(a.point.x-this.x,a.point.y-this.y)>29&&this.time-a.start<.32)return [gait,null]
          a.approach=false;a.start=this.time
        }
        const t=(this.time-a.start)/Mote.periods[a.kind]
        if(a.next&&t>=(a.kind==='roll'?1:.62)&&(a.kind!=='roll'||this.time-a.next.time<.24)){
          this.action={...a.next,start:this.time}
          this.transition(a.next.kind,.075,true)
          return [a.next.kind,0]
        }
        if(t<1)return [a.kind,t]
        this.action=null;this.still=a.kind==='lieDown'?3.71:0
        const endMs=this.time*1000
        if(a.kind==='spinFall'){this.shakeHardCdUntilMs=endMs+1200;this.shakeArmed=false;this.resetShake()}
        else if(a.kind==='purr360'){this.shakeSoftCdUntilMs=endMs+1200;this.softLatch=true}
      }
      if(this.goal&&this.still>=.85&&this.drive<8){
        if(this.still<2.45)return ['sit',(this.still-.85)/4]
        if(this.still<3.71)return ['lieDown',.4+(this.still-2.45)/2.1]
        return ['sleep',cycle((this.still-3.71)/3.6)]
      }
      return [gait,null]
    }
    step(dt) {
      this.time+=dt;this.still=this.grip?.active?0:this.still+dt;this.dash=Math.max(0,this.dash-dt)
      const ease=t=>1-Math.exp(-dt/t)
      this.steer(dt)
      const v=this.rateOfTravel
      const active=(this.drive>1||v>5)&&v>(this.kind==='idle'?4:1.9)||Math.abs(this.rate)>1.3
      const gait=active?(this.grip?.active?'walk':this.forwardSpeed>(this.kind==='run'?59:88)?'run':'walk'):'idle'
      const [kind,progress]=this.select(gait,dt)
      this.transition(kind,kind==='sit'?.29:kind==='idle'?.16:kind==='roll'?.11:.094)
      this.move+=((active?1:0)-this.move)*ease(.075)
      this.run+=((gait==='run'?1:0)-this.run)*ease(.096)
      const cadence=strides[gait]?Math.min(gait==='run'?4.6:3.4,
        Math.max(Math.abs(this.rate)*.135,this.drive/(strides[gait]*unit))):.25
      this.phase=progress??cycle(this.phase+dt*cadence)
      // Use the orientation at entry so slight turns cannot flip the resting pose.
      const loud=this.action?.loud??1
      this.loud=mix(this.loud??loud,loud,ease(.05))
      let p=Mote.clip(kind,this.phase,this.sideYaw,this.loud)
      if(kind==='roll'){
        const w=this.action.wheel
        if(w){
          const angle=(w.phase%1)*Mote.tau
          p.somersault=angle-.115*Math.sin(angle)
        }else p.somersault*=this.action.dir
      }
      if(progress===null){
        p.blink=0
        p.headYaw=this.neck+.04*Math.sin(this.time*1.57)*(1-this.move)
      }
      if(this.from){
        this.elapsed+=dt
        const q=this.elapsed/this.duration
        const tail=p.tail
        const target=p
        p=blend(this.from,target,smooth(q))
        p.headYaw=mix(this.from.headYaw||0,target.headYaw||0,smooth(q))
        p.mouth=mix(this.from.mouth||0,target.mouth||0,smooth(q))
        for(const key of ['bubble','smile'])p[key]=mix(this.from[key]||0,target[key]||0,smooth(q))
        p.bank=(target.bank||0)+wrap(this.from.bank||0)*(1-smooth(q))
        p.somersault=(target.somersault||0)+wrap(this.from.somersault||0)*(1-smooth(q))
        p.twirl=(target.twirl||0)+(wrap(this.from.twirl||0)-wrap(target.twirl||0))*(1-smooth(q))
        p.fx=target.fx;p.loud=target.loud;p.fxTime=target.fxTime;p.hit=target.hit;p.hand=target.hand
        if(q<2)p.tail=tail.map((v,i)=>Mote.lerp(this.from.tail[i],v,smooth(q/(1+i/16))))
        else this.from=null
      }
      const since=this.time-this.blinkAt
      p.blink=Math.max(p.blink,smooth(since/.058)*(1-smooth((since-.087)/.113)))
      if(since>.22){
        this.blinkIndex++
        this.blinkAt+=this.blinkIndex%7===5?.34:2.52+2.75*cycle(this.blinkIndex*.618034)
      }
      p.head[2]-=.75*p.blink+2.8*this.lean
      p.shoulder[2]-=1.7*this.lean
      p.pitch+=.02*p.blink-.05*this.lean
      p.head[1]-=this.neck*8
      this.tailWave+=dt*(2.2+3.8*this.run)
      const sway=Math.sin(this.tailWave)*this.run*.24
      let joint=p.tail[0]
      for(let i=1;i<p.tail.length;i++){
        const a=p.tail[i],u=i/16,b=p.tail[i-1]
        const phi=-this.turn*.052*u+sway*u*u
        const X=a[0]-joint[0],Y=a[1]-joint[1],Z=a[2]-joint[2]
        const len=4.02/Math.max(.0001,length(X,Y,Z))
        joint=a
        p.tail[i]=[b[0]+len*(X*Math.cos(phi)-Y*Math.sin(phi)),
          b[1]+len*(Y*Math.cos(phi)+X*Math.sin(phi)),b[2]+len*Z]
      }
      if(p.hand!=null&&this.action?.point)this.aimPaws(p,this.action.point)
      this.applyGrip(p,dt)
      this.plant(p,dt)
      this.pose=p
    }
    aimPaws(p,point){
      const yaw=this.yaw+(p.twirl||0),c=Math.cos(yaw),s=Math.sin(yaw)
      // Map the click onto the floor at the bottom of the pads. Limit reach
      // so a late pointer event cannot stretch the foreleg across the screen.
      const x=(point.x-this.x)/unit,y=(this.y-point.y)/(unit*tilt)
      const a=Math.max(-64,Math.min(-30,x*c+y*s)),b=limit(y*c-x*s,18)
      const w=smooth((this.phase-.29)/.16)*(1-smooth((this.phase-.586)/.31))
      for(const l of p.legs)if(l.front&&(!p.hand||p.hand===l.side)){
        l.pad[0]=mix(l.pad[0],a,w)
        l.pad[1]=mix(l.pad[1],b+(p.hand?0:l.side*7.8),w)
      }
    }
    strikePoint(){
      const p=this.pose
      if(!(p.hit>.1))return null
      const yaw=this.yaw+(p.twirl||0),c=Math.cos(yaw),s=Math.sin(yaw)
      let x=0,y=0,n=0
      for(const l of p.legs)if(l.front&&(!p.hand||l.side===p.hand)){
        const [a,b]=l.pad
        x+=unit*(a*c-b*s);y-=unit*tilt*(a*s+b*c);n++
      }
      return {x:this.x+x/n,y:this.y+y/n}
    }
    plant(p,dt){
      if(p.tuck>.05||Math.abs(p.bank||0)>.05){
        this.contacts=0;this.feet.length=0;return
      }
      const angle=this.yaw+(p.twirl||0)
      const c=Math.cos(angle),s=Math.sin(angle)
      const excess=smooth((this.drive-305)/350)
      const pivot=smooth((Math.abs(this.rate)-2)/10)
      this.contacts=0
      for(let i=0;i<4;i++){
        const l=p.legs[i], [x,y,z]=l.pad
        // Shorten contact in a sprint. At extreme speed the leg recovers in flight.
        const lift=excess*6*smooth((Math.abs((l.q||0)-.13)-.022)/.091)
        const h=z+lift+4*pivot*(.6+.4*Math.cos(Mote.tau*(this.phase+i*.25)))
        const tx=this.x+unit*(x*c-y*s),ty=this.y-unit*tilt*(x*s+y*c)
        const f=this.feet[i]??={x:tx,y:ty,lock:false,h:0,step:0}
        if(l.front&&(p.gripWeight||0)>.018){
          // An object-held forepaw is not a floor contact.
          f.x=tx;f.y=ty;f.lock=false;f.step=0;f.skip=false;f.h=0
          continue
        }
        const X=(f.x-this.x)/unit,Y=(this.y-f.y)/(unit*tilt)
        const localX=X*c+Y*s,localY=Y*c-X*s
        const err=length(localX-x,localY-y)
        const striking=l.front&&p.hand!=null&&(!p.hand||p.hand===l.side)&&p.swipe>.01
        const swing=h>padHeight+.40||striking||(!p.curl&&p.hand==null&&Math.abs(Math.sin((p.twirl||0)/2))>.05)
        const release=err>10||Math.abs(localY-y)>6||this.move<.23&&err>1
        if(f.lock&&(swing||release)){
          f.lock=false
          if(!swing){
            f.step=1;f.startX=f.x;f.startY=f.y
            if(this.drive>305)f.skip=true
          }
        }
        if(!f.lock){
          if(swing){f.step=0;f.skip=false}
          if(f.skip||err>20)f.step=0
          if(f.step>0){
            f.step=Math.max(0,f.step-dt/.078)
            const u=smooth(1-f.step)
            f.x=mix(f.startX,tx,u);f.y=mix(f.startY,ty,u)
            f.h=4.2*Math.sin(Math.PI*f.step)
          }else{
            f.x=tx;f.y=ty;f.h=f.skip?4:0
          }
          f.lock=!swing && !f.step && !f.skip
        }
        if(f.lock)this.contacts++
        const A=(f.x-this.x)/unit,B=(this.y-f.y)/(unit*tilt)
        l.pad=[A*c+B*s,B*c-A*s,Math.max(h,padHeight+f.h)]
      }
    }
  }
})()

export { Mote };
