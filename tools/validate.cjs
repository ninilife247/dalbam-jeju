// Run from any directory using node tools/validate.cjs. Never contacts the network.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8')
global.window=global
global.location=new URL('http://127.0.0.1:8765/')
for (const f of ['config.example.js','data/moods.js','data/chat-stay.js','scripts/chat.js','scripts/ai-client.js'])require('../'+f)
let mode='ok',response,calls=0,results=[]
const system=read('prompts/system-prompt.md'),config=window.DALBAM_AI_CONFIG
global.fetch=async(url,init)=>{
 calls++
 if(url==='prompts/system-prompt.md')return new Response(system)
 const msg=JSON.parse(init.body)
 assert.ok(msg.system.includes('['+msg.feature+']'))
 assert.ok(!msg.system.includes(msg.feature==='chat'?'[mood]':'[chat]'))
 if(mode==='error')return new Response('',{status:500})
 if(mode==='throw')throw new Error()
 if(mode==='bad')return new Response('<html></html>')
 if(mode==='slow')return new Promise((_,reject)=>init.signal.addEventListener('abort',()=>reject(new Error())))
 return new Response(JSON.stringify(response))
}
const mood=moodPayload(),chat=stayPayload('12월 22일 월정리 3박 안내해줘')
const item=({id,name,title,reason,tip})=>({id,name,title,reason,tip,sources:[id]})
const pack=()=>({items:mood.candidates.map(item)})
const ask=(feature='mood',payload=mood,signal)=>DalAI.run(feature,payload,{signal})
function passed(name){results.push(name)}
async function main(){
 assert.equal(await ask(),null);assert.equal(calls,0);passed('꺼짐')
 config.enabled=true;config.features.chat=config.features.mood=true
 assert.equal(await ask(),null);assert.equal(calls,0);passed('주소 없음')
 config.endpoint=location.origin+'/ai'
 config.features.mood=false;assert.equal(await ask(),null);assert.equal(calls,0);passed('기능 꺼짐')
 config.features.mood=true;config.timeoutMs=80
 for(const m of ['error','throw','bad','slow']){
  mode=m;assert.equal(await ask(),null);passed(m)
 }
 const ac=new AbortController(),result=ask('mood',mood,ac.signal)
 setTimeout(()=>ac.abort(),5);assert.equal(await result,null);passed('사용자 취소')
 mode='ok'
 for(const [i,n,id] of [[0,3,'tide'],[1,5,'ember'],[2,10,'paper'],[3,1,'dawn'],[4,5,'snow']]){
  const p=moodPayload(i,n);assert.equal(p.candidates[0].id,id)
  response={items:p.candidates.map(item)}
  assert.deepEqual(await ask('mood',p),response);passed(p.type+' '+n+'분 → '+id)
 }
 for(const [name,patch] of Object.entries({
  '가짜 ID':{id:'bogus'},'가짜 이름':{name:'다른 테라스'},'공백':{title:' '},
  '외부 출처':{sources:['unrelated']},'없는 날짜':{tip:'2027-05-01 이에요.'},'제목 길이':{title:'가'.repeat(25)},
  '금칙어':{tip:'재 고가 있어요.'},'문장 수':{reason:'바람이 들려요.'},'없는 지명':{tip:'부산에는 바람이 불어요.'},
  '표시 코드':{title:'<script>'},'유보 누락':{tip:''}
 })){
  response=pack();Object.assign(response.items[0],patch)
  assert.equal((await ask()).items.length,4);passed(name+' → 부분 통과')
 }
 response=pack();response.items[1]=response.items[0];assert.equal((await ask()).items.length,4);passed('중복 제거')
 response.items=response.items.slice(0,3);assert.equal(await ask(),null);passed('세 건 미만')
 let q=structuredClone(mood);q.candidates[0].verified=false;response=pack()
 assert.equal((await ask('mood',q)).items[0].id,mood.candidates[1].id);passed('검증 후보 우선')
 for(const [key,values] of Object.entries({answer:[chat.answer+'?',chat.answer.replace(chat.conditions.start,'2037-08-01'),chat.answer.replace('월정리','부산'),'','가격이에요.',chat.answer.replace(chat.conditions.start,chat.conditions.end)],sources:[[],['fake'],[...chat.sources,...chat.sources]]})){
  for (const v of values){response={answer:chat.answer,sources:chat.sources,[key]:v};assert.equal(await ask('chat',chat),null)}
  passed('챗봇 '+key+' 오류 '+values.length+'종')
 }
 const chatTests=['어떤 객실이 있어요?', '모레 3박 일정 알려줘', '객실 가격은 얼마예요?', '부산 객실 알려줘', '12월 22일 월정리 3박 안내해줘'].map(q=>stayPayload(q))
 for (const p of chatTests){response={answer:p.answer,sources:p.sources};assert.deepEqual(await ask('chat',p),response)}
 passed('챗봇 5가지 정상 응답')
 for(const [q,k,ids] of [
  ['혼자 머물 곳 추천해줘',3,['pick-solo','hallasan','capacity']],
  ['둘이 머물 곳 추천해줘',1,['pick-pair','woljeong']],
  ['바다 보이는 곳 추천해줘',1,['pick-sea','woljeong']],
  ['노을 보이는 방 골라줘',2,['pick-sunset','oreum']],
  ['꽃 보이는 곳 추천해줘',0,['pick-flower','seongsan']],
  ['모레 혼자 3박 추천해줘',3,['pick-solo','hallasan','capacity','dates']],
  ['혼자 성산 추천해줘',0,['seongsan','capacity']],
  ['객실 추천해줘',-1,['overview']],
  ['혼자 가도 돼요?',-1,['capacity']]
 ]){const r=stayRule(q);assert.equal(r.conditions.k,k,q);assert.deepEqual(r.sources,ids,q)}
 for(const q of ['혼자 묵을 곳 가격 추천해줘','혼자 부산 추천해줘','5명 머물 곳 추천해줘'])assert.ok(stayRule(q).blocked,q)
 assert.deepEqual(stayRule('혼자 머물 곳 추천해줘',{k:1}).sources,['woljeong','capacity'])
 passed('객실 추천 13가지')
 {const p=stayPayload('혼자 머물 곳 추천해줘');response={lead:'혼자 머물 곳을 먼저 골라 봤어요.',answer:p.answer,sources:p.sources};assert.deepEqual(await ask('chat',p),response);passed('객실 추천 AI 응답')}
 const lead=async(q,s)=>{const p=stayPayload(q);response={lead:s,answer:p.answer,sources:p.sources};const r=await ask('chat',p);assert.equal(r.answer,p.answer);return r.lead}
 for(const [q,s] of [['어떤 객실이 있어요?','달밤에서 둘러볼 만한 네 곳을 모아 봤어요.'],['모레 3박 일정 알려줘','모레부터 3박으로 일정을 맞춰 봤어요.'],['월정리 3박 안내해줘','바다를 보며 쉬어 가는 월정리 일정이에요.'],['객실 추천해줘','달밤에서 추천할 네 곳을 하나씩 소개할게요.'],['체크인 방법','체크인부터 체크아웃까지 순서대로 알려 드릴게요.']])assert.equal(await lead(q,s),s)
 passed('첫 문장 5가지 정상')
 for(const [name,q,s] of [
  ['없는 시설','수영장 말고 스파 있는 월정리 알려줘','스파를 보며 쉬는 월정리 일정이에요.'],
  ['다른 객실','월정리 3박 안내해줘','성산에서 쉬는 일정이에요.'],
  ['다른 기간','월정리 3박 안내해줘','월정리에서 5박 쉬는 일정이에요.'],
  ['묻지 않은 날','월정리 3박 안내해줘','내일 월정리에서 쉬는 일정이에요.'],
  ['부정','월정리 3박 안내해줘','월정리 바다가 안 보이는 곳이에요.'],
  ['두 문장','월정리 3박 안내해줘','먼저 소개할게요. 월정리 일정이에요.'],
  ['되묻기','월정리 3박 안내해줘','월정리 일정 살펴볼게요?'],
  ['가상 부정','실제 숙박인가요?','실제 체험이에요.'],
  ['자료 밖','부산 객실 알려줘','궁금한 점부터 짚어 드릴게요.']
 ]){assert.equal(await lead(q,s),undefined);passed('첫 문장 '+name+' → 첫 문장만 제외')}
 const examples=system.split('\n').filter(l=>/^\{"(?:id|answer)"/.test(l)).map(x=>JSON.parse(x))
 assert.equal(examples.length,6)
 for(const ex of examples){
  if(ex.id){
   response=pack();response.items[response.items.findIndex(x=>x.id===ex.id)]=ex
   assert.equal((await ask()).items.length,5)
   const c=mood.candidates.find(c=>c.id===ex.id)
   assert.deepEqual(c.reason.split(/(?<=\.) /).sort(),ex.reason.split(/(?<=\.) /).sort())
   assert.equal(ex.tip,c.tip);assert.equal(ex.title,c.title)
  }else{
   const p=chatTests.find(x=>x.sources[0]===ex.sources[0]);response=ex
   assert.deepEqual(await ask('chat',p),ex)
  }
  passed('좋은 예 '+ex.sources[0])
 }
 console.log(results.join('\n'));console.log('PASS',results.length)
}
main().catch(e=>{console.error(results,e);process.exitCode=1})
