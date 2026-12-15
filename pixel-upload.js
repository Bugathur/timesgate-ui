const {randomUUID}=require('node:crypto');
// Only internal render jobs can attach a binary file. Never stringify it into JSON.
const attachment=Symbol('JPEG31');
let flag=0;
function pixelCommand(deviceId,screen,clip){
  if(!Number.isSafeInteger(Number(deviceId)) || !Number(deviceId))throw Error('Missing HW402 device ID');
  flag=flag%255+1;
  return {Command:'Draw/PixelLocalHttp',DeviceId:Number(deviceId),AuthorId:0,Flag:flag,
    HeadFileId:'',NickName:'Local',ImageName:'Dashboard',FileName:`image-0-${Date.now()}`,
    LcdIndex:[0,1,2,3,4].map(i=>Number(i===screen)),[attachment]:clip};
}
function multipart(command){
  const boundary=randomUUID(), name=command.FileName, file=command[attachment].file;
  const json=JSON.stringify(command);
  // Match Android's multipart file part: field name and filename are identical.
  const body=Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="json"\r\nContent-Length: ${Buffer.byteLength(json)}\r\n\r\n${json}\r\n`),
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="${name}"\r\nContent-Type: multipart/form-data\r\nContent-Length: ${file.length}\r\n\r\n`),
    file,Buffer.from(`\r\n--${boundary}--\r\n`)
  ]);
  return {headers:{'Content-Type':`multipart/form-data; boundary=${boundary}`},body};
}
module.exports={attachment,pixelCommand,multipart};
