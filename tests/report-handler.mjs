import assert from 'node:assert/strict'
import {example} from '../domain/reviews.ts'
import {catalogue} from '../supabase/functions/preview-report/engine.mjs'
let handler,saved,writes=0
globalThis.Deno={serve:f=>handler=f,env:{get:key=>key==='SUPABASE_URL'?'https://fixture.invalid':key}}
await import('../supabase/functions/preview-report/index.js')
const id='12345678-1234-1234-1234-123456789012'
globalThis.fetch=async(raw,opt)=>{
 const url=new URL(raw)
 assert.equal(url.hostname,'fixture.invalid')
 const user=opt.headers.authorization
 if(url.pathname==='/auth/v1/user')return Response.json({id:user})
 if(opt.method==='POST'){
  assert.equal(user,'Bearer SUPABASE_SERVICE_ROLE_KEY')
  writes++
  saved=JSON.parse(opt.body)
  return new Response(null,{status:201})
 }
 if(url.pathname.endsWith('preview_reports'))return Response.json(saved?.owner_id===user?[saved]:[])
 if(url.pathname.endsWith('questionnaire_records'))return Response.json(user==='Bearer A'?[{answers:example.answers,confirmed:[],schema_version:2,submitted:true,owner_id:user}]:[])
 if(url.pathname.endsWith('preview_products'))return Response.json(catalogue)
 throw Error('unexpected path')
}
const invoke=(token,submission_id=id)=>handler(new Request('https://fixture.invalid',{method:'POST',headers:token?{authorization:'Bearer '+token}:{},body:JSON.stringify({submission_id,owner_id:'forged',report:{stage:'approved'}})}))
assert.equal((await invoke()).status,401)
assert.equal((await invoke('A','invalid')).status,400)
assert.equal((await invoke('A')).status,200)
assert.equal(saved.owner_id,'Bearer A')
assert.equal(saved.report.stage,'preliminary')
assert.equal((await invoke('B')).status,404)
assert.equal((await invoke('A')).status,200)
assert.equal(writes,1)
console.log('Passed report handler identity, input, write and reuse checks')
