// The conversion worker is instantiated only after explicit user action.
export const MAX_ANIMATION_BYTES=32*1024*1024;
export function convertAnimation(file,output,{signal,onProgress=()=>{}}={}){
  if(!file?.size||file.size>MAX_ANIMATION_BYTES)return Promise.reject(new Error('请选择 32 MB 以内的文件。'));
  if(signal?.aborted)return Promise.reject(new DOMException('Aborted','AbortError'));
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./animation-converter.worker.js',import.meta.url),{type:'module'});
    let settled=false;
    const finish=(error,blob)=>{
      if(settled)return;
      settled=true;worker.terminate();signal?.removeEventListener('abort',abort);clearTimeout(timer);
      error?reject(error):resolve(blob);
    };
    const abort=()=>finish(new DOMException('Aborted','AbortError'));
    const timer=setTimeout(()=>finish(new Error('转换超时，请尝试更短或更小的文件。')),180000);
    signal?.addEventListener('abort',abort,{once:true});
    worker.onerror=()=>finish(new Error('本地转换模块未能启动，请试用最新版 Edge 或 Chrome。'));
    worker.onmessage=({data})=>{
      if(data.error)finish(new Error(data.error));
      else if(data.blob)finish(null,data.blob);
      else onProgress(data.progress||0);
    };
    worker.postMessage({file,output});
  });
}
