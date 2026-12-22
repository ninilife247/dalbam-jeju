;(()=>{
const root=$('#mood'),key='dalbam.mood.v1'
let beforeLevels,beforeList,type=0,mins=3,chosen=0,config,task='',timer,ani,start,elapsed=0,playing=false,quiet=false,stopped=true,flight,records=[],state='home',particles=[],warmth=.12,writing='',check=''
try{records=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(records))records=[]}catch{}
const rec=i=>moodPages[i], art=i=>scenes[rec(i).scene].src, idOf=id=>moodPages.findIndex(x=>x.id===id)
const saf=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const ico=(path)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
const bookmark=ico('M6 3h12v18l-6-4-6 4z'),wave=ico('M2 10v4m4-8v12m4-16v20m4-16v12m4-10v8m4-6v4')
const act=(label,call,cls='')=>'<button class="'+cls+'" onclick="book.'+call+'">'+label+'</button>'
const label=()=>config.audio.map((v,j)=>v?tracks[j]:'').filter(Boolean).join(' · ')||'무음'
function reset(i){chosen=i;const m=rec(i);config={light:m.light,weather:m.weather,audio:m.audio.slice()};task='';writing='';check=''}
function exit(){
 flight?.abort();flight=null
 clearInterval(timer);cancelAnimationFrame(ani)
 if(!stopped){stopMix();stopped=true;levels=beforeLevels;selected=beforeList}
 playing=false;state='off';document.body.classList.remove('readingMood')
 root.classList.remove('bare');root.replaceChildren()
}
function bg(){
 root.style.setProperty('--pos',[40,68,17,37,39][chosen]+'%');root.style.setProperty('--photo','url("'+art(chosen)+'")')
 root.style.setProperty('--light',(config.light*.006+.47).toFixed(2))
}
function home(){
 exit();state='home';if(!config)reset(type);bg()
 root.innerHTML='<div class="mbWrap"><div class="mbIntro"><div class="mbKicker">DALBAM　 /　 MOODBOOK</div><h2>어떤 쉼이 필요한가요?</h2><div class="mbIntent">'+intentions.map((t,i)=>'<button aria-pressed="'+(type===i)+'" onclick="book.pick('+i+')"><i>0'+(i+1)+'</i>'+t+'<span>↗</span></button>').join('')+'</div></div><div class="mbCover"><div class="mbKicker">추천 무드　/　'+names[config.weather]+'</div><h3>'+rec(chosen).name+'</h3><p>'+wave+' '+label()+'</p><div class="mbTimes">'+[1,3,5,10].map(n=>'<button aria-pressed="'+(n===mins)+'" onclick="book.duration('+n+')">'+n+'분</button>').join('')+'</div><div class="mbButtons">'+act(mins+'분 체험 시작　→','start()','mbGo')+act('세부 설정','tune()','mbThin')+'</div>'+act('추천 이유와 다른 무드 보기 ↗','recs()','mbLink')+'</div></div><div class="mbDock">'+act(bookmark+'내 무드북　'+records.length,'saved()')+act('짧은 글 읽기　↗','letters()')+'</div>'
 root.scrollTop=0
}
const pick=i=>{type=i;reset(idOf(moodPayload(type,mins).candidates[0].id));home()}
function duration(n){mins=n;home()}
function tune(){
 modal('나만의 조합','<div class="mbTune"><p>'+rec(chosen).name+'</p><div class="rail">'+names.map((n,i)=>'<button class="'+(config.weather===i?'sel':'chip')+'" onclick="book.weather('+i+')">'+n+'</button>').join('')+'</div>'+['빛의 밝기',...tracks].map((t,i)=>'<label>'+t+'<input type="range" min="0" max="100" aria-label="'+t+'" value="'+(i?config.audio[i-1]:config.light)+'" oninput="book.level('+i+',this)"><output>'+(i?config.audio[i-1]:config.light)+'</output></label>').join('')+'<div class="rail">'+act('기본값','defaults()','chip')+act('완료','apply()','dark')+'</div></div>')
}
function level(i,e){if(i)config.audio[i-1]=+e.value;else config.light=+e.value;e.nextSibling.textContent=e.value;bg();if(state==='home')$('.mbCover p').innerHTML=wave+' '+label()}
function letters(){
 modal('짧은 글 읽기',stories.map(([n],i)=>act(n+'<span>0'+(i+1)+'</span>','read('+i+')','navitem')).join(''))
}
function read(i){const [n,j,a,b]=stories[i],k=[0,1,2,4,2,3,0,1,4][i];modal(n,'<img class="wide" alt="" src="'+scenes[j].src+'"><p>'+a+'</p><p>'+b+'</p><div class="rail">'+act('글 목록','letters()','chip')+act(rec(k).name+' 체험 준비','choose('+k+')','dark')+'</div>')}
function choose(i){dismiss();reset(i);home()}
function score(data){
 return '<details class="mbScore"><summary>점수는 이렇게 매겼어요</summary><p>기분과 잘 맞을수록 0~5단계에 18점을 곱해요. 권장 시간과 1분 차이마다 10점에서 2점씩 빼고, 0점에서 멈춰요. 동점이면 기본 목록 순서를 따라요.</p><table><tr><th>무드</th><th>기분</th><th>권장</th><th>시간</th><th>합계</th></tr>'+data.candidates.map(c=>{const m=rec(idOf(c.id)),v=m.affinity[type]*18;return '<tr><td>'+c.name+'</td><td>'+v+'</td><td>'+m.ideal+'분</td><td>'+(c.score-v)+'</td><td>'+c.score+'</td></tr>'}).join('')+'</table></details>'
}
async function recs(){
 const data=moodPayload(type,mins)
 function results(rows=[]){
  const map=new Map(rows.map(a=>[a.id,a])),list=[...map.keys(),...data.candidates.filter(a=>!map.has(a.id)).map(a=>a.id)]
  modal('오늘의 추천','<div class="mbResults"><p>'+data.type+'　·　'+mins+'분</p>'+(rows.length?'<p>AI가 고른 거예요. AI가 달밤 정보를 바탕으로 쓴 거예요. 표시가 없는 항목은 기본 추천이에요.</p>':'')+score(data)+list.map((id,k)=>{
  const x=map.get(id)||data.candidates.find(a=>a.id===id),i=idOf(id)
  return '<article><img src="'+art(i)+'" alt=""><div><small>0'+(k+1)+'　'+rec(i).name+(map.has(id)?'　·　AI':'')+'</small><h3>'+saf(x.title)+'</h3><p>'+saf(x.reason)+'</p><p>TIP　'+saf(x.tip)+'</p>'+act('이 무드 선택','choose('+i+')','chip')+'</div></article>'
  }).join('')+'</div>')
 }
 await DalAI.ready
 if(here()!=='mood')return
 if(!DalAI.active('mood'))return results()
 const ctrl=flight=new AbortController()
 modal('추천 순서를 살펴보고 있어요',act('기다리지 않고 규칙 결과 보기','skip()','dark'))
 const close=()=>ctrl.abort()
 dialog.addEventListener('close',close,{once:true})
 const response=await DalAI.run('mood',data,{signal:ctrl.signal})
 dialog.removeEventListener('close',close)
 if(flight===ctrl&&dialog.open){flight=null;results(ctrl.signal.aborted?[]:response?.items||[])}
}
function keep(){
 const record={chosen,type,mins,config:copy(config),date:new Date().toLocaleDateString('ko-KR'),writing:writing.trim().slice(0,90),check}
 const next=[record,...records]
 try{localStorage.setItem(key,JSON.stringify(next));records=next;notice('이 브라우저의 내 무드북에 저장했어요.');if(state==='end')home()}catch{notice('저장 공간을 확인해 주세요.')}
}
function saved(){
 modal('내 무드북','<p>이 브라우저에 저장한 조합과 한 줄 기록이에요.</p>'+(records.length?records.map((r,i)=>'<article class="mbSaved"><img src="'+art(r.chosen)+'" alt=""><div><b>'+rec(r.chosen).name+' · '+r.mins+'분</b><p>'+saf(r.date)+'　'+saf(r.check)+'</p><p>'+saf(r.writing)+'</p>'+act('다시 체험','replay('+i+')','chip')+act('삭제','remove('+i+')','chip')+'</div></article>').join(''):'<p>체험을 마치고 마음에 든 조합을 저장해 보세요.</p>'))
}
function replay(i){let r=records[i];dismiss();type=r.type;mins=r.mins;reset(r.chosen);config=copy(r.config);home();begin()}
function remove(i){if(!confirm('이 무드 기록을 삭제할까요?'))return;const next=records.filter((_,k)=>k!==i);try{localStorage.setItem(key,JSON.stringify(next));records=next;home();saved()}catch{notice('삭제하지 못했어요.')}}
function soundOn(){
 if(quiet||!playing||!config.audio.some(Boolean))return
 levels=config.audio.slice();selected=-1
 try{startMix()}catch{quiet=true;notice('소리 없이 체험을 시작해요.')}
}
function begin(force=false){
 if(chosen===2&&!force){modal('지금 집중할 한 가지','<label class="mbInput">체험 중에만 보여요. 비워 두어도 좋아요.<input maxlength="36" placeholder="예) 책 한 쪽 읽기" id="mbTask"></label>'+act('시작하기','focusStart()','dark'));return}
 dismiss();exit();if(mixPlaying)stopMix()
 beforeLevels=levels.slice();beforeList=selected;state='play';quiet=muted;playing=true;stopped=false;elapsed=0;start=performance.now();particles=[];warmth=.12
 document.body.classList.add('readingMood');bg()
 root.innerHTML='<canvas id="mbSky"></canvas><div class="mbTop">'+act('← 무드북','home()')+'<span>'+rec(chosen).name+'</span>'+act('마치기','end()')+'</div><div class="mbCenter"><div class="mbRing"><small></small><b></b></div><p></p></div><div class="mbFoot">'+act('','silence()','mbAudio')+act('잠시 멈춤','pause()','mbPause')+act('화면 비우기','hide()')+'</div><div class="mbProgress"></div>'
 $('#mbSky').onpointerdown=touch;$('#mbSky').onpointermove=e=>{if(e.buttons)touch(e)}
 soundOn();status();timer=setInterval(status,100);draw()
}
function touch(e){
 if(root.classList.contains('bare')){root.classList.remove('bare');return}
 if(!playing)return
 const x=e.clientX,y=e.clientY
 warmth=Math.min(.88,warmth+.025)
 for(let j=0;j<(chosen===1?5:1);j++)particles.push({x,y,r:Math.random()*6,t:performance.now()})
 if(particles.length>140)particles=particles.slice(-140)
}
function time(){return elapsed+(playing?(performance.now()-start)/1000:0)}
function status(){
 const t=time(),total=mins*60,u=t%10,left=Math.ceil(total-t)
 if(t>=total)return end()
 $('.mbRing b').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0')
 $('.mbRing small').textContent=rec(chosen).english
 $('.mbCenter p').textContent=!playing?'잠시 멈췄어요':chosen===0?(u<4?'천천히 숨을 들이쉬어요':'편하게 내쉬어요'):chosen===2&&task?task:rec(chosen).guide
 root.style.setProperty('--pulse',chosen===0&&!reduced?.84+.27*(u<4?u/4:(10-u)/6):1)
 root.style.setProperty('--night',chosen===4?.34+.5*t/total:.34)
 $('.mbProgress').style.width=(100*t/total)+'%'
 $('.mbAudio').hidden=!config.audio.some(Boolean);$('.mbAudio').textContent=quiet?'소리 켜기':'소리 끄기'
 $('.mbPause').textContent=playing?'잠시 멈춤':'계속하기'
 if(mixPlaying&&total-t<6)nodes.forEach((n,i)=>n.gain.setTargetAtTime(config.audio[i]/100*(total-t)/6,ac.currentTime,.1))
}
function pause(){if(playing){elapsed=time();playing=false;stopMix()}else{playing=true;start=performance.now();soundOn()}status()}
function silence(){quiet=!quiet;if(quiet)stopMix();else soundOn();status()}
function hide(){root.classList.toggle('bare');if(root.classList.contains('bare'))notice('화면을 누르면 버튼이 다시 보여요.')}
function draw(){
 if(state!=='play')return
 const c=$('#mbSky'),g=c.getContext('2d'),w=innerWidth,h=innerHeight,t=time()
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 g.clearRect(0,0,w,h)
 const m=config.weather
 if(m){
 // Match the cover crop and confine rain/snow to the open view.
 const width=Math.max(w,h*1672/941),height=width*941/1672
 const left=(w-width)*[.4,.68,.17,.37,.39][chosen],top=(h-height)/2
 const outlines=[[[0,0],[59,22],[59,61],[0,82]],[[0,6],[50,6],[50,68],[0,68]],[[0,0],[13,0],[22,10],[22,73],[0,96]],[[0,5],[47,5],[45,74],[0,74]],[[0,7],[49,7],[49,65],[42,65],[42,76],[0,76]]]
 g.save();g.beginPath();outlines[chosen].forEach(([x,y])=>g.lineTo(left+x*width/100,top+y*height/100));g.closePath();g.clip()
 g.fillStyle=g.strokeStyle='#fffb';g.lineWidth=1
 for(let j=0;j<170;j++){
 let z=.5+j%17/16,y=(j*127+(reduced?0:t)*z*(m===1?640:47))%(h+32)-20,x=(j*191+Math.sin((reduced?0:t)+j)*12)%w
 g.beginPath();if(m===1){g.moveTo(x,y);g.lineTo(x-3,y+16*z);g.stroke()}else{g.arc(x,y,1.8*z,0,7);g.fill()}}
 g.restore()
 }
 if(chosen===3){let l=g.createRadialGradient(.25*w,.35*h,0,.25*w,.35*h,w*.85);l.addColorStop(0,'rgba(255,218,144,'+warmth+')');l.addColorStop(1,'#ffda9000');g.fillStyle=l;g.fillRect(0,0,w,h);if(playing)warmth=Math.max(.12,warmth-.0015)}
 particles=particles.filter(a=>{
 const v=(performance.now()-a.t)/1600;if(v>1)return false
 g.globalAlpha=1-v;g.strokeStyle='#ffecc8';g.fillStyle='#ffcf84';g.beginPath()
 if(chosen===1||chosen===3){g.arc(a.x+Math.sin(a.r)*v*60,a.y-v*(44+a.r*17),1+a.r*.53,0,7);g.fill()}
 else{g.arc(a.x,a.y,v*115+3,0,7);g.stroke()}
 return true
 });g.globalAlpha=1
 ani=requestAnimationFrame(draw)
}
function end(){
 if(state!=='play')return
 exit();task='';state='end';root.classList.remove('bare')
 root.innerHTML='<div class="mbEnd"><small>AFTER　/　'+rec(chosen).english+'</small><h2>지금은 어떤가요?</h2><div class="mbTimes">'+['한결 가벼워요','차분해졌어요','그대로예요'].map(n=>act(n,"reflect(\'"+n+"\',this)")).join('')+'</div><label>오늘의 한 줄 · 선택<textarea maxlength="90" placeholder="기억하고 싶은 순간을 남겨요."></textarea></label><p>저장한 기록은 이 브라우저에만 남아요.</p><div class="mbButtons">'+act('내 무드북에 저장','keep()','mbGo')+act('저장 없이 돌아가기','home()','mbLink')+'</div></div>'
 writing='';check='';$('#mood textarea').oninput=e=>writing=e.target.value
}
function reflect(n,b){check=n;b.parentNode.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',el===b))}
// 밤의 방에서 무드북으로 잇는 안내. 저장한 기록이 있을 때만 지난번 장소를 말한다.
const byWeather=[0,2,4]
let greeted=false
function linger(){
 const i=byWeather[weather]
 greeted=true;page('mood');type=[0,1,2,3,4].reduce((a,b)=>rec(i).affinity[b]>rec(i).affinity[a]?b:a,0)
 mins=3;reset(i);home();begin(true)
}
function again(){greeted=true;page('mood')}
window.nightInvite=()=>{
 const ready=on&&changed,r=records[0],m=r&&rec(r.chosen),el=$('#again')
 if(ready)greeted=true
 $('#linger').hidden=!ready
 $('#copy').classList.toggle('ready',ready)
 el.hidden=greeted||!m
 if(!el.hidden)el.innerHTML=r.date===new Date().toLocaleDateString('ko-KR')?'오늘 '+m.place+'에서 쉬었어요.<b>한 번 더 쉬어 갈까요? →</b>':'지난번엔 '+m.place+'에서 쉬었어요.<b>오늘 기분은 어떤가요? →</b>'
}
$('#linger').onclick=linger;$('#again').onclick=again
nightInvite()
window.book={home,exit,pick,duration,tune,level,choose,recs,keep,saved,replay,remove,letters,read,start:()=>begin(),end,reflect,silence,pause,hide,focusStart(){task=$('#mbTask').value;begin(true)},apply(){dismiss();home()},defaults(){reset(chosen);tune()},weather(i){config.weather=i;home();tune()},skip(){flight?.abort()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&state==='play'&&!dialog.open&&here()==='mood'){if(root.classList.contains('bare'))hide();else end()}})
})()
