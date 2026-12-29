import './media-tools.css';
import { poster } from './posters.js';
import { parseMediaLink,resolvePublicX,formatQuality } from './media-source.js';
const mark = (name,size=24) => '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+({
  video:'<rect x="3.5" y="4" width="17" height="14" rx="3"/><path d="m10 8 5 3-5 3zM7 21h10"/>',
  audio:'<path d="M8 18V6l12-3v12M8 18a3 3 0 1 1-3-3c1 0 2 .4 3 1m12-1a3 3 0 1 1-3-3c1 0 2 .4 3 1"/>',
  arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
  upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
  download:'<path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  link:'<path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2m3 5a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2"/>',
}[name]||'')+'</svg>';
const platformNames={x:'X / Twitter',douyin:'抖音',bilibili:'哔哩哔哩'};
export function mediaEntries() {
  return [['video','视频下载','X、抖音、哔哩哔哩','打开工具'],['audio','音频转换','NCM、FLAC、WAV 转 MP3','打开工具']].map(([id,name,formats,action])=>'<a class="tool-item media-entry" href="#/downloads/'+id+'">'+poster(id)+'<div class="tool-info"><h2>'+name+'</h2><p>'+formats+'</p><span class="tool-links"><span class="tool-action">'+action+' '+mark('arrow',19)+'</span></span></div></a>').join('');
}
export function videoPage() {
  return '<section class="media-workspace" aria-label="视频下载"><div class="media-stack"><div class="media-board"><div class="media-board-head"><h2>保存视频与动图</h2></div><nav class="media-platforms" aria-label="视频来源"><span data-platform-chip="x">X / Twitter</span><span data-platform-chip="douyin">抖音</span><span data-platform-chip="bilibili">哔哩哔哩</span></nav><form class="media-form" id="video-form"><label for="media-url">作品链接</label><div class="media-url-row"><input id="media-url" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="粘贴视频链接或分享文本"><button class="media-primary" type="submit">解析链接 '+mark('arrow',19)+'</button></div><label class="media-check"><input type="checkbox" id="video-rights"> 我有权保存该作品（含其中的音频），且未被创作者禁止下载。</label><p class="media-service">X 链接由 FxEmbed 解析，不需要登录。</p></form><p class="media-status" data-status role="status" aria-live="polite"></p><div class="media-results" data-video-results hidden></div></div>'+animationPage()+'</div><aside class="media-side"><h3>支持范围</h3><dl><div><dt>X / Twitter</dt><dd>公开、允许保存的动图与 MP4。X 动图可以转回 GIF。</dd></div><div><dt>抖音</dt><dd>创作者文件直链；分享页使用官方保存入口。</dd></div><div><dt>哔哩哔哩</dt><dd>创作者文件直链；分享页使用官方缓存或创作中心导出。</dd></div></dl><p>仅支持有权保存的内容。</p><a href="/media-tools/NOTICE.txt" target="_blank" rel="noopener">第三方许可</a></aside></section>';
}
export function audioPage() {
  return '<section class="media-workspace" aria-label="音频转换"><div class="media-board"><div class="media-board-head"><h2>音频转 MP3</h2><p>文件不上传</p></div><form id="audio-form" class="media-form"><label class="media-drop" id="audio-drop" for="audio-files">'+mark('upload',27)+'<strong>选择或拖入音频</strong><span>NCM、MP3、FLAC、WAV、M4A、OGG，每批最多 12 个，单个小于 128 MB</span><input id="audio-files" type="file" accept=".ncm,.mp3,.flac,.wav,.m4a,.ogg,.aac,audio/*" multiple></label><div class="media-audio-options"><label for="audio-bitrate">MP3 码率</label><select id="audio-bitrate"><option value="128">128 kbps</option><option value="192" selected>192 kbps</option><option value="320">320 kbps</option></select></div><label class="media-check"><input type="checkbox" id="audio-rights"> 我有权转换选中的本地音频文件。</label><button class="media-primary" id="audio-convert" type="submit" disabled>转换为 MP3 '+mark('arrow',19)+'</button></form><p class="media-status" data-status role="status" aria-live="polite"></p><div class="media-results" data-audio-results hidden></div></div><aside class="media-side"><h3>本地转换</h3><dl><div><dt>NCM</dt><dd>标准文件容器解包后识别原始格式，需有权转换；不支持额外 DRM 或服务权限。</dd></div><div><dt>MP3</dt><dd>原始 MP3 直接导出，不重复编码。</dd></div><div><dt>其他音频</dt><dd>由本地浏览器解码，真实编码为 MP3，会有有损压缩。</dd></div></dl><p>源文件保留。</p><a href="/media-tools/NOTICE.txt" target="_blank" rel="noopener">第三方许可</a></aside></section>';
}

