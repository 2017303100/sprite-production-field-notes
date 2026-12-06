(function () {
  'use strict';
  const $ = id => document.getElementById(id), zh = document.documentElement.lang === 'zh-CN';
  const say = (en, cn) => zh ? cn : en;
  const names = {portal:say('Portal','传送门'), burst:say('Burst','爆发'), flame:say('Flame','火焰'), aura:say('Aura','光环')};
  const assets = window.VFX_ASSETS, base = document.body.dataset.assetBase || '';
  const settings = ['effect', 'gap', 'fps', 'cue'];
  let asset = assets[0], image, serial = 0, raf = 0, running = false, ready = false, start = 0, runs, restAt = null;
  const canvases = [$('current'), $('guarded')], contexts = canvases.map(c=>c.getContext('2d'));
  const number = id => Number($(id).value);
  function draw(frame) {
    contexts.forEach((ctx,i) => {
      const selected = Array.isArray(frame) ? frame[i] : frame;
      ctx.clearRect(0,0,512,320);
      ctx.imageSmoothingEnabled = asset.id !== 'burst';
      ctx.drawImage(image, (selected % asset.columns)*asset.size, Math.floor(selected / asset.columns)*asset.size, asset.size, asset.size, 128,32,256,256);
    });
    $('frame-readout').textContent = Array.isArray(frame) ? `${frame[0]+1} / ${frame[1]+1} (${asset.frames})` : `${frame+1} / ${asset.frames}`;
  }
  function stop(message) {
    cancelAnimationFrame(raf); running = false;
    $('play').disabled = !ready; $('stop').disabled = true;
    if (message) $('announce').textContent = message;
  }
  function summary() {
    const cueMs = (number('cue')-1)*1000/number('fps'), gap = number('gap');
    $('gap-value').textContent = `${gap} ms`;
    $('fps-value').textContent = `${number('fps')} FPS`;
    $('nominal').textContent = say(`Selected cue: ${cueMs.toFixed(1)} ms. Requested hit: ${gap} ms. ${gap < cueMs ? 'Hit is nominally early by '+(cueMs-gap).toFixed(1)+' ms.' : 'Hit is at or after the nominal cue.'}`,`所选反馈帧：${cueMs.toFixed(1)} ms；设定命中：${gap} ms。${gap < cueMs ? '命中名义上提前 '+(cueMs-gap).toFixed(1)+' ms。' : '命中不早于名义反馈时刻。'}`);
    $('clip-duration').textContent = say(`${asset.frames} preview frames / ${number('fps')} FPS = ${(asset.frames/number('fps')).toFixed(3)} s per playback.`,`${asset.frames} 预览帧 ÷ ${number('fps')} FPS = 每次播放 ${(asset.frames/number('fps')).toFixed(3)} 秒。`);
    $('inspect-value').textContent = `${number('inspect')} / ${asset.frames}`;
  }
  function clearLog() {
    ['current-log','guarded-log'].forEach(id=>$(id).textContent=say('No callback recorded.','尚无回调记录。'));
    ['current-state','guarded-state'].forEach(id=>$(id).textContent=say('Ready','就绪'));
    canvases.forEach(c=>c.dataset.hit='false');
  }
  function begin(now) {
    start=now; restAt=null;
    runs=[false,true].map(guarded=>new window.TimingRun({frames:asset.frames,fps:number('fps'),cue:number('cue')-1,gap:number('gap'),guarded}));
    clearLog();
  }
  function tick(now) {
    if (!running) return;
    const ms=now-start;
    const states=runs.map(r=>r.step(ms));
    draw(states.map(s=>s.displayFrame));
    states.forEach((s,i)=>{
      const key=i?'guarded':'current';
      $(key+'-state').textContent = s.hitAt!==null ? say('Hit','命中') : s.cueAt!==null ? (i?say('Cue selected','已选反馈帧'):say('Marker passed','已过标记')) : say('Warning','预警');
      canvases[i].dataset.hit=String(s.hitAt!==null);
      const fmt=n=>n===null?'—':n.toFixed(1)+' ms';
      let tail='';
      if(s.hitAt!==null&&s.cueAt!==null) tail=s.hitAt<s.cueAt?say(' • hit before cue','；命中早于反馈'):s.hitAt===s.cueAt?say(' • same callback','；同一次回调'):say(' • hit after cue','；命中晚于反馈');
      $(key+'-log').textContent=say(`Cue ${fmt(s.cueAt)} / Hit ${fmt(s.hitAt)}`,`反馈 ${fmt(s.cueAt)} / 命中 ${fmt(s.hitAt)}`)+tail;
    });
    if(states.every(s=>s.ended&&s.hitAt!==null) && restAt===null)restAt=now;
    const done=restAt!==null && now-restAt>=500;
    if(done){
      if($('loop').checked){begin(now);}
      else {stop(say('Run finished. Read the callback log below each preview.','本次完成。请阅读两幅预览下的回调记录。'));return;}
    }
    raf=requestAnimationFrame(tick);
  }
  async function selectAsset() {
    stop(); ready=false; $('play').disabled=true;
    const token=++serial;
    asset=assets.find(a=>a.id===$('effect').value);
    $('cue').max=asset.frames; $('cue').value=asset.cue+1;
    $('inspect').max=asset.frames; $('inspect').value=25;
    $('fallback').src=base+'assets/'+asset.id+'-poster.webp';
    $('fallback').alt=say(names[asset.id]+' video-derived preview, frame 25.',names[asset.id]+'视频转帧预览，第 25 帧。');
    $('fallback').hidden=false;canvases.forEach(c=>c.hidden=true);
    summary();clearLog();
    $('announce').textContent=say('Loading the small preview…','正在载入小预览……');
    const next=new Image(); next.src=base+asset.atlas;
    try {
      await next.decode(); if(token!==serial)return;
      image=next;ready=true;
      $('fallback').hidden=true; canvases.forEach(c=>c.hidden=false);
      draw(number('inspect')-1);$('play').disabled=false;
      $('announce').textContent=say('Ready. Playback starts only when you press Run.','已就绪。点击“运行”才会播放。');
    } catch(e) {
      if(token!==serial)return;
      ready=false;canvases.forEach(c=>c.hidden=true);$('fallback').hidden=false;
      $('announce').textContent=say('Preview could not load. The static frame and measurements remain available.','预览未能载入，仍可查看静帧与测量说明。');
    }
  }
  $('effect').addEventListener('change',selectAsset);
  settings.filter(x=>x!=='effect').forEach(id=>$(id).addEventListener('input',()=>{
    stop(say('Settings changed. Run again.','设置已改变，请重新运行。'));
    $('cue').value=Math.min(asset.frames,Math.max(1,Math.round(number('cue')||1)));
    summary();clearLog();if(ready)draw(number('inspect')-1);
  }));
  $('inspect').addEventListener('input',()=>{stop();summary();if(ready)draw(number('inspect')-1);});
  $('use-frame').addEventListener('click',()=>{stop(say('Cue changed. Run again.','反馈帧已改变，请重新运行。'));$('cue').value=$('inspect').value;summary();clearLog();});
  $('play').addEventListener('click',()=>{if(!ready)return;stop();running=true;begin(performance.now());$('play').disabled=true;$('stop').disabled=false;$('announce').textContent=say('Running. Warning starts at zero.','运行中，预警从零时刻开始。');raf=requestAnimationFrame(tick);});
  $('stop').addEventListener('click',()=>stop(say('Stopped. Inspect a frame or run again.','已停止，可检查帧或再次运行。')));
  $('preset').addEventListener('click',()=>{stop();$('gap').value=80;$('fps').value=12;$('cue').value=9;summary();clearLog();});
  $('loop').addEventListener('change',()=>{if(running)stop(say('Playback mode changed. Run again.','播放模式已改变，请重新运行。'));});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)stop(say('Stopped while the tab was hidden. Run again when ready.','标签页隐藏时已停止，返回后可重新运行。'));});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('announce').textContent=say('Reduced motion: no autoplay; use Inspect frame for a still view.','已开启减少动态：不会自动播放，可用检查帧查看静态画面。');
  selectAsset();
})();
