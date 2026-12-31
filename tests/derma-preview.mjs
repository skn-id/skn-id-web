// Interactive loopback-only preview. Uses disposable PostgreSQL fixture data,
// actual migration RPCs, and the real connected identity frontend. No external service.
import { createServer } from 'vite'
import { PGlite } from '@electric-sql/pglite'
import { readdirSync,readFileSync } from 'node:fs'
import { generate,catalogue } from '../supabase/functions/preview-report/engine.mjs'
import { example } from '../domain/reviews.ts'
const port=Number(process.env.SKN_PREVIEW_PORT||4644)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local port')
const url='http://127.0.0.1:'+port
process.env.VITE_SUPABASE_URL=url
process.env.VITE_SUPABASE_PUBLISHABLE_KEY='sb_publishable_fixture'
process.env.VITE_GOOGLE_ENABLED='false'
const db=new PGlite()
const reviewer='10000000-0000-4000-8000-000000000001',admin='10000000-0000-4000-8000-000000000002',newReviewer='10000000-0000-4000-8000-000000000003'
const actors={
 reviewer:{id:reviewer,email:'meera@example.com',role:'authenticated',aud:'authenticated'},
 admin:{id:admin,email:'admin@example.com',role:'authenticated',aud:'authenticated'},
 onboarding:{id:newReviewer,email:'new-reviewer@example.com',role:'authenticated',aud:'authenticated'}
}
const credentials={full_name:'Dr Meera Kapoor',qualification:'Fictional qualification record',specialty:'Dermatology',council:'Fictional medical council',registration:'FICTIONAL-MEERA',clinic:'Example clinic, Bengaluru',contact:'meera@example.com',languages:'English, Hindi'}
const people=[
 ['Aarohi Rao','Acne','assigned',36],['Ishita Shah','Pigmentation','assigned',18],['Naina Menon','Dryness','assigned',3],
 ['Kabir Patel','Visible pores','assigned',1],['Dev Sharma','Uneven texture','waiting',0],['Tara Singh','Redness','waiting',0],
 ['Maya Iyer','Excess oil','completed',0],['Vihaan Nair','Dark circles','completed',0],['Riya Joshi','Dryness','referred',0]
]
await db.exec("create role anon; create role authenticated;create role service_role bypassrls;create schema auth;grant usage on schema auth to authenticated;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;")
for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(readFileSync('supabase/migrations/'+file,'utf8'))
for(const a of Object.values(actors))await db.query('insert into auth.users values ($1)',[a.id])
await db.query("insert into skn_private.review_staff values ($1,'reviewer','Fictional reviewer',true),($2,'admin','Fictional admin',true),($3,'reviewer','New fictional reviewer',true)",[reviewer,admin,newReviewer])
async function queryAs(uid,sql,args=[]){
 return db.transaction(async t=>{
   await t.exec('set local role authenticated')
   await t.query("select set_config('test.uid',$1,true)",[uid])
   return (await t.query(sql,args)).rows
 })
}
const review=(uid,op,sid=null,rev=null,msg=null,target=null,omit=[])=>
 queryAs(uid,'select public.skn_review($1,$2,$3,$4,$5,$6) as result',[op,sid,rev,msg,target,omit]).then(r=>r[0].result)
