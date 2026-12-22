// Full-window journal and room viewer
const stageEl=$('#stage'),viewport=$('#frame')
let reading=-1,oldPoints,oldMix,live=!reduced,airTimer
$('#tools').insertAdjacentHTML('beforeend','<div class="rail"><button class="dark" id="wideBtn" onclick="enterScene()">큰 화면으로 보기</button><button class="chip" id="airBtn" onclick="toggleAir()"></button></div>')
$('#shop').insertAdjacentHTML('beforeend','<div id="topline"><button id="returnRead" onclick="backRead()"></button><b>DALBAM</b><button onclick="leaveScene()">공간 설정　↘</button></div><div id="bigbar"><strong></strong><div><button id="fit" onclick="fitScene()"></button><button id="motion" onclick="toggleAir()"></button><button id="soundscape" onclick="sceneAudio()"></button><button id="pinBtn" onclick="flipPins()"></button></div></div>')
function enterScene(i=-1){
 reading=i;oldPoints=points;oldMix=mixPlaying
 if(points)$('#pins').click()
 $('#topline #returnRead').textContent='← 돌아가기'
 $('#bigbar strong').textContent=i<0?scenes[s.i].name:stories[i][0]
 $('#pinBtn').hidden=s.i===9
 document.body.classList.add('immersive')
 $('#shop').scrollTop=0
 arrange();sceneLabels();$('#returnRead').focus({preventScroll:true})
}
function arrange(){
 if(!document.body.classList.contains('immersive'))return
 viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)*.5
 $('#fit').textContent=document.body.classList.contains('fitted')?'확대':'전체 구도'
 $('#fit').style.display=innerHeight>innerWidth?'':'none'
}
window.addEventListener('resize',arrange)
function fitScene(){document.body.classList.toggle('fitted');arrange()}
function sceneLabels(){
 $('#pinBtn').textContent=points?'제품 숨김':'제품 보기'
 $('#soundscape').textContent=mixPlaying?'소리 끄기':'소리 켜기'
 $('#airBtn').textContent=$('#motion').textContent=live?'움직임 끄기':'움직임 켜기'
}
function flipPins(){$('#pins').click();sceneLabels()}
function sceneAudio(){
 if(mixPlaying)stopMix()
 else playlist([1,2,2,4,4,4,1,0,4,1,1,4,2,3][s.i])
 sceneLabels()
}
function leaveScene(){
 document.body.classList.remove('immersive','fitted')
 viewport.scrollLeft=0
 if(points!==oldPoints)$('#pins').click()
 if(!oldMix&&mixPlaying)stopMix()
 reading=-1;$('#shop').scrollTop=0
}
function backRead(){leaveScene()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&document.body.classList.contains('immersive'))backRead()})
// Independent canvas for light, fabric and water. Keep the photo unmoved.
const air=document.createElement('canvas')
air.id='air';air.width=1440;air.height=810;air.setAttribute('aria-hidden','true');cv.after(air)
const pen=air.getContext('2d')
function flame(x,y,t,size=1){
 const wind=Math.sin(t*5+x)*.9+Math.sin(t*11)*.5
 const heat=1+.16*Math.sin(t*7)+.09*Math.sin(t*13+x)
 pen.save();pen.translate(x*14.4,y*8.1);pen.scale(size,size)
 pen.globalCompositeOperation='screen'
 let glow=pen.createRadialGradient(0,-6,0,0,-6,54*heat)
 glow.addColorStop(0,'#ffbb4770');glow.addColorStop(.48,'#ff8d241d');glow.addColorStop(1,'#ff811500')
 pen.fillStyle=glow;pen.fillRect(-75,-80,150,150)
 pen.fillStyle='#ffdb79';pen.beginPath();pen.moveTo(0,0);pen.bezierCurveTo(-6,-2,-1,-10,wind*3,-15*heat);pen.bezierCurveTo(wind,-9,7,-2,0,0);pen.fill()
 pen.fillStyle='#fffce9';pen.beginPath();pen.ellipse(0,-3,1.5,4,wind*.14,0,7);pen.fill();pen.restore()
}
function fabric(left,right,bottom,t){
 pen.save();pen.scale(14.4,8.1)
 const span=right-left
 for(let f=0;f<22;f++){
  let X=j=>left+span*f/22+.65*j*j*Math.sin(1.13*t+f*.38-j*2)+.25*j*Math.cos(1.78*t-f*.3)
  pen.beginPath()
  for(let n=0;n<=24;n++)pen.lineTo(X(n/24),bottom*n/24)
  for(let n=24;n>=0;n--)pen.lineTo(X(n/24)+span/22,bottom*n/24)
  pen.closePath()
  let g=pen.createLinearGradient(0,0,0,bottom)
  g.addColorStop(0,'#fff0');g.addColorStop(.55,f%2?'#fff7d924':'#6c431510');g.addColorStop(.92,f%2?'#fff7e22e':'#643a1910');g.addColorStop(1,'#fff0')
  pen.fillStyle=g;pen.fill()
 }
 pen.restore()
}
function water(x,y,w,h,t){
 pen.save();pen.translate(x*14.4,y*8.1);pen.scale(w*14.4/600,h*8.1/90)
 pen.beginPath();pen.rect(0,0,600,90);pen.clip()
 for(let j=0;j<105;j++){
  let z=(j*.347+t*.083)%1,u=(j*197+Math.sin(t*.5+j)*9)%600,v=90*z
  pen.strokeStyle='rgba(239,254,255,'+(.6*Math.sin(z*Math.PI)*(.52+.47*Math.sin(t*1.8+j)))+')'
  pen.lineWidth=.75+1.55*z;pen.beginPath()
  for(let k=0;k<=15;k++)pen.lineTo(u+k*(1+z*2.4),v+Math.sin(k*.45+t+j)*z*1.8)
  pen.stroke()
 }
 pen.restore()
}
const flames={1:[[50.8,71]],3:[[91.6,74]],7:[[55.6,68],[81.6,59,.7]],12:[[59.65,74.4,.93]]}
const cloth={0:[.5,21,72],3:[20,32,63],10:[47,60,68],11:[60,66,65]}
const sea={5:[1,44,46,11],10:[.5,45,30,7.5],11:[2,47,51,7]}
function animateAir(){
 clearTimeout(airTimer);pen.clearRect(0,0,1440,810)
 const i=s.i,t=performance.now()/1000
 if(!live||document.hidden||!['shop','jeju'].includes(here())||!visible)return
 if(cloth[i]&&!s.curtain)fabric(...cloth[i],t)
 if(sea[i])water(...sea[i],t)
 for(let [x,y,z] of flames[i]||[])flame(x,y,t,z)
 if(cloth[i]||sea[i]||flames[i])airTimer=setTimeout(animateAir,42)
}
function toggleAir(){live=!live;sceneLabels();animateAir()}
function sceneChange(){
 $('#airBtn').hidden=$('#motion').hidden=!(cloth[s.i]||sea[s.i]||flames[s.i])
 $('#wideBtn').hidden=s.i===9
 animateAir()
}
new MutationObserver(sceneChange).observe(stageEl,{attributes:true,attributeFilter:['data-no']})
new IntersectionObserver(([e])=>{if(e.isIntersecting)requestAnimationFrame(sceneChange);else clearTimeout(airTimer)}).observe(stageEl)
document.addEventListener('visibilitychange',animateAir)
sceneChange();sceneLabels()
// Use the existing full-resolution seasonal room assets for the field notes.
const fieldNotes=[
 ['봄, 리넨을 통과한 빛',10,'햇살이 침대 끝에 닿는 시간입니다. 창가에 얇은 커튼을 한 겹만 걸면 유채밭의 노란빛이 이불에 부드럽게 번집니다.','창가의 천이 흔들리는 모습과 나무 협탁의 그림자를 번갈아 보세요. 소리를 켜면 피아노 사이로 새소리가 들려요.',10,12],
 ['파도를 듣는 자리',11,'월정리 바다를 마주한 테라스에 의자 두 개를 놓았습니다. 서로 조금씩 방향을 달리하면 마주 앉아서도 수평선이 보입니다.','소리를 켜고 바위 앞에서 흩어지는 잔물결을 따라가 보세요. 낮은 테이블과 가벼운 커튼 사이로 바람이 지납니다.',13,10],
 ['해가 지면 초를 켭니다',12,'억새밭 너머로 해가 기울면 거실의 그림자가 길어집니다. 낮은 테이블 한쪽에 작은 빛을 남겨 두었습니다.','불꽃이 흔들릴 때 유리잔 주변에 번지는 빛도 따라 움직여요. 소리를 켜면 잔잔한 재즈와 장작 소리가 함께 들립니다.',18,11],
 ['겨울 서재의 한 자리',13,'귤나무에 내려앉은 눈과 따뜻한 황동 조명 사이에 의자를 놓았습니다. 등 뒤에 책장이 있어 다음 책을 고르기도 쉬워요.','공간 설정을 열어 날씨를 눈으로 바꿔 보세요. 오늘 읽던 책을 덮었다면 이 방에서 잠들기를 선택해 장작 소리와 함께 하루를 마무리할 수 있어요.',1,13]
]
stories.push(...fieldNotes)
// Room gallery shares its canvas and product coordinates with the journal.
const roomDock=document.createElement('div')
roomDock.id='roomDock'
roomDock.innerHTML='<div id="roomList">'+scenes.slice(0,9).map((r,i)=>'<button onclick="switchRoom('+i+')" aria-label="'+r.name+'">'+(['침실','거실','서재','욕실','테라스'][i]||r.name)+'</button>').join('')+'</div><div id="roomActions"><button id="fitRoom" onclick="roomFit()">전체 구도</button><button id="roomExpand" onclick="enterScene()">큰 화면 ↗</button><button id="roomSettings" aria-controls="side" aria-expanded="false" onclick="roomPanel()">공간 설정</button></div>'
$('#shop').append(roomDock)
$('#side').insertAdjacentHTML('afterbegin','<button id="closeRoom" aria-label="공간 설정 닫기" onclick="roomPanel(false)">×</button>')
$('#tools').insertAdjacentHTML('afterend','<div id="roomMood" class="rail"><button class="chip" onclick="moods()">무드북</button><button class="chip" onclick="mixer()">사운드 믹서</button></div>')
function roomPanel(open=!document.body.classList.contains('roomPanel')){
 document.body.classList.toggle('roomPanel',open)
 $('#roomSettings').setAttribute('aria-expanded',String(open))
 if(open){$('#side').scrollTop=0;$('#closeRoom').focus({preventScroll:true})}
}
function roomFit(){document.body.classList.toggle('allRoom');layoutRooms()}
function layoutRooms(){
 if(here()!=='shop'||document.body.classList.contains('immersive'))return
 $('#fitRoom').textContent=document.body.classList.contains('allRoom')?'확대':'전체 구도'
 const box=$('#roomList'),list=box.children,cur=list[s.i]
 for(let k=0;k<9;k++)list[k].setAttribute('aria-pressed',String(k===s.i))
 if(cur)box.scrollLeft=cur.offsetLeft-box.offsetLeft-(box.clientWidth-cur.offsetWidth)/2
 viewport.scrollLeft=Math.round((viewport.scrollWidth-viewport.clientWidth)*([.55,.62,.55,.53,.52][s.i]??.5))
}
new MutationObserver(()=>{roomPanel(false);layoutRooms()}).observe(document.body,{attributes:true,attributeFilter:['data-tab']})
new MutationObserver(layoutRooms).observe(stageEl,{attributes:true,attributeFilter:['data-no']})
new ResizeObserver(layoutRooms).observe(viewport)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open)roomPanel(false)})
viewport.addEventListener('click',e=>{if(!e.target.closest('#side'))roomPanel(false)})
