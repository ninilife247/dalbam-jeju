// Submit only the six built-in examples to this machine's Dalbam test queue.
'use strict'
const port = Number(process.env.DALBAM_TEST_PORT || 8765)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('포트를 확인하세요.')
const origin='http://127.0.0.1:'+port
global.window=global
global.location=new URL(origin+'/')
require('../data/moods.js')
require('../data/chat-stay.js')
require('../scripts/chat.js')
const originalFetch=global.fetch
global.fetch=(url,options={})=>{
 const u=new URL(url,origin)
 if(u.origin!==origin)throw Error('로컬 서버만 허용합니다.')
 return originalFetch(u,{...options,redirect:'error',headers:{...options.headers,Origin:origin}})
}
async function main(){
 const config=await (await fetch('/config.js')).text()
 const match=config.match(/^window\.DALBAM_AI_CONFIG=(\{[^\n]*\});$/)
 if(!match)throw Error('달밤 시험 서버를 먼저 실행하세요.')
 const cfg=JSON.parse(match[1])
 if(cfg.endpoint!==origin+'/ai'||!cfg.enabled)throw Error('시험 설정을 확인하세요.')
 global.DALBAM_AI_CONFIG=cfg
 require('../scripts/ai-client.js')
 const questions=['어떤 객실이 있어요?', '모레 3박 일정 알려줘', '12월 22일 월정리 3박 안내해줘', '체크인은 어떻게 해요?', '혼자 머물 곳 추천해줘']
 const fixed=['객실 가격은 얼마예요?', '부산 객실 알려줘']
 const cases=questions.map(q=>({q,feature:'chat',p:stayPayload(q)}))
 cases.push({q:'생각을 비우고 싶어요 · 3분',feature:'mood',p:moodPayload(0,3)})
 for(const q of fixed){
  const r=stayRule(q)
  if(!r.blocked)throw Error('규칙 고정 질문을 확인하세요: '+q)
  console.log('규칙 고정 · 전송 안 함 | '+q+' | '+r.answer)
 }
 console.log('6건 전송 중 · 응답 담당이 대기열에 답을 작성해야 합니다.')
 const results=await Promise.all(cases.map(async({q,feature,p})=>{
  const result=await DalAI.run(feature,p)
  return {input:q,rule:p.answer||p.candidates.map(c=>c.name),validated:!!result,reply:result||'규칙으로 대체'}
 }))
 console.log(JSON.stringify(results,null,2))
 console.log('첫 문장 통과 '+results.filter(r=>r.reply.lead).length+'/'+questions.length)
 console.log('AI 응답 검증 통과 '+results.filter(r=>r.validated).length+'/6')
 if(results.some(r=>!r.validated))process.exitCode=1
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