const derma=(uid,op,args={})=>queryAs(uid,'select public.skn_derma($1,$2) as result',[op,JSON.stringify(args)]).then(r=>r[0].result)
await derma(reviewer,'profile_save',{details:credentials,revision:0})
await derma(admin,'profile_verify',{user_id:reviewer,revision:1,state:'verified',note:'Fictional preview verification only'})
await derma(reviewer,'template_save',{title:'Personalised review structure',body:'Thank you for sharing your questionnaire. I have reviewed your answers and the proposed routine. Please refer to the directions in your reviewed SKN ID for the plan I have selected.'})
for(const [i,[name,concern,state,hours]] of people.entries()){
 const uid='20000000-0000-4000-8000-'+String(i+1).padStart(12,'0')
 await db.query('insert into auth.users values ($1)',[uid])
 await db.query('insert into public.profiles(user_id,display_name) values($1,$2)',[uid,name])
 const answers={...example.answers,concerns:[concern],allergies:state==='referred'?['Fragrance','Retinol']:['None'],health:['None'],notes:i===0?'Fictional note: I would like the dermatologist to check whether the proposed routine fits my busy mornings.':i===5?'Fictional note: I would like to understand how the routine could work alongside my existing products.':''}
 const confirmed=state==='referred'?['Fragrance','Retinol']:[]
 const [{id}]=await queryAs(uid,"insert into questionnaire_records(step,answers,confirmed,consent_version) values(11,$1,$2,'fictional-adult-v1') returning id",[JSON.stringify(answers),confirmed])
 await queryAs(uid,'update questionnaire_records set revision=2,submitted=true where id=$1',[id])
 const report=generate({answers,confirmed,submitted:true,schema_version:2},catalogue)
 await db.query("insert into public.preview_reports(submission_id,owner_id,release,report) values($1,$2,'preview-1',$3)",[id,uid,JSON.stringify(report)])
 await review(uid,'request',id)
 await review(admin,'assign',id,1,null,reviewer)
 if(state==='waiting')await review(reviewer,'question',id,2,'Fictional example question: please provide additional context about your previous routine.')
 if(state==='completed'){
  const plan=[...new Map([...report.AM,...report.PM].map(p=>[p.id,p])).values()].map(p=>({id:String(p.id),when:p.when,how:'Fictional clinician-authored directions for the example.',precaution:'Fictional decision for demonstration only.'}))
  await derma(reviewer,'approve',{sid:id,revision:2,draft_revision:0,note:'Fictional completed review. The example routine has been reviewed; no actual medical advice is provided.',plan})
 }
 if(state==='referred')await derma(reviewer,'refer',{sid:id,revision:2,draft_revision:0,note:'Fictional case: an in-person assessment was recommended in this example.'})
 if(hours)await db.query("update skn_private.review_cases set changed_at=now()-($1 * interval '1 hour') where id=$2",[hours,id])
}
console.log('Seeded fictional case queue:',(await review(reviewer,'queue')).counts)
function send(res,status,data){
 res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data))
}
function session(role){
 const user=actors[role]
 return {user,access_token:'fixture-'+role,refresh_token:'fixture-refresh-'+role,expires_at:Math.floor(Date.now()/1000)+86400,expires_in:86400,token_type:'bearer'}
}
async function json(req){
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>100000)throw Error('Fixture input too large')}
 return body?JSON.parse(body):{}
}
let tail=Promise.resolve()
function queue(fn){const next=tail.then(fn);tail=next.catch(()=>{});return next}
const localFixture={
 name:'derma-local-fixture',
 configureServer(server){
  server.middlewares.use(async(req,res,next)=>{
   const path=new URL(req.url,url)
   if(path.pathname==='/__fixture-portrait'){
    res.setHeader('Content-Type','image/webp');res.setHeader('Cache-Control','no-store')
    res.end(readFileSync('public/meera.webp'));return
   }
   if(path.pathname==='/__preview'){
    const role=path.searchParams.get('role')||'reviewer'
    if(!actors[role])return send(res,400,{message:'Unknown fictional role'})
    res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/html; charset=utf-8')
    // Only this fixture process installs mock sessions; no production app code supports this.
    const value=JSON.stringify(JSON.stringify(session(role))).replace(/</g,'\\u003c')
    res.end('<!doctype html><meta charset="utf-8"><title>Local fictional workspace</title><p>Opening fictional workspace…</p><script>sessionStorage.setItem("sb-127-auth-token",'+value+');location.replace("/reviewer")</script>')
    return
   }
   if(!/^\/(auth\/v1|rest\/v1)\//.test(path.pathname))return next()
   if(req.headers.origin&&req.headers.origin!==url)return send(res,403,{message:'Local fixture only'})
   const role=String(req.headers.authorization||'').replace(/^Bearer fixture-/,'')
   const actor=actors[role]
   if(path.pathname==='/auth/v1/user')return actor?send(res,200,actor):send(res,401,{message:'Use the fictional preview link'})
   if(path.pathname==='/auth/v1/logout')return send(res,200,{})
   if(path.pathname==='/auth/v1/token'&&actor)return send(res,200,session(role))
   if(!actor)return send(res,401,{message:'Use the fictional preview link'})
   try{
    if(path.pathname==='/rest/v1/rpc/skn_review'){
     const a=await json(req)
     const result=await queue(()=>review(actor.id,a.op,a.sid??null,a.rev??null,a.msg??null,a.target_id??null,a.omit??[]))
     if(a.op==='queue'&&role==='reviewer'&&result.profile)result.profile.portrait='/__fixture-portrait'
     return send(res,200,result)
    }
    if(path.pathname==='/rest/v1/rpc/skn_derma'){
     const a=await json(req)
     return send(res,200,await queue(()=>derma(actor.id,a.op,a.args??{})))
    }
    if(path.pathname==='/rest/v1/profiles')return send(res,200,[])
    if(path.pathname==='/rest/v1/questionnaire_records')return send(res,200,[])
    return send(res,404,{message:'Not included in fictional workspace preview'})
   }catch(e){return send(res,400,{message:e.message||'Fixture action unavailable',code:'P0001'})}
  })
 }
}
const server=await createServer({root:'identity',plugins:[localFixture],server:{host:'127.0.0.1',port,strictPort:true},clearScreen:false})
await server.listen()
console.log('Fictional dermatologist workspace ready: '+url+'/__preview?role=reviewer')
console.log('Undo all preview edits by restarting the fixture process. No production data or services.')
async function shutdown(){await server.close();await db.close();process.exit(0)}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown)
