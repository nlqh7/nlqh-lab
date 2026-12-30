/** Locally rendered original score. No runtime music synthesis or network source. */
export class FlightMusic {
  constructor(){this.enabled=true;this.audio=null;this.started=false;}
  start(){
    this.started=true;
    if(!this.audio){
      const a=this.audio=new Audio('./assets/audio/flight-breeze.mp3');
      a.loop=true;a.preload='none';a.volume=.30;
      document.addEventListener('visibilitychange',()=>{if(document.hidden)a.pause();else if(this.enabled&&this.started)a.play().catch(()=>{});});
    }
    if(this.enabled&&!document.hidden)this.audio.play().catch(()=>{});
  }
  toggle(){this.enabled=!this.enabled;if(this.enabled)this.start();else this.audio?.pause();return this.enabled;}
}