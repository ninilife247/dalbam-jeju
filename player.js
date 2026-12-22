// Silent image sequence. Keep only a short sliding window of decoded frames.
const reelState=new WeakMap()
function startReel(el){
 const old=reelState.get(el)
 if(old)old.stop()
 const cache=new Map(),g=el.getContext('2d'),n=filmFrames.length
 let t0=performance.now(),pausedAt=0,raf,shown=-1,stopped=false
 function frame(i){
  if(!cache.has(i)){const img=new Image();img.decoding='async';img.src=filmFrames[i];cache.set(i,img)}
  return cache.get(i)
 }
 function stop(){stopped=true;cancelAnimationFrame(raf);cache.clear();reelState.delete(el)}
 function draw(){
  if(stopped||!el.isConnected||(!el.closest('dialog[open]')&&el!==vid))return stop()
  const i=Math.floor((performance.now()-t0)/50)%n
  if(i!==shown){
   const im=frame(i)
   if(im.complete&&im.naturalWidth){g.drawImage(im,0,0);shown=i;el.dataset.frame=i}
   for(let j=1;j<=5;j++)frame((i+j)%n)
   for(let k of cache.keys())if((k-i+n)%n>5)cache.delete(k)
  }
  raf=requestAnimationFrame(draw)
 }
 function toggle(){
  if(stopped)return
  if(pausedAt){t0+=performance.now()-pausedAt;pausedAt=0;draw()}
  else{pausedAt=performance.now();cancelAnimationFrame(raf)}
  el.setAttribute('aria-label',pausedAt?'침실 장면 이어보기':'침실 장면 일시정지')
 }
 reelState.set(el,{stop})
 el.onclick=toggle
 el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}}
 el.setAttribute('aria-label','침실 장면 일시정지')
 draw()
}
function rollFilm(){stopMix();startReel(vid)}
