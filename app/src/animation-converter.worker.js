import { Input, MP4, BlobSource, CanvasSink, CanvasSource, Output, Mp4OutputFormat, BufferTarget, canEncodeVideo, QUALITY_HIGH } from 'mediabunny';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { parseGIF, decompressFrame } from 'gifuct-js';

const MAX_DUR=30, MAX_EDGE=720, MAX_INPUT_DIM=4096, MAX_PIXELS=80e6;
const tick=(p)=>postMessage({progress:p});
const fail=m=>{throw new Error(m)};
function dimensions(w,h,even=false){
  if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||Math.max(w,h)>MAX_INPUT_DIM)fail('画面尺寸不受支持（边长最多 4096 像素）。');
  const scale=Math.min(1,MAX_EDGE/Math.max(w,h));
  const n=x=>even?Math.max(2,Math.round(x*scale/2)*2):Math.max(1,Math.round(x*scale));
  return [n(w),n(h)];
}
function checkTime(t){if(!Number.isFinite(t)||t<=0||t>MAX_DUR+.01)fail('请使用 30 秒以内的动画。');}
async function toGIF(file){
  const input=new Input({formats:[MP4],source:new BlobSource(file)});
  try {
    const track=await input.getPrimaryVideoTrack();
    if(!track)fail('文件没有视频画面。');
    const start=await track.getFirstTimestamp(), end=await track.computeDuration(), dur=end-start;
    checkTime(dur);
    const [w,h]=dimensions(await track.getDisplayWidth(),await track.getDisplayHeight());
    if(!await track.canDecode())fail('当前浏览器无法解码该 MP4，请试用最新版 Edge 或 Chrome。');
    // A fixed 15 fps sample grid takes at most 450 frames. Rounding delay endpoints
    // rather than each frame separately avoids cumulative GIF centisecond drift.
    const fps=15, count=Math.max(1,Math.ceil(dur*fps-1e-6));
    const times=Array.from({length:count},(_,i)=>start+i/fps);
    const sink=new CanvasSink(track,{width:w,height:h,poolSize:1,fit:'contain'});
    const gif=GIFEncoder(), canvas=new OffscreenCanvas(w,h),ctx=canvas.getContext('2d',{willReadFrequently:true});
    let i=0;
    for await(const frame of sink.canvasesAtTimestamps(times)){
      if(!frame)fail('视频帧读取失败。');
      ctx.drawImage(frame.canvas,0,0,w,h);
      const rgba=ctx.getImageData(0,0,w,h).data;
      const palette=quantize(rgba,256);
      const delay=Math.max(10,10*(Math.round(Math.min(dur,(i+1)/fps)*100)-Math.round(i/fps*100)));
      gif.writeFrame(applyPalette(rgba,palette),w,h,{palette,delay,repeat:0});
      tick(++i/count*.95);
    }
    if(i!==count)fail('视频未完整解码。');
    gif.finish();
    return new Blob([gif.bytes()],{type:'image/gif'});
  } finally {input.dispose();}
}
async function toMP4(file){
  const buffer=await file.arrayBuffer();
  const magic=new TextDecoder().decode(buffer.slice(0,6));
  if(!['GIF87a','GIF89a'].includes(magic))fail('请选择真正的 GIF 文件。');
  const parsed=parseGIF(buffer), {width:sw,height:sh}=parsed.lsd;
  const [w,h]=dimensions(sw,sh,true);
  const raw=parsed.frames.filter(f=>f.image);
  if(!raw.length||raw.length>900||sw*sh>MAX_PIXELS)fail('GIF 帧数过多或尺寸太大。');
  let pixels=0, duration=0;
  for(const f of raw){
    const d=f.image.descriptor;
    if(d.width<1||d.height<1||d.left+d.width>sw||d.top+d.height>sh)fail('GIF 帧尺寸无效。');
    pixels+=d.width*d.height;
    duration+=(f.gce?.delay||10)*.01;
  }
  if(pixels>MAX_PIXELS)fail('GIF 解码体积太大，请先缩小文件。');
  checkTime(duration);
  if(!await canEncodeVideo('avc',{width:w,height:h,quality:QUALITY_HIGH}))fail('当前浏览器无法编码 H.264 MP4，请试用最新版 Edge 或 Chrome。');
  const target=new BufferTarget(),out=new Output({format:new Mp4OutputFormat(),target});
  const canvas=new OffscreenCanvas(w,h),ctx=canvas.getContext('2d',{alpha:false});
  const composited=new OffscreenCanvas(sw,sh),c=composited.getContext('2d',{willReadFrequently:true});
  const layer=new OffscreenCanvas(1,1);
  const video=new CanvasSource(canvas,{codec:'avc',quality:QUALITY_HIGH});
  out.addVideoTrack(video);
  await out.start();
  try{
    let timestamp=0,prev=null,restore=null;
    const bg=parsed.gct?.[parsed.lsd.backgroundColorIndex];
    const background=bg&&!raw[0].gce?.extras?.transparentColorGiven?'rgb('+bg.join(',')+')':null;
    function clearArea(x,y,ww,hh){c.clearRect(x,y,ww,hh);if(background){c.fillStyle=background;c.fillRect(x,y,ww,hh)}}
    clearArea(0,0,sw,sh);
    for(let i=0;i<raw.length;i++){
      if(prev?.disposalType===2){const d=prev.dims;clearArea(d.left,d.top,d.width,d.height);}
      if(prev?.disposalType===3&&restore)c.putImageData(restore,0,0);
      const frame=decompressFrame(raw[i],parsed.gct,true);
      const d=frame.dims;
      restore=frame.disposalType===3?c.getImageData(0,0,sw,sh):null;
      layer.width=d.width;layer.height=d.height;
      layer.getContext('2d').putImageData(new ImageData(frame.patch,d.width,d.height),0,0);
      c.drawImage(layer,d.left,d.top);
      ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(composited,0,0,w,h);
      const seconds=(frame.delay||100)/1000;
      await video.add(timestamp,seconds);
      timestamp+=seconds;
      prev=frame;
      tick((i+1)/raw.length*.95);
    }
    await out.finalize();
    if(!target.buffer?.byteLength)fail('MP4 编码结果为空。');
    return new Blob([target.buffer],{type:'video/mp4'});
  }catch(error){await out.cancel().catch(()=>{});throw error;}
}
self.onmessage=async({data})=>{
  try {
    if(!data.file?.size||data.file.size>32*1024*1024)fail('请选择 32 MB 以内的文件。');
    if(typeof OffscreenCanvas==='undefined')fail('当前浏览器不支持本地动画转码。');
    const blob=await (data.output==='gif'?toGIF(data.file):toMP4(data.file));
    postMessage({progress:1,blob});
  }catch(error){postMessage({error:error?.message||'转换失败。'});}
};
