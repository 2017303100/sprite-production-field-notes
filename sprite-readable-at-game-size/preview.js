const pick = document.querySelector('#pick');
const statusText = document.querySelector('#status');
const silhouette = document.querySelector('#sil');
const backdrop = document.querySelector('#dark');
const tray = document.querySelector('#tray');
const sample = document.querySelector('.intro img');
const workspace = document.querySelector('#workspace');
const entry = new URLSearchParams(window.location.search).get('from');
if (workspace && entry === 'youtube-tutorial') {
  const destination = new URL(workspace.href);
  destination.searchParams.set('utm_source', 'fs261203am_yt_reference');
  destination.searchParams.set('utm_medium', 'organic_video');
  workspace.href = destination.href;
}
let current = sample;
let displayName = 'Bell-ringer frog';
let requestNumber = 0;

function render() {
  if (!current.naturalWidth) return;
  tray.classList.toggle('dark', backdrop.checked);
  for (const canvas of tray.querySelectorAll('canvas')) {
    const ctx = canvas.getContext('2d');
    const ratio = Math.min(canvas.width/current.naturalWidth, canvas.height/current.naturalHeight);
    const width = Math.max(1, Math.round(current.naturalWidth * ratio));
    const height = Math.max(1, Math.round(current.naturalHeight * ratio));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(current, Math.floor((canvas.width-width)/2), Math.floor((canvas.height-height)/2), width, height);
    if (silhouette.checked) {
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = backdrop.checked ? '#e9e8d8' : '#17281f';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  statusText.textContent = displayName + ' · source ' + current.naturalWidth + ' × ' + current.naturalHeight + ' px';
}

function restore() {
  requestNumber++;
  pick.value = '';
  current = sample;
  displayName = 'Bell-ringer frog';
  render();
}

pick.addEventListener('change', async () => {
  const file = pick.files[0];
  if (!file) return;
  const version = ++requestNumber;
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 16 * 1024 * 1024) {
    statusText.textContent = 'Choose a PNG, JPEG or WebP image up to 16 MB. The previous preview is still shown.';
    return;
  }
  const objectURL = URL.createObjectURL(file);
  try {
    const candidate = new Image();
    candidate.src = objectURL;
    await candidate.decode();
    if (version !== requestNumber) return;
    current = candidate;
    displayName = file.name;
    render();
  } catch {
    if (version === requestNumber) statusText.textContent = 'The image could not be read. The previous preview is still shown.';
  } finally {
    URL.revokeObjectURL(objectURL);
  }
});

silhouette.addEventListener('change', render);
backdrop.addEventListener('change', render);
document.querySelector('#reset').addEventListener('click', restore);
sample.addEventListener('load', render);
render();
