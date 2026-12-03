const stage=document.querySelector('#flight');
const ctx=stage.getContext('2d');
const play=document.querySelector('#play'),reset=document.querySelector('#reset');
const left=document.querySelector('#left'),right=document.querySelector('#right');
const reproduce=document.querySelector('#bug'),statusLine=document.querySelector('#state');
const sheet=new Image();
const held=new Set();
let x=457,headingRight=false,frame=0,elapsed=0,last=0,ticket=0,playing=false;
const workspace=document.querySelector('#workspace');
const entry = new URLSearchParams(location.search).get('from');
const knownEntries = new Map([
  ['reddit-gamers', ['fs261203am_rd_dragon', 'organic_community']],
  ['youtube', ['fs261203am_yt_facing_lab', 'organic_video']],
  ['godot-guide', ['fs261203am_guide_godot_facing', 'organic_guide']],
  ['substack', ['fs261203am_sub_facing_lab', 'organic_editorial']]
]);
if(knownEntries.has(entry)){
  const [source,medium]=knownEntries.get(entry);
  const dest=new URL(workspace.href);
  dest.searchParams.set('utm_source',source);
  dest.searchParams.set('utm_medium',medium);
  dest.searchParams.set('utm_campaign','facing03');
  workspace.href=dest.href;
}
function axis(){return Number(held.has(1))-Number(held.has(-1));}
function describe(){
  const moving=axis();
  const parked=!moving && x>=720 && x<=810 && headingRight;
  const msg=parked?'Parked between the flags, facing right.':(moving>0?'Flying right.':moving<0?'Flying left.':'Stopped.')+' Facing '+(headingRight?'right.':'left.');
  const text=(playing?'':'Paused. ')+msg;
  if(statusLine.textContent!==text)statusLine.textContent=text;
}
function paint(){
  const sky=ctx.createLinearGradient(0,0,0,340);sky.addColorStop(0,'#285459');sky.addColorStop(1,'#efba75');
  ctx.fillStyle=sky;ctx.fillRect(0,0,960,340);
  ctx.fillStyle='#ffd18e';ctx.beginPath();ctx.arc(773,71,33,0,Math.PI*2);ctx.fill();
  for(const [color,height,phase] of [['#617a68',190,0],['#416757',226,68],['#284d43',270,145]]){
    ctx.fillStyle=String(color);ctx.beginPath();ctx.moveTo(0,340);
    for(let px=-25;px<=1000;px+=41){const wave=Math.sin((px+Number(phase))/96)*16+Math.cos((px+Number(phase))/32)*8;ctx.lineTo(px,Number(height)+wave);}
    ctx.lineTo(1000,340);ctx.closePath();ctx.fill();
  }
  ctx.fillStyle='#162f29';ctx.fillRect(0,287,960,53);
  for(const px of [720,810]){
    ctx.fillStyle='#ead99c';ctx.fillRect(px,226,3,62);
    ctx.fillStyle='#ffd26f';ctx.beginPath();ctx.moveTo(px+3,226);ctx.lineTo(px+20,232);ctx.lineTo(px+3,239);ctx.closePath();ctx.fill();
  }
  if(!sheet.naturalWidth)return;
  ctx.save();ctx.translate(Math.round(x),165);ctx.scale(headingRight?-1:1,1);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(sheet,(frame%8)*176,Math.floor(frame/8)*134,176,134,-132,-101,264,201);ctx.restore();
}
function step(now){
  if(!playing)return;
  const delta=last?Math.max(0,Math.min(100,now-last)):0;last=now;
  const move=axis();
  x=Math.max(128,Math.min(832,x+move*215*delta/1000));
  if(move || reproduce.checked)headingRight=move>0;
  elapsed+=delta;
  while(elapsed>=frameDelays[frame]){elapsed-=frameDelays[frame];frame=(frame+1)%frameDelays.length;}
  paint();ticket=requestAnimationFrame(step);
}
function start(){
  if(playing)return;
  playing=true;last=0;play.textContent='Pause';ticket=requestAnimationFrame(step);describe();
}
function pause(){
  playing=false;held.clear();cancelAnimationFrame(ticket);last=0;play.textContent='Resume';describe();
}
function direction(dir,down){
  if(!sheet.naturalWidth)return;
  if(down){start();held.add(dir);}else{held.delete(dir);}
  const move=axis();
  if(move || reproduce.checked)headingRight=move>0;
  describe();paint();
}
sheet.addEventListener('load',()=>{
  for(const button of [play,reset,left,right])button.disabled=false;
  paint();statusLine.textContent='Ready. Start the preview or hold a movement button.';
});
sheet.addEventListener('error',()=>{statusLine.textContent='The preview image could not load. The Godot project download is available above.';});
play.addEventListener('click',()=>{if(playing)pause();else start();stage.focus({preventScroll:true});});
reset.addEventListener('click',()=>{pause();x=457;headingRight=false;frame=0;elapsed=0;paint();describe();});
reproduce.addEventListener('change',()=>{if(reproduce.checked && !axis())headingRight=false;paint();describe();});
for(const [button,dir] of [[left,-1],[right,1]]){
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);direction(dir,true);});
  button.addEventListener('pointerup',()=>direction(dir,false));
  button.addEventListener('pointercancel',()=>direction(dir,false));
  button.addEventListener('lostpointercapture',()=>direction(dir,false));
  button.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();direction(dir,true);}});
  button.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();direction(dir,false);}});
  button.addEventListener('blur',()=>direction(dir,false));
}
for(const [event,down] of [['keydown',true],['keyup',false]]){
  stage.addEventListener(event,e=>{const key=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;if(key){e.preventDefault();direction(key,down);}});
}
stage.addEventListener('blur',()=>{if(held.size){held.clear();describe();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause();});
paint();sheet.src='flight-sheet.png';
