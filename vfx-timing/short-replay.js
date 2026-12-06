/* Optional local media only. The main timing experiment has its own controller. */
(function () {
  'use strict';
  const video = document.getElementById('short-preview');
  const button = document.getElementById('short-preview-load');
  const panel = document.getElementById('short-preview-details');
  const status = document.getElementById('short-preview-status');
  if (!video || !button || !panel || !status) return;
  const zh = document.documentElement.lang === 'zh-CN';
  const words = (en, cn) => zh ? cn : en;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let loaded = false;
  let busy = false;
  video.muted = true;
  video.loop = !motion.matches;
  if (motion.matches) {
    button.textContent = words('Load the still preview', '载入静帧预览');
    status.textContent = words('Reduced motion: first click loads only; looping is off. Play once with the video controls or the button.', '已开启减少动态：首次点击仅载入，循环关闭。可通过视频控件或按钮单次播放。');
  }
  button.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    button.disabled = true;
    try {
      if (!loaded) {
        // No video src/source is present before this explicit user action.
        video.src = video.getAttribute('data-src');
        video.load();
        loaded = true;
        if (motion.matches) {
          button.textContent = words('Play once', '单次播放');
          status.textContent = words('Loaded and paused. Looping is off.', '已载入并暂停，循环关闭。');
          return;
        }
      }
      video.loop = !motion.matches;
      await video.play();
      status.textContent = motion.matches
        ? words('Playing once. Use Pause to stop.', '正在单次播放，可用暂停控件停止。')
        : words('Playing the silent 0.5x replay in a loop. Use Pause to stop.', '正在循环播放无声 0.5 倍回放，可用暂停控件停止。');
      button.textContent = words('Play replay', '播放回放');
    } catch (_) {
      status.textContent = words('Playback did not start. Use the video Play control or try the button again.', '未能开始播放，请使用视频播放控件或重试按钮。');
    } finally {
      busy = false;
      button.disabled = false;
    }
  });
  const pause = () => {
    video.pause();
    if (loaded) status.textContent = words('Paused. Playback resumes only on request.', '已暂停，仅在手动操作后恢复播放。');
  };
  panel.addEventListener('toggle', () => { if (!panel.open) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  motion.addEventListener('change', () => {
    video.loop = !motion.matches;
    if (motion.matches) {
      pause();
      button.textContent = words(loaded ? 'Play once' : 'Load the still preview', loaded ? '单次播放' : '载入静帧预览');
    }
  });
})();
