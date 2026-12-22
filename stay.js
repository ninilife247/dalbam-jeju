const seasons=[
 ['봄 · 유채밭 침실','Spring   /   Seongsan',[[0,72,53],[4,87,83],[10,55,39],[11,26,91],[12,66,67]],46,1,240000],
 ['여름 · 월정리 테라스','Summer   /   Woljeong',[[13,85,58],[11,65,90],[10,59,29]],52,4,280000],
 ['가을 · 억새 거실','Autumn   /   Oreum',[[18,60,74],[11,34,91],[8,87,78]],50,2,260000],
 ['겨울 · 귤밭 서재','Winter   /   Hallasan',[[1,65,32],[13,63,70],[14,90,33],[11,41,94]],48,3,250000]
]
seasons.forEach(([name,en,pins,win],i)=>scenes.push({name,en,pins,win,src:asset('season'+i+'.webp')}))
const looks=[['내추럴',[4,11,12,0,13],0],['월넛',[4,11,12,22,1],1],['미니멀',[4,12,3],2],['호텔',[4,9,11,12,16,2],1],['제주',[4,10,12,18,13],0],['빈티지',[11,13,12,22,2,14],1]]
window.stayReady=true
function extras(){
 const n=s.i,k=n-10,m=n===9
 $('#stage').classList.toggle('low',n>4&&n<9)
 $('#stage').dataset.no=n
 $('#series').innerHTML=n<5||m?'':chip('사계절','switchRoom(10)',k>=0)+chip('기존 공간','switchRoom(5)',k<0)+chip('스테이 예약','stay()')+chip('스테이 안내','openStayChat()')
 let html=''
 if(k>=0){
 $('#edition').textContent='Jeju Seasons'
 html='<small>DALBAM  STAY　/　0'+(k+1)+'</small><div class="rail">'+chip(lists[seasons[k][4]][0],'playlist('+seasons[k][4]+');mixer()')+chip('객실 제품','suiteGoods('+k+')')+chip('이 방 찜','keepRoom()')+chip('이 방에서 잠들기','routine('+seasons[k][4]+')')+'</div>'
 }
 if(m){
 html='<small>STYLING　/　추천 배치</small><div class="rail">'+looks.map(([name],i)=>chip(name,'styleRoom('+i+')')).join('')+'</div><div class="rail">'+chip(s.personal?'사진 변경':'내 사진 올리기',"document.getElementById(\'own\').click()")+(s.personal?chip('기본 방','clearPhoto()'):'')+'</div>'
 if(s.personal){
 $('#roomtitle').textContent='나의 공간';$('#roomname').textContent='My Photo'
 $('#guide').textContent='사진은 이 창에서만 사용해요. 가구마다 자유롭게 옮길 수 있어요. 저장하면 완성된 PNG가 내려받아집니다.'
 html+=['exposure','warm'].map((f,i)=>'<label>'+['제품 밝기','따뜻함'][i]+'<input type="range" min="'+(i?0:50)+'" max="'+(i?80:145)+'" value="'+(s[f]??(i?0:100))+'" oninput="s.'+f+'=+this.value;render()"></label>').join('')
 }
 }
 if(db.favRoom&&n>=5&&!m)html+='<button class="chip" onclick="recallRoom()">저장한 풍경과 소리 불러오기</button>'
 $('#more').innerHTML=html
}
function keepRoom(){db.favRoom={i:s.i,h:s.h,w:s.w,mix:mixPlaying?levels.slice():lists[seasons[s.i-10][4]][1].slice()};persist();extras();notice('풍경과 소리를 저장했어요.')}
function recallRoom(){let a=db.favRoom;visit(a.i);Object.assign(s,{h:a.h,w:a.w,sync:false});levels=a.mix.slice();selected=-1;startMix();refresh()}
function styleRoom(i){remember();let [,ids,t]=looks[i];s.items=ids.map(id=>entry(id,[4,12,13,14,15].includes(id)?t:0));focused=-1;refresh()}
function clearPhoto(){if(window.ownURL){delete images[window.ownURL];URL.revokeObjectURL(window.ownURL)}window.ownURL=null;s.personal=false;s.exposure=100;s.warm=0;refresh()}
$('#own').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;e.target.value=''
 if(!['image/jpeg','image/png','image/webp'].includes(f.type))return notice('JPG, PNG, WebP 사진을 골라주세요.')
 let u=URL.createObjectURL(f),photo=new Image();photo.src=u
 try{await photo.decode()}catch{URL.revokeObjectURL(u);return notice('사진을 읽을 수 없어요.')}
 if(s.i!==9){URL.revokeObjectURL(u);return}
 clearPhoto();window.ownURL=u;images[u]=photo;s.personal=true;remember();s.items=[];focused=-1;s.h=12;s.sync=false;s.w=0;refresh()
 notice('제품 추가 또는 추천 배치를 선택하세요.')
}
function suiteGoods(k){modal('객실과 어울리는 제품',scenes[k+10].pins.map(([id])=>'<div class="row"><img src="'+goods[id].src+'"><span>'+goods[id].name+'</span>'+chip('상세','show('+id+')')+chip('담기','add('+id+');notice(\'담았어요\')')+'</div>').join('')+chip('장바구니','basket()'))}
function isoDay(n=0){let d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function stay(k=s.i>=10?s.i-10:0,conditions=null){
 if(conditions)k=conditions.k>=0?conditions.k:0
 const a=db.booking
 if(a&&!conditions)k=a.k
 let saved=a?'<hr><p>나의 예약 · '+seasons[a.k][0]+'<br>'+a.start+' — '+a.end+' · '+a.people+'인<br>'+money(a.total)+'</p><div class="rail">'+chip(a.inside?'체크아웃':'가상 체크인','checkStay()')+chip('객실 보기','visit('+Number(10+a.k)+')')+chip('예약 취소','delete db.booking;persist();stay()')+'</div>':''
 modal('Dalbam Stay','<div class="staybox"><small>JEJU　 /　가상 숙박 체험</small>'+saved+'<img id="suitepic" src="'+scenes[k+10].src+'"><label>객실<select id="suite" onchange="quote()">'+seasons.map(([name],j)=>'<option value="'+j+'" '+(j===k?'selected':'')+'>'+name+'</option>').join('')+'</select></label><label>체크인<input type="date" id="arrival" min="'+isoDay()+'" value="'+isoDay()+'" onchange="quote()"></label><label>체크아웃<input type="date" id="leave" min="'+isoDay(1)+'" value="'+isoDay(1)+'" onchange="quote()"></label><label>인원<select id="people"><option>1</option><option>2</option></select></label><p id="bill"></p><button class="dark" id="reserve" onclick="reserveSuite()">'+(a?'기존 예약 변경':'가상 예약하기')+'</button><p class="note">1~2인 동일 요금 · 실제 결제 및 숙박은 제공되지 않습니다.</p></div>')
 if(conditions){let d=new Date(conditions.start+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+conditions.nights);$('#arrival').value=conditions.start;$('#leave').value=d.toISOString().slice(0,10);if(conditions.k<0)notice('전체 지역 중 첫 객실을 표시했어요. 객실을 변경할 수 있어요.')}
 else if(a){$('#arrival').value=a.start;$('#leave').value=a.end;$('#people').value=a.people}
 quote()
}
function quote(){
 const k=+$('#suite').value,start=$('#arrival').value,end=$('#leave').value,days=(Date.parse(end)-Date.parse(start))/86400000,total=days*seasons[k][5]
 $('#suitepic').src=scenes[k+10].src
 let ok=start>=isoDay()&&days>0&&Number.isInteger(days)
 $('#bill').textContent=ok?money(seasons[k][5])+' × '+days+'박　·　'+money(total):'오늘 이후의 입실일과 그보다 늦은 퇴실일을 선택해 주세요.'
 $('#reserve').disabled=!ok
 return ok&&{start,end,k,total,people:$('#people').value}
}
function reserveSuite(){const a=quote();if(a){db.booking=a;persist();stay(a.k);notice('가상 예약을 저장했어요.')}}
function checkStay(){let a=db.booking;if(a.inside){delete db.booking;persist();stopMix();stay();notice('체크아웃을 마쳤어요.')}else{a.inside=true;persist();visit(a.k+10);playlist(seasons[a.k][4]);notice('제주에 오신 것을 환영해요.')}}
function routine(track=-1){
 modal('잠들기 전, 5분','<div class="staybox"><small>GOOD NIGHT　 /　DALBAM</small><p>4초간 들이쉬고 6초간 내쉬어요. 첫 5분 동안 호흡을 안내하고, 설정한 시간에 맞춰 달빛과 음악이 서서히 잦아들어요.</p><label>소리<select id="lull"><option value="-1">달밤 기본 선율</option>'+lists.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')+'<option value="-2">무음</option></select></label><label>루틴 길이<select id="minutes"><option value="5">5분</option><option value="15">15분</option><option value="30">30분</option><option value="60">60분</option></select></label><label>시작 시간<input type="time" id="when"></label><div class="rail">'+chip('지금 시작','startRest()')+chip('시작 예약','scheduleRest()')+chip('아침 햇살','sunrise()')+'</div><p id="alarmText"></p><p class="note">브라우저를 열어 두세요. 기기가 잠들면 예약이 지연될 수 있어요. 소리는 상단 음소거 설정을 따릅니다.</p></div>');$('#lull').value=track;alarmInfo()
}
let alarmId,alarmTime,restId
function alarmInfo(){if($('#alarmText'))$('#alarmText').innerHTML=alarmTime?alarmTime.toLocaleString('ko-KR')+' '+chip('예약 해제','clearTimeout(alarmId);alarmTime=null;alarmInfo()'):''}
function scheduleRest(){
 if(!$('#when').value)return notice('시작 시간을 골라주세요.')
 let d=new Date(),[h,m]=$('#when').value.split(':').map(Number),len=+$('#minutes').value
 d.setHours(h,m,0,0);if(d<=new Date())d.setDate(d.getDate()+1)
 clearTimeout(alarmId);alarmTime=d;alarmInfo()
 if(!audio&&!muted){audio=new AudioContext();master=audio.createGain();master.gain.value=.68;master.connect(audio.destination)}
 const chosen=+$('#lull').value;alarmId=setTimeout(()=>startRest(len,chosen),d-Date.now())
}
function startRest(len=+$('#minutes').value,track=+$('#lull').value){
 clearTimeout(alarmId);alarmTime=null;page('night');stopMix();on=true;update();music()
 window.resting=true
 if(track===-2){clearInterval(timer);if(master)master.gain.value=0}
 if(track>=0&&!muted)playlist(track)
 const initial=levels.slice()
 document.body.insertAdjacentHTML('beforeend','<div id="breathe"><i></i><p></p><span></span><button onclick="endRoutine()">루틴 종료</button></div>')
 let begin=Date.now()
 function step(){
 let t=(Date.now()-begin)/1000,r=Math.max(0,1-t/(len*60)),u=t%10
 $('#breathe i').style.transform='scale('+(reduced?1:.8+.6*(u<4?u/4:(10-u)/6))+')'
 $('#breathe p').textContent=t>=300?'편안한 밤 되세요':u<4?'천천히 들이쉬고':'편안하게 내쉬어요'
 $('#breathe span').textContent=Math.ceil(len*r)+'분 남음'
 $('#lit').style.opacity=r;$('#breathe').style.backgroundColor='rgba(5,9,16,'+(.38+.6*(1-r))+')'
 if(master)master.gain.value=track===-2?0:.68*r
 if(mixPlaying&&ac)nodes.forEach((n,i)=>n.gain.setTargetAtTime(initial[i]*r/100,ac.currentTime,.09))
 if(!r){on=false;endRoutine();update();music()}
 }
 restId=setInterval(step,100);step()
}
function endRoutine(){if(mixPlaying)stopMix();on=false;update();music();window.resting=false;clearInterval(restId);$('#breathe')?.remove();$('#lit').style.opacity='';if(master)master.gain.value=.68}
function sunrise(){stopMix();page('morning');if(!reduced)$('#cinema').animate([{filter:'brightness(.12)'},{filter:'brightness(1)'}],{duration:5000})}
