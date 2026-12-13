if (id === 'uptime') {
  if (!sample('rows',0,'name')) tx('НЕТ САЙТОВ',64,64,15,grey,120);
  times(5,i=>{
    const x=13+i*25.5;
    const state=sample('rows',i,'state');
    if (sample('rows',i,'name')) {
      const hue=state==='up'?mint:state==='down'?red:state==='warn'?gold:grey;
      tx(sample('rows',i,'name'),x,8,10,W,24);
      times(14,j=>{
        const item=sample('rows',i,'history',j);
        rect(x-6,17+j*4,12,3,item==='up'?mint:item==='warn'?gold:item==='down'?red:grey);
      });
      const flap=sin(q*2+i);
      const y=state==='up'?95+8*sin(q+i):state==='down'?115:101+2*flap;
      path(E,2,x,73,x,y);
      translate(x,y);
      const span=state==='up'?12:state==='warn'?9:5;
      times(2,k=>{
        const s=k*2-1;
        const tip=state==='down'?-18:-7+9*flap;
        poly(hue,0,0,s*span,tip,s*span,tip+8,s*8,tip+6,s*6,7,0,4);
        poly(D,0,0,s*span,tip,s*5,2);
        poly(hue,s*6,0,s*5,11,0,5);
      });
      oval(0,0,5,9,hue);
      dot(0,5,5,B);
      dot(-2,6,1.3,F);
      dot(2,6,1.3,F);
      translate(-x,-y);
    }
  });
} else {
  translate(w/2,0);
  times(2,k=>{
    const s=k*2-1;
    const h=r*(0.2+level*0.7)*sin(q);
    poly(color,0,0,s*w*0.49,h,s*w*0.42,h+r*0.55,s*w*0.3,h+r*0.3,0,r*0.6);
    poly(D,0,0,s*w*0.49,h,0,r*0.25);
    poly(color,0,0,s*w*0.13,-r*0.75,s*w*0.11,0);
  });
  dot(0,0,r*0.46,color);
  dot(-r*0.2,0,r*0.1,K);
  dot(r*0.2,0,r*0.1,K);
}
