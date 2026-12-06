/* Pure timing model shared by the page and the Node checks. */
(function (root) {
  'use strict';
  class TimingRun {
    constructor({frames, fps, cue, gap, guarded}) {
      if (!Number.isInteger(frames) || frames < 1 || !Number.isFinite(fps) || fps <= 0 || !Number.isInteger(cue) || cue < 0 || cue >= frames || !Number.isFinite(gap) || gap < 0) throw new RangeError('Invalid timing settings');
      Object.assign(this, {frames, fps, cue, gap, guarded});
      this.cueAt = null; this.hitAt = null; this.last = -1;
    }
    step(ms) {
      if (!Number.isFinite(ms) || ms < 0 || ms < this.last) throw new RangeError('Clock must not go backward');
      this.last = ms;
      const frame = Math.min(this.frames - 1, Math.floor(ms * this.fps / 1000));
      const events = [];
      // Check hit before recording this callback's cue. Guarded hits therefore
      // require a strictly later callback, even after a long scheduling stall.
      if (this.hitAt === null && ms >= this.gap && (!this.guarded || (this.cueAt !== null && ms > this.cueAt))) {
        this.hitAt = ms; events.push('hit');
      }
      if (this.cueAt === null && frame >= this.cue) { this.cueAt = ms; events.push('cue'); }
      // On a stall, explicitly select the nominated pose on the guarded side
      // instead of silently skipping it. Monitor presentation remains unknown.
      const displayFrame = this.guarded && events.includes('cue') ? this.cue : frame;
      return {frame, displayFrame, events, cueAt:this.cueAt, hitAt:this.hitAt, ended:ms >= this.frames * 1000 / this.fps};
    }
  }
  if (typeof module !== 'undefined') module.exports = {TimingRun};
  else root.TimingRun = TimingRun;
})(typeof window === 'undefined' ? globalThis : window);
