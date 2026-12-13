// A single budget for the entire catalogue, including the comparison view.
// The canvas itself caches its last frame. Recycle offscreen backing stores.
function themePreviews(renderer) {
  const visible=new Set(), recent=new Set(), frames=new WeakMap();
  const observer=new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      if (!target.isConnected) continue;
      if (isIntersecting) {
        recent.delete(target);
        visible.add(target);
      } else if (visible.delete(target)) {
        recent.add(target);
        if (recent.size>30) {
          const first=recent.values().next().value;
          recent.delete(first);
          first.width=0;
          frames.delete(first);
        }
      }
    }
    wake();
  });
  let data={}, revision=0, paused=false, running=false, raf, timer, start=performance.now(), elapsed=0;
  let modal=false;
  function clear() {
    observer.disconnect();
    observer.takeRecords();
    visible.clear();
    recent.clear();
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    raf=timer=0;
  }
  function observe(root) {
    clear();
    modal=root.matches('dialog');
    for (const canvas of root.querySelectorAll('canvas')) observer.observe(canvas);
  }
  function wake() {
    clearTimeout(timer);
    if (running && !document.hidden && !raf && visible.size) raf=requestAnimationFrame(render);
  }
  function render(now) {
    raf=0;
    if (!running || document.hidden) return;
    if (!paused) elapsed=now-start;
    const deadline=performance.now()+7;
    let more=false, animated=false;
    // Rotate completed work to the tail so slower devices cannot starve the last row.
    const completed=[];
    for (const canvas of visible) {
      const {id,theme}=canvas.dataset;
      const sample=data[id];
      const duration=(sample?.seconds || 0)*1000;
      const page=duration ? Math.floor(elapsed/duration)%sample.slides.length : 0;
      const slide=sample?.rows?.length===0 ? null : sample?.slides?.[page] || sample;
      const scene=renderer.timing(id,theme);
      const time=duration ? elapsed%duration : elapsed;
      const frame=slide && scene.period ? Math.floor(time/(scene.moving ? 100 : scene.delay)) : 0;
      const key=[revision,page,frame].join('/');
      animated ||= !!(slide && (scene.period || duration));
      const old=frames.get(canvas);
      if (paused && old?.revision===revision) continue;
      if (old?.key===key || (old?.revision===revision && old.page===page && now-old.at<95)) continue;
      if (performance.now()>deadline) { more=true; break; }
      if (!canvas.width) canvas.width=128;
      const g=canvas.getContext('2d');
      g.clearRect(0,0,128,128);
      if (slide) renderer.drawFrame(canvas,id,slide,theme,time);
      else {
        g.fillStyle='#a5afc0';
        g.font='12px sans-serif';
        g.fillText('Нет данных',26,68);
      }
      frames.set(canvas,{key,revision,page,at:now});
      completed.push(canvas);
    }
    for (const canvas of completed) { visible.delete(canvas); visible.add(canvas); }
    if (more) wake();
    else if (!paused && animated) timer=setTimeout(wake,modal?80:90);
  }
  document.addEventListener('visibilitychange',wake);
  return {
    observe, clear,
    setData(value) {
      if (JSON.stringify(value)===JSON.stringify(data)) return;
      data=value;
      revision++;
      wake();
    },
    run(value) { running=value; if (running) wake(); else clear(); },
    pause(value) {
      if (paused && !value) start=performance.now()-elapsed;
      paused=value;
      wake();
    }
  };
}
