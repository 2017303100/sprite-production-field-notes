// The fixture uses three warm shades surrounded by a dark metal cage.
const doc = document;
const ref = doc.getElementById('lamp-original');
const candidate = doc.getElementById('lamp-candidate');
const fileInput = doc.getElementById('lamp-file');
const status = doc.getElementById('lamp-result');
const label = doc.getElementById('lamp-candidate-name');
let pending = 0;

function locateLamp(image) {
  const maxSide = 256;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = doc.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const {width, height} = canvas;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const mask = new Uint8Array(width * height);
  let transparent = false;
  for (let i = 0; i < mask.length; i++) {
    const offset = i * 4;
    const r = pixels[offset], g = pixels[offset + 1], b = pixels[offset + 2], a = pixels[offset + 3];
    if (a < 16) transparent = true;
    if (a >= 160 && r >= 210 && g >= 120 && r - g >= 8 && g - b >= 30) mask[i] = 1;
  }
  if (!transparent) return {state:'opaque'};

  const groups = [];
  const queue = new Int32Array(mask.length);
  function enqueue(index, tail) {
    if (mask[index] !== 1) return tail;
    mask[index] = 0;
    queue[tail] = index;
    return tail + 1;
  }
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    let tail = enqueue(i, 0), sumX = 0, sumY = 0, left = width, right = -1;
    for (let head = 0; head < tail; head++) {
      const pos = queue[head], x = pos % width, y = Math.floor(pos / width);
      sumX += x + 0.5;
      sumY += y + 0.5;
      left = Math.min(left, x);
      right = Math.max(right, x);
      if (x > 0) tail = enqueue(pos - 1, tail);
      if (x + 1 < width) tail = enqueue(pos + 1, tail);
      if (y > 0) tail = enqueue(pos - width, tail);
      if (y + 1 < height) tail = enqueue(pos + width, tail);
    }
    if (tail >= 3) groups.push({area:tail,x:sumX / tail / width,y:sumY / tail / height,left:left / width,right:(right+1) / width});
  }
  groups.sort((a, b) => b.area - a.area);
  const largest = groups[0];
  if (!largest) return {state:'missing'};
  if (groups[1] && groups[1].area >= largest.area * 0.30) return {state:'multiple'};
  if (Math.abs(largest.x - 0.5) <= 0.08 || (largest.left <= 0.5 && largest.right >= 0.5)) {
    return {state:'center', y:largest.y, x:largest.x};
  }
  return {state:'found', side:largest.x < 0.5 ? 'left' : 'right', x:largest.x, y:largest.y};
}

function percentage(fraction) {
  return (fraction * 100).toFixed(1) + '%';
}

const original = ref.decode().then(() => locateLamp(ref)).catch(() => null);
original.then(result => {
  doc.getElementById('lamp-reference-readout').textContent = result?.state === 'found'
    ? 'Screen ' + result.side + ' · ' + percentage(result.x) + ' from left, ' + percentage(result.y) + ' from top.'
    : 'Original reference could not be measured.';
});

function describe(result, baseline) {
  const reasons = {
    opaque:'Uncertain — no fully transparent background was detected. Choose a transparent PNG frame.',
    missing:'Uncertain — no connected patch of Signal Bot’s lamp colors was detected.',
    multiple:'Uncertain — multiple sizable amber areas could be the lamp. Inspect the two pictures by eye.'
  };
  if (reasons[result.state]) return reasons[result.state];
  if (result.state === 'center') return 'Uncertain side — the amber patch is near or spans the center. Its center is ' + percentage(result.y) + ' from the top.';
  let message = 'Screen ' + result.side + '. Lamp-colored patch center: ' + percentage(result.x) + ' from left, ' + percentage(result.y) + ' from top.';
  if (baseline?.state !== 'found') return message;
  const shift = (result.y - baseline.y) * 100;
  message += result.side === baseline.side ? ' Same screen side as the original.' : ' Opposite screen side to the original.';
  return message + (Math.abs(shift) < 1
    ? ' At the same height within one percentage point.'
    : ' ' + Math.abs(shift).toFixed(1) + ' percentage points ' + (shift < 0 ? 'higher' : 'lower') + ' on the canvas.');
}

async function checkedFile(file) {
  if (file.size > 16 * 1024 * 1024) throw new Error('Choose a PNG of 16 MiB or less.');
  const bytes = new Uint8Array(await file.slice(0, 24).arrayBuffer());
  const prefix = [137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82];
  if (bytes.length < 24 || !prefix.every((b, i) => bytes[i] === b)) throw new Error('Choose a valid PNG image.');
  const header = new DataView(bytes.buffer);
  const w = header.getUint32(16), h = header.getUint32(20);
  if (!w || !h || w > 4096 || h > 4096) throw new Error('Choose a PNG between 1 and 4,096 pixels per side.');
  return URL.createObjectURL(file);
}

let currentObjectURL = null;
async function inspect(sample, file) {
  const id = ++pending;
  let src;
  status.textContent = 'Reading image…';
  label.textContent = file ? file.name : sample.label;
  candidate.hidden = true;
  candidate.removeAttribute('src');
  if (currentObjectURL) URL.revokeObjectURL(currentObjectURL);
  currentObjectURL = null;
  try {
    src = file ? await checkedFile(file) : sample.url;
    const picture = new Image();
    picture.src = src;
    await picture.decode().catch(() => { throw new Error('Could not decode this PNG. Try exporting the frame again.'); });
    const result = locateLamp(picture);
    const baseline = await original;
    if (id !== pending) return;
    candidate.src = src;
    candidate.hidden = false;
    if (file) currentObjectURL = src;
    status.textContent = describe(result, baseline);
  } catch (error) {
    if (id === pending) status.textContent = error.message;
  } finally {
    if (file && src && currentObjectURL !== src) URL.revokeObjectURL(src);
  }
}
doc.getElementById('lamp-samples').addEventListener('click', event => {
  const target = event.target.closest('button[data-src]');
  if (!target) return;
  fileInput.value = '';
  inspect({url:target.dataset.src, label:target.textContent});
});
fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) inspect(null, fileInput.files[0]);
});
doc.getElementById('lamp-controls').hidden = false;
