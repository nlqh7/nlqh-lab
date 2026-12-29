import './benchmark.css';
export const benchmarkTests=[
['reactiontime','反应力','Reaction','信号亮起后，越快越好','ms'],['sequence','顺序记忆','Sequence','记住亮起的顺序','级'],['aim','目标追击','Aim','快速命中 30 个目标','ms'],['number-memory','数字记忆','Digits','记住越来越长的数字','位'],['verbal-memory','词汇记忆','Words','认出出现过的单词','词'],['chimp','数字位置','Positions','按顺序找到数字的位置','个'],['memory','图形记忆','Patterns','记住亮起的方格','级'],['typing','打字速度','Typing','英文输入速度与准确率','WPM']
].map(([id,title,en,desc,unit],i)=>({id,title,en,desc,unit,index:i+1}));
const marks={
reactiontime:'<circle cx="50" cy="50" r="32"/><path d="M50 13v14M50 73v14M13 50h14M73 50h14"/><circle cx="50" cy="50" r="11" fill="currentColor" stroke="none"/>',
sequence:'<path d="M25 25h20v20H25zM55 25h20v20H55zM25 55h20v20H25zM55 55h20v20H55z"/><rect x="55" y="25" width="20" height="20" fill="currentColor"/>',
aim:'<circle cx="50" cy="50" r="33"/><circle cx="50" cy="50" r="22"/><circle cx="50" cy="50" r="10"/><path d="M50 6v14M50 80v14M6 50h14M80 50h14"/>',
'number-memory':'<text x="50" y="59" text-anchor="middle" font-size="39" fill="currentColor" stroke="none" font-family="monospace">407</text><path d="M14 70h72"/>',
'verbal-memory':'<path d="M16 20h68v60H16zM25 37h50M25 49h35M25 61h44"/><circle cx="74" cy="62" r="12" fill="currentColor" stroke="none"/><path d="m69 62 4 4 7-8" stroke="#284532"/>',
chimp:'<g font-family="monospace" font-size="22" stroke="none" fill="currentColor"><text x="21" y="37">1</text><text x="65" y="28">3</text><text x="45" y="65">2</text><text x="15" y="83">4</text></g><path stroke-dasharray="3 5" d="m27 38 23 16 21-22M47 67 29 78"/>',
memory:'<path d="M18 18h19v19H18zM41 18h19v19H41zM64 18h19v19H64zM18 41h19v19H18zM41 41h19v19H41zM64 41h19v19H64zM18 64h19v19H18zM41 64h19v19H41zM64 64h19v19H64z"/><path fill="currentColor" d="M18 18h19v19H18zM64 41h19v19H64zM41 64h19v19H41z"/>',
typing:'<rect x="8" y="30" width="84" height="45" rx="6"/><path d="M20 42h6m7 0h6m7 0h6m7 0h6m7 0h6M20 53h6m7 0h6m7 0h6m7 0h6m7 0h6M27 64h46"/>'
};
const localKey='nlqh-benchmark-v1';
function stored(id){try{const p=JSON.parse(localStorage.getItem(localKey)||'{}')[id];return Number.isFinite(p)&&p>0?p:null}catch{return null}}
function save(id,v,low){const old=stored(id),improved=Number.isFinite(v)&&v>0&&(old===null||(low?v<old:v>old));if(improved)try{const all=JSON.parse(localStorage.getItem(localKey)||'{}');all[id]=v;localStorage.setItem(localKey,JSON.stringify(all))}catch{}return{value:improved?v:old,improved}}
const fmt=n=>Number.isInteger(n)?String(n):n.toFixed(1);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=id=>'<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" aria-hidden="true">'+marks[id]+'</svg>';
export function benchmarkShelf(){return '<section class="bench-shelf"><div class="bench-shelf-hero">'+icon('reactiontime')+'<h2>能力挑战</h2><p>测试反应速度、记忆与手眼协调</p><button class="bench-jump" type="button">开始挑战</button></div><div class="bench-grid">'+benchmarkTests.map(t=>{const v=stored(t.id);return '<a class="bench-card" data-test="'+t.id+'" href="#/games/'+t.id+'"><div class="bench-art">'+icon(t.id)+'</div><div class="bench-copy"><strong>'+t.title+'</strong><p>'+t.desc+'</p><span class="bench-card-best">'+(v===null?'尚未挑战':'最佳 '+fmt(v)+' '+t.unit)+'</span></div></a>'}).join('')+'</div></section>'}
export function setupBenchmarkShelf(root){root.querySelector('.bench-jump').onclick=()=>root.querySelector('.bench-grid').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
export function benchmarkPage(t){const v=stored(t.id),best=v===null?'—':fmt(v)+' '+t.unit;return '<section class="bench-test" data-test="'+t.id+'" data-no-mote><div class="bench-test-meta"><span>'+String(t.index).padStart(2,'0')+' / '+t.en.toUpperCase()+'</span><span class="bench-best">个人最佳 <b>'+best+'</b></span></div><div class="bench-stage" data-state="ready"></div><div class="bench-test-footer"><section class="bench-info-card"><h3>个人记录</h3><div class="bench-info-best">'+best+'</div><button class="bench-reset" type="button">重新开始 ↺</button></section><section class="bench-info-card"><h3>关于测试</h3><p class="bench-description">'+t.desc+'。<br><span class="bench-footnote"></span></p></section></div><div class="bench-next"><a href="#/games/'+benchmarkTests[t.index%8].id+'">下一个挑战 · '+benchmarkTests[t.index%8].title+' →</a></div></section>'}
const rnd=n=>Math.floor(Math.random()*n),pick=(k,n)=>{let a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,k)};
const btn=(s,cl='bench-primary')=>'<button type="button" class="'+cl+'">'+s+'</button>',center=h=>'<div class="bench-centered">'+h+'</div>',stat=(l,v)=>'<div class="bench-stat"><span>'+l+'</span><b>'+v+'</b></div>',title=(n,d)=>'<h2>'+n+'</h2><p>'+d+'</p>',digits=n=>'<span class="bench-digits">'+n+'</span>',topline=(a,b)=>'<div class="bench-topline">'+a+b+'</div>';
function grid(cols,n,content,label='选择方格'){return '<div class="bench-grid-board" role="group" aria-label="'+label+'" style="--cols:'+cols+'">'+Array.from({length:n},(_,i)=>content(i)).join('')+'</div>'}
function tile(i,cl='',s='',off=false){return '<button type="button" class="bench-tile '+cl+'" data-tile="'+i+'" aria-label="方格 '+(i+1)+(s?'，'+s:'')+'" '+(off?'disabled':'')+'>'+s+'</button>'}
const tips={reactiontime:'反应时间受屏幕刷新率与输入设备影响。',aim:'目标区域与设备会影响成绩。',typing:'英文输入，5 字符为 1 词。'};
export function setupBenchmark(root,t){
const host=root.querySelector('.bench-test'),stage=host.querySelector('.bench-stage'),bestLabel=host.querySelector('.bench-best b');
let timers=new Set(),frames=new Set(),epoch=0,live=true,begin,welcomeFor;
const cancel=()=>{epoch++;timers.forEach(clearTimeout);timers.clear();frames.forEach(cancelAnimationFrame);frames.clear()};
const after=(ms,fn)=>{const e=epoch;let h=setTimeout(()=>{timers.delete(h);if(live&&e===epoch)fn()},ms);timers.add(h)};
const raf=fn=>{const e=epoch;let h=requestAnimationFrame(()=>{frames.delete(h);if(live&&e===epoch)fn()});frames.add(h)};
const paint=(s,h)=>{stage.dataset.state=s;stage.innerHTML=h},focus=s=>stage.querySelector(s)?.focus({preventScroll:true}),bind=(s,fn)=>{stage.querySelector(s).onclick=fn};
const result=(v,extra='',low=false,desc='')=>{cancel();const r=save(t.id,v,low);bestLabel.textContent=r.value===null?'—':fmt(r.value)+' '+t.unit;host.querySelector('.bench-info-best').textContent=bestLabel.textContent;paint('result',center('<div class="bench-kicker">'+(r.improved?'新的个人最佳':'本次成绩')+'</div><div class="bench-big">'+fmt(v)+' <small>'+t.unit+'</small></div>'+extra+'<p>'+desc+'</p>'+btn('再挑战一次')));bind('.bench-primary',begin);focus('.bench-primary')};
const welcome=(d,extra='')=>{paint('ready',center('<div class="bench-test-icon">'+icon(t.id)+'</div>'+title(t.title,d)+extra+btn('开始挑战')));bind('.bench-primary',begin)};
host.querySelector('.bench-footnote').textContent=(tips[t.id]||'')+' 成绩保存在此浏览器。';
host.querySelector('.bench-reset').onclick=()=>{cancel();welcomeFor()};
const visibility=()=>{if(document.hidden&& !['ready','result'].includes(stage.dataset.state)){cancel();paint('ready',center(title('本轮已停止','切换页面会影响计时与记忆，重新开始吧。')+btn('再来一次')));bind('.bench-primary',begin)}};
document.addEventListener('visibilitychange',visibility);
if(t.id==='reactiontime'){
let times=[],signal=0;
const dots='<span class="bench-reaction-dots" aria-hidden="true"><i></i><i></i><i></i></span>';welcomeFor=()=>surface('ready','<div class="bench-test-icon">'+icon(t.id)+'</div>'+title('反应力测试','等待红色变为绿色，再尽快点击。<br>点击任意位置开始 · 共 3 次'),begin);
function surface(s,h,fn){paint(s,'<button type="button" class="bench-reaction-surface '+(s==='ready'?'bench-primary':'')+'">'+center(h)+'</button>');const el=stage.firstElementChild;el.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){e.preventDefault();fn()}});el.addEventListener('click',e=>{if(e.detail===0)fn()});el.addEventListener('keydown',e=>{if(e.repeat)e.preventDefault()});focus('button')}
function round(){cancel();surface('waiting',dots+title('等待绿色','第 '+(times.length+1)+' / 3 次'),early);after(1400+Math.random()*3100,()=>raf(()=>{surface('signal',dots+title('点击！',''),hit);signal=performance.now()}))}
function early(){cancel();surface('early',dots+title('太早了！','点击重试，本次不计入成绩。'),round)}
function hit(){if(stage.dataset.state!=='signal')return;const ms=Math.max(1,Math.round(performance.now()-signal));times.push(ms);if(times.length===3){result(Math.round(times.reduce((a,b)=>a+b,0)/3),'<div class="bench-rounds">'+times.map(x=>'<span>'+x+'<small>ms</small></span>').join('')+'</div>',true,'3 次平均反应时间');return}surface('between','<div class="bench-kicker">第 '+times.length+' / 3 次</div><div class="bench-big">'+ms+' <small>ms</small></div><p>轻触继续下一次</p>',round)}
begin=()=>{times=[];round()};
}
if(t.id==='sequence'){
let series=[],pos=0,level=0,locked=false;
welcomeFor=()=>welcome('观察亮起的方格，并按相同次序点击。每级增加一步。');
function layout(s,flash=-1){paint(s,topline(stat('当前挑战',level+1),stat('已通过',level))+grid(3,9,i=>tile(i,i===flash?'lit':'','',s!=='recall'))+'<p class="bench-instruction">'+(s==='show'?'记住亮起的顺序':'依次选择 '+pos+' / '+series.length)+'</p>')}
function next(){cancel();locked=false;pos=0;series.push(rnd(9));layout('show');after(350,()=>show(0))}
function show(i){if(i===series.length){layout('recall');stage.querySelectorAll('[data-tile]').forEach(b=>b.onclick=()=>select(Number(b.dataset.tile),b));focus('[data-tile]');return}layout('show',series[i]);after(350,()=>{layout('show');after(190,()=>show(i+1))})}
function select(i,b){if(locked)return;if(i!==series[pos]){locked=true;result(level,'',false,'顺序错误 · 已完成 '+level+' 级');return}b.classList.add('chosen');after(140,()=>b.classList.remove('chosen'));pos++;stage.querySelector('.bench-instruction').textContent='依次选择 '+pos+' / '+series.length;if(pos===series.length){locked=true;level++;stage.querySelector('.bench-instruction').textContent='通过！';after(380,next)}}
begin=()=>{series=[];level=0;next()};
}
if(t.id==='aim'){
let hits=0,misses=0,start=0,x=50,y=50;
welcomeFor=()=>{paint('ready',center('<h2 class="bench-aim-title">目标追击</h2><button type="button" class="bench-aim-start bench-primary" aria-label="开始目标追击"><i></i></button><p>尽快命中 30 个随机目标。<br>点击靶心开始。</p>'));bind('.bench-primary',begin)};
function move(){let nx,ny;do{nx=8+Math.random()*84;ny=15+Math.random()*70}while(Math.hypot(x-nx,y-ny)<22);x=nx;y=ny}
function draw(){paint('aim',topline(stat('剩余',30-hits),stat('偏离',misses))+'<div class="bench-aim-arena" aria-label="目标追击区域"><button class="bench-aim-target" type="button" aria-label="目标" style="--x:'+x+'%;--y:'+y+'%"><i></i></button></div><p class="bench-instruction">命中靶心 · 目标会立即移动</p>');const a=stage.querySelector('.bench-aim-arena'),b=a.firstElementChild;b.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();e.stopPropagation();if(++hits===30){result(Math.max(1,Math.round((performance.now()-start)/30)),'<div class="bench-rounds"><span>'+Math.round(30/(30+misses)*100)+'<small>% 命中率</small></span><span>'+misses+'<small>次偏离</small></span></div>',true,'每个目标平均耗时');return}move();draw()});a.addEventListener('pointerdown',e=>{if(e.target===a&&e.isPrimary&&e.button===0){misses++;stage.querySelectorAll('.bench-stat b')[1].textContent=misses}})}
begin=()=>{hits=misses=0;x=y=50;move();start=performance.now();draw()};
}
if(t.id==='number-memory'){
let len=1,number='';
welcomeFor=()=>welcome('观察数字，消失后原样输入。每级增加一位。');
function next(){cancel();number=String(1+rnd(9))+Array.from({length:len-1},()=>rnd(10)).join('');const duration=Math.min(10000,850+len*650);paint('show',center('<div class="bench-kicker">第 '+len+' 级 · '+len+' 位</div>'+digits(number)+'<div class="bench-progress"><i style="--duration:'+duration+'ms"></i></div><p>记住数字</p>'));after(duration,recall)}
function recall(){paint('recall',center(title('输入刚才的数字',len+' 位数字')+'<form class="bench-form"><input class="bench-answer" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="数字答案" maxlength="'+Math.min(120,len+6)+'" required><button class="bench-primary" type="submit">确认</button></form>'));const form=stage.querySelector('form'),input=form.querySelector('input');form.onsubmit=e=>{e.preventDefault();const ans=input.value.trim();if(ans===number){paint('between',center(title('正确！',len+' 位已通过')+digits(number)+btn('下一轮')));bind('.bench-primary',()=>{if(len>=100){result(len,'',false,'完成挑战');return}len++;next()});focus('.bench-primary')}else result(len-1,'<div class="bench-answers"><span>答案 <b>'+esc(number)+'</b></span><span>你的输入 <b>'+esc(ans)+'</b></span></div>',false,'已完成 '+(len-1)+' 位')};focus('input')}
begin=()=>{len=1;next()};
}
if(t.id==='verbal-memory'){
const words='amber anchor apple arch ash atlas autumn avenue basil beacon berry birch bloom blue border bottle branch breeze brook brush cabin cactus candle canyon cedar chalk cherry circle clay cliff cloud clover coast copper coral crane creek crown dawn dune dusk echo elm fern field finch flame flint forest frost garden glaze glass glen grain grape grass grove harbor hazel heath hill honey horizon iris ivory jade jewel juniper kettle kite lake lantern latitude leaf lemon lilac linden linen lotus lunar maple marble meadow mint mist moon moss mountain mulberry nectar nest nickel night north oak oasis ocean olive onyx orchard orchid otter paper pearl pebble pear pine planet plaza plum pond poplar quartz rain raven reed ridge river robin rose ruby sage sail sand shell shore silver sky slate snow south sparrow spruce star stone storm stream sugar sun sunset swift sycamore thyme tide tin topaz trail tulip valley velvet violet walnut wave wheat willow wind winter wren yarrow zenith acorn alder almond apricot chestnut cinnamon citrine crimson daisy dandelion dolphin dragonfly ebony elder emerald feather flax granite heron jasmine lagoon lavender magnolia marigold marmot mercury monsoon morning obsidian opal oregano oyster parchment pasture peony pepper petal pigeon pollen primrose pumpkin raincoat reedbed rosemary saffron sapphire seagull sequoia sorrel sable sandalwood sunflower thunder timber tortoise trout turquoise vermilion waterlily waterfall wildflower woodland'.split(' ');
let score=0,life=3,seen=new Set(),word='',prev='';
welcomeFor=()=>welcome('读出每个英文词。判断它是本轮首次出现，还是已经见过。共 3 次失误机会。');
function next(){const fresh=words.filter(w=>!seen.has(w)),old=[...seen].filter(w=>w!==prev),src=old.length&&(!fresh.length||Math.random()<.45)?old:fresh.length?fresh:[...seen];word=src[rnd(src.length)];paint('recall',topline(stat('得分',score),stat('机会','♥'.repeat(life)+'♡'.repeat(3-life)))+center('<div class="bench-word">'+word+'</div><div class="bench-double">'+btn('见过','bench-seen')+btn('新词','bench-new')+'</div><p>按 ← 或 → 也可以作答</p>'));bind('.bench-seen',()=>answer(true));bind('.bench-new',()=>answer(false));focus('.bench-new')}
function answer(s){if(stage.dataset.state!=='recall')return;const correct=seen.has(word)===s;seen.add(word);prev=word;if(correct)score++;else life--;if(!life){result(score,'',false,'三次机会用完');return}next()}
stage.addEventListener('keydown',e=>{if(!e.repeat&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();answer(e.key==='ArrowLeft')}});
begin=()=>{score=0;life=3;seen.clear();prev='';next()};
}
if(t.id==='chimp'){
let count=4,life=3,passed=0,slots=[],order=0,hidden=false,locked=false;
welcomeFor=()=>welcome('记住数字的位置。点击 1 后数字隐去，再按顺序选完。每级增加一个数字。');
function draw(){paint('recall',topline(stat('数字',count),stat('机会','♥'.repeat(life)+'♡'.repeat(3-life)))+grid(6,36,i=>{const idx=slots.indexOf(i);return idx<0||idx<order?'<span class="bench-blank"></span>':tile(i,'position',hidden?'':String(idx+1))},'数字位置')+'<p class="bench-instruction">'+(hidden?'寻找数字 '+(order+1):'准备好后点击数字 1')+'</p>');stage.querySelectorAll('[data-tile]').forEach(b=>b.onclick=()=>select(Number(b.dataset.tile)))}
function next(){cancel();order=0;hidden=false;locked=false;slots=pick(count,36);draw()}
function select(i){if(locked)return;if(slots[order]!==i){life--;locked=true;if(!life){result(passed,'',false,'三次机会用完 · 最大已通过数量');return}paint('between',center(title('找错了','还有 '+life+' 次机会')+btn('再试本级')));bind('.bench-primary',next);focus('.bench-primary');return}order++;hidden=true;if(order===count){passed=count;locked=true;if(count===36){result(passed,'',false,'完成全部位置');return}paint('between',center(title('全部正确！','已完成 '+count+' 个数字')+btn('下一轮')));bind('.bench-primary',()=>{count++;next()});focus('.bench-primary');return}draw()}
begin=()=>{count=4;life=3;passed=0;next()};
}
if(t.id==='memory'){
let level=1,passed=0,life=3,pattern=[],chosen=new Set(),bad=new Set(),locked=false,cols=3;
welcomeFor=()=>welcome('记住闪亮方格，熄灭后选出它们。每关错 3 格失去 1 条生命。');
function draw(s){paint(s,topline(stat('当前挑战',level),stat('生命','♥'.repeat(life)+'♡'.repeat(3-life)))+grid(cols,cols*cols,i=>tile(i,s==='show'&&pattern.includes(i)?'lit':chosen.has(i)?'chosen':bad.has(i)?'wrong':'','',s==='show'||locked||chosen.has(i)||bad.has(i)))+'<p class="bench-instruction">'+(s==='show'?'记住亮起的方格':'已找 '+chosen.size+' / '+pattern.length+' · 错误 '+bad.size+' / 3')+'</p>');if(s==='recall')stage.querySelectorAll('[data-tile]').forEach(b=>b.onclick=()=>select(Number(b.dataset.tile),b))}
function next(){cancel();locked=false;chosen.clear();bad.clear();let count=Math.min(60,level+2);cols=Math.min(9,Math.max(3,Math.ceil(Math.sqrt(count*2))));pattern=pick(count,cols*cols);draw('show');after(1200,()=>{draw('recall');focus('[data-tile]')})}
function select(i,b){if(locked||chosen.has(i)||bad.has(i))return;if(pattern.includes(i)){chosen.add(i);b.classList.add('chosen')}else{bad.add(i);b.classList.add('wrong')}b.disabled=true;stage.querySelector('.bench-instruction').textContent='已找 '+chosen.size+' / '+pattern.length+' · 错误 '+bad.size+' / 3';if(bad.size===3){locked=true;life--;if(!life){result(passed,'',false,'三条生命已用完');return}paint('between',center(title('本关失误','还有 '+life+' 条生命')+btn('再试本级')));bind('.bench-primary',next);focus('.bench-primary');return}if(chosen.size===pattern.length){passed=level;locked=true;if(level>=58){result(passed,'',false,'完成全部关卡');return}stage.querySelector('.bench-instruction').textContent='通过！';after(430,()=>{level++;next()})}}
begin=()=>{life=3;level=1;passed=0;next()};
}
if(t.id==='typing'){
const passages=['The morning ferry crossed the quiet bay. A small light shone near the wooden dock, and someone left a blue bicycle beside the old cafe. We watched the clouds drift over the hills until the sky grew clear.','A little workshop stood at the end of the street. Inside, tools hung above a wide table, and a notebook lay open beside a cup of tea. The maker worked slowly, testing each part before trying the next.','Rain fell softly across the empty garden. Near the stone path, tiny leaves held bright drops of water. After an hour the wind became still, and the birds returned to search among the flowers.','We took the long road through the valley and stopped by the river. The current moved around smooth stones, carrying fallen leaves into the shade. A warm breeze made the tall grass bend toward the water.','The train arrived just as evening settled over the city. Lamps began to glow in the narrow streets, and people gathered near the station to talk about their day. A musician played quietly by the bridge.'];
let passage='',start=0,typed='',prev=-1;
welcomeFor=()=>next(false);
function measure(){const correct=[...typed].reduce((s,c,i)=>s+(c===passage[i]?1:0),0),wpm=start?Math.round(typed.length/5/Math.max(.001,(performance.now()-start)/60000)):0,exact=typed.length?correct/typed.length:0;return{wpm,accuracy:Math.round(exact*1000)/10,score:Math.round(wpm*exact)}}
function refresh(){stage.querySelector('.bench-passage').innerHTML=[...passage].map((c,i)=>'<span class="'+(i>=typed.length?(i===typed.length?'current':''):(typed[i]===c?'typed':'mistyped'))+'">'+esc(c)+'</span>').join('');const s=measure(),b=stage.querySelectorAll('.bench-stat b');b[0].textContent=typed.length?s.wpm:'—';b[1].textContent=typed.length?s.accuracy+'%':'—'}
function next(focusInput=true){let i;do{i=rnd(passages.length)}while(i===prev);prev=i;passage=passages[i];start=0;typed='';paint('ready','<div class="bench-typing-wrap"><h2 class="bench-typing-title">打字速度</h2><p>测一测一分钟可以输入多少英文单词。</p>'+topline(stat('WPM','—'),stat('准确率','—'))+'<div class="bench-typing-area"><div class="bench-passage" aria-hidden="true"></div><textarea class="bench-typing-input" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off"></textarea></div><p>点击文字区域开始输入，完成后自动结算。</p></div>');const input=stage.querySelector('textarea');input.maxLength=passage.length;input.setAttribute('aria-label','输入英文段落：'+passage);input.onpaste=e=>e.preventDefault();input.ondrop=e=>e.preventDefault();input.oninput=()=>{if(!start&&input.value.length){start=performance.now();stage.dataset.state='typing'}typed=input.value;refresh();if(typed.length>=passage.length){const s=measure();result(s.score,'<div class="bench-rounds"><span>'+s.wpm+'<small> 原始 WPM</small></span><span>'+s.accuracy+'<small>% 准确率</small></span></div>',false,'按准确率加权的速度')}};refresh();if(focusInput)focus('textarea')}
begin=()=>next(true);
}
const run=begin;begin=()=>{cancel();run()};welcomeFor();
return()=>{live=false;cancel();document.removeEventListener('visibilitychange',visibility)};
}
