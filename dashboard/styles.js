// Background, text, secondary, track, active, healthy, error, warning, secondary accent.
const styles = {
  'Matrix Rain': ['mono','000903 caffd7 81eb99 104329 44eec8 46ff55 ff6460 ffdb54 a4ff73'],
  'Cyberpunk': ['sans','100725 fff829 52eefc 38234e 12f5ff 64ff91 ff4365 ffc829 ff4ad7'],
  'Warhammer Gothic': ['serif','190f10 ffe6ac edc17d 54312b 8bd5ef 83dd89 ff5353 ffbb39 e195ce'],
  'Outrun': ['sans','1c0939 ffe9f8 ffa29a 53225d 4ae5ff 4affbd ff585d ffd063 ff5cbb'],
  'Blueprint': ['mono','06317d f7fcff b7e3ff 295899 5ce8ff 76ffb5 ff7874 ffe457 f1c0ff'],
  'Sakura': ['serif','fff0f2 471830 864064 e3c6d6 005c86 007353 bb103b 9e5500 9b2278'],
  'Lunar Station': ['mono','0b1019 f0f4fc bdc7da 2d3747 ff9340 66e3aa ff505b fde565 aabaff'],
  'Deep Sea': ['sans','001a26 d5ffff 72cfd6 104457 39caff 3cf9a0 ff7575 ffe361 9f99ff'],
  'Amber CRT': ['mono','160b00 ffcc5a f5a139 542906 ffa434 9fea72 ff5134 ffe763 ffe0a1'],
  'Game Pocket': ['mono','d1e392 152d23 365328 9ab864 164961 195c26 9e1735 865000 613964']
};
const palettes = Object.fromEntries(Object.entries(styles).map(([name,[,colors]]) =>
  [name,colors.split(' ').map(value=>'#'+value)]));

function backdrop(theme,box,phase) {
  function pixel(x,y,rows,color) {
    rows.forEach((row,j)=>[...row].forEach((v,i)=>{ if(v==='1') box(x+i,y+j,1,1,color); }));
  }
  function star(x,y,c) { box(x-2,y,5,1,c); box(x,y-2,1,5,c); }
  switch(theme) {
    case 'Matrix Rain':
      for(let x=1;x<128;x+=6) {
        const head=(x*47+phase*16)%128;
        for(let j=0;j<13;j++) {
          const y=(head+128-j*7)%128;
          const seed=x*23+j*41;
          for(let k=0;k<15;k++) if ((seed*137) & (1<<k))
            box(x+k%3,y+Math.floor(k/3),1,1,j===0?'#146037':j<5?'#09391b':'#05230f');
        }
      }
      break;
    case 'Cyberpunk':
      for(let i=0;i<4;i++){
        box(89+i,i,39-i,1,'#ffec12'); box(0,127-i,25-i,1,'#ff32be');
        box(82+i,i,3,1,'#18eaff'); box(30-i,127-i,3,1,'#18eaff');
      }
      for(let j=0;j<7;j++) box(125,27+j*12,3,7,j===Math.floor(phase)?'#ffee00':'#70225c');
      box(0,0,2,70,'#19faff'); box(0,74,2,10,'#19faff');
      break;
    case 'Warhammer Gothic':
      for(const x of [0,124]) {
        box(x,0,4,128,'#73242a'); box(x+1,0,1,128,'#c28b45');
        for(const y of [5,64,122]) star(x+1,y,'#ffdb85');
      }
      for(let i=0;i<4;i++) {
        box(11+i*3,0,106-i*6,1,'#a87544');
        box(46+i*3,i+1,36-i*6,1,'#8e2924');
      }
      pixel(59,1,['100010001','011111110','001111100','000101000','000010000','000010000'],'#ffdd8b');
      box(4,127,120,1,'#bb864a');
      break;
    case 'Outrun':
      for(let j=0;j<54;j++){
        const w=Math.round(Math.sqrt(27**2-(j-27)**2));
        if(j<24 || j%6<4)box(96-w,20+j,w*2,1,j<18?'#833951':j<34?'#72204b':'#761a64');
      }
      for(let j=0;j<52;j++){
        if([0,4,10,19,32,49].includes(j)) box(0,76+j,128,1,'#622052');
        for(let i=-6;i<=6;i++) box(64+i*(5+j*.35),76+j,1,1,'#4b175d');
      }
      break;
    case 'Blueprint':
      for(let i=0;i<128;i+=8){
        box(i,0,1,128,'#103f88'); box(0,i,128,1,'#103f88');
        box(i,0,1,i%32?2:4,'#7cbbeb'); box(0,i,i%32?2:4,1,'#7cbbeb');
      }
      for(const x of [4,123]) for(const y of [4,123]) star(x,y,'#86cff9');
      break;
    case 'Sakura':
      for(let j=0;j<22;j++){
        const x=(j*31+91)%126,y=(j*57+phase*16)%128;
        pixel(x,y,['011','111','110'],'#f6cdda');
      }
      for(let i=0;i<22;i++)box(106+i,4-Math.floor(i/6),2,1,'#ac6376');
      for(const [x,y] of [[109,2],[119,1],[126,8],[2,119]])
        pixel(x-3,y-3,['0010100','0011100','1111111','0111110','0011100','0110110'],'#ee84a6');
      break;
    case 'Lunar Station':
      for(let i=0;i<65;i++) box((i*73)%127,(i*i*3)%127,1,1,'#4e576b');
      for(let j=0;j<32;j++){
        const w=Math.round(Math.sqrt(256-(j-16)**2));
        box(98-w,39+j,w*2,1,'#313e54');
        box(103-w,39+j,Math.max(0,w*2-5),1,'#172232');
      }
      for(let i=0;i<5;i++) box(6+i*6,1,4,2,'#ff9340');
      star(83,27,'#8797ad');star(120,76,'#8797ad');
      break;
    case 'Deep Sea':
      for(let j=0;j<5;j++)for(let x=0;x<128;x+=2)
        box(x,106+j*5+3*Math.sin((x+j*5)/8+phase*Math.PI/4),2,2,'#073c4b');
      for(let i=0;i<10;i++) pixel(94+i*23%32,(i*39+128-phase*16)%128,
        ['0110','1001','1001','0110'],'#166076');
      break;
    case 'Amber CRT':
      for(let y=0;y<128;y+=3) box(0,y,128,1,'#391900');
      for(const x of [1,126]) box(x,7,1,114,'#a55a15');
      for(const y of [1,126]) box(7,y,114,1,'#a55a15');
      break;
    case 'Game Pocket':
      for(let x=0;x<128;x+=4)for(let y=0;y<128;y+=4)box(x,y,1,1,'#b4ce7e');
      for(const y of [0,126])for(let x=0;x<128;x+=4)box(x,y,4,2,x%8?'#365328':'#91ac57');
      break;
  }
}
module.exports={styles,palettes,backdrop};
