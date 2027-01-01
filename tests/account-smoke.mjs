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
   const modal=name==='patient-preview'
   const toggleTheme=()=>modal?p.locator('#identityTheme').evaluate(el=>el.click()):p.locator('#identityTheme').click()
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
   for(const width of [390,1440])for(const theme of ['dark','light']){
     await p.setViewportSize({width,height:900})
     if(await p.locator('html').getAttribute('data-theme')!==theme)await toggleTheme()
     await p.evaluate(()=>document.fonts.ready)
     const result=await p.evaluate(async()=>({
       overflow:document.documentElement.scrollWidth>innerWidth,
       issues:(await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])
     }))
     console.log('VISUAL',name,width,theme,JSON.stringify(result))
     if(modal){
       const actions=p.getByRole('dialog').getByRole('button')
       assert.equal(await actions.count(),2)
       for(const action of await actions.all()){
         const box=await action.boundingBox()
         assert.ok(box&&box.y>=0&&box.y+box.height<=900&&box.x>=0&&box.x+box.width<=width&&box.height>=44)
       }
     }
     await p.screenshot({path:join(auditDir,[name,width,theme].join('-')+'.jpg'),fullPage:!modal,quality:90})
   }
   await p.setViewportSize(initial)
   if(await p.locator('html').getAttribute('data-theme')!=='dark')await toggleTheme()
 }

 p.setDefaultTimeout(5000)
 const user={id:'00000000-0000-4000-8000-000000000001',email:'a@example.com'}
 let saved=null,record=null,staff='none',state='unrequested',revision=0, rosterReady=true, failView=false, failUser=false, failRole=false
 const events=[]
 let dermaProfile=null,draft=null,decision=null,templates=[]
 const credentials={full_name:'Dr Fixture Reviewer',qualification:'Fictional medical qualification',specialty:'Dermatology',council:'Fixture council',registration:'FICTIONAL-1',clinic:'Fixture clinic, Bengaluru',contact:'derma@example.com',languages:'English'}
 const profileLabels=['Full professional name','Medical qualifications','Specialty','Medical council','Registration number','Clinic or hospital and location','Professional contact details','Languages spoken']
 const today='2026-12-02'
 const tracker={today,day:today,revision:0,steps:[],done:[],saved:[],feeling:'',notes:'',days:[{date:'2026-12-01',completed:0,due:0},{date:today,completed:0,due:0}]}
 const report={stage:'preliminary',holds:[],flags:[],precautions:[],summary:'Fictional preliminary assessment',AM:[{id:1,name:'Fixture cleanser',category:'Cleanser',when:'AM',how:'Original fictional directions',price:580.5}],PM:[],alternatives:[{id:1,name:'Fixture cleanser',category:'Cleanser',how:'Original fictional directions',price:580.5},{id:2,name:'Alternate fixture cleanser',category:'Cleanser',how:'Alternate fictional directions',price:300}]}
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
   if(op==='queue'){
    if(failRole)return route.fulfill({status:503,json:{message:'Role unavailable'}})
    const available=staff==='admin'||(staff==='reviewer'&&dermaProfile?.state==='verified')
    const cases=available&&(!msg||msg==='all'||msg===state)?[{id:'dev',revision,state,reviewer:revision>1?'reviewer':null,changed_at:new Date().toISOString(),patient_label:staff==='reviewer'?'Fixture patient':null,has_note:staff==='reviewer'}]:[]
    json={role:staff,...(staff==='none'?{}:{cases,total:cases.length,counts:{assigned:Number(state==='assigned'),waiting:Number(state==='waiting'),completed:Number(state==='completed')},profile:staff==='reviewer'?dermaProfile:null,templates:staff==='reviewer'?templates:[],profileRequests:staff==='admin'&&dermaProfile?[dermaProfile]:[],roster:rosterReady&&dermaProfile?.state==='verified'?[{label:'Test staff',id:'reviewer'}]:[]})}
   }
   else if(op==='view'){ if(failView)return route.fulfill({status:503,json:{message:'Unavailable'}});json={state,revision,events,decision,details:staff==='reviewer'&&dermaProfile?.state==='verified'?{answers:record.answers,confirmed:[],report}:null,...(staff==='reviewer'?{draft,templates,patient_label:'Fixture patient'}:{})} }
   else{
    if(op!=='request')assert.equal(rev,revision)
    state={request:'pending',assign:'assigned',question:'waiting',reply:'assigned',approve:'completed'}[op]
    revision++
    events.push({action:op,note:msg,removed:omit,at:new Date().toISOString()})
    json={state,revision}
   }
  }
  if(path==='/rest/v1/rpc/skn_derma'){
   const {op,args}=r.postDataJSON()
   if(op==='profile_save'){assert.equal(staff,'reviewer');assert.deepEqual(args.details,credentials);dermaProfile={user_id:'reviewer',details:args.details,revision:1,state:'pending'};json={state:'pending',revision:1}}
   if(op==='profile_verify'){assert.equal(staff,'admin');assert.equal(args.state,'verified');assert.ok(args.note);dermaProfile={...dermaProfile,state:'verified',revision:2};json={state:'verified',revision:2}}
   if(op==='template_save'){templates.push({id:1,title:args.title,body:args.body,updated_at:new Date().toISOString()});json={saved:true}}
   if(op==='template_update'){templates=templates.map(x=>x.id===args.id?{...x,title:args.title,body:args.body,updated_at:new Date().toISOString()}:x);json={saved:true}}
   if(op==='template_delete'){templates=templates.filter(x=>x.id!==args.id);json={deleted:true}}
   if(op==='draft_save'){assert.equal(args.revision,revision);assert.equal(args.draft_revision,draft?.draft_revision??0);draft={case_revision:revision,draft_revision:(draft?.draft_revision??0)+1,content:args.content};json={draft_revision:draft.draft_revision,saved:true}}
   if(op==='approve'){assert.equal(args.revision,revision);assert.ok(!args.note.includes('{{'));assert.equal(args.plan[0].id,'2');assert.equal(args.plan[0].when,'PM');assert.equal(args.plan[0].how,'Changed fictional instructions');state='completed';revision++;decision={outcome:'approved',report:{AM:[],PM:[{...report.alternatives[1],how:args.plan[0].how}]},signer:credentials,at:new Date().toISOString()};events.push({action:op,note:args.note,at:decision.at});draft=null;json={state,revision}}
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
 staff='reviewer'
 await p.goto('http://127.0.0.1:5188/')
 await p.waitForURL('**/reviewer')
 await button('Submit credentials').waitFor()
 assert.equal(await button('Start questionnaire').count(),0)
 await p.goto('http://127.0.0.1:5188/tracker')
 await p.waitForURL('**/reviewer')
 await button('Submit credentials').waitFor()
 assert.equal(await button('Open case').count(),0)
 await audit('derma-profile-empty')
 for(const [i,field] of Object.keys(credentials).entries())await p.getByLabel(profileLabels[i],{exact:true}).fill(credentials[field])
 await button('Submit credentials').click()
 await p.getByText('Awaiting credential verification',{exact:true}).waitFor()
 assert.equal(await button('Open case').count(),0)
 await audit('derma-profile-pending')
 staff='admin'
 rosterReady=false
 await p.goto('http://127.0.0.1:5188/')
 await p.waitForURL('**/reviewer')
 await p.getByText('No reviewers are available for assignment.').waitFor()
 await audit('admin-no-reviewers')
 assert.equal(await p.locator('select[name=target]').count(),0)
 await p.getByLabel('View cases').selectOption('completed')
 await p.getByText('No cases match this filter.').waitFor()
 await audit('admin-filter-empty')
 rosterReady=true
 await p.reload()
 await p.getByText(/Dr Fixture Reviewer · Awaiting verification/).click()
 await p.getByRole('checkbox',{name:/I checked these credentials/}).check()
 await p.getByLabel('Verification note').fill('Fictional verification record')
 await button('Verify credentials').click()
 await p.getByText(/Dr Fixture Reviewer · Verified/).waitFor()
 await p.locator('select[name=target]').selectOption('reviewer')
 await button('Assign').click()
 await button('Reassign').waitFor()
 staff='reviewer'
 failRole=true
 await p.goto('http://127.0.0.1:5188/')
 await p.getByText(/We could not complete that request/).waitFor()
 assert(await p.locator('#account').isHidden())
 failRole=false
 await p.click('#retryAccount')
 await p.waitForURL('**/reviewer')
 await p.getByRole('heading',{name:'Dr Fixture Reviewer’s workspace'}).waitFor()
 assert.equal(await p.locator('.identityHeader a').getAttribute('href'),'/reviewer')
 await p.goto('http://127.0.0.1:5188/#signin')
 await p.waitForURL('**/reviewer')
 await p.getByRole('heading',{name:'Dr Fixture Reviewer’s workspace'}).waitFor()
 assert.equal(await p.locator('#staffLogout').isVisible(),false)
 await p.locator('summary[aria-label="Open profile menu"]').click()
 await button('Sign out').waitFor()
 await button('My profile').click()
 await p.getByText('Credentials verified',{exact:true}).waitFor()
 await audit('derma-verified-profile')
 await p.locator('summary[aria-label="Open profile menu"]').click()
 await button('Response templates').click()
 await p.getByLabel('Template name').fill('Fixture structure')
 await p.getByLabel('Reusable response').fill('Reusable fictional wording')
 await button('Save template').click()
 await p.getByText('Fixture structure',{exact:true}).waitFor()
 await button('Edit').click()
 await p.getByLabel('Template name').fill('Revised fixture structure')
 await button('Update template').click()
 await p.getByText('Revised fixture structure',{exact:true}).waitFor()
 await audit('derma-template-library')
 await button('Back to cases').click()
 await p.getByRole('button',{name:/Closed/}).click()
 await p.getByText('No cases match this filter.').waitFor()
 await p.getByRole('button',{name:/Pending review/}).click()
 await button('Open case').waitFor()
 await p.getByText('Additional note',{exact:true}).waitFor()
 await audit('derma-case-queue')
 await button('Open case').click()
 const decisionNote=p.getByLabel('Question or decision note',{exact:true})
 await decisionNote.waitFor()
 await p.getByText('Additional note from patient',{exact:true}).waitFor()
 await p.getByText('Review activity',{exact:true}).waitFor()
 await audit('reviewer-case')
 await p.getByLabel('Choose a template').selectOption('starter-Acne')
 assert.match(await decisionNote.inputValue(),/^Hi Fixture, thank you for sharing your concerns about acne/)
 assert.ok(!(await decisionNote.inputValue()).includes('{{'))
 assert.equal(await button('Preview review').isDisabled(),false)
 p.once('dialog',dialog=>dialog.accept())
 await button('Ask a question').click()
 await p.getByLabel('Choose a template').selectOption('starter-More information needed')
 assert.ok(!(await decisionNote.inputValue()).includes('{{'))
 assert.equal(await button('Preview question').isDisabled(),false)
 await decisionNote.fill('Clarify this test')
 await button('Save draft').click()
 await p.getByText('Draft saved.',{exact:true}).waitFor()
 await button('Review queue').click()
 await button('Open case').click()
 await decisionNote.waitFor()
 assert.equal(await decisionNote.inputValue(),'Clarify this test')
 failView=true
 await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await p.locator('.reviewPanel').getByText(/Case unavailable or changed/).waitFor()
 await audit('reviewer-error')
 failView=false
 await p.locator('.reviewPanel').getByRole('button',{name:'Refresh',exact:true}).click()
 await decisionNote.waitFor()
 assert.equal(await decisionNote.inputValue(),'Clarify this test')
 revision++
 await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await p.getByText(/Case details changed/).waitFor()
 assert(await button('Preview question').isDisabled())
 await button('Use latest case details').click()
 await button('Preview question').click()
 const preview=p.getByRole('dialog')
 await preview.getByText('Clarify this test').waitFor()
 assert.equal(await preview.locator('ol').count(),0)
 await button('Send question').click()
 await p.getByText('Clarify this test').waitFor()
 staff='none'
 await p.goto('http://127.0.0.1:5188/')
 await p.getByRole('button',{name:/View submission/}).click()
 await p.locator('textarea').fill('Test reply')
 await button('Send response').click()
 await p.getByText('Test reply').waitFor()
 staff='reviewer'
 await p.goto('http://127.0.0.1:5188/reviewer')
 await button('Open case').click()
 await p.getByLabel('Question or decision note',{exact:true}).waitFor()
 // The earlier draft predates the patient response; explicitly acknowledge current case details.
 if(await button('Use latest case details').count())await button('Use latest case details').click()
 p.once('dialog',dialog=>dialog.accept())
 await button('Approve routine').click()
 await p.locator('.decisionStep summary').filter({hasText:'Cleanser'}).click()
 await p.getByLabel('Cleanser',{exact:true}).selectOption('2')
 await p.getByLabel('Schedule for Cleanser',{exact:true}).selectOption('PM')
 await p.getByLabel('How to use Cleanser',{exact:true}).fill('Changed fictional instructions')
 await p.getByLabel('Question or decision note',{exact:true}).fill('Test decision')
 await p.getByLabel('Precautions for Cleanser',{exact:true}).fill('Check this precaution')
 await button('Preview review').click()
 await preview.getByText('Test decision').waitFor()
 await preview.getByText('Changed fictional instructions').waitFor()
 await preview.getByText('Precaution: Check this precaution').waitFor()
 await preview.getByText(/Replaces/).waitFor()
 await audit('patient-preview')
 await p.keyboard.press('Escape')
 await preview.waitFor({state:'hidden'})
 assert.equal(await decisionNote.inputValue(),'Test decision')
 await button('Preview review').click()
 await button('Approve & send review').click()
 await p.getByText('Reviewed routine').waitFor()
 staff='none'
 await p.goto('http://127.0.0.1:5188/')
 await p.getByRole('button',{name:/View submission/}).click()
 await p.getByText('Test decision').waitFor()
 await p.getByText('Original recommendations',{exact:true}).waitFor()
 await p.getByText(/Alternate fixture cleanser/).waitFor()
 await p.getByText(/Registration FICTIONAL-1/).waitFor()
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
