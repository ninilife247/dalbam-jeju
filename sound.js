const tracks=['빗소리','장작','파도','새소리','바람','피아노','재즈','LP 잡음']
const lists=[['Midnight Rain',[65,0,0,0,12,62,0,0]],['Sunday Morning',[0,0,0,48,12,56,0,0]],['Quiet Reading',[0,20,0,0,0,0,64,24]],['Winter Night',[0,67,0,0,34,30,0,0]],['Jeju Breeze',[0,0,82,34,18,0,0,0]]]
let levels=lists[0][1].slice(),mixPlaying=false,ac,nodes=[],tick=0,loop,endAt=0,previewStop,selected=0
function burst(i,hz,to,d,v,kind='sine',wait=0){
 let t=ac.currentTime+wait,o=ac.createOscillator(),g=ac.createGain()
 o.type=kind;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(to,t+d)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.022,d*.14));g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g).connect(nodes[i]);o.start(t);o.stop(t+d+.03)
}
function musicStep(){
 let b=tick++,rand=Math.random
 if(levels[3]&&b%16===0){let f=2300+rand()*870;burst(3,f,f*1.3,.23,.059);burst(3,f*1.22,f*.78,.31,.036,'sine',.25)}
 if(levels[1]&&rand()<.55)burst(1,300+rand()*700,75,.04+rand()*.1,.09,'triangle')
 if(levels[7]&&rand()<.18)burst(7,1200,120,.017,.05,'triangle')
 if(levels[0])for(let j=0;j<4;j++)burst(0,500+rand()*1100,360,.04,.014,'sine',rand()*.22)
 let freq=n=>440*2**((n-69)/12)
 if(levels[5]&&b%3===0){
 let f=freq([60,67,71,76,57,64,72,67,53,60,69,72,55,62,69,67][b/3%16])
 burst(5,f,f,3,.17);burst(5,2*f,2*f,.82,.037);if(b%12===0)burst(5,f/2,f/2,4,.13)
 }
 if(levels[6]&&b%4===0){
 let chord=[[48,55,59,62,64],[45,52,55,60,64],[50,53,60,64,69],[43,53,57,59,62]][Math.floor(b/16)%4]
 let bass=freq(chord[b%8?1:0]-12);burst(6,bass,bass*.995,.85,.21,'triangle')
 chord.slice(1).forEach((n,j)=>burst(6,freq(n),freq(n),1.25,.052,'sine',b%8?.61:.08+j*.028))
 }
}
function startMix(){
 clearTimeout(previewStop);mixPlaying=true;music();
 muted=false;$('#sound span').textContent='사운드 켜짐';$('#sound').setAttribute('aria-pressed','false')
 if(!ac){
  ac=new AudioContext()
  let buf=ac.createBuffer(1,ac.sampleRate*6,ac.sampleRate),v=buf.getChannelData(0)
  for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1
  nodes=tracks.map((_,i)=>{
   let out=ac.createGain();out.gain.value=0;out.connect(ac.destination)
   if([0,1,2,4,7].includes(i)){
    let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),g=ac.createGain()
    src.buffer=buf;src.loop=true;filter.type=i===0?'bandpass':'lowpass';filter.frequency.value=[2150,260,570,0,390,0,0,5200][i]
    g.gain.value=[.22,.54,.58,0,.36,0,0,.043][i];src.connect(filter).connect(g).connect(out);src.start(0,i*.47)
    if(i===2||i===4){let l=ac.createOscillator(),depth=ac.createGain();l.frequency.value=i===2?.113:.071;depth.gain.value=g.gain.value*.83;l.connect(depth).connect(g.gain);l.start()}
   }return out
  })
 }
 ac.resume();volume();clearInterval(loop);tick=0;musicStep();loop=setInterval(musicStep,235);bar()
}
function volume(){nodes.forEach((n,i)=>n.gain.setTargetAtTime(levels[i]/100,ac.currentTime,.05))}
function stopMix(){
 clearTimeout(previewStop);clearInterval(loop);mixPlaying=false;endAt=0;if(ac)ac.suspend();bar()
}
function bar(){
 if(endAt&&Date.now()>=endAt){muted=true;$('#sound span').textContent='사운드 꺼짐';$('#sound').setAttribute('aria-pressed','true');stopMix();return}
 let txt=endAt?' · '+Math.ceil((endAt-Date.now())/60000)+'분 남음':''
 $('#mixbar').hidden=!mixPlaying;$('#mixbar').textContent='♫ 믹서'+txt
 if($('#mixstate'))$('#mixstate').textContent=(mixPlaying?'정지':'재생')+txt
}
setInterval(bar,1000)
function playlist(i){selected=i;levels=lists[i][1].slice();startMix()}
function mixer(){
 modal('사운드 믹서','<div class="rail">'+lists.map(([name],i)=>chip(name,'playlist('+i+');mixer()',selected===i)).join('')+'</div><div id="mixers">'+tracks.map((n,i)=>'<label class="row">'+n+'<input type="range" value="'+levels[i]+'" oninput="levels['+i+']=+this.value;selected=-1;if(!mixPlaying)startMix();volume();this.nextSibling.textContent=this.value"><output>'+levels[i]+'</output></label>').join('')+'</div><h3>수면 타이머</h3><div class="rail">'+[0,15,30,60].map(n=>chip(n?n+'분':'해제','setTimer('+n+')')).join('')+'</div><button class="dark" id="mixstate" onclick="if(mixPlaying){stopMix();music()}else startMix();bar()"></button><p class="note">브라우저에서 합성한 소리입니다. 타이머를 사용하려면 이 페이지를 열어두세요.</p>');bar()
}
function setTimer(n){if(n&&!mixPlaying)startMix();endAt=n?Date.now()+60000*n:0;bar()}
function listen(i){
 if(i===23){levels=[0,0,0,80,0,35,0,0];startMix()}
 else playlist([1,4,2][i-20])
 previewStop=setTimeout(()=>{stopMix();music()},8500)
}

