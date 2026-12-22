// All requests pass through this boundary. Nothing here is a credential.
;(() => {
  'use strict'
  const local = ['localhost','127.0.0.1','[::1]'].includes(location.hostname) &&
    ['http:','https:'].includes(location.protocol)
  const ready = local && !window.DALBAM_AI_CONFIG
    ? import(new URL('config.js', document.baseURI).href).catch(()=>{})
    : Promise.resolve()
  const settings = () => window.DALBAM_AI_CONFIG || {}
  const limits = {chat: 420, lead: 60, title: 24, reason: 144, tip: 70}
  const simple = v => typeof v === 'string' && v.trim() && v === v.trim() &&
    !/[<>\p{Cc}\p{Cf}\p{Extended_Pictographic}]/u.test(v)
  const scalar = x => simple(x) || Number.isSafeInteger(x)
  const exact = (obj,keys) => obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k))
  const list = x=>Array.isArray(x) && x.length && x.every(scalar) && new Set(x).size===x.length
  const sensitive = /@|https?:|www\.|(?:\d[\s.-]*){9}|(?:비밀|인증)번호|API\s*키|카드번호|전화번호|연락처/i
  const compact = s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
  const commerce = /가격|재고|할인|요금|특가|쿠폰|최저가|품절|배송비|금액|영업중|재입고|원가|원에판매|예약가능|빈방|매진|무료|₩|[$€]|\d[,.\d]*만?원|퍼센트|%/
  function clean(s,max) {
    if(!simple(s) || [...s].length>max || sensitive.test(s) || /[?？!！]/.test(s)) return false
    const v=compact(s)
    return !commerce.test(v) && !/무조건|유일한|완벽|최고|반드시|보장|치료|효능|확실히|하세요|해라|해야한다/.test(v)
      && !(settings().blockedPatterns||[]).some(p=>simple(p)&&v.includes(compact(p)))
  }
  function active(feature){
    const c=settings()
    if(!local || !['mood','chat'].includes(feature) || c.enabled!==true ||
        c.features?.[feature]!==true || !simple(c.endpoint)) return false
    try {
      const u=new URL(c.endpoint)
      return !u.username&&!u.password&&!u.search&&!u.hash &&
        (u.protocol==='https:' || (u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)))
    }catch{return false}
  }
  // The provider sees only explicitly selected fields. Never spread a room or booking object.
  function inputs(feature,p){
    if(feature==='mood'){
      const candidates=p.candidates.map(({id,name,place,score,title,reason,tip,verified})=>
        ({id,name,place,score,title,reason,tip,verified:verified===true}))
      if(!simple(p.type)||!Number.isFinite(p.minutes)||!list(candidates.map(c=>c.id)) || !list(candidates.map(c=>c.name)) ||
         candidates.some(c=>![c.name,c.place,c.title,c.reason,c.tip].every(simple)||!Number.isFinite(c.score))) return null
      return {type:p.type,minutes:p.minutes,candidates}
    }
    if(!list(p.sources)||!simple(p.answer)||!simple(p.question)||p.question.length>300||sensitive.test(p.question.replace(/\d{4}-\d\d-\d\d/g,'')))return null
    const facts=p.facts.map(({id,text})=>({id,text}))
    const conditions={}
    for(const key of ['start','end','nights','k','place','date','region','area','location','season','room','scope','period','day','type']){
      const v=p.conditions?.[key]
      if(scalar(v)&&String(v).length<=64) conditions[key]=v
    }
    if(Array.isArray(p.conditions?.defaults))conditions.defaults=p.conditions.defaults.filter(v=>['오늘','1박','전체 객실'].includes(v))
    const leadWords=Array.isArray(p.leadWords)?p.leadWords.filter(simple):[]
    return {question:p.question,answer:p.answer,sources:p.sources,facts,conditions,leadWords}
  }
  const vocabulary=new Set('이 그 해당 먼저 잠시 천천히 함께 그리고 또 이곳은 이번에는 그래서 이제 이어서 대신 가볍게 잘 한 번 더 또는 기준으로 보면 여기서는 달밤의 가상 공간을 안내해요 확인 필요 저장된 정보에는 없어요 말하지 않은 조건은 로 으로 봤어요 원하는 경우 직접 고를 수 있어요'.split(' '))
  const terms=s=>(s.normalize('NFKC').match(/[가-힣A-Za-z0-9]+/g)||[])
  const stem=t=>t.replace(/(?:에서는|에서도|이라는|에서|으로|부터|까지|에는|은|는|을|를|과|와|이|가|에|의|도|로|만)$/u,'')
  function grounded(text,material){
    const allowed=new Set(terms(material).map(stem))
    if(!terms(text).every(t=>vocabulary.has(t)||allowed.has(stem(t))))return false
    const dates=text.match(/\d{4}[-./]\d{1,2}[-./]\d{1,2}|(?:\d{1,2}월\s*)?\d{1,2}일|\d+박|\d+분|\d+시/g)||[]
    return dates.every(v=>material.includes(v))
  }
  // The only free-form sentence. It may greet or frame, never add a fact:
  // every word must come from the locally built list, with no negation.
  function leadOk(s,p){
    if(!p.leadWords.length||!clean(s,limits.lead)||!/^[^.。]+요\.$/.test(s))return false
    if(!/^[가-힣0-9 ,]+\.$/.test(s)||/없|않|못|(?:^| )안 /.test(s))return false
    const allowed=new Set(p.leadWords.map(stem))
    return terms(s).every(t=>allowed.has(stem(t)))&&!p.answer.includes(s)
  }
  function answer(feature,p,r){
    if(feature==='chat'){
      const hasLead=!!r&&Object.hasOwn(r,'lead')
      if(!exact(r,hasLead?['lead','answer','sources']:['answer','sources']) || !clean(r.answer,limits.chat) || !list(r.sources))return null
      const evidence=p.facts.filter(x=>r.sources.includes(x.id))
      if(evidence.length!==r.sources.length || !r.sources.every(x=>p.sources.includes(x)))return null
      const material=[p.answer,...evidence.map(x=>x.text)].join(' ')
      // Require every confirmed sentence exactly once. No reversal of a date pair
      // or of a refusal by reusing isolated words from the question.
      const ordered=s=>s.split(/(?<=[.。]) +/).sort().join('\n')
      if(ordered(r.answer)!==ordered(p.answer)||r.sources.length!==p.sources.length||
          (p.answer.startsWith('저장된 정보에는 없어요.')&&!r.answer.startsWith('저장된 정보에는 없어요.'))||
          !grounded(r.answer,material) || !/요[.]?$/.test(r.answer) ||
          (p.answer.includes('저장된 정보에는 없어요')&&!r.answer.includes('저장된 정보에는 없어요')) ||
          (material.includes('확인 필요')&&!r.answer.includes('확인 필요'))) return null
      const count=r.answer.split(/[.。](?:\s+|$)/).filter(Boolean).length
      if(count<1||count>8)return null
      // A bad lead is dropped alone; the confirmed sentences still stand.
      return {...(hasLead&&leadOk(r.lead,p)?{lead:r.lead}:{}),answer:r.answer,sources:r.sources}
    }
    if(!exact(r,['items'])||!Array.isArray(r.items)||r.items.length>5)return null
    const items=[],names=new Set(),ids=new Set()
    for(const v of r.items){
      if(!exact(v,['id','name','title','reason','tip','sources']))continue
      const {id,name,title,reason,tip,sources}=v
      const c=p.candidates.find(c=>c.id===id&&c.name===name)
      if(!c || names.has(name)||ids.has(id)||!list(sources)||sources.length!==1||sources[0]!==id)continue
      if(!clean(title,limits.title)||!clean(reason,limits.reason)||!clean(tip,limits.tip))continue
      if(!/^[^.。]+요\.\s+[^.。]+요\.$/.test(reason)||/[.。]/.test(title)||!/^([^。\.]+)[.]?$/.test(tip))continue
      const material=[c.name,c.place,c.title,c.reason,c.tip].join(' ')
      if(!grounded([title,reason,tip].join(' '),material))continue
      // Reject repeated sentences and names copied from a different candidate.
      const clauses=reason.split('. ').map(t=>t.replace(/[.]$/,''))
      if(clauses[0]===clauses[1]||!tip.endsWith('요.'))continue
      if(p.candidates.some(other=>other.id!==id&&[title,reason,tip].some(t=>t.includes(other.name)&&!material.includes(other.name))))continue
      if(!c.verified&&!reason.includes('확인 필요'))continue
      items.push(v);ids.add(id);names.add(name)
    }
    const first=items.findIndex(v=>p.candidates.some(c=>c.id===v.id&&c.verified))
    if(items.length<3||first<0)return null
    if(first>0)items.unshift(items.splice(first,1)[0])
    return {items}
  }
  async function run(feature,data,{signal}={}){
    await ready
    if(signal?.aborted || !active(feature))return null
    const c=settings(), controller=new AbortController()
    const cancel=()=>controller.abort()
    signal?.addEventListener('abort',cancel,{once:true})
    const timer=setTimeout(cancel,Number.isFinite(c.timeoutMs)&&c.timeoutMs>0?c.timeoutMs:8000)
    try{
      const payload=inputs(feature,data)
      if(!payload)return null
      const {question,...publicData}=payload
      if(commerce.test(compact(JSON.stringify(publicData)))||commerce.test(compact(question||'')))return null
      const opt={signal:controller.signal,redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'}
      const prompt=await fetch('prompts/system-prompt.md',opt)
      if(!prompt.ok)return null
      const md=await prompt.text()
      const sections=md.split(/^\[(mood|chat)\]\s*$/m)
      const i=sections.indexOf(feature)
      if(i<=0||!sections[i+1]?.trim()||controller.signal.aborted)return null
      const system=sections[0].trim()+'\n\n['+feature+']\n'+sections[i+1].trim()
      const response=await fetch(c.endpoint,{...opt,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({feature,system,payload})})
      if(!response.ok||Number(response.headers?.get('content-length'))>65536)return null
      const body=await response.text()
      if(controller.signal.aborted||!active(feature)||body.length>65536)return null
      return answer(feature,payload,JSON.parse(body))
    }catch{return null}
    finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
  }
  window.DalAI=Object.freeze({active,run,ready})
})()
