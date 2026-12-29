import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
const base=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const {chromium}=createRequire(resolve(base,'tmp/browser-check/package.json'))('playwright');
const out=resolve(base,'tmp/animation-qa');await mkdir(out,{recursive:true});
const server=process.env.MEDIA_TOOLS_TEST_URL||'http://127.0.0.1:4443';
function tool(command,args){
 const proc=spawnSync(command,args,{encoding:'utf8'});if(proc.status!==0)throw new Error(proc.stderr||proc.error);return proc.stdout;
}
const mp4=resolve(out,'synthetic.mp4'),gif=resolve(out,'synthetic.gif');
tool('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','testsrc2=size=160x120:rate=15:duration=1.2','-an','-c:v','libx264','-pix_fmt','yuv420p',mp4]);
tool('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',mp4,'-an',gif]);
function probe(path){return JSON.parse(tool('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_name,codec_type,nb_read_frames,width,height,duration','-of','json',path])).streams;}
async function checkOutput(download,kind,name){
 const path=resolve(out,name+'.'+kind);await download.saveAs(path);
 const buf=await readFile(path);assert.equal(download.suggestedFilename().split('.').pop(),kind);
 assert.equal(kind==='gif'?buf.toString('ascii',0,6):buf.toString('ascii',4,8),kind==='gif'?'GIF89a':'ftyp');
 const streams=probe(path);assert.equal(streams.length,1);assert.equal(streams[0].codec_type,'video');assert.equal(streams[0].codec_name,kind==='gif'?'gif':'h264');
 assert.ok(+streams[0].nb_read_frames>8,JSON.stringify(streams));assert.ok(+streams[0].duration>1.0&&+streams[0].duration<1.45,JSON.stringify(streams));
 assert.equal(streams[0].width,160);assert.equal(streams[0].height,120);
 return {name,kind,bytes:buf.length,streams};
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
let report=[];
try{
 for(const width of [1440,390]){
  const ctx=await browser.newContext({viewport:{width,height:width===390?844:900},acceptDownloads:true,locale:'zh-CN',reducedMotion:'reduce'});
  const p=await ctx.newPage(),errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
  await p.goto(server+'/#/');await p.locator('.dock').waitFor();
  assert.ok(!requests.some(r=>r.includes('animation-converter')),'converter fetched on home');
  await p.goto(server+'/#/downloads/video');await p.locator('#animation-form').waitFor();
  assert.equal(await p.locator('#video-form').count(),1);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.ok(!requests.some(r=>r.includes('animation-converter')),'converter loaded before request');
  const local=[];
  for(const [file,kind] of [[mp4,'gif'],[gif,'mp4']]){
   const begin=requests.length;
   await p.locator('#animation-file').setInputFiles(file);assert.equal(await p.locator('#animation-format').inputValue(),kind);
   const pending=p.waitForEvent('download',{timeout:30000});
   await p.locator('#animation-convert').click();
   try{local.push(await checkOutput(await pending,kind,'local-'+width+'-'+kind));}catch(e){console.error('converter status',await p.locator('[data-animation-status]').textContent());throw e;}
   assert.deepEqual(requests.slice(begin).filter(x=>!x.startsWith(server)&&!x.startsWith('blob:')),[]);
  }
  await p.screenshot({path:resolve(out,'tool-'+width+'.png'),fullPage:true});
  // Invalid local source is rejected rather than producing a renamed file.
  await p.locator('#animation-file').setInputFiles({name:'corrupt.gif',mimeType:'image/gif',buffer:Buffer.from('not a gif')});
  await p.locator('#animation-convert').click();await p.locator('[data-animation-status][data-error=true]').waitFor();
  assert.match(await p.locator('[data-animation-status]').textContent(),/GIF/);
  // Real cancellation while the worker module fetch is deliberately held.
  await p.route('**/assets/animation-converter.worker-*.js',async route=>{await new Promise(r=>setTimeout(r,1000));await route.continue().catch(()=>{});});
  await p.locator('#animation-file').setInputFiles(mp4);await p.locator('#animation-convert').click();await p.locator('#animation-cancel').click();
  await p.getByText('已取消转换。',{exact:true}).waitFor();await p.unroute('**/assets/animation-converter.worker-*.js');

  // Synthetic public X metadata + generated silent file. Never retrieve third-party source media.
  const x='https://x.com/fixture/status/2137094912646537616',media='https://video.twimg.com/tweet_video/fixture.mp4';
  await p.route('https://api.fxtwitter.com/fixture/status/2137094912646537616',route=>route.fulfill({json:{code:200,tweet:{id:'2137094912646537616',author:{protected:false},media:{all:[{id:'fixture',type:'gif',width:160,height:120,url:media,formats:[{url:media,bitrate:0}]}]}}},headers:{'Access-Control-Allow-Origin':'*'}}));
  await p.route(media,async route=>route.fulfill({body:await readFile(mp4),contentType:'video/mp4',headers:{'Access-Control-Allow-Origin':'*','Cross-Origin-Resource-Policy':'cross-origin'}}));
  await p.locator('#media-url').fill(x);await p.locator('#video-rights').check();await p.locator('#video-form button[type=submit]').click();
  await p.getByRole('button',{name:'下载 GIF',exact:true}).waitFor();assert.equal(await p.getByRole('button',{name:'下载 MP4',exact:true}).count(),1);

  const mp4Promise=p.waitForEvent('download',{timeout:30000});await p.getByRole('button',{name:'下载 MP4',exact:true}).click();
  const original=await mp4Promise;const originalPath=resolve(out,'x-original-'+width+'.mp4');await original.saveAs(originalPath);assert.deepEqual(await readFile(originalPath),await readFile(mp4));
  const promise=p.waitForEvent('download',{timeout:30000});await p.getByRole('button',{name:'下载 GIF',exact:true}).click();
  try{local.push(await checkOutput(await promise,'gif','x-'+width));}catch(e){console.error('X status',await p.locator('[data-status]').textContent());throw e;}
  await p.screenshot({path:resolve(out,'result-'+width+'.png'),fullPage:true});
  await p.unroute(media);await p.route(media,route=>route.abort('failed'));await p.getByRole('button',{name:'下载 GIF',exact:true}).click();
  await p.locator('[data-status][data-error=true]').waitFor();assert.match(await p.locator('[data-status]').textContent(),/先保存 MP4/);
  // A regular X video does not expose the extra silent animated GIF download.
  await p.unroute('https://api.fxtwitter.com/fixture/status/2137094912646537616');
  await p.route('https://api.fxtwitter.com/fixture/status/2137094912646537616',route=>route.fulfill({json:{code:200,tweet:{id:'2137094912646537616',author:{protected:false},media:{all:[{id:'fixture',type:'video',width:160,height:120,url:media,formats:[{url:media,bitrate:0}]}]}}},headers:{'Access-Control-Allow-Origin':'*'}}));
  await p.locator('#video-form button[type=submit]').click();
  await p.getByRole('button',{name:'下载 MP4',exact:true}).waitFor();assert.equal(await p.getByRole('button',{name:'下载 GIF',exact:true}).count(),0);

  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
  report.push({width,local,errors});
  await ctx.close();
 }
 await writeFile(resolve(out,'results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