function animationPage() {
  return '<div class="media-board media-animation"><div class="media-board-head"><h2>GIF ↔ MP4</h2><p>本地转换 · 无需上传</p></div><form id="animation-form" class="media-form"><label class="media-drop" id="animation-drop" for="animation-file">'+mark('upload',27)+'<strong>选择或拖入 GIF / MP4</strong><span>最多 32 MB、30 秒</span><input id="animation-file" type="file" accept="image/gif,video/mp4,.gif,.mp4"></label><div class="media-audio-options"><label for="animation-format">输出格式</label><select id="animation-format"><option value="gif">GIF</option><option value="mp4">MP4</option></select></div><div class="media-animation-actions"><button class="media-primary" id="animation-convert" type="submit" disabled>转换并下载 '+mark('arrow',19)+'</button><button class="media-secondary" id="animation-cancel" type="button" hidden>取消</button></div></form><p class="media-status" data-animation-status role="status" aria-live="polite"></p><progress class="media-progress" data-animation-progress max="1" value="0" hidden></progress><p class="media-service">GIF 输出 15 FPS，长边最多 720 px；MP4 无声，透明背景转为白底。</p></div>';
}
function saveBlob(blob,name,onObjectUrl){
  const objectUrl=URL.createObjectURL(blob);onObjectUrl(objectUrl);const a=node('a');a.href=objectUrl;a.download=name;document.body.append(a);a.click();a.remove();
}
async function fetchAnimation(url,signal){
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal,redirect:'error'});
  if(!response.ok||!['video/mp4','application/octet-stream'].includes((response.headers.get('content-type')||'').split(';')[0]))throw new Error('源站文件不可读取。');
  const max=32*1024*1024;
  if(Number(response.headers.get('content-length'))>max)throw new Error('文件超过 32 MB。');
  const reader=response.body?.getReader();if(!reader)throw new Error('不能读取视频文件。');
  const chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max)throw new Error('文件超过 32 MB。');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
  if(!size)throw new Error('视频文件为空。');
  return new Blob(chunks,{type:'video/mp4'});
}
function setupAnimation(root){
  const form=root.querySelector('#animation-form'),input=root.querySelector('#animation-file'),drop=root.querySelector('#animation-drop'),format=root.querySelector('#animation-format'),submit=root.querySelector('#animation-convert'),cancel=root.querySelector('#animation-cancel'),status=root.querySelector('[data-animation-status]'),progress=root.querySelector('[data-animation-progress]');
  let file=null,active=true,busy=false,controller=null;const urls=new Set();
  function load(f){
    if(busy)return;
    urls.forEach(URL.revokeObjectURL);urls.clear();file=null;drop.querySelector("strong").textContent="选择或拖入 GIF / MP4";
    if(!f){submit.disabled=true;setStatus(status,'');return;}
    const ext=f.name.split('.').pop().toLowerCase();
    if(!['gif','mp4'].includes(ext)||!f.size||f.size>32*1024*1024){submit.disabled=true;setStatus(status,'请选择 32 MB 以内的 GIF 或 MP4。',true);return;}
    file=f;drop.querySelector('strong').textContent=f.name;format.value=ext==='gif'?'mp4':'gif';format.querySelector('option[value="'+ext+'"]').disabled=true;format.querySelector('option[value="'+format.value+'"]').disabled=false;
    submit.disabled=false;setStatus(status,f.name+' · '+(f.size/1024/1024).toFixed(2)+' MB');
  }
  input.addEventListener('change',()=>load(input.files[0]));
  ['dragenter','dragover'].forEach(event=>drop.addEventListener(event,e=>{e.preventDefault();if(!busy)drop.classList.add('dragged');}));
  ['dragleave','drop'].forEach(event=>drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove('dragged');if(event==='drop')load(e.dataTransfer.files[0]);}));
  cancel.addEventListener('click',()=>controller?.abort());
  form.addEventListener('submit',async(e)=>{
    e.preventDefault();if(!file||busy)return;
    busy=true;controller=new AbortController();const signal=controller.signal;
    input.disabled=format.disabled=submit.disabled=true;cancel.hidden=false;progress.hidden=false;progress.value=0;
    setStatus(status,'准备转换…');
    try{
      const {convertAnimation}=await import('./animation-converter.js');
      const blob=await convertAnimation(file,format.value,{signal,onProgress:p=>{if(active){progress.value=p;setStatus(status,'转换 '+Math.round(p*100)+'%');}}});
      if(!active||signal.aborted)return;
      progress.value=1;saveBlob(blob,fileName(file.name.replace(/\.[^.]+$/,''))+'.'+format.value,u=>urls.add(u));
      setStatus(status,'转换完成 · '+(blob.size/1024/1024).toFixed(2)+' MB');
    }catch(error){if(active)setStatus(status,signal.aborted?'已取消转换。':(error.message||'转换失败。'),!signal.aborted);}
    finally{if(active){busy=false;input.disabled=format.disabled=false;submit.disabled=!file;cancel.hidden=true;progress.hidden=true;}}
  });
  return ()=>{active=false;controller?.abort();urls.forEach(URL.revokeObjectURL);};
}
function node(tag,className,text){
  const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;
}
function external(text,url) {
  const el=node('a','media-secondary',text);el.href=url;el.target='_blank';el.rel='noopener noreferrer';el.referrerPolicy='no-referrer';return el;
}
function setStatus(element,text,error=false){element.textContent=text;element.dataset.error=String(error);}
function fileName(value){return value.replace(/[^\p{L}\p{N}._-]+/gu,'_').slice(0,120)||'media';}
function linkToSource(text,url){return external(text,url);}
function resultLine(title,subtitle){
  const row=node('article','media-result');const copy=node('div','media-result-copy');copy.append(node('strong','',title),node('small','',subtitle));row.append(copy);const actions=node('div','media-result-actions');row.append(actions);return {row,actions,copy};
}
async function downloadDirect(url,name,signal,onObjectUrl){
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal,redirect:'error'});
  if(!response.ok)throw new Error('源站未允许文件访问。');
  const length=Number(response.headers.get('content-length'));if(length>128*1024*1024)throw new Error('文件较大，请使用原始文件入口。');
  const type=(response.headers.get('content-type')||'').split(';')[0];if(!['video/mp4','video/webm','video/quicktime','image/gif','application/octet-stream'].includes(type))throw new Error('源站返回的不是可下载视频。');
  const blob=await response.blob();if(blob.size>128*1024*1024||!blob.size)throw new Error('视频文件过大或为空，请使用原始文件入口。');
  const objectUrl=URL.createObjectURL(blob);onObjectUrl(objectUrl);
  const a=node('a');a.href=objectUrl;a.download=name;document.body.append(a);a.click();a.remove();
}
export function setupVideo(root) {
  const form=root.querySelector('#video-form'),input=root.querySelector('#media-url'),rights=root.querySelector('#video-rights'),button=form.querySelector('button'),status=root.querySelector('[data-status]'),results=root.querySelector('[data-video-results]');
  let active=true,controller,revision=0;const urls=new Set();const cleanupAnimation=setupAnimation(root);
  function clear(){results.replaceChildren();results.hidden=true;root.querySelectorAll('[data-platform-chip]').forEach(c=>c.classList.remove('selected'));}
  function invalidate(){revision++;controller?.abort();clear();button.disabled=false;setStatus(status,'');}
  function directButtons(actions,url,name,allowFetch,isGif=false) {
    if(allowFetch){
      const label='下载 '+(name.split('.').pop()||'MP4').toUpperCase();const download=node('button','media-secondary',label);download.type='button';actions.append(download);
      download.addEventListener('click',async()=>{
        if(!rights.checked){setStatus(status,'请确认有权保存文件。',true);return;}
        const current=revision;download.disabled=true;download.textContent='准备中…';
        try{await downloadDirect(url,name,controller.signal,u=>urls.add(u));if(active&&current===revision)setStatus(status,'文件已交给浏览器下载。');}
        catch(error){if(active&&current===revision&&error.name!=='AbortError')setStatus(status,'浏览器无法直接保存，请打开原始文件后使用浏览器保存。',true);}
        finally{if(active&&current===revision){download.disabled=false;download.textContent=label;}}
      });
    }
    if(isGif&&allowFetch){
      const gif=node('button','media-secondary','下载 GIF');gif.type='button';actions.append(gif);
      gif.addEventListener('click',async()=>{
        if(!rights.checked){setStatus(status,'请确认有权保存文件。',true);return;}
        const current=revision,signal=controller.signal;gif.disabled=true;gif.textContent='准备中…';
        try{
          const file=await fetchAnimation(url,signal);
          const {convertAnimation}=await import('./animation-converter.js');
          const blob=await convertAnimation(file,'gif',{signal,onProgress:p=>{if(active&&current===revision&&gif.isConnected)gif.textContent='转换 '+Math.round(p*100)+'%';}});
          if(active&&current===revision&&gif.isConnected){saveBlob(blob,name.replace(/\.mp4$/i,'.gif'),u=>urls.add(u));setStatus(status,'GIF 已转换并下载。');}
        }catch(error){if(active&&current===revision&&gif.isConnected&&error.name!=='AbortError')setStatus(status,'无法直接转换：'+(error.message||'源站限制')+'。可先保存 MP4，再用下方本地转换。',true);}
        finally{if(active&&current===revision&&gif.isConnected){gif.disabled=false;gif.textContent='下载 GIF';}}
      });
    }
    const open=external('打开原始文件',url);open.addEventListener('click',e=>{if(!rights.checked){e.preventDefault();setStatus(status,'请确认有权保存文件。',true);}});actions.append(open);
  }
  input.addEventListener('input',invalidate);rights.addEventListener('change',invalidate);
  form.addEventListener('submit',async(event)=>{
    event.preventDefault();invalidate();
    if(!rights.checked){setStatus(status,'请先确认有权保存该作品。',true);rights.focus();return;}
    let link;try{link=parseMediaLink(input.value);}catch(e){setStatus(status,e.message,true);return;}
    root.querySelector('[data-platform-chip="'+link.platform+'"]').classList.add('selected');
    const current=revision;controller=new AbortController();button.disabled=true;setStatus(status,'正在解析…');
    const requestController=controller; const timeout=setTimeout(()=>requestController.abort(),12000);
    try {
      if(link.kind==='direct'){
        const {row,actions}=resultLine(platformNames[link.platform]+' · 创作者直链','源站文件，不经本站中转');
        directButtons(actions,link.url,'video-'+Date.now()+'.'+(new URL(link.url).pathname.split('.').pop()||'mp4'),true);results.append(row);
      } else if(link.platform!=='x'){
        const isDouyin=link.platform==='douyin';
        const {row,actions}=resultLine(platformNames[link.platform]+' · 官方保存',isDouyin?'打开作品 → 分享/保存本地（以创作者开关为准）。':'打开作品 → 官方缓存；本人作品可去创作中心获取原文件。');
        actions.append(linkToSource('打开作品',link.url));
        results.append(row);
        setStatus(status,'该站分享页不能稳定取得可合法下载的通用文件。此处保留官方入口，不伪造下载。');
      } else {
        const media=await resolvePublicX(link,controller.signal);
        if(!active||current!==revision)return;
        for(const [index,item] of media.entries()){
          const {row,actions,copy}=resultLine(item.type==='gif'?'X 动图 · MP4':'X 视频',((item.width&&item.height)?item.width+' × '+item.height+' · ':'')+item.formats.length+' 个文件版本');
          const select=node('select','media-quality');select.setAttribute('aria-label','清晰度');
          item.formats.forEach((f,i)=>{const opt=node('option','',formatQuality(f,i));opt.value=String(i);select.append(opt);});
          const choices=node('div','media-file-actions');actions.append(select,choices);
          const name='x-'+link.id+(media.length>1?'-'+(index+1):'')+'.mp4';
          const update=()=>{choices.replaceChildren();directButtons(choices,item.formats[Number(select.value)].url,name,true,item.type==='gif');};
          select.addEventListener('change',update);update();results.append(row);
        }
        setStatus(status,'已找到原始 MP4。动图在 X 上由 MP4 承载。');
      }
      results.hidden=false;
      if(link.kind==='direct')setStatus(status,'已识别原始文件直链。');
    } catch(error){if(active&&current===revision){setStatus(status,error.name==='AbortError'?'解析超时，请稍后再试。':(error.message||'解析失败，请使用原帖。'),true);if(link.kind==='post'){const {row,actions}=resultLine(platformNames[link.platform]+' · 原帖','可在平台允许时使用原生保存入口。');actions.append(linkToSource('打开作品',link.url));results.append(row);results.hidden=false;}}}
    finally{clearTimeout(timeout);if(active&&current===revision)button.disabled=false;}
  });
  return ()=>{active=false;controller?.abort();urls.forEach(URL.revokeObjectURL);cleanupAnimation();};
}
export function setupAudio(root) {
  const form=root.querySelector('#audio-form'),input=root.querySelector('#audio-files'),drop=root.querySelector('#audio-drop'),bitrate=root.querySelector('#audio-bitrate'),rights=root.querySelector('#audio-rights'),button=root.querySelector('#audio-convert'),status=root.querySelector('[data-status]'),results=root.querySelector('[data-audio-results]');
  let files=[],active=true,busy=false,worker,cancelWorker,job=0;const urls=[];
  const reset=()=>{urls.splice(0).forEach(URL.revokeObjectURL);results.replaceChildren();results.hidden=true;};
  function loadFiles(list){if(busy)return;reset();files=Array.from(list).slice(0,12);results.hidden=!files.length;files.forEach(file=>{const {row}=resultLine(file.name,(file.size/(1024*1024)).toFixed(2)+' MB · 待转换');results.append(row);});button.disabled=!files.length;setStatus(status,files.length?'已选择 '+files.length+' 个文件。'+(list.length>12?'本批仅接收前 12 个。':''):'');}
  input.addEventListener('change',()=>loadFiles(input.files));
  ['dragenter','dragover'].forEach(event=>drop.addEventListener(event,e=>{e.preventDefault();if(!busy)drop.classList.add('dragged');}));
  ['dragleave','drop'].forEach(event=>drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove('dragged');if(event==='drop')loadFiles(e.dataTransfer.files);}));
  async function encode(bytes,format,rate,progress) {
    if(format==='mp3')return {blob:new Blob([bytes],{type:'audio/mpeg'}),verbatim:true};
    const audio=new AudioContext();
    try{
      const buffer=await audio.decodeAudioData(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
      if(buffer.numberOfChannels>2)throw new Error('暂不支持多于双声道的音频。');
      if(buffer.duration>1800)throw new Error('单文件时长超过 30 分钟，请先拆分后转换。');
      const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>new Float32Array(buffer.getChannelData(i)).buffer);
      return await new Promise((resolve,reject)=>{
        worker=new Worker(new URL('./mp3.worker.js',import.meta.url),{type:'module'});cancelWorker=()=>reject(new DOMException('已取消','AbortError'));
        worker.onmessage=({data})=>{if(data.progress!==undefined){progress(data.progress);return;}worker?.terminate();worker=null;cancelWorker=null;data.error?reject(new Error(data.error)):resolve({blob:data.blob,verbatim:false});};
        worker.onerror=()=>{worker?.terminate();worker=null;cancelWorker=null;reject(new Error('MP3 编码器不可用。'));};
        worker.postMessage({channels,sampleRate:buffer.sampleRate,bitrate:rate},channels);
      });
    } finally{await audio.close().catch(()=>{});}
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!files.length)return;if(!rights.checked){setStatus(status,'请先确认有权转换本地文件。',true);rights.focus();return;}
    reset();busy=true;input.disabled=rights.disabled=bitrate.disabled=button.disabled=true;button.textContent='转换中…';const current=++job;
    let done=0;
    try{
      const {identifyAudio,isNcm,unpackNcm}=await import('./ncm.js');
      results.hidden=false;
      for(const file of files){
        if(!active||job!==current)return;
        const {row,actions,copy}=resultLine(file.name,'读取本地文件…');results.append(row);const sub=copy.querySelector('small');
        try{
          if(file.size<=0||file.size>=128*1024*1024)throw new Error('文件为空或超过 128 MB 限制。');
          const raw=await file.arrayBuffer();const initial=new Uint8Array(raw);
          const source=isNcm(initial)?unpackNcm(raw):{bytes:initial,format:identifyAudio(initial)};
          if(!source.format)throw new Error('无法识别普通音频或标准 NCM 文件。');
          sub.textContent=source.format.toUpperCase()+' → MP3'+(source.format==='mp3'?' · 原样导出':' · 正在编码');
          const {blob,verbatim}=await encode(source.bytes,source.format,Number(bitrate.value),p=>{if(active)sub.textContent='编码 '+Math.round(p*100)+'%';});
          if(!active||job!==current)return;
          const url=URL.createObjectURL(blob);urls.push(url);const a=node('a','media-secondary','下载 MP3');a.href=url;a.download=fileName(file.name.replace(/\.[^.]+$/,''))+'.mp3';actions.append(a);
          sub.textContent=(verbatim?'原始 MP3，未重新编码':'已编码 MP3')+' · '+(blob.size/(1024*1024)).toFixed(2)+' MB';done++;
        }catch(err){if(active&&job===current){sub.textContent=err.message||'转换失败。';sub.dataset.error='true';}}
      }
      if(active&&job===current)setStatus(status,'完成 '+done+' / '+files.length+' 个文件。',done===0);
    }catch(err){if(active)setStatus(status,err.message||'编码模块未能加载。',true);}
    finally{if(active&&job===current){busy=false;input.disabled=rights.disabled=bitrate.disabled=button.disabled=false;button.innerHTML='转换为 MP3 '+mark('arrow',19);}}
  });
  return ()=>{active=false;job++;worker?.terminate();cancelWorker?.();cancelWorker=null;reset();};
}
