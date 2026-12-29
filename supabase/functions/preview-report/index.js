import {generate,release} from './engine.mjs'
const url=Deno.env.get('SUPABASE_URL')
const key=Deno.env.get('SUPABASE_ANON_KEY')
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const headers={'Access-Control-Allow-Origin':'http://localhost:3000','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'}
function reply(body,status=200){return Response.json(body,{status,headers})}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers})
 if(req.method!=='POST')return reply({error:'POST required'},405)
 const authorization=req.headers.get('authorization')
 if(!authorization?.startsWith('Bearer '))return reply({error:'Sign in required'},401)
 const userHeaders={apikey:key,authorization}
 try{
   const identity=await fetch(url+'/auth/v1/user',{headers:userHeaders})
   if(!identity.ok)return reply({error:'Invalid session'},401)
   const {id:owner}=await identity.json()
   const body=await req.json().catch(()=>null)
   const id=body?.submission_id
   if(typeof id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))return reply({error:'Invalid submission ID'},400)
   async function read(path){
     const res=await fetch(url+'/rest/v1/'+path,{headers:userHeaders})
     if(!res.ok)throw Error('Read failed')
     return res.json()
   }
   const find=async()=> (await read('preview_reports?select=report,created_at,release&submission_id=eq.'+id))[0]
   const stored=await find()
   if(stored)return reply(stored)
   const [row]=await read('questionnaire_records?select=answers,confirmed,submitted,schema_version,owner_id&submitted=eq.true&id=eq.'+id)
   if(!row||row.owner_id!==owner)return reply({error:'Submission unavailable'},404)
   const items=await read('preview_products?release=eq.'+release+'&order=id.asc')
   const report=generate(row,items)
   // Only this insert uses elevated permissions. Neither owner nor report comes from the request.
   const created=await fetch(url+'/rest/v1/preview_reports',{method:'POST',
     headers:{apikey:service,authorization:'Bearer '+service,'Content-Type':'application/json',Prefer:'return=minimal'},
     body:JSON.stringify({submission_id:id,owner_id:owner,release,report})})
   if(!created.ok&&created.status!==409)throw Error('Write failed')
   const result=await find()
   if(!result)throw Error('Missing report')
   return reply(result)
 }catch{return reply({error:'Report unavailable'},503)}
})
