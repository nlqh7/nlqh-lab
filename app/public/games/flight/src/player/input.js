// Input: keyboard, pointer-lock mouse (sprung virtual stick) and gamepad, merged into one state.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.stickX = 0;   // mouse stick
    this.stickY = 0;
    this.turn = 0;     // -1 left .. +1 right
    this.pitch = 0;    // -1 dive .. +1 climb
    this.boost = false;
    this.brake = false;
    this.invert = false;
    this.locked = false;
    this.enabled = false;
    this.pressed = new Set(); // edge-triggered keys, consumed by the game
    this.sens = 0.0021;
    this.touchX = this.touchY = 0;
    this.touchBoost = this.touchBrake = false;
    this.lookYaw = this.lookPitch = 0;
    let lookID=null, lastX=0, lastY=0;
    canvas.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch'||!this.enabled||lookID!==null||e.clientX<canvas.getBoundingClientRect().width*.42)return;
      lookID=e.pointerId;lastX=e.clientX;lastY=e.clientY;
      canvas.setPointerCapture(e.pointerId);e.preventDefault();
    });
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId!==lookID)return;
      this.lookYaw=Math.atan2(Math.sin(this.lookYaw-(e.clientX-lastX)*.008),Math.cos(this.lookYaw-(e.clientX-lastX)*.008));
      this.lookPitch=Math.max(-.55,Math.min(.55,this.lookPitch+(e.clientY-lastY)*.006));
      lastX=e.clientX;lastY=e.clientY;
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===lookID)lookID=null;});
    document.getElementById('lookReset').addEventListener('click',()=>{this.lookYaw=this.lookPitch=0;});

    const stick = document.getElementById('flightStick'), knob = document.getElementById('flightKnob');
    let stickID = null;
    const move = e => {
      if (stickID !== e.pointerId) return;
      const b=stick.getBoundingClientRect(), radius=b.width*.38;
      let x=(e.clientX-b.left-b.width/2)/radius,y=(e.clientY-b.top-b.height/2)/radius;
      const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l;
      this.touchX=x;this.touchY=-y;
      knob.style.transform=`translate(${x*radius}px,${y*radius}px)`;
    };
    const end = e => {if(e.pointerId!==stickID)return;stickID=null;this.touchX=this.touchY=0;knob.style.transform='';};
    stick.addEventListener('pointerdown',e=>{if(stickID!==null)return; e.preventDefault();stickID=e.pointerId;stick.setPointerCapture(e.pointerId);move(e);});
    stick.addEventListener('pointermove',move);
    for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,end);
    for(const [id,key] of [['flightBoost','touchBoost'],['flightBrake','touchBrake']]){
      const button=document.getElementById(id);
      button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);this[key]=true;button.classList.add('held');});
      for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>{this[key]=false;button.classList.remove('held');});
    }
    window.addEventListener('blur',()=>{stickID=null;lookID=null;this.touchX=this.touchY=0;this.touchBoost=this.touchBrake=this.mouseBoost=this.mouseBrake=false;knob.style.transform='';document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));});


    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      this.pressed.add(e.code);
      if (this.enabled && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    canvas.addEventListener('click', () => { if (this.enabled && !this.locked && !('ontouchstart' in window) && !new URLSearchParams(location.search).has('nolock')) canvas.requestPointerLock?.()?.catch?.(() => {}); });
    window.addEventListener('mousemove', (e) => {
      if (!this.locked || !this.enabled) return;
      this.stickX = Math.max(-1, Math.min(1, this.stickX + e.movementX * this.sens));
      this.stickY = Math.max(-1, Math.min(1, this.stickY + e.movementY * this.sens));
    });
    window.addEventListener('mousedown', (e) => { if (this.locked) { if (e.button === 0) this.mouseBoost = true; if (e.button === 2) this.mouseBrake = true; } });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseBoost = false; if (e.button === 2) this.mouseBrake = false; });
    window.addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
  }

  take(code) {
    if (this.pressed.has(code)) { this.pressed.delete(code); return true; }
    return false;
  }

  update(dt) {
    const k = this.keys;
    let x = 0, y = 0;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) y -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y += 1;
    // the mouse stick springs back to centre like a self-centring joystick
    const relax = Math.exp(-dt * 2.6);
    this.stickX *= relax; this.stickY *= relax;
    x += this.stickX * 1.6;
    y += -this.stickY * 1.6;
    x += this.touchX; y += this.touchY;
    let boost = this.touchBoost || k.has('ShiftLeft') || k.has('ShiftRight') || !!this.mouseBoost;
    let brake = this.touchBrake || k.has('Space') || !!this.mouseBrake;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const dz = (v) => (Math.abs(v) < 0.12 ? 0 : (v - Math.sign(v) * 0.12) / 0.88);
      x += dz(p.axes[0] || 0);
      y += -dz(p.axes[1] || 0);
      if (p.buttons[7]?.value > 0.3 || p.buttons[0]?.pressed) boost = true;
      if (p.buttons[6]?.value > 0.3 || p.buttons[1]?.pressed) brake = true;
      break;
    }
    if (this.invert) y = -y;
    this.turn = Math.max(-1, Math.min(1, x));
    this.pitch = Math.max(-1, Math.min(1, y));
    this.boost = boost;
    this.brake = brake;
    if (!this.enabled) { this.turn = 0; this.pitch = 0; this.boost = false; this.brake = false; }
  }
}
