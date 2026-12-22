const storeKey='dalbam-atelier-4', money=x=>x.toLocaleString('ko-KR')+'원',chip=(name,action,active=false)=>'<button class="'+(active?'sel':'chip')+'" onclick="'+action+'">'+name+'</button>'
let db={liked:[],cart:{},saves:[]},toastId
try{Object.assign(db,JSON.parse(localStorage.getItem(storeKey)))}catch{}
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(db))}catch{notice('이 브라우저에서는 현재 탭에만 저장됩니다.')}countBag()}
function notice(t){let el=$('#toast');if(dialog.open)dialog.append(el);else document.body.append(el);el.textContent=t;el.hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>el.hidden=true,2300)}
function modal(title,body){$('#body').innerHTML=(title?'<h2>'+title+'</h2>':'')+body;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function dismiss(){dialog.close()}
$('#close').onclick=dismiss
dialog.onclose=()=>{if(dialog.open)return;$('#body').replaceChildren();$('#toast').hidden=true}
function jump(id){page(id)}
function menu(){
 modal('달밤',[
 ['밤의 방','Night',"jump('night')"],['아침의 방','Morning',"jump('morning')"],['공간 둘러보기','Rooms','visit(0)'],['제주 사계절','Jeju','visit(10)'],['달밤 스테이','Stay','stay()'],['수면 루틴','Sleep','routine()'],['스테이 안내','Guide','openStayChat()'],['사운드 믹서','Playlist','mixer()'],['내 방 꾸미기','My Studio',"page('mine')"],['내 방 보관함','My Room','saved()'],['제품 컬렉션','Collection',"jump('catalog')"],['찜 목록','Wishlist','favorites()'],['장바구니','Bag','basket()'],['무드북','Moodbook',"jump('mood')"]
 ].map(([n,e,a])=>'<button class="navitem" onclick="'+a+'">'+n+'<span>'+e+' ↗</span></button>').join(''))
}
const presets=[['생각이 많았어요',7,21,1,0],['몸이 지쳤어요',0,23,2,3],['혼자 있고 싶어요',8,18,0,4],['책을 읽고 싶어요',6,16,0,2],['기분 좋은 아침을 원해요',5,8,0,1]]
function moods(){page('mood')}
function feel(j){let [,i,h,w,l]=presets[j];visit(i);s.h=h;s.w=w;s.sync=false;s.b=h>20?55:84;refresh();playlist(l)}
const cv=$('#view'),cx=cv.getContext('2d'),images={},cache={}
const blank=i=>({i,h:i===8?18:10,w:0,b:84,tone:0,sync:false,items:[],tones:{},curtain:0})
let s=blank(0),rooms={},points=true,drag=null,ani,lastDraw=0,visible=true
function img(url){if(!images[url]){let o=images[url]=new Image();o.onload=render;o.src=url}return images[url]}
function switchRoom(i){rooms[s.i]=s;s=rooms[i]||blank(i);refresh()}
function visit(i){page(i===9?'mine':i>=5?'jeju':'shop',i)}
function refresh(){
 let j=s.i>=5,r=scenes[s.i]; const mine=s.i===9
 $('#edition').textContent=mine?'My Room':j?'Jeju Edition':'Dalbam House'
 $('#views').innerHTML=mine?'':scenes.map((x,i)=>i!==9&&(i>=5)===j&&(i>=10)===(s.i>=10)?'<button class="'+(i===s.i?'current':'')+'" onclick="switchRoom('+i+')"><img src="'+x.src+'" alt="">'+x.name+'</button>':'').join('')
 $('#studioBtns').hidden=!mine;$('#pins').hidden=mine;$('#views').hidden=mine
 $('#guide').textContent=mine?'사진 속 제품을 눌러 편집하거나 드래그하세요. 침구와 소품은 받침 가구를 따라 이동해요.':'빛나는 점을 눌러 제품을 확인하세요. 내 방에 적용하면 제주 바다를 배경으로 직접 배치할 수 있어요.'
 if(mine)panel();if(window.stayReady)extras()
 $('#roomname').textContent=r.en;$('#roomtitle').textContent=r.name
 $('#points').innerHTML=r.pins.map(([id,x,y])=>'<button class="pin" style="left:'+x+'%;top:'+y+'%" title="'+goods[id].name+'" aria-label="'+goods[id].name+'" onclick="show('+id+')"></button>').join('')
 $('#clock').value=s.h;clockLabel()
 $('#climate').innerHTML=names.map((n,i)=>chip(n,'s.w='+i+';refresh()',s.w===i)).join('')
 $('#now').className=s.sync?'sel':'chip'
 render()
}
function clockLabel(){let m=Math.round(s.h*60)%1440;$('#time').textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function syncClock(){let d=new Date();s.h=d.getHours()+d.getMinutes()/60;$('#clock').value=s.h;clockLabel();render()}
$('#clock').oninput=e=>{s.sync=false;s.h=+e.target.value;$('#now').className='chip';clockLabel();render()}
$('#now').onclick=()=>{s.sync=!s.sync;if(s.sync)syncClock();refresh()}
setInterval(()=>{if(s.sync)syncClock()},30000)
$('#pins').onclick=()=>{points=!points;$('#points').hidden=!points;$('#pins').textContent=points?'포인트 숨기기':'포인트 표시'}
function resetRoom(){if(s.items.length&&!confirm('이 방의 배치와 설정을 초기화할까요?'))return;s=blank(s.i);refresh()}
const cutouts={
 4:[[31,76],[73,76],[74,86],[70,86],[70,82],[31,82]],
 9:[[35,46],[47,47],[49,50],[52,47],[64,46],[65,57],[35,57]],
 12:[[74,59],[94,59],[94,74],[74,74]],
 5:[[36,58],[68,58],[73,66],[73,75],[33,75]]
}
function render(){
 cancelAnimationFrame(ani)
 let r=scenes[s.i],o=img(s.personal&&s.i===9?window.ownURL||r.src:r.src),g=cx,w=1440,h=810
 let res=s.personal?1920:s.i>4&&s.i<9?828:1672
 if(cv.width!==res){cv.width=res;cv.height=Math.round(res*9/16)}
 g.setTransform(res/w,0,0,cv.height/h,0,0);g.imageSmoothingQuality='high'
 if(!o.naturalWidth){g.clearRect(0,0,w,h);return}
 g.clearRect(0,0,w,h);g.save()
 if(s.personal){let k=Math.min(w/o.width,h/o.height),a=k*o.width,b=k*o.height;g.fillStyle='#26221e';g.fillRect(0,0,w,h);g.drawImage(o,(w-a)/2,(h-b)/2,a,b)}
 else g.drawImage(o,0,0,w,h)
 g.restore()
 if(s.i===9){g.save();g.filter='brightness('+(s.exposure||100)+'%) sepia('+(s.warm||0)+'%)';paintStudio(g);g.restore()}if(!s.i){
 for(let k in s.tones){if(!cutouts[k])continue;g.save();g.beginPath();cutouts[k].forEach(([x,y])=>g.lineTo(x*14.4,y*8.1));g.closePath();g.clip();g.fillStyle=(k==9||k==5?['#fff0','rgba(76,120,80,.42)','rgba(179,65,74,.33)']:['#fff0','#3e211398','#d7d3cb73'])[s.tones[k]];g.fillRect(0,0,w,h);g.restore()}
 if(s.curtain){g.save();g.beginPath();g.moveTo(0,0);g.lineTo(303,0);g.lineTo(310,562);g.lineTo(0,685);g.clip();g.fillStyle='#fff1d587';g.fillRect(0,0,315,685);for(let x=0;x<312;x+=24){let shade=g.createLinearGradient(x,0,x+24,0);shade.addColorStop(0,'#7f583633');shade.addColorStop(.55,'#fffadd80');shade.addColorStop(1,'#7f583633');g.fillStyle=shade;g.fillRect(x,0,24,690)}g.restore()}
 }
 let warmth=Math.max(0,1-Math.abs(8-s.h)/4),beam=g.createLinearGradient((s.h-9)*125,0,(s.h-9)*125+650,h)
 beam.addColorStop(0,'rgba(255,225,170,'+(.11*warmth)+')');beam.addColorStop(.38,'rgba(255,243,211,'+(.09*Math.max(0,1-Math.abs(s.h-12)/6))+')');beam.addColorStop(1,'#ffffff00');g.fillStyle=beam;g.fillRect(0,0,w,h)
 let hour=s.h,night=1-Math.max(0,Math.min(1,(hour-5)/3,(21-hour)/4)),sunset=Math.max(0,1-Math.abs(18-hour)/3)
 g.fillStyle='rgba(1,12,41,'+(night*.74+(s.w?.13:0))+')';g.fillRect(0,0,w,h)
 const grad=g.createLinearGradient(0,0,w,0);grad.addColorStop(0,'rgba(255,145,48,'+sunset*.46+')');grad.addColorStop(1,'#ff782900');g.fillStyle=grad;g.fillRect(0,0,w,h)
 if(s.w){
 g.save();g.beginPath();let ww=r.win*14.4
 let poly=[[[0,0],[21,0],[21,70],[0,85]],[[0,0],[21,0],[30,10],[30,69],[0,90]],[[0,0],[13,0],[23,11],[23,74],[0,96]],[[6,0],[19,0],[19,79],[6,87]],null,[[0,2],[51,18],[51,62],[0,77]],[[0,0],[45,16],[45,65],[0,82]],[[0,0],[10,0],[49,25],[49,65],[0,86]],null][s.i]
 if(s.i>=10)g.rect(0,50,ww,510);else if(s.i===9)g.rect(73,0,162,566);else if(poly)poly.forEach(([x,y])=>g.lineTo(14.4*x,8.1*y));else g.rect(0,0,w,h)
 g.clip();let t=reduced?1:performance.now()/1000
 g.fillStyle=g.strokeStyle='#ffffffab'
 for(let j=0;j<180;j++){let z=.5+j%17/15,y=(j*127+t*z*(s.w==1?650:69))%850-25,x=(j*191+Math.sin(t+j)*12)%ww;g.beginPath();if(s.w===1){g.moveTo(x,y);g.lineTo(x-4,y+21*z);g.stroke()}else{g.arc(x,y,2*z,0,7);g.fill()}}
 g.restore()
 if(!reduced&&visible)ani=requestAnimationFrame(weatherFrame)
 }
 const glow=(x,y,b)=>{let f=g.createRadialGradient(x,y,0,x,y,285);f.addColorStop(0,s.tone<0?'#ffa243':s.tone>0?'#fffbe4':'#ffcd72');f.addColorStop(1,'#ff992200');g.globalAlpha=b;g.fillStyle=f;g.fillRect(0,0,w,h);g.globalAlpha=1}
 for(let [id,x,y] of r.pins)if(id<4||id===18)glow(x*14.4,y*8.1,(.18+.67*night)*s.b/100)
 if(s.i===9)lightStudio(glow,night)
}
function weatherFrame(t){if(t-lastDraw>45){lastDraw=t;render()}else ani=requestAnimationFrame(weatherFrame)}
new IntersectionObserver(([e])=>{visible=e.isIntersecting;render()}).observe(cv)
function loc(e){let b=cv.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]}
function saveRoom(){if(s.personal)return downloadRoom();db.saves.unshift(JSON.parse(JSON.stringify({...s,date:new Date().toLocaleString('ko-KR')})));persist();notice('이 브라우저의 내 방 보관함에 저장했어요.')}
function saved(){modal('내 방 보관함',db.saves.map((a,i)=>'<div class="row"><img src="'+scenes[a.i].src+'"><div>'+scenes[a.i].name+' · '+a.items.length+'개<br>'+a.date+'</div>'+chip('열기','restore('+i+')')+chip('삭제','dropRoom('+i+')')+'</div>').join('')||'<p>공간을 꾸민 후 내 방 저장을 눌러보세요.</p>'+chip('공간으로',"jump('shop')"))}
function restore(i){rooms[s.i]=s;s=JSON.parse(JSON.stringify(db.saves[i]));if(s.sync)syncClock();prior=null;previous=false;stack=[];focused=-1;page("mine",9)}
function dropRoom(i){if(confirm('저장한 방을 삭제할까요?')){db.saves.splice(i,1);persist();saved()}}
function downloadRoom(){try{let a=document.createElement('a');a.download='DALBAM-'+scenes[s.i].name+'.png';a.href=cv.toDataURL('image/png');a.click()}catch{notice('이미지를 불러온 뒤 다시 시도해 주세요.')}}
async function shareRoom(){try{let f=new File([await new Promise(resolve=>cv.toBlob(resolve))],'DALBAM.png',{type:'image/png'});if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f],title:scenes[s.i].name});return}}catch(e){if(e.name==='AbortError')return}downloadRoom();notice('공유용 PNG를 다운로드합니다.')}
let selectedProduct=0,paint=0,angle=15,rotateFrame
function card(i,placeMode=false){let p=goods[i];return '<button onclick="'+(placeMode?'place':'show')+'('+i+')"><span><img loading="lazy" src="'+p.src+'" alt=""></span><b>'+p.name+'</b><label>'+money(p.price)+'</label></button>'}
function cards(cat=-1){
 $('#categories').innerHTML=['전체',...cats].map((n,i)=>chip(n,'cards('+(i-1)+')',i-1===cat)).join('')
 $('#cards').innerHTML=goods.map((p,i)=>cat<0||cat===p.cat?card(i):'').join('')
}
function choose(cat=0){
 modal('제품 배치','<p class="note">제품을 선택하면 어울리는 자리에 놓입니다. 소품과 침구에는 필요한 받침 가구도 함께 추가됩니다.</p><div class="rail">'+cats.map((n,i)=>chip(n,'choose('+i+')',cat===i)).join('')+'</div><div id="pick">'+goods.map((p,i)=>cat===p.cat?card(i,true):'').join('')+'</div>')
}
function options(id){
 let cat=goods[id].cat
 if(cat===0)return '<label>밝기<input type="range" value="'+s.b+'" oninput="s.b=+this.value;light()"></label><label>빛의 온도<input type="range" min="-15" max="15" value="'+s.tone+'" oninput="s.tone=+this.value;light()"></label>'
 if(id===10)return '<div class="rail">'+chip('걷기','paint=1;curtain(0)')+chip('드리우기','paint=0;curtain(1)')+'</div>'
 if(cat===4)return '<p class="note">향의 느낌을 장면과 소리로 만나보세요.</p>'+chip(['귤밭 산책','달빛 침실','장작 옆에서','숲속의 비'][id-16],'feel('+[3,1,2,0][id-16]+')')
 if(cat===5)return '<div class="rail">'+chip('소리 미리듣기','listen('+id+')')+chip('정지','stopMix();music()')+chip('믹서','mixer()')+'</div>'
 return '<div id="swatches" class="rail"></div>'
}
function curtain(x){s.curtain=x;$('#productimg').style.filter=x?'brightness(.78)':'brightness(1.24)';render()}
function light(){
 room.style.setProperty('--lum',.24+s.b/120);room.style.setProperty('--tone',s.tone+'deg')
 $('#productimg').style.filter='brightness('+(.32+s.b*.008)+') hue-rotate('+s.tone+'deg)';render()
}
function shade(n){
 paint=n
 let w=goods[selectedProduct].cat===3||selectedProduct===4
 $('#swatches').innerHTML=(w?['오크','월넛','애쉬']:['아이보리','세이지','로즈']).map((v,j)=>chip(v,'shade('+j+')',n===j)).join('')
 $('#productimg').style.filter=(w?['none','brightness(.63) saturate(.9)','saturate(.22)']:['none','sepia(.45) hue-rotate(48deg) brightness(.88)','sepia(.35) hue-rotate(-40deg)'])[n]
 drawModel()
}
function drawModel(){let c=$('#turntable');if(c&&!c.hidden)model(c,selectedProduct,angle,paint)}
function rotate(spin=false){
 let c=$('#turntable');cancelAnimationFrame(rotateFrame)
 if(!spin&&!c.hidden){c.hidden=true;$('#productimg').hidden=false;return}
 $('#productimg').hidden=true;c.hidden=false;drawModel()
 let start
 c.onpointerdown=e=>{cancelAnimationFrame(rotateFrame);start=e.clientX;c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(start==null)return;angle+=e.clientX-start;start=e.clientX;drawModel()}
 c.onpointerup=c.onpointercancel=()=>start=null
 if(spin){let begin=performance.now();function run(t){if(!c.isConnected||c.hidden)return;angle=(t-begin)*.06;drawModel();if(t-begin<6000)rotateFrame=requestAnimationFrame(run)}rotateFrame=requestAnimationFrame(run)}
}
function enlarge(v){$('#productimg').hidden=false;$('#turntable').hidden=true;$('#productimg').style.transform='scale('+v+')'}
function show(i){
 let p=goods[i];selectedProduct=i;paint=0;angle=18
 modal('','<div id="product"><section><div id="visual"><img id="productimg" alt="'+p.name+'" src="'+p.src+'"><canvas hidden id="turntable" width="640" height="640"></canvas></div><div class="rail">'+chip('사진 / 360°','rotate()')+chip('회전 재생','rotate(true)')+'</div><label>사진 확대 · 최대 1.35배<input type="range" min="1" max="1.35" step=".05" value="1" oninput="enlarge(this.value)"></label><p class="note">360°는 형태를 단순화한 모형입니다. 드래그해 돌려보세요.</p></section><section><h2>'+p.name+'</h2><span class="price">'+money(p.price)+'</span><p>'+p.desc+'</p><p class="note">'+p.spec+'</p>'+options(i)+(i===5?'<details><summary>매트리스 내부 구조</summary><div id="layers">퀼팅 커버<br>쿠션 폼<br>독립 스프링<br>지지층</div></details>':'')+([4,5,8,9].includes(i)?'<div class="productReel"><canvas class="reel" width="720" height="1280" role="button" tabindex="0"></canvas></div>':'')+'<div class="rail"><button class="dark" onclick="place('+i+',paint)">내 방에 적용</button><button id="like" class="chip" onclick="like('+i+')"></button>'+chip('장바구니 담기','add('+i+');basket()')+'</div><p class="note">가상 제품 · 실제 주문 및 결제 불가</p><h3>함께 어울리는 제품</h3><div class="rail">'+[i^1,(i+4)%24].map(j=>chip(goods[j].name,'show('+j+')')).join('')+'</div></section></div>')
 if($('#swatches'))shade(paint);likeLabel(i);const rv=$('#product .reel');if(rv)startReel(rv)
}
$('#buy').onclick=()=>show(0)
function likeLabel(i){$('#like').textContent=db.liked.includes(i)?'찜 해제':'찜하기'}
function like(i){if(db.liked.includes(i))db.liked=db.liked.filter(x=>x!==i);else db.liked.push(i);persist();likeLabel(i)}
function favorites(){modal('찜 목록',db.liked.map(i=>'<div class="row"><img src="'+goods[i].src+'"><div>'+goods[i].name+'</div>'+chip('상세','show('+i+')')+chip('담기','add('+i+');basket()')+'</div>').join('')||'<p>마음에 드는 제품을 찜해 보세요.</p>'+chip('제품 보기',"jump('catalog')"))}
function add(i,n=1){db.cart[i]=(db.cart[i]||0)+n;if(db.cart[i]<=0)delete db.cart[i];persist()}
function countBag(){$('#bag').textContent='장바구니 '+Object.values(db.cart).reduce((a,b)=>a+b,0)}
function estimate(){
 modal('내 방 견적',s.items.map((a,j)=>'<div class="row"><img src="'+goods[a.id].src+'"><div>'+goods[a.id].name+'<br>'+money(goods[a.id].price)+'</div>'+chip('삭제','removeItem('+j+');estimate()')+'</div>').join('')+(s.items.length?'<h3>합계 '+money(s.items.reduce((n,a)=>n+goods[a.id].price,0))+'</h3>'+chip('모두 장바구니에 담기','s.items.forEach(a=>add(a.id));basket()'):'<p>제품을 방에 추가해 주세요.</p>'+chip('제품 배치','choose()')))
}
function basket(){
 let sum=0
 let list=Object.entries(db.cart).map(([i,n])=>{let p=goods[i];sum+=p.price*n;return '<div class="row"><img src="'+p.src+'"><div>'+p.name+'<br>'+money(p.price*n)+'</div><button aria-label="수량 줄이기" onclick="add('+i+',-1);basket()">−</button>'+n+'<button aria-label="수량 늘리기" onclick="add('+i+');basket()">＋</button><button aria-label="삭제" onclick="add('+i+',-'+n+');basket()">×</button></div>'}).join('')
 modal('장바구니',list?'<div id="basket">'+list+'</div><h3>합계 '+money(sum)+'</h3><button class="dark" onclick="demo()">구매하기</button><p class="note">가상 제품의 예시 금액입니다.</p>':'<p>장바구니가 비어 있어요.</p>'+chip('제품 보기',"jump('catalog')"))
}
function demo(){modal('달밤 가상 쇼룸','<p>실제 주문이나 결제는 진행되지 않습니다. 장바구니는 이 브라우저에 남아 있어요.</p>'+chip('장바구니로','basket()'))}
