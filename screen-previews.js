// Persist only artwork from accepted uploads. No device requests or cloud guesses.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {attachment}=require('./pixel-upload');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { GIFEncoder, quantize, applyPalette } = require('gifenc');
const flatten = payload => Array.isArray(payload) ? payload.flatMap(flatten) : payload?.Command === 'Draw/CommandList' ? payload.CommandList.flatMap(flatten) : [payload];
function targets(command) {
  if(command[attachment])return command.LcdIndex.flatMap((on,i)=>on?[i]:[]);
  if (Array.isArray(command.LcdArray)) return command.LcdArray.flatMap((on,i) => on ? [i] : []);
  return Number.isInteger(command.LcdIndex) ? [command.LcdIndex] : [0,1,2,3,4];
}
function createPreviewStore(root) {
  async function capture(unit, payload) {
    const result = {}, frames = new Map();
    for (const command of flatten(payload)) {
      const screens = targets(command);
      if(command[attachment]) for(const screen of screens) {
        frames.set(screen,[{PicOffset:0,PicData:command[attachment].first.toString('base64')}]);
      }
      else if (command.Command === 'Draw/SendHttpGif' && command.PicData) for (const screen of screens) {
        if (!frames.has(screen)) frames.set(screen, []);
        frames.get(screen).push(command);
      }
      else if (command.Command === 'Device/PlayGif') for (const screen of screens) result[screen] = { kind:'media', url:command.FileName?.[0] };
      else if (/^Channel\/(SetClockSelectId|Set5LcdWholeClockId)$/.test(command.Command)) for (const screen of screens) result[screen] = { kind:'clock', clockId:command.ClockId, whole:command.Command==='Channel/Set5LcdWholeClockId', screen };
      else if (command.Command === 'Draw/SendHttpItemList') for (const screen of screens) result[screen] = { kind:'native', document:command };
    }
    for (const [screen, packets] of frames) {
      packets.sort((a,b) => a.PicOffset-b.PicOffset);
      let bytes, extension = 'jpg';
      if (packets.length === 1) bytes = Buffer.from(packets[0].PicData,'base64');
      else {
        extension = 'gif'; const gif = GIFEncoder(), canvas = createCanvas(128,128), ctx = canvas.getContext('2d');
        for (const packet of packets) {
          ctx.drawImage(await loadImage(Buffer.from(packet.PicData,'base64')),0,0,128,128);
          const rgba = ctx.getImageData(0,0,128,128).data, palette = quantize(rgba,256);
          gif.writeFrame(applyPalette(rgba,palette),128,128,{palette,delay:packet.PicSpeed || 100,repeat:0});
        }
        gif.finish(); bytes = Buffer.from(gif.bytes());
      }
      const name = crypto.createHash('sha256').update(unit).digest('hex').slice(0,16)+'-'+screen+'.'+extension;
      fs.mkdirSync(root,{recursive:true}); fs.writeFileSync(path.join(root,name)+'.tmp',bytes); fs.renameSync(path.join(root,name)+'.tmp',path.join(root,name));
      result[screen] = { kind:'media', url:'/uploads/screen-previews/'+name+'?v='+crypto.createHash('sha256').update(bytes).digest('hex').slice(0,16) };
    }
    return result;
  }
  return { capture };
}
module.exports = { createPreviewStore, targets, flatten };
