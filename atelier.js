scenes.push({src:asset('atelier.webp'),name:'제주 바다 작업실',en:'My Room',pins:[],win:18})
const cuts=goods.map((_,i)=>asset('o'+(i<12?1:2)+'-'+i%12+'.webp'))
const here=()=>document.body.dataset.tab
let lastRoom={shop:0,jeju:10}
function page(name,i){
 if(window.book)book.exit()
 if(document.body.classList.contains("immersive"))leaveScene()
 if(typeof endRoutine==='function' && window.resting)endRoutine()
 if(dialog.open)dismiss()
 cancel()
 if(s.i!==9)lastRoom[s.i<10?'shop':'jeju']=s.i
 if(name!=='morning')reelState.get(vid)?.stop()
 document.body.dataset.tab=name
 document.querySelectorAll('nav button').forEach(b=>{if(b.dataset.page===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})
 away=name!=='night';music()
 if(name==='shop'||name==='jeju'||name==='mine'){
  switchRoom(i??(name==='mine'?9:lastRoom[name]))
  $('#shop').scrollTop=0;$('#side').scrollTop=0
 }
 if(name==='morning')rollFilm()
 if(name==='mood')book.home()
 if(name==='night'){sky();window.nightInvite?.()}
 else cancelAnimationFrame(frame)
}
document.addEventListener('click',e=>{let a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();page(a.hash.slice(1))}})
const plan=[
 [1105,500,88],[279,636,183],[756,215,143],[600,258,95],[730,717,611],[730,661,553],[708,549,151],[850,649,159],[674,658,281],[750,537,206],[138,620,276],[732,762,836],[1105,634,145],[206,731,322],[365,606,305],[343,637,326],[1105,500,41],[1105,500,28],[1105,500,55],[1105,500,68],[1105,500,107],[1105,500,59],[1105,500,141],[1105,500,69]]
