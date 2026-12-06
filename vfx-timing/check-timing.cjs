const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {TimingRun}=require('./timing.js');
let checks=0;
function ok(a,b){assert.deepEqual(a,b);checks++;}
// A fixed 80 ms deadline really can precede the selected 9th frame.
const raw=new TimingRun({frames:107,fps:12,cue:8,gap:80,guarded:false});
ok(raw.step(80).events,['hit']);ok(raw.step(667).events,['cue']);
const safe=new TimingRun({frames:107,fps:12,cue:8,gap:80,guarded:true});
ok(safe.step(80).events,[]);ok(safe.step(667).events,['cue']);
ok(safe.step(667).events,[]);ok(safe.step(684).events,['hit']);
ok(safe.step(10000).events,[]);
// A stall cannot collapse feedback and guarded hit into one callback.
const stalled=new TimingRun({frames:72,fps:24,cue:8,gap:0,guarded:true});
const stalledCue=stalled.step(900);
ok(stalledCue.events,['cue']);ok(stalledCue.displayFrame,8);ok(stalledCue.frame,21);
ok(stalled.step(916).events,['hit']);
const zero=new TimingRun({frames:1,fps:60,cue:0,gap:0,guarded:true});
ok(zero.step(0).events,['cue']);ok(zero.step(16).events,['hit']);
for(const hz of [30,60,120])for(const fps of [6,12,24,60]){
 const run=new TimingRun({frames:107,fps,cue:8,gap:80,guarded:true});
 for(let i=0;i<2000;i++)run.step(i*1000/hz);
 assert(run.hitAt>run.cueAt);assert(run.hitAt>=80);checks+=2;
}
for(const config of [{frames:0,fps:24,cue:0,gap:0},{frames:2,fps:0,cue:0,gap:0},{frames:2,fps:24,cue:2,gap:0},{frames:2,fps:24,cue:0,gap:-1}]){assert.throws(()=>new TimingRun(config),RangeError);checks++;}
assert.throws(()=>safe.step(9000),RangeError);checks++;

// Run the real controller against a minimal DOM/canvas stub. This is not a
// browser, does not render a page, and makes no visual/layout assertion.
async function controller(lang,failImage=false){
 const events={};let cb,clock=100,draws=0;
 const defaults={effect:'portal',gap:'80',fps:'24',cue:'9',inspect:'25'};
 const els={};
 function element(id){return els[id]??=( {id,value:defaults[id]||'',disabled:false,hidden:false,checked:false,dataset:{},textContent:'',addEventListener(type,fn){events[id+':'+type]=fn;},getContext(){return {clearRect(){},drawImage(){draws++;}};} });}
 const document={documentElement:{lang},body:{dataset:{assetBase:lang==='en'?'':'../'}},getElementById:element,addEventListener(type,fn){events[type]=fn;},hidden:false};
 const context={document,console,matchMedia:()=>({matches:true}),performance:{now:()=>clock},requestAnimationFrame:fn=>(cb=fn,1),cancelAnimationFrame:()=>{cb=null;},Image:class{decode(){return failImage?Promise.reject(new Error('fixture failure')):Promise.resolve();}}};
 context.window=context;vm.createContext(context);
 for(const file of ['manifest.js','timing.js','lab.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),context);
 await new Promise(resolve=>setImmediate(resolve));
 ok(els.play.disabled,failImage);ok(els.fallback.hidden,!failImage);
 if(failImage){ok(draws,0);return;}
 assert(draws>0);checks++;
 events['play:click']();ok(els.stop.disabled,false);
 clock+=80;cb(clock);ok(els.current.dataset.hit,'true');ok(els.guarded.dataset.hit,'false');
 clock+=260;cb(clock);ok(els.guarded.dataset.hit,'false');
 clock+=17;cb(clock);ok(els.guarded.dataset.hit,'true');
 els.inspect.value='18';events['inspect:input']();ok(els.stop.disabled,true);
 events['use-frame:click']();ok(els.cue.value,'18');
 events['preset:click']();ok(els.fps.value,12);ok(els.cue.value,9);
 els.effect.value='burst';await events['effect:change']();ok(els.cue.max,72);
 els.loop.checked=true;events['play:click']();clock+=7000;cb(clock);clock+=17;cb(clock);clock+=17;cb(clock);ok(els.stop.disabled,false);
 clock+=500;cb(clock);ok(els.current.dataset.hit,'false');
 clock+=80;cb(clock);ok(els.current.dataset.hit,'true');ok(els.guarded.dataset.hit,'false');
 document.hidden=true;events.visibilitychange();ok(els.stop.disabled,true);
 ok(els.play.disabled,false);
}
(async()=>{await controller('en');await controller('zh-CN');await controller('en',true);console.log(JSON.stringify({checks,failures:0,method:'Node pure model and stubbed controller; no browser or visual test'},null,2));})().catch(e=>{console.error(e);process.exitCode=1;});
