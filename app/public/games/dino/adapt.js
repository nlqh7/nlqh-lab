// BSD Chromium engine. Original sprites, single-tap mobile adaptation; no network/audio.
(() => {'use strict';
const proto=window.Runner.prototype;
const game=()=>document.querySelector('.game');
const key='dinoBest';
const readBest=()=>{try{const n=Number(localStorage.getItem(key));return Number.isFinite(n)&&n>=0?Math.min(1e12,Math.floor(n)):0}catch{return 0}};
const sync=r=>{const g=game();if(!g)return;const next=r.crashed?'crashed':r.playing?'playing':r.activated?'paused':'idle';if(g.dataset.state===next)return;g.dataset.state=next;g.querySelector('.caption').textContent={idle:'点击开始',playing:'点击跳跃',paused:'点击继续',crashed:'点击再来一次'}[next]};
proto.loadSounds=function(){};proto.playSound=function(){};
proto.createTouchController=function(){};proto.setArcadeMode=function(){};proto.setArcadeModeContainerScale=function(){};
const init=proto.init;proto.init=function(){init.apply(this,arguments);this.highestScore=Math.max(this.highestScore||0,readBest());if(this.highestScore){this.distanceMeter.setHighScore(this.highestScore);this.distanceMeter.drawHighScore()}sync(this)};
const update=proto.update;proto.update=function(){update.apply(this,arguments);sync(this)};
const stop=proto.stop;proto.stop=function(){stop.apply(this,arguments);sync(this)};
const adjust=proto.adjustDimensions;proto.adjustDimensions=function(){const running=this.playing&&!this.crashed;adjust.apply(this,arguments);if(running&&!this.playing&&!document.hidden&&!this.crashed)this.play();sync(this)};
proto.onVisibilityChange=function(){if(document.hidden&&this.playing&&!this.crashed){this.stop();sync(this)}};
function tap(r,e){if(e&&e.cancelable)e.preventDefault();if(r.crashed){if(performance.now()-(r._crashedAt??-Infinity)>=r.config.GAMEOVER_CLEAR_TIME)r.restart();sync(r);return}if(!r.activated){r.activated=true;r.tRex.xPos=Math.min(r.tRex.config.START_X_POS,32);r.containerEl.style.width=r.dimensions.WIDTH+'px';r.startGame()}if(r.paused&&r.activated){r.tRex.reset();r.play()}r.onKeyDown({target:r.canvas,keyCode:32,preventDefault:()=>{},type:'keydown'});sync(r)}
proto.startListening=function(){
 const self=this;
 function duck(e){ if(e.cancelable)e.preventDefault(); if(self.playing&&!self.crashed)self.onKeyDown({target:self.canvas,keyCode:40,preventDefault:()=>{},type:'keydown'}); }
 function release(){if(self.tRex){self.tRex.speedDrop=false;self.tRex.setDuck(false)}}
 this._tap=e=>{if(e.isPrimary!==false&&(e.button==null||e.button===0)){const rect=this.outerContainerEl.getBoundingClientRect(); if(e.pointerType==='touch'&&self.playing&&!self.crashed&&e.clientX>rect.left+rect.width/2){duck(e);try{this.outerContainerEl.setPointerCapture(e.pointerId)}catch{}}else tap(self,e)}};
 this._keys=e=>{if(e.repeat)return;if(['Space','ArrowUp','Enter'].includes(e.code))tap(self,e);else if(e.code==='ArrowDown')duck(e)};
 this._release=e=>{if(e.type!=='keyup'||e.code==='ArrowDown')release()};
 this._visibility=()=>{if(document.hidden){release();if(self.playing&&!self.crashed){self.stop();sync(self)}}};
 this.outerContainerEl.addEventListener('pointerdown',this._tap);
 for(const t of ['pointerup','pointercancel','lostpointercapture'])this.outerContainerEl.addEventListener(t,this._release);
 document.addEventListener('keydown',this._keys); document.addEventListener('keyup',this._release);
 window.addEventListener('blur',this._release);document.addEventListener('visibilitychange',this._visibility);
};
proto.stopListening=function(){
 this.outerContainerEl.removeEventListener('pointerdown',this._tap);
 for(const t of ['pointerup','pointercancel','lostpointercapture'])this.outerContainerEl.removeEventListener(t,this._release);
 document.removeEventListener('keydown',this._keys);document.removeEventListener('keyup',this._release);
 window.removeEventListener('blur',this._release);document.removeEventListener('visibilitychange',this._visibility);
};
const old=proto.gameOver;proto.gameOver=function(){old.apply(this,arguments);this._crashedAt=performance.now();try{localStorage.setItem(key,String(Math.max(readBest(),Math.ceil(this.distanceRan))))}catch{}sync(this)};
})();