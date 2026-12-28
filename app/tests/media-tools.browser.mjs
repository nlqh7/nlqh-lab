import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {fixture} from './media-tools.fixture.mjs';
const here=dirname(fileURLToPath(import.meta.url));const base=resolve(here,'../..');
const require=createRequire(resolve(base,'tmp/browser-check/package.json'));
const {chromium}=require('playwright');
const out=resolve(base,'tmp/media-tools-qa');await mkdir(out,{recursive:true});
const server=process.env.MEDIA_TOOLS_TEST_URL||'http://127.0.0.1:4428';
function ffmpeg(args){const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8'});if(result.status!==0)throw new Error(result.stderr);}
function probe(file){const result=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_name,codec_type,sample_rate,duration','-of','json',file],{encoding:'utf8'});if(result.status!==0)throw new Error(result.stderr);return JSON.parse(result.stdout);}
for(const format of ['mp3','flac','wav'])ffmpeg(['-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-t','1',resolve(out,'fixture.'+format)]);
for(const format of ['mp3','flac'])await writeFile(resolve(out,'standard-'+format+'.ncm'),fixture(await readFile(resolve(out,'fixture.'+format)),format==='flac'?{coverFrame:7680,coverSize:0}:{}));
await writeFile(resolve(out,'invalid.ncm'),'CTENFDAM');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu'],...(process.env.MEDIA_TEST_PROXY?{proxy:{server:process.env.MEDIA_TEST_PROXY,bypass:'127.0.0.1,localhost'}}:{})});
let all=[];
try{
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:900},acceptDownloads:true,locale:'zh-CN',reducedMotion:'reduce'});
  const page=await context.newPage();const errors=[];const network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>network.push({url:r.url(),method:r.method()}));const result={viewport:width};
  const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow: '+page.url());
  await page.goto(server+'/#/');await page.locator('.dock').waitFor();assert.equal(await page.locator('.dock a[href="#/ielts"]').count(),0);await page.locator('.wordmark button').click();assert.equal(await page.locator('.collection a[href="#/ielts"]').count(),0);await page.locator('[data-dismiss]').click();
  await page.goto(server+'/#/downloads');await page.locator('.media-entry').first().waitFor();assert.equal(await page.locator('.tool-shelf .poster').count(),4);const heights=await page.locator('.tool-shelf .poster').evaluateAll(els=>els.map(el=>Math.round(el.getBoundingClientRect().height)));assert.ok(heights.every(h=>h===heights[0]));assert.equal(await page.locator('.media-entry').count(),2);await noOverflow();await page.screenshot({path:resolve(out,'tools-'+width+'.png'),fullPage:true});
  await page.locator('a[href="#/downloads/video"]').first().click();await page.locator('#video-form').waitFor();await noOverflow();await page.screenshot({path:resolve(out,'video-'+width+'.png'),fullPage:true});
  await page.locator('#media-url').fill('not a link');await page.locator('#video-rights').check();await page.locator('#video-form button[type=submit]').click();await page.locator('[data-status][data-error=true]').waitFor();
  await page.locator('#media-url').fill('复制打开抖音 https://v.douyin.com/AbCdEf/');await page.locator('#video-form button[type=submit]').click();await page.getByRole('link',{name:'打开作品'}).waitFor();assert.match(await page.locator('[data-status]').textContent(),/官方入口/);
  await page.locator('#media-url').fill('https://www.bilibili.com/video/BV1A3aV4E/');await page.locator('#video-form button[type=submit]').click();await page.getByRole('link',{name:'打开作品'}).waitFor();assert.match(await page.getByRole('link',{name:'打开作品'}).getAttribute('href'),/bilibili/);
  if(width===1440){
   const x='https://x.com/kazusawqgg/status/2137094912646537616/video/1';
   if(process.env.MEDIA_TEST_REPLAY_X==='1'){
    const media='https://video.twimg.com/tweet_video/Hah8dlNWQAAkxxg.mp4';
    await page.route('https://api.fxtwitter.com/kazusawqgg/status/2137094912646537616',route=>route.fulfill({json:{code:200,tweet:{id:'2137094912646537616',author:{protected:false},media:{all:[{id:'2137094870833446912',type:'gif',width:240,height:470,url:media,formats:[{url:media,bitrate:0}]}]}}},headers:{'Access-Control-Allow-Origin':'*'}}));
    const actual=await readFile(resolve(out,'x-example-silent.mp4'));await page.route(media,route=>route.fulfill({body:actual,contentType:'video/mp4',headers:{'Access-Control-Allow-Origin':'*','Cross-Origin-Resource-Policy':'cross-origin'}}));
   }
   await page.locator('#media-url').fill(x);await page.locator('#video-form button[type=submit]').click();
   await page.getByRole('button',{name:'下载 MP4'}).first().waitFor({timeout:25000});assert.match(await page.locator('[data-status]').textContent(),/MP4/);
   await page.screenshot({path:resolve(out,'video-x-1440.png'),fullPage:true});
   const downloadPromise=page.waitForEvent('download',{timeout:25000});
   await page.getByRole('button',{name:'下载 MP4'}).first().click();const downloaded=await downloadPromise;const path=resolve(out,'x-example-silent.mp4');await downloaded.saveAs(path);const data=probe(path);assert.equal(data.streams.length,1);assert.equal(data.streams[0].codec_type,'video');result.x={replayed:process.env.MEDIA_TEST_REPLAY_X==='1',filename:downloaded.suggestedFilename(),streams:data.streams,bytes:(await readFile(path)).length};
  }
  await page.locator('a.back-link').click();await page.locator('.media-entry').first().waitFor();await page.locator('a[href="#/downloads/audio"]').first().click();await page.locator('#audio-form').waitFor();await noOverflow();await page.screenshot({path:resolve(out,'audio-'+width+'.png'),fullPage:true});
  const begin=network.length;
  if(width===1440){
   const sources=['standard-mp3.ncm','standard-flac.ncm','fixture.wav','invalid.ncm'];await page.locator('#audio-files').setInputFiles(sources.map(f=>resolve(out,f)));
   await page.locator('#audio-rights').check();await page.locator('#audio-convert').click();
   await page.getByText('完成 3 / 4 个文件。',{exact:true}).waitFor({timeout:30000});
   assert.equal(await page.getByRole('link',{name:'下载 MP3'}).count(),3);const exports=[];
   for(let i=0;i<3;i++){const promise=page.waitForEvent('download');await page.getByRole('link',{name:'下载 MP3'}).nth(i).click();const download=await promise;const path=resolve(out,'export-'+i+'.mp3');await download.saveAs(path);const streams=probe(path).streams;assert.equal(streams[0].codec_name,'mp3');assert.ok(Number(streams[0].duration)>.9,'MP3 transcode must represent full fixture');exports.push({filename:download.suggestedFilename(),streams,bytes:(await readFile(path)).length});}
   assert.deepEqual(await readFile(resolve(out,'export-0.mp3')),await readFile(resolve(out,'fixture.mp3')));result.audio=exports;await page.screenshot({path:resolve(out,'audio-ready-1440.png'),fullPage:true});
   const audioExternal=network.slice(begin).filter(x=>!x.url.startsWith(server)&&!x.url.startsWith('blob:'));assert.deepEqual(audioExternal,[]);result.audioExternal=audioExternal;
  }
  await page.goto(server+'/mote/#play');await page.locator('a.portfolio-back').waitFor();await noOverflow();await page.screenshot({path:resolve(out,'mote-'+width+'.png'),fullPage:true});assert.equal(await page.locator('a.portfolio-back').getAttribute('href'),'/#/games');await page.locator('a.portfolio-back').click();await page.waitForURL('**/#/games');assert.match(await page.locator('h1').textContent(),/小游戏与玩具/);result.moteReturn=true;
  result.errors=errors;all.push(result);assert.deepEqual(errors,[]);await context.close();
 }
 await writeFile(resolve(out,'results.json'),JSON.stringify(all,null,2));console.log(JSON.stringify(all,null,2));
}finally{await browser.close();}
