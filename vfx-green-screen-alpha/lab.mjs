export const FRAME_COUNT = 107;
export const FPS = 24;
export const TILE = 128;
export const COLUMNS = 12;
export function clampFrame(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(number))) : 0;
}
export function sourceRect(frame) {
  const index = clampFrame(frame);
  return [(index % COLUMNS) * TILE, Math.floor(index / COLUMNS) * TILE, TILE, TILE];
}
export function playbackFrame(startFrame, elapsedMs) {
  const next = clampFrame(startFrame) + Math.floor(Math.max(0, elapsedMs) * FPS / 1000);
  return { frame: clampFrame(next), ended: next >= FRAME_COUNT };
}
export function createLoadGate() {
  let current = 0;
  return { next: () => ++current, isCurrent: ticket => current === ticket };
}
