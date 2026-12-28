import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
const require=createRequire(resolve('tmp/browser-check/package.json'));
const {chromium}=require('playwright');
const server=process.env.PLAY_TEST_URL||'http://127.0.0.1:4431';
const out=resolve('tmp/play-quality-qa');await mkdir(out,{recursive:true});
const b=await chromium.launch({channel:'chrome',headless:true});const reports=[];
try{
 for (const [width,height,reduced,isMobile] of [[1440,900,'no-preference',false],[390,844,'no-preference',true],[320,750,'reduce',true]]) {
  const c=await b.newContext({viewport:{width,height},reducedMotion:reduced,hasTouch:isMobile,isMobile:false});const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));const noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.goto(server+'/#/games');await p.locator('.game-options').waitFor();assert.equal(await p.locator('.game-options a[href="#/games/firefly"]').count(),0);assert.equal(await p.locator('.game-options a:not(.mote-project-link)').count(),2);assert.match(await p.locator('.mote-project-link').getAttribute('href'),/github.com\/nlqh7\/Mote/);await noOverflow();await p.screenshot({path:resolve(out,`play-${width}.png`)});
  await p.locator('a[href="#/games/match"]').click();await p.locator('.board button').first().waitFor();await noOverflow();const tiles=p.locator('.board button');assert.equal(await tiles.count(),12);const getCards=()=>p.locator('.board .cover').evaluateAll(els=>els.map(x=>x.className));let cards=await getCards();const mismatch=cards.findIndex(x=>x!==cards[0]);
  const style=await p.locator('.board .match-card-inner').first().evaluate(e=>({duration:getComputedStyle(e).transitionDuration,noise:getComputedStyle(e.querySelector('.cover'),'::after').content}));assert.equal(style.noise,'none');assert.equal(style.duration,reduced==='reduce'?'0s':'0.24s');
  const timing=await p.evaluate(async({mismatch})=>{const t=[...document.querySelectorAll('.board button')];const start=performance.now();t[0].click();t[mismatch].click();const initial=performance.now()-start;const intervals=[];let last=performance.now();let active=true;const frame=now=>{intervals.push(now-last);last=now;if(active)requestAnimationFrame(frame)};requestAnimationFrame(frame);const hold=await new Promise(r=>{let ob=new MutationObserver(()=>{if(t[mismatch].ariaPressed==='false'){ob.disconnect();r(performance.now()-start)}});ob.observe(t[mismatch],{attributes:true,attributeFilter:['aria-pressed']})});active=false;return {initial,hold,p95:intervals.sort((a,b)=>a-b)[Math.floor(intervals.length*.95)]}},{mismatch});assert.ok(timing.hold<700);assert.ok(timing.initial<50);
  await p.getByRole('button',{name:'重新发牌'}).click();cards=await getCards();const pairs=[...new Set(cards)].map(k=>cards.map((v,i)=>v===k?i:-1).filter(i=>i>=0));
  for(const [a,d] of pairs){if(isMobile){await tiles.nth(a).tap();await tiles.nth(d).tap()}else{await tiles.nth(a).focus();await p.keyboard.press('Enter');await tiles.nth(d).click()}assert.equal(await tiles.nth(a).getAttribute('aria-disabled'),'true');assert.equal(await tiles.nth(d).getAttribute('aria-disabled'),'true');}
  assert.equal(await p.locator('.board button[aria-disabled=true]').count(),12);assert.match(await p.locator('.score [role=status]').textContent(),/全部配对/);await p.waitForTimeout(300);await p.screenshot({path:resolve(out,`pairs-${width}.png`)});await p.getByRole('button',{name:'重新发牌'}).click();assert.equal(await p.locator('.board button[aria-pressed=true]').count(),0);
  await p.goto(server+'/#/games/firefly');await p.locator('#motion-panel-light').waitFor({state:'visible'});assert.ok(p.url().includes('/interfaces?filter=pointer'));const stage=p.locator('.firefly-stage');await stage.scrollIntoViewIfNeeded();await stage.focus();await p.keyboard.press('ArrowRight');assert.notEqual(await stage.evaluate(e=>e.style.getPropertyValue('--light-x')),'');await noOverflow();
  await p.goto(server+'/mote/#play');await p.locator('a.portfolio-back').waitFor();await p.locator('a.portfolio-back').click();await p.waitForURL('**/#/games');assert.equal(await p.locator('.game-options a:not(.mote-project-link)').count(),2);assert.deepEqual(errors,[]);reports.push({width,reduced,style,timing,errors});await c.close();
 }
 await writeFile(resolve(out,'results.json'),JSON.stringify(reports,null,2));console.log(JSON.stringify(reports));
}finally{await b.close()}