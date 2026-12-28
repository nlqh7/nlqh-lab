// Encoder is distributed separately and unmodified, so it remains replaceable under LGPL.
self.onmessage = async ({data}) => {
  try {
    const moduleUrl=new URL('/media-tools/lamejs.mjs',self.location.origin).href; const {Mp3Encoder}=await import(/* @vite-ignore */ moduleUrl);
    const {channels,sampleRate,bitrate}=data;
    const encoder=new Mp3Encoder(channels.length,sampleRate,bitrate);
    const frames=[]; const block=1152;
    const samples=channels.map(a=>new Float32Array(a)); const total=samples[0].length; if(!Number.isFinite(total)||total<=0)throw new Error("No decoded PCM samples.");
    const pcm=channels.map(()=>new Int16Array(block));
    for(let start=0;start<total;start+=block) {
      const length=Math.min(block,total-start);
      const chunk=samples.map((source,index)=>{
        const arr=pcm[index];
        for(let i=0;i<length;i++){const v=Math.max(-1,Math.min(1,source[start+i]));arr[i]=v<0?v*32768:v*32767;}
        return arr.subarray(0,length);
      });
      const part=encoder.encodeBuffer(...chunk);
      if(part.length) frames.push(new Uint8Array(part));
      if(!(start%(block*64))) self.postMessage({progress:start/total});
    }
    const tail=encoder.flush(); if(tail.length)frames.push(new Uint8Array(tail));
    self.postMessage({blob:new Blob(frames,{type:'audio/mpeg'})});
  } catch (error) {self.postMessage({error:error.message||'MP3 编码失败。'});}
};