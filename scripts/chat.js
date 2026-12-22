;(()=>{
'use strict'
const D=window.STAY_CHAT_DATA
function dateKey(d){
 return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function addDays(start,n){
 const d=new Date(start+'T12:00:00')
 d.setDate(d.getDate()+n)
 return dateKey(d)
}
function parse(question,adjust={}){
 const q=String(question).trim().toLowerCase(),today=dateKey(new Date()),year=+today.slice(0,4)
 const rooms=D.rooms.map((r,i)=>r.words.some(w=>q.includes(w))?i:-1).filter(i=>i>=0)
 const explicit=q.match(/(?:(\d{4})\s*(?:년|[.\/-])\s*)?(\d{1,2})\s*(?:월|[.\/-])\s*(\d{1,2})\s*일?/)
 const relative=q.match(/오늘|내일|모레|글피|어제/)
 const nightsText=q.match(/(-?[\d.]+)\s*박/) || q.match(/(하루|이틀|사흘|일주일)/)
 const defaults=[]
 let start=today,k=rooms[0]??-1,nights=nightsText?({하루:1,이틀:2,사흘:3,일주일:7}[nightsText[1]]??Number(nightsText[1])):1
 let error=''
 if(adjust.start)start=adjust.start
 else if(explicit){
  const [,y,m,d]=explicit
  const md=String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0')
  start=(y||year+Number(md<today.slice(5)))+'-'+md
 }else if(relative)start=addDays(today,{오늘:0,내일:1,모레:2,글피:3,어제:-1}[relative[0]])
 else if(/주말|다음\s*주|다음\s*달|지난|[0-9]\s*월|[0-9]\s*일/.test(q))error='relative'
 else defaults.push('오늘')
 if(start<today||addDays(start,0)!==start)error='date'
 if(adjust.nights!=null)nights=+adjust.nights
 else if(!nightsText){
  if(/당일치기|무박/.test(q))error='duration'
  else defaults.push('1박')
 }
 if(!Number.isSafeInteger(nights)||nights<1||nights>365000||addDays(start,nights).length!==10)error='duration'
 if(adjust.k!=null)k=+adjust.k
 else if(D.unknownRegion.test(q))error='room'
 else if(rooms.length>1)error='ambiguity'
 else if(!rooms.length&&!/전체|제주/.test(q))defaults.push('전체 객실')
 if(/(?:[3-9]|\d{2,})\s*(?:명|인)|(?:세|네|다섯)\s*명/.test(q))error='capacity'
 const faq=D.faq.find(x=>x.match.test(q))
 // 장소를 직접 고르면(adjust.k) 추천 대신 고른 장소를 따른다.
 const pick=adjust.k==null&&!rooms.length&&D.wants.test(q)?D.picks.find(x=>x.match.test(q)):null
 if(pick&&!error){
  k=pick.k
  if(defaults.includes('전체 객실'))defaults.splice(defaults.indexOf('전체 객실'),1)
 }
 const conditions={start,nights,k,end:error?'':addDays(start,nights),region:k<0?'제주 전체':D.rooms[k].region,defaults}
 const outside=D.outside.find(x=>x.match.test(q))
 const general=/공간|(?:^|\s)방|객실|스테이|숙소|추천|풍경|제주|장소|어디|인사|안녕/.test(q)
 let facts=[]
 if(outside||error||(!rooms.length&&!pick&&!faq&&!general&&!relative&&!explicit&&!nightsText)){
  const reason=outside?.text||D.reasons[error]||D.reasons.unrecognized
  facts=[{id:outside?.id||error||'unrecognized',text:D.noInfo+' '+reason}]
  return {conditions,facts,answer:facts[0].text,sources:[facts[0].id],blocked:true,error}
 }
 if(pick)facts.push({id:pick.id,text:pick.text})
 if(k>=0)facts.push({id:D.rooms[k].id,text:D.rooms[k].line})
 if(faq)facts.push({id:faq.id,text:faq.text})
 if(!facts.length)facts.push({id:'overview',text:'성산의 유채밭 침실, 월정리 테라스, 오름의 억새 거실, 한라산의 귤밭 서재가 있어요.'})
 if((explicit||relative||nightsText||adjust.start||adjust.nights)&&(pick||!['capacity','demo','cancel','checkin'].includes(faq?.id)))
  facts.push({id:'dates',text:start+' 입실, '+conditions.end+' 퇴실로 '+nights+'박이에요.'})
 return {conditions,facts,answer:facts.map(f=>f.text).join(' '),sources:facts.map(f=>f.id),blocked:false,error:''}
}
window.stayRule=parse
// 첫 문장에 허용할 단어 목록. 근거에 없는 시설·지명·수치는 여기서 빠지므로 검사에 걸린다.
function leadWords(question,{conditions,facts,blocked}){
 if(blocked)return []
 const words=[...D.lead.common]
 for(const f of facts){
  if(D.rooms.some(r=>r.id===f.id))words.push(...D.lead.room,...f.text.match(/[가-힣]+/g))
  else words.push(...(D.lead[f.id]||[]))
  if(f.id==='dates')words.push(conditions.nights+'박')
 }
 words.push(...D.lead.echo.filter(w=>question.includes(w)))
 return [...new Set(words)]
}
window.stayPayload=question=>{
 const rule=parse(question),{conditions,answer,sources,facts,blocked}=rule
 const risky=/@|https?:|\d{5,}|\d{2,4}[-. ]\d{3,4}[-. ]\d{4}|주소|연락|전화|계좌|주민|신분|비밀|암호|카드|본명|이름|메일|생년|성함|예약번호|API\s*KEY/i.test(question)
 return {question:blocked?'범위 밖 질문':risky?'가상 스테이 안내':question,conditions,answer,sources,facts,leadWords:leadWords(question,rule)}
}
})()

;(()=>{
 const D=window.STAY_CHAT_DATA
 window.openStayChat=function(){
  modal('스테이 안내',`<div id="stayTalk">
   <p class="stBubble">안녕하세요. 제주 사계절 객실과 가상 예약을 안내해요. 날짜와 장소를 함께 써도 좋아요.</p>
   <div class="stChips" id="stChoices" aria-label="자주 묻는 질문"></div>
   <div id="stThread" aria-live="polite"></div>
   <form id="stAsk" autocomplete="off">
    <input id="stQuestion" type="text" maxlength="150" aria-label="스테이 질문" placeholder="예시  모레 월정리 3박" autocomplete="off">
    <button class="dark" type="submit">보내기</button>
   </form>
   <p class="note" id="stPrivacy"></p>
  </div>`)
  const root=$('#stayTalk'),thread=$('#stThread'),inp=$('#stQuestion'),AI=window.DalAI
  let controller=null
  const activated=()=>!!AI?.active('chat')
  function disclosure(){root.querySelector('#stPrivacy').textContent=(activated()?'쓴 질문은 AI에게 전달돼요. 개인정보는 적지 마세요. ':'')+'이 창을 닫으면 대화가 사라져요. 실제 숙박 예약은 할 수 없어요.'}
  disclosure()
  Promise.resolve(AI?.ready).then(disclosure,disclosure)
  const observer=new MutationObserver(()=>{
   if(!root.isConnected||!dialog.open){observer.disconnect();controller?.abort()}
  })
  observer.observe(dialog,{subtree:true,childList:true,attributes:true,attributeFilter:['open']})
  function part(parent,tag,text,c=''){
   const el=document.createElement(tag);el.className=c;el.textContent=text;parent.append(el);return el
  }
  function btn(parent,text,callback){
   const b=part(parent,'button',text,'chip');b.type='button';b.onclick=callback;return b
  }
  function reveal(){
   if(dialog.open&&root.isConnected){
    const hidden=thread.getBoundingClientRect().bottom-dialog.getBoundingClientRect().bottom
    if(hidden>0) dialog.scrollTop+=hidden+22
   }
  }
  function answer(q,rule,result,status){
   thread.replaceChildren()
   part(thread,'p',q,'stBubble stUser')
   if(status)part(thread,'p',status,'note')
   part(thread,'p',result?[result.lead,result.answer].filter(Boolean).join(' '):rule.answer,'stBubble')
   if(result)part(thread,'p','AI가 달밤 정보를 바탕으로 쓴 거예요','note')
   const a=rule.conditions
   if(a.defaults.length)part(thread,'p','말하지 않은 조건은 '+a.defaults.join(' · ')+' 기준으로 봤어요.','note')
   if(!rule.blocked)part(thread,'p',a.start+' → '+a.end+'　·　'+a.nights+'박　·　'+a.region,'stSummary')
   const row=part(thread,'div','','stChips')
   const editor=part(thread,'div','','stEditor')
   function adjust(key){
    editor.replaceChildren()
    const field=part(editor,key==='k'?'select':'input','')
    field.setAttribute('aria-label',({k:'장소',nights:'숙박 일수',start:'입실일'})[key])
    if(key==='k'){
     ;['제주 전체',...D.rooms.map(x=>x.region)].forEach((x,i)=>{part(field,'option',x).value=i-1})
    }else{
     field.type=key==='start'?'date':'number'
     field.min=key==='start'?isoDay():'1';field.required=true
    }
    field.value=a[key]
    btn(editor,'적용',()=>{
     if(!field.reportValidity())return
     const v=key==='start'?field.value:+field.value
     const changes={...rule.adjusted,[key]:v}
     ask(q,false,changes)
    })
    field.focus();reveal()
   }
   btn(row,'날짜 고르기',()=>adjust('start'));btn(row,'기간 고르기',()=>adjust('nights'));btn(row,'장소 고르기',()=>adjust('k'))
   const actions=part(thread,'div','','stChips')
   if(!rule.blocked){
    btn(actions,'가상 예약 화면으로',()=>stay(Math.max(0,a.k),{...a})).className='dark'
    if(a.k>=0)btn(actions,'이 객실 보기',()=>visit(10+a.k))
    else part(thread,'span','전체를 골랐다면 예약 화면은 첫 객실인 성산부터 열려요.','note')
   }
   btn(actions,'다른 질문',()=>{thread.replaceChildren();dialog.scrollTop=0;inp.focus({preventScroll:true})})
   reveal()
  }
  async function ask(q,direct=false,changes={}){
   if(!q)return
   controller?.abort()
   const current=controller=new AbortController()
   const rule=stayRule(q,changes);rule.adjusted=changes
   // 자료 밖 질문은 답이 정해져 있으므로 AI에 보내지 않는다.
   if(!direct||rule.blocked||!activated())return answer(q,rule)
   thread.replaceChildren()
   part(thread,'p',q,'stBubble stUser');part(thread,'p','저장된 자료로 답을 다듬고 있어요.','note')
   btn(thread,'기다리지 않고 규칙 결과 보기',()=>{current.abort();answer(q,rule)})
   reveal()
   let result=null
   try{result=await AI.run('chat',stayPayload(q),{signal:current.signal})}catch{}
   if(current.signal.aborted||!root.isConnected||!dialog.open)return
   answer(q,rule,result,result?'':'AI 답을 받지 못해서 규칙으로 답해요')
  }
  D.buttons.forEach(q=>btn($('#stChoices'),q,()=>ask(q)))
  $('#stAsk').onsubmit=e=>{e.preventDefault();const q=inp.value.trim();inp.value='';ask(q,true)}
 }
})()