const sideIds=[0,16,17,18,19,20,21,22,23],sleepIds=[5,6,7,8,9]
const families=[sideIds,[1,14,15],[6,9],[7,8],[2,3]]
const baseOf=id=>sideIds.includes(id)?12:sleepIds.includes(id)?4:-1
const entry=(id,paint=0)=>({id,x:plan[id][0],y:plan[id][1],size:plan[id][2],paint,flip:false})
rooms[9]={...blank(9),items:[11,4,12,0,13].map(i=>entry(i))}
let prior=null,focused=-1,previous=false,stack=[],boxes=[]
function copy(x){return JSON.parse(JSON.stringify(x))}
function remember(){previous=false;prior=copy(s.items);stack.push(prior);if(stack.length>30)stack.shift()}
function undoRoom(){if(!stack.length)return notice('되돌릴 변경이 없어요.');s.items=stack.pop();previous=false;prior=stack.at(-1)||null;focused=-1;refresh()}
function compareRoom(){previous=!previous;refresh()}
function panel(){
 $('#compare').textContent=previous?'적용 후':'적용 전'
 $('#pieces').innerHTML=s.items.map((a,j)=>'<button title="'+goods[a.id].name+'" aria-label="'+goods[a.id].name+' 편집" class="'+(j===focused?'focused':'')+'" onclick="edit('+j+')"><img src="'+goods[a.id].src+'"></button>').join('')
 let item=s.items[focused]
 $('#placed').innerHTML=(item?'<div class="row"><span>'+goods[item.id].name+'</span>'+chip('편집','edit('+focused+')')+'</div>':'')+'<div class="row"><strong>'+s.items.length+'개 · '+money(s.items.reduce((n,a)=>n+goods[a.id].price,0))+'</strong>'+chip('견적 보기','estimate()')+chip('비우기','emptyRoom()')+'</div>'
}
function emptyRoom(){if(s.items.length){remember();s.items=[];focused=-1;refresh()}}
function removeItem(i){remember();let id=s.items[i].id;s.items=s.items.filter(a=>a.id!==id&&(s.personal||baseOf(a.id)!==id));focused=-1;refresh()}
function place(id,paint=0){
 let b=s.b,t=s.tone
 if(s.i!==9||here()!=='mine')page('mine')
 else dismiss()
 remember()
 if(id<=3){s.b=b;s.tone=t}
 let group=families.find(v=>v.includes(id))||[id],old=s.items.find(a=>a.id===id)
 let gone=s.items.find(a=>group.includes(a.id)&&a.id!==id)
 s.items=s.items.filter(a=>!group.includes(a.id))
 let parent=baseOf(id),added=!s.personal&&parent!==-1&&!s.items.some(a=>a.id===parent)
 if(added)s.items.push(entry(parent))
 s.items.push(old?{...old,paint}:entry(id,paint))
 focused=s.items.length-1
 refresh()
 notice(added?goods[parent].name+'도 함께 배치하고 견적에 포함했어요.':gone?goods[gone.id].name+' 자리에 바꿔 놓았어요.':goods[id].name+' 적용 완료')
}
function edit(i){
 previous=false;focused=i;refresh()
 const a=s.items[i],attached=!s.personal&&baseOf(a.id)!==-1
 modal(goods[a.id].name,'<div class="rail">'+chip('조금 작게','tune(-1)')+chip('조금 크게','tune(1)')+chip('좌우 반전','tune(0)')+chip('제자리로','tune(2)')+chip('삭제','removeItem('+i+');dismiss()')+'</div><p>'+(attached?'받침 가구를 옮기면 함께 이동합니다.':'사진을 드래그해 위치를 바꾸세요.')+(!s.personal&&[4,12].includes(a.id)?' 삭제하면 위에 놓인 제품도 함께 빠집니다.':'')+'</p>'+chip('제품 상세','show('+a.id+')'))
}
function tune(d){
 remember();let a=s.items[focused],p=plan[a.id]
 if(d===2)Object.assign(a,entry(a.id,a.paint))
 else if(!d)a.flip=!a.flip
 else a.size=Math.max(p[2]*.25,Math.min(p[2]*2,a.size*(1+d*.08)))
 dismiss();refresh()
}
function paintStudio(g){
 let arr=previous?(prior||[]):s.items
 boxes=[]
 const order=id=>id===10?-5:id===11?-4:id===3?-3:id===5?3:id===13?6:id===2?7:baseOf(id)!==-1?4:1
 const sorted=[...arr].sort((a,b)=>order(a.id)-order(b.id)||a.y-b.y)
 function shadow(x,y,w,h,alpha){
  g.save();g.translate(x,y);g.scale(w,h);let z=g.createRadialGradient(0,0,0,0,0,1);z.addColorStop(0,'rgba(36,15,4,'+alpha+')');z.addColorStop(.6,'rgba(45,19,7,'+(alpha*.49)+')');z.addColorStop(1,'#31180600');g.fillStyle=z;g.fillRect(-1,-1,2,2);g.restore()
 }
 for(let a of sorted){
  let id=a.id,photo=img(cuts[id]);if(!photo.naturalWidth)continue
  let parent=arr.find(p=>p.id===baseOf(id)),x=a.x,y=a.y,w=a.size
  if(parent&&!s.personal){let [px,py,pw]=plan[parent.id],k=parent.size/pw;x=parent.x+(a.x-px)*k;y=parent.y+(a.y-py)*k;w*=k}
  let h=w*photo.naturalHeight/photo.naturalWidth
  if(id===11)h=w*.237
  if(id===10&&!s.personal){w=a.paint===1?73:w;h=645;x=w*.5}
  if(id===2&&!s.personal)y=h-6
  if(id===5)h=w*.303
  if(id===8)h=w*.42
  if(id===9)h=w*.5
  if(id===4)h=w*.595
  if(id===12)h=w*1.03
  if(id===9&&arr.some(a=>a.id===5))y-=42
  let floor=baseOf(id)===-1&&![2,3,10].includes(id)
  if(floor){
   shadow(x+w*.1,y-h*.033,w*.7,Math.max(12,w*.085),.42)
   shadow(x,y-3,w*.55,Math.max(5,w*.03),.54)
   if(id===13){for(let [u,v] of [[-.47,-.07],[-.19,0],[.21,-.12],[.48,-.07]])shadow(x+w*u,y+w*v,w*.063,6,.58)}
   if([4,12,14,15].includes(id))for(let sign of [-1,1])shadow(x+sign*w*.436,y,w*.1,6,.64)
  }else if(parent)shadow(x+5,y-2,w*.61,w*.08,.49)
  if(id===3)shadow(x+12,y-h*.43,w*.72,h*.65,.55)
  let shade=a.paint===1?([4,12,13,14,15].includes(id)?'brightness(.68) saturate(.85)':'sepia(.32) hue-rotate(43deg)'):a.paint===2?([4,12,13,14,15].includes(id)?'saturate(.25)':'sepia(.32) hue-rotate(-40deg)'):''
  let key=[id,a.paint].join('/')
  if(!cache[key]){
   let c=cache[key]=document.createElement('canvas');c.width=photo.naturalWidth;c.height=photo.naturalHeight;let q=c.getContext('2d')
   q.filter='brightness(.964) saturate(.94) sepia(.09) '+shade;q.drawImage(photo,0,0);q.filter='none';q.globalCompositeOperation='source-atop'
   let l=q.createLinearGradient(0,0,c.width,c.height*.23);l.addColorStop(0,'#ffdaa231');l.addColorStop(.45,'#ffc57e05');l.addColorStop(1,'#4b251938');q.fillStyle=l;q.fillRect(0,0,c.width,c.height)
  }
  g.save();g.translate(x,y);if(a.flip)g.scale(-1,1)
  g.shadowColor='rgba(58,27,12,.25)';g.shadowOffsetX=w*.028;g.shadowOffsetY=3;g.shadowBlur=Math.min(18,w*.055)
  g.drawImage(cache[key],-w/2,-h,w,h);g.restore()
  boxes.push({x,y,w,h,a})
 }
}
function lightStudio(glow,night){
 for(let {x,y,w,h,a} of boxes)if(a.id<4||a.id===18)glow(x,y-h*(a.id===2?.23:.73),(.13+.63*night)*s.b/100)
}
cv.onpointerdown=e=>{
 if(s.i!==9||previous)return
 let [x,y]=loc(e);x*=1440;y*=810
 let o=boxes.findLast(b=>{let u=(x-b.x)/b.w+.5,v=(y-b.y)/b.h+1;if(u<0||u>=1||v<0||v>=1)return false;let c=cache[b.a.id+"/"+b.a.paint];return c.getContext("2d").getImageData(Math.floor((b.a.flip?1-u:u)*c.width),Math.floor(v*c.height),1,1).data[3]>34})
 if(!o)return
 drag={o,x,y,px:o.a.x,py:o.a.y,moved:false};cv.setPointerCapture(e.pointerId)
}
cv.onpointermove=e=>{
 if(!drag)return
 let [x,y]=loc(e);x=x*1440-drag.x;y=y*810-drag.y
 if(!drag.moved&&Math.hypot(x,y)<9)return
 if(!drag.moved)remember()
 drag.moved=true
 let {a,w,h}=drag.o,id=a.id,parent=baseOf(id),clamp=(n,l,r)=>Math.min(r,Math.max(l,n))
 let dx=parent===12?9:parent===4?(id===5?6:70):1440
 if(s.personal){a.x=clamp(drag.px+x,0,1440);a.y=clamp(drag.py+y,20,810);render();return}
 if(id!==10)a.x=clamp(drag.px+x,Math.max(w/2,plan[id][0]-dx),Math.min(1440-w/2,plan[id][0]+dx))
 if(parent===-1&&![2,10].includes(id))a.y=clamp(drag.py+y,id===3?h:Math.max(h,586),id===3?477:800)
 render()
}
cv.onpointerup=()=>{if(!drag)return;let d=drag;drag=null;focused=s.items.indexOf(d.o.a);if(d.moved)panel();else edit(focused)}
cv.onpointercancel=()=>drag=null
cards();countBag();refresh();page('night')
document.body.removeAttribute('inert')
