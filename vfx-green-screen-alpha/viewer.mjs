import { FRAME_COUNT, TILE, clampFrame, sourceRect, playbackFrame, createLoadGate } from './lab.mjs';

const root = document.querySelector('[data-alpha-lab]');
const locale = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
const words = {
  en: { load: 'Load frame comparison', loading: 'Loading preview frames…', ready: 'Ready. Frame images stay in this browser; no upload occurs.', error: 'Preview could not load. Try again; the still comparison and measurements remain available.', play: 'Play from here', pause: 'Pause', video: 'Load 320px source video', videoError: 'Video could not load. The frame comparison remains available.', budget: 'Both effects together: under 2 MB of preview media. Nothing animated loads until requested.' },
  zh: { load: '加载逐帧对照', loading: '正在加载预览帧…', ready: '已就绪。逐帧查看在本浏览器内进行，不上传文件。', error: '预览加载失败，请重试；仍可查看静态对照和测量记录。', play: '从当前帧播放', pause: '暂停', video: '加载 320px 原片预览', videoError: '视频加载失败，仍可使用逐帧对照。', budget: '两段样例的全部预览素材合计低于 2 MB；动态素材按需加载。' }
}[locale];
const sample = root.querySelector('#sample');
const slider = root.querySelector('#frame');
const frameLabel = root.querySelector('#frame-label');
const load = root.querySelector('#load');
const play = root.querySelector('#play');
const previous = root.querySelector('#previous');
const next = root.querySelector('#next');
const status = root.querySelector('#status');
const poster = root.querySelector('#poster');
const fallback = root.querySelector('#fallback');
const stages = root.querySelector('#stages');
const rawCanvas = root.querySelector('#raw');
const alphaCanvas = root.querySelector('#alpha');
const rawContext = rawCanvas.getContext('2d');
const alphaContext = alphaCanvas.getContext('2d');
const video = root.querySelector('video');
const videoLoad = root.querySelector('#video-load');
const videoStatus = root.querySelector('#video-status');
const background = root.querySelector('#background');
const mediaRoot = root.dataset.mediaRoot;
const cache = new Map();
const gate = createLoadGate();
let loaded = null;
let frame = 53;
let playing = false;
let animationId = null;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}
function stop() {
  playing = false;
  if (animationId !== null) cancelAnimationFrame(animationId);
  animationId = null;
  play.textContent = words.play;
  play.setAttribute('aria-pressed', 'false');
}
function render(value) {
  frame = clampFrame(value);
  slider.value = String(frame);
  frameLabel.value = `${frame} / ${FRAME_COUNT - 1}  (${(frame / 24).toFixed(3)} s)`;
  if (!loaded) return;
  const rect = sourceRect(frame);
  for (const [context, image] of [[rawContext, loaded[0]], [alphaContext, loaded[1]]]) {
    context.clearRect(0, 0, TILE, TILE);
    context.imageSmoothingEnabled = false;
    context.drawImage(image, ...rect, 0, 0, TILE, TILE);
  }
}
function resetVideo() {
  video.pause();
  video.removeAttribute('src');
  video.poster = `${mediaRoot}/${sample.value}-source-still.webp`;
  video.load();
  video.hidden = true;
  videoLoad.hidden = false;
  videoLoad.disabled = false;
  videoStatus.textContent = '';
}
function resetSample() {
  stop();
  gate.next();
  loaded = null;
  frame = 53;
  stages.hidden = true;
  fallback.hidden = false;
  poster.src = `${mediaRoot}/${sample.value}-poster.webp`;
  poster.alt = locale === 'zh' ? '同一帧左侧为绿幕原片，右侧为深底去绿结果' : 'The same frame: green source on the left, keyed result on a dark background on the right';
  load.disabled = false;
  load.textContent = words.load;
  for (const control of [slider, play, previous, next]) control.disabled = true;
  status.textContent = words.budget;
  resetVideo();
  render(frame);
}
load.addEventListener('click', async () => {
  const id = sample.value;
  const ticket = gate.next();
  load.disabled = true;
  load.textContent = words.loading;
  status.textContent = words.loading;
  try {
    if (!cache.has(id)) {
      cache.set(id, Promise.all([
        loadImage(`${mediaRoot}/${id}-source-frames.jpg`),
        loadImage(`${mediaRoot}/${id}-alpha-frames.webp`)
      ]));
    }
    const images = await cache.get(id);
    if (!gate.isCurrent(ticket)) return;
    if (images.some(image => image.naturalWidth !== TILE * 12 || image.naturalHeight !== TILE * 9)) throw new Error('Unexpected atlas dimensions');
    loaded = images;
    stages.hidden = false;
    fallback.hidden = true;
    load.textContent = words.load;
    load.disabled = true;
    for (const control of [slider, play, previous, next]) control.disabled = false;
    status.textContent = words.ready;
    render(frame);
  } catch {
    cache.delete(id);
    if (!gate.isCurrent(ticket)) return;
    load.disabled = false;
    load.textContent = words.load;
    status.textContent = words.error;
  }
});
sample.addEventListener('change', resetSample);
slider.addEventListener('input', () => { stop(); render(slider.value); });
previous.addEventListener('click', () => { stop(); render(frame - 1); });
next.addEventListener('click', () => { stop(); render(frame + 1); });
background.addEventListener('change', () => { stages.dataset.background = background.value; });
play.addEventListener('click', () => {
  if (playing) { stop(); return; }
  if (!loaded) return;
  if (frame >= FRAME_COUNT - 1) render(0);
  const initialFrame = frame;
  const started = performance.now();
  playing = true;
  play.textContent = words.pause;
  play.setAttribute('aria-pressed', 'true');
  const tick = now => {
    if (!playing) return;
    const current = playbackFrame(initialFrame, now - started);
    render(current.frame);
    if (current.ended) stop();
    else animationId = requestAnimationFrame(tick);
  };
  animationId = requestAnimationFrame(tick);
});
videoLoad.addEventListener('click', () => {
  videoLoad.disabled = true;
  videoLoad.hidden = true;
  video.src = `${mediaRoot}/${sample.value}-source-320.mp4`;
  video.hidden = false;
  video.load();
  // Loading is opt-in. Playback still requires the native video control.
});
video.addEventListener('error', () => {
  videoStatus.textContent = words.videoError;
  videoLoad.hidden = false;
  videoLoad.disabled = false;
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); video.pause(); } });
document.querySelectorAll('[data-inspect]').forEach(button => button.addEventListener('click', () => {
  const [id, selectedFrame] = button.dataset.inspect.split(':');
  if (!['fire', 'ice'].includes(id)) return;
  sample.value = id;
  resetSample();
  render(selectedFrame);
  load.click();
  root.scrollIntoView({ block: 'start', behavior: 'instant' });
}));
resetSample();
