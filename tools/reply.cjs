// Atomic reply writer. Accepts a single JSON object, no shell expansion.
const fs=require('node:fs'),path=require('node:path')
const id=process.argv[2]
if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))throw Error('잘못된 요청 ID')
const base=path.join(__dirname,'ai-queue',id)
const obj=JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''))
if(!fs.existsSync(base+'.request.json'))throw Error('이미 끝난 요청입니다.')
fs.writeFileSync(base+'.tmp',JSON.stringify(obj),{flag:'wx',mode:0o600})
fs.renameSync(base+'.tmp',base+'.response.json')
