import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
const require=createRequire(import.meta.url)
process.env.VITE_GOOGLE_ENABLED='true'
process.env.VITE_SUPABASE_URL='https://fixture.invalid'
process.env.VITE_SUPABASE_PUBLISHABLE_KEY='sb_publishable_fixture'
const server=await createServer({root:'identity',server:{host:'127.0.0.1',port:5188,strictPort:true}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await (await browser.newContext()).newPage()
 const auditDir=process.env.SKN_AUDIT_CAPTURE_DIR
 if(auditDir)mkdirSync(auditDir,{recursive:true})
 async function audit(name) {
   if(!auditDir)return
   const initial=p.viewportSize()
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
   for(const width of [390,1440])for(const theme of ['dark','light']){
     await p.setViewportSize({width,height:900})
     if(await p.locator('html').getAttribute('data-theme')!==theme)await p.locator('#identityTheme').click()
     await p.evaluate(()=>document.fonts.ready)
     const result=await p.evaluate(async()=>({
       overflow:document.documentElement.scrollWidth>innerWidth,
       issues:(await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])
     }))
     console.log('VISUAL',name,width,theme,JSON.stringify(result))
     await p.screenshot({path:join(auditDir,[name,width,theme].join('-')+'.jpg'),fullPage:true,quality:90})
   }
   await p.setViewportSize(initial)
   if(await p.locator('html').getAttribute('data-theme')!=='dark')await p.locator('#identityTheme').click()
 }

 p.setDefaultTimeout(5000)
 const user={id:'00000000-0000-4000-8000-000000000001',email:'a@example.com'}
 let saved=null,record=null,staff='none',state='unrequested',revision=0, rosterReady=true, failView=false, failUser=false
 const events=[]
 const today='2026-12-02'
 const tracker={today,day:today,revision:0,steps:[],done:[],saved:[],feeling:'',notes:'',days:[{date:'2026-12-01',completed:0,due:0},{date:today,completed:0,due:0}]}
 const report={stage:'preliminary',holds:[],flags:[],precautions:[],AM:[{id:1,name:'Fixture cleanser',price:580.5}],PM:[]}
 await p.context().route('https://fixture.invalid/**',async route=>{
  const r=route.request(),path=new URL(r.url()).pathname
  let json={}
  if(path==='/auth/v1/verify'||path==='/auth/v1/token')json={user,access_token:'fixture',refresh_token:'test',expires_in:3600,token_type:'bearer'}
  if(path==='/auth/v1/user'){ if(failUser)return route.fulfill({status:503,json:{message:'Unavailable'}});json=user }
  if(path==='/rest/v1/profiles'){
   if(r.method()==='GET')json=saved?[saved]:[]
   else{saved=r.postDataJSON();json={user_id:user.id}}
  }
  if(path==='/rest/v1/questionnaire_records'){
   if(r.method()==='GET')json=record?[record]:[]
   else{
    const body=r.postDataJSON()
    if(record)assert.equal(body.revision,record.revision+1)
    const now=new Date().toISOString()
    record={id:'dev',revision:1,...body,saved_at:now,submitted_at:body.submitted?now:null}
    json=record
   }
  }
  if(path==='/functions/v1/preview-report'){
   assert.equal(r.postDataJSON().submission_id,'dev')
   json={created_at:new Date().toISOString(),release:'preview-1',report}
  }
  if(path==='/rest/v1/rpc/skn_review'){
   const {op,msg,rev,omit}=r.postDataJSON()
   if(op==='queue')json={role:staff,...(staff==='none'?{}:{cases:[{id:'dev',revision,state,reviewer:revision>1?'reviewer':null,changed_at:new Date().toISOString()}],roster:rosterReady?[{label:'Test staff',id:'reviewer'}]:[]})}
   else if(op==='view'){ if(failView)return route.fulfill({status:503,json:{message:'Unavailable'}});json={state,revision,events,details:staff==='reviewer'?{answers:record.answers,confirmed:[],report}:null} }
   else{
    if(op!=='request')assert.equal(rev,revision)
    state={request:'pending',assign:'assigned',question:'waiting',reply:'assigned',approve:'completed'}[op]
    revision++
    events.push({action:op,note:msg,removed:omit,at:new Date().toISOString()})
    json={state,revision}
   }
  }
  if(path==='/rest/v1/preview_products')json=[{id:1,name:'Fixture cleanser',brand:'Fixture',size:'50 ml'}]
  if(path==='/rest/v1/rpc/skn_tracker'){
    const {op,rev,args,chosen}=r.postDataJSON()
    if(op!=='read'){assert.equal(rev,tracker.revision);tracker.revision++}
    if(op==='apply'){
      assert.equal(args.id,'dev')
      tracker.steps=[{key:'AM/1',period:'AM',name:'Test cleanser',category:'Cleanser'}]
      tracker.days[1].due=1
    }
    if(op==='check'){tracker.done=[args.key];tracker.days[1].completed=1}
    if(op==='journal'){Object.assign(tracker,args);tracker.days[1].journal=true}
    if(op==='save')tracker.saved=[args.id]
    json=chosen==='2026-12-01'?{...tracker,steps:[],day:chosen,notes:'',feeling:''}:tracker
  }
  await route.fulfill({json})
 })
 await p.goto('http://127.0.0.1:5188')
 await p.getByRole('button',{name:'Continue with Google'}).waitFor()
 await audit('signin')
 await p.fill('#email',user.email)
 await p.click('#emailForm button')
 const other=await p.context().newPage()
 other.setDefaultTimeout(5000)
 await other.goto('http://127.0.0.1:5188/?code=simulated')
 await other.locator('#display').waitFor()
 assert.equal(other.url(),'http://127.0.0.1:5188/')
 await other.click('#logout')
 await other.locator('#email').waitFor()
 await other.close()
 await p.click('summary')
 await p.fill('#otp','123456')
 await p.click('#verify button')
 await p.fill('#display','Test account')
 await p.click('#profile button')
 await p.getByText('Profile saved.').waitFor()
 assert.equal(saved.display_name,'Test account')
 await p.reload()
 await p.locator('#profilePanel summary').waitFor()
 await p.locator('#profilePanel summary').click()
 await p.locator('#display').waitFor()
 assert.equal(await p.inputValue('#display'),'Test account')
 failUser=true
 await p.reload()
 await p.getByText(/We could not complete that request/).waitFor()
 assert(await p.locator('#account').isHidden())
 failUser=false
 await p.click('#retryAccount')
 await p.locator('#profilePanel summary').waitFor()
 await p.locator('#profilePanel summary').click()
 await p.locator('#display').waitFor()
 const button=name=>p.getByRole('button',{name,exact:true})
 await p.setViewportSize({width:390,height:844})
 await button('Start questionnaire').waitFor()
 assert.equal(await button('Start questionnaire').isDisabled(),true)
 await p.locator('#survey input').check()
 await button('Start questionnaire').click()
 await p.getByText('18–24',{exact:true}).waitFor()
 await audit('questionnaire')
 await p.getByText('18–24',{exact:true}).click()
 await button('Next').click()
 await p.getByText('Other',{exact:true}).click()
 assert.equal(await button('Next').isDisabled(),true)
 await p.locator('#survey textarea').fill('Synthetic test')
 await button('Save and exit').click()
 await button('Resume questionnaire').waitFor()
 await p.reload()
 await button('Resume questionnaire').click()
 assert.equal(await p.locator('#survey textarea').inputValue(),'Synthetic test')
 await button('Next').click()
 for(const id of ['concerns','sensitive','tone','allergies','health','routine','sun','budget']){
   await p.locator('input[name='+id+']').nth(1).check()
   await button('Next').click()
 }
 await p.locator('#survey textarea').fill('Fictional notes')
 await button('Next').click()
 await button('Submit questionnaire').waitFor()
 assert.equal(await button('Submit questionnaire').isDisabled(),true)
 await p.locator('#survey input').check()
 await button('Submit questionnaire').click()
 await p.getByText('Your suggested routine').waitFor()
 await p.getByText('Fixture cleanser').waitFor()
 await audit('preliminary-report')
 await button('Back to history').click()
 await p.getByText('Submission history').waitFor()
 await p.reload()
 await p.getByRole('button',{name:/View submission/}).click()
 await p.locator('.submittedAnswers summary').click()
 await p.getByText('Notes · Fictional notes').waitFor()
 await p.getByText('Your suggested routine').waitFor()
 assert.equal(await p.locator('#survey textarea').count(),0)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
 console.log('Passed consent, required follow-up, save, reload, resume, ten questions, submission and history')
 await p.getByRole('checkbox',{name:/I agree to share my/}).check()
 await button('Request review').click()
 await p.getByText('Awaiting assignment').waitFor()
 assert(await p.locator('#workspace').isHidden())
 await p.goto('http://127.0.0.1:5188/reviewer')
 await p.getByText(/Staff access is required/).waitFor()
 staff='admin'
 rosterReady=false
 await p.reload()
 await p.getByText('No reviewers are available for assignment.').waitFor()
 await audit('admin-no-reviewers')
 assert.equal(await p.locator('select[name=target]').count(),0)
 await p.getByLabel('View cases').selectOption('completed')
 await p.getByText('No cases match this filter.').waitFor()
 await audit('admin-filter-empty')
 rosterReady=true
 await p.reload()
 await p.locator('select[name=target]').selectOption('reviewer')
 await button('Assign').click()
 await button('Reassign').waitFor()
 staff='reviewer'
 await p.reload()
 await button('Open case').click()
 await p.locator('textarea').waitFor()
 await audit('reviewer-case')
 await p.locator('textarea').fill('Clarify this test')
 failView=true
 await p.locator('.reviewPanel').getByRole('button',{name:'Refresh',exact:true}).click()
 await p.locator('.reviewPanel').getByText(/Case unavailable or changed/).waitFor()
 await audit('reviewer-error')
 failView=false
 await p.locator('.reviewPanel').getByRole('button',{name:'Refresh',exact:true}).click()
 await p.locator('textarea').waitFor()
 assert.equal(await p.locator('textarea').inputValue(),'Clarify this test')
 revision++
 await p.locator('.reviewPanel').getByRole('button',{name:'Refresh',exact:true}).click()
 await p.getByText(/Case details changed/).waitFor()
 assert(await button('Request more information').isDisabled())
 await button('Use latest case details').click()
 await button('Request more information').click()
 await p.getByText('Clarify this test').waitFor()
 staff='none'
 await p.click('#workspace')
 await p.getByRole('button',{name:/View submission/}).click()
 await p.locator('textarea').fill('Test reply')
 await button('Send response').click()
 await p.getByText('Test reply').waitFor()
 staff='reviewer'
 await p.goto('http://127.0.0.1:5188/reviewer')
 await button('Open case').click()
 await p.locator('textarea').fill('Test decision')
 await button('Approve routine').click()
 await p.getByText('Reviewed routine').waitFor()
 staff='none'
 await p.click('#workspace')
 await p.getByRole('button',{name:/View submission/}).click()
 await p.getByText('Test decision').waitFor()
 await p.getByText('Original recommendations',{exact:true}).waitFor()
 assert.equal(await p.locator('.originalRoutine').evaluate(el=>el.open),false)
 await audit('reviewed-report')
 console.log('Passed staff gate, assignment, Q&A, review and owner history')
 await button('Use in daily tracker').click()
 await button('Confirm replacement').click()
 await p.getByText(/Routine saved/).waitFor()
 await p.click('#tracker')
 await p.getByRole('checkbox',{name:'Test cleanser'}).click()
 await p.getByText(/1 of 1 steps/).waitFor()
 await audit('routine-tracker')
 await p.locator('.tracker select').selectOption('Comfortable')
 await p.locator('.tracker textarea').fill('Fictional note')
 await button('Save check-in').click()
 await p.getByText('Check-in saved.').waitFor()
 await p.getByText('Browse products').click()
 await button('Save Fixture cleanser').click()
 await button('Unsave Fixture cleanser').waitFor()
 await p.reload()
 await button('Unsave Fixture cleanser').waitFor()
 assert.equal(await p.locator('.tracker textarea').inputValue(),'Fictional note')
 assert.equal(await p.getByRole('checkbox',{name:'Test cleanser'}).isChecked(),true)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
 await p.getByRole('button',{name:/2026-12-01/}).click()
 await button('Today').click()
 await p.getByText(/1 of 1 steps/).waitFor()
 console.log('Tracker UI passed apply, completion, notes, bookmarks, mobile width, reload and day switching')
 await p.click('#logout')
 await p.locator('#email').waitFor()
 const redirect=p.waitForRequest(r=>r.url().includes('/auth/v1/authorize'))
 await p.click('#google')
 const params=new URL((await redirect).url()).searchParams
 assert.equal(params.get('provider'),'google')
 assert.ok(params.has('code_challenge'))
 console.log('Mock email, profile persistence, logout and Google PKCE redirect passed')
}finally{await browser.close();await server.close()}
