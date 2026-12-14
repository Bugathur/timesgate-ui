// GIF delays are whole centiseconds. Round boundaries, never individual delays.
const fps = 33;
const framesFor = ms => Math.round(ms * fps / 1000);
const cycleFrames = framesFor(5000);
const delay = i => 10 * (Math.round((i + 1) * 100 / fps) - Math.round(i * 100 / fps));
module.exports = {fps, framesFor, cycleFrames, delay};
