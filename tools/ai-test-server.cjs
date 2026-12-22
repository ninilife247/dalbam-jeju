// Node 18+ · 로컬 테스트 페이지와 요청 파일 교환용. 외부 AI 연결 없음.
'use strict'
const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')
const {randomUUID} = require('node:crypto')
const root = path.resolve(__dirname, '..')
const queue = path.join(__dirname, 'ai-queue')
const stop = path.join(queue, 'stop')
const port = Number(process.env.DALBAM_TEST_PORT || 8765)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('테스트 포트를 확인하세요.')
const host = '127.0.0.1:' + port
const origin = 'http://' + host
const types = {js:'text/javascript',css:'text/css',html:'text/html',md:'text/plain',png:'image/png',webp:'image/webp'}
fs.mkdirSync(queue, {recursive:true,mode:0o700})
if (fs.lstatSync(queue).isSymbolicLink()) throw Error('실제 폴더에서 실행해 주세요.')
if (fs.existsSync(stop)) throw Error('이전 중지 파일을 확인하고 tools/ai-queue/stop을 지운 뒤 실행하세요.')
const timeout = 300000
let last = Date.now(), dir, tempConfig, backup, watcher, closed = false
const tasks = new Map()
function finish(res, code, data, mime='application/json') {
  if(res.destroyed || res.writableEnded) return
  res.writeHead(code, {'Cache-Control':'no-store','Content-Type':mime+'; charset=utf-8','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'DENY'})
  res.end(typeof data==='string'||Buffer.isBuffer(data) ? data : JSON.stringify(data))
}
function localOnly(req) {
  const headers = req.headers
  return !closed && req.socket.remoteAddress==='127.0.0.1' && headers.host===host &&
    (!headers.origin || headers.origin===origin) &&
    (!headers['sec-fetch-site'] || ['same-origin','none'].includes(headers['sec-fetch-site']))
}
function prepare() {
  // 실제 프로젝트 설정은 절대 수정하지 않는다. 복제본만 바꿔서 응답한다.
  dir = fs.mkdtempSync(path.join(queue, 'session-'))
  backup = path.join(dir,'config.before')
  tempConfig = path.join(dir,'config.js')
  const source = fs.existsSync(path.join(root,'config.js')) ? 'config.js' : 'config.example.js'
  fs.copyFileSync(path.join(root, source), backup)
  fs.writeFileSync(tempConfig,'window.DALBAM_AI_CONFIG='+JSON.stringify({
    enabled:true, endpoint:origin+'/ai', timeoutMs:timeout,
    features:{chat:true,mood:true}, blockedPatterns:[]
  })+';')
}
function cleanConfig() {
  if (!dir || !fs.existsSync(dir)) return
  if(fs.existsSync(backup)) fs.copyFileSync(backup,tempConfig)
  fs.rmSync(dir,{recursive:true,force:true})
}
function serve(req,res) {
  const file = req.url.split('?')[0].slice(1)||'index.html'
  const valid = file==='index.html'||file==='prompts/system-prompt.md'||
    /^(?:(?:scripts|data)\/)?[\w-]+\.(?:js|css|webp|png)$/.test(file)
  if(!valid)return finish(res,404,{error:'not_found'})
  const src=file==='config.js'?tempConfig:path.join(root,file)
  if(!fs.existsSync(src)||fs.realpathSync(src)!==src||!fs.statSync(src).isFile())return finish(res,404,{error:'not_found'})
  return finish(res,200,fs.readFileSync(src),types[file.split('.').pop()])
}
async function post(req,res) {
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) return finish(res,415,{error:'json_only'})
  if(tasks.size>=12)return finish(res,429,{error:'busy'})
  let size=0,chunks=[]
  for await(const chunk of req){
    size+=chunk.length
    if(size>131072)return finish(res,413,{error:'too_large'})
    chunks.push(chunk)
  }
  let body
  try {body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return finish(res,400,{error:'json'})}
  if(!['chat','mood'].includes(body?.feature)||typeof body.system!=='string'||!body.payload||typeof body.payload!=='object')return finish(res,400,{error:'format'})
  if(closed)return finish(res,503,{error:'stopping'})
  last=Date.now()
  const id=randomUUID(), input=path.join(queue,id+'.request.json'), output=path.join(queue,id+'.response.json')
  fs.writeFileSync(input+'.tmp',JSON.stringify(body,null,2),{flag:'wx',mode:0o600})
  fs.renameSync(input+'.tmp',input)
  console.log('대기',body.feature,id)
  const complete=(code,value)=>{
    if(!tasks.has(id))return
    clearInterval(timer)
    tasks.delete(id)
    for(const f of [input,output])fs.rmSync(f,{force:true})
    finish(res,code,value)
  }
  const since=Date.now()
  const timer=setInterval(()=>{
    if(Date.now()-since>=timeout-500)return complete(504,{error:'timeout'})
    if(!fs.existsSync(output))return
    try{
      const stat=fs.lstatSync(output)
      if(!stat.isFile()||stat.size>65536)return complete(502,{error:'invalid_output'})
      complete(200,JSON.parse(fs.readFileSync(output,'utf8')))
    }catch{return complete(502,{error:'invalid_output'})}
  },180)
  tasks.set(id,complete)
  res.once('close',()=>complete(499,{error:'cancelled'}))
}
const server=http.createServer(async(req,res)=>{
  try{
    if(!localOnly(req))return finish(res,403,{error:'local_only'})
    if(req.method==='GET')return serve(req,res)
    if(req.method==='POST' && req.url==='/ai')return await post(req,res)
    finish(res,405,{error:'not_allowed'})
  }catch{finish(res,500,{error:'local_error'})}
})
function shutdown() {
  if(closed)return
  closed=true
  clearInterval(watcher)
  for(const end of tasks.values())end(503,{error:'stopping'})
  server.close()
  server.closeAllConnections?.()
  cleanConfig()
  console.log('서버 종료 · 임시 설정 복구')
}
process.on('exit',cleanConfig)
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,shutdown)
server.listen(port,'127.0.0.1',()=>{
  prepare()
  watcher=setInterval(()=>{if(fs.existsSync(stop)||Date.now()-last>=3600000)shutdown()},500)
  console.log(origin+' / Ctrl+C 또는 tools/ai-queue/stop 파일로 종료')
})
