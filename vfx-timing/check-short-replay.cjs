const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');
let checks=0;function eq(a,b){assert.deepEqual(a,b);checks++;}
function create(lang,reduced=false,denyPlay=false){
 const events={},docEvents={},mediaEvents={};let loads=0,plays=0,pauses=0;
 const video={src:undefined,loop:false,muted:false,getAttribute:k=>k==='data-src'?(lang==='en'?'assets/contact-replay-en.mp4':'../assets/contact-replay-zh.mp4'):null,load(){loads++;},pause(){pauses++;},play(){plays++;return denyPlay?Promise.reject(new Error('fixture play rejection')):Promise.resolve();}};
 const button={disabled:false,textContent:'Play replay',addEventListener:(k,f)=>events['button:'+k]=f};
 const panel={open:false,addEventListener:(k,f)=>events['panel:'+k]=f};const status={textContent:''};
 const elements={'short-preview':video,'short-preview-load':button,'short-preview-details':panel,'short-preview-status':status};
 const document={documentElement:{lang},hidden:false,getElementById:id=>elements[id],addEventListener:(k,f)=>docEvents[k]=f};
 const media={matches:reduced,addEventListener:(k,f)=>mediaEvents[k]=f};
 const context={document,window:{matchMedia:()=>media}};vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'short-replay.js'),'utf8'),context);
 return {video,button,panel,status,document,media,counts:()=>({loads,plays,pauses}),click:()=>events['button:click'](),toggle:()=>events['panel:toggle'](),hide:()=>docEvents.visibilitychange(),change:()=>mediaEvents.change()};
}
(async()=>{
 for(const lang of ['en','zh-CN']){
  const a=create(lang);eq(a.video.src,undefined);eq(a.counts(),{loads:0,plays:0,pauses:0});
  a.panel.open=true;a.toggle();eq(a.counts().loads,0);eq(a.counts().plays,0);
  await a.click();eq(a.counts().loads,1);eq(a.counts().plays,1);eq(a.video.loop,true);eq(a.video.muted,true);
  eq(a.video.src,lang==='en'?'assets/contact-replay-en.mp4':'../assets/contact-replay-zh.mp4');
  a.panel.open=false;a.toggle();eq(a.counts().pauses,1);
  a.panel.open=true;a.toggle();eq(a.counts().plays,1);
  await a.click();eq(a.counts().loads,1);eq(a.counts().plays,2);
  a.document.hidden=true;a.hide();eq(a.counts().pauses,2);
  a.media.matches=true;a.change();eq(a.video.loop,false);eq(a.counts().pauses,3);
  a.media.matches=false;a.change();eq(a.counts().plays,2);
  const b=create(lang,true);eq(b.video.src,undefined);eq(b.video.loop,false);
  await b.click();eq(b.counts().loads,1);eq(b.counts().plays,0);eq(b.video.loop,false);
  await b.click();eq(b.counts().plays,1);eq(b.video.loop,false);
  const c=create(lang,false,true);await c.click();eq(c.button.disabled,false);assert(c.status.textContent.length>10);checks++;
 }
 console.log(JSON.stringify({checks,failures:0,method:'Node controller with DOM/media stubs; tests deferred loading, user-requested playback, reduced motion, close/hidden pause and rejected playback. No browser.'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
