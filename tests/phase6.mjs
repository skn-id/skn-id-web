// Exercise the real identity UI and Supabase client against isolated HTTP fixtures.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { origin } from './local.cjs'

process.env.VITE_SUPABASE_URL='https://fixture.invalid'
process.env.VITE_SUPABASE_PUBLISHABLE_KEY='sb_publishable_fixture'
const server=await createServer({root:'identity',server:{host:'127.0.0.1',port:0}})
await server.listen()
const home='http://127.0.0.1:'+server.httpServer.address().port+'/'
const browser=await chromium.launch({channel:'chrome'})
try {
  const user={id:'00000000-0000-4000-8000-000000000006',email:'phase6@example.com'}
  const errors=[]
  let record=null, writes=0, otp=[], leaked=false
  const marker='fictional-note-phase-six'
  async function account(entry) {
    const page=await browser.newPage({viewport:{width:375,height:812}})
    page.setDefaultTimeout(6500)
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('https://fixture.invalid/**',async route=>{
      const r=route.request(), path=new URL(r.url()).pathname
      let json={},status=200
      if(path.startsWith('/auth/') && r.postData()?.includes(marker)) leaked=true
      if(path==='/auth/v1/otp') otp.push(r.postDataJSON().create_user)
      if(path==='/auth/v1/verify') {
        if(r.postDataJSON().token==='000000') {
          status=403
          json={error_code:'otp_expired',message:'Expired'}
        } else json={user,access_token:'fixture',refresh_token:'test',expires_in:3600,token_type:'bearer'}
      }
      if(path==='/auth/v1/user')json=user
      if(path==='/rest/v1/rpc/skn_review')json=r.postDataJSON().op==='queue'?{role:'none'}:{state:'unrequested'}
      if(path==='/rest/v1/profiles')json=[]
      if(path==='/rest/v1/questionnaire_records'){
        if(r.method()==='GET')json=record?[record]:[]
        else {
          writes++
          const data=r.postDataJSON()
          if(record)assert.equal(data.revision,record.revision+1)
          record={id:'demo',revision:1,...data,saved_at:new Date().toISOString()}
          json=record
        }
      }
      if(path==='/functions/v1/preview-report')json={created_at:new Date().toISOString(),report:{stage:'preliminary',holds:[],flags:[],precautions:[],AM:[],PM:[]}}
      await route.fulfill({json,status})
    })
    await page.goto(home+'#'+entry)
    return page
  }
  async function email(p){
    await p.fill('#email',user.email)
    await p.click('#emailForm button')
    await p.locator('#code').waitFor()
    if(!await p.locator('#code').evaluate(n=>n.open))await p.click('#code summary')
  }
  async function verify(p,code='123456'){
    await p.fill('#otp',code)
    await p.click('#verify button')
  }
  const button=(p,name)=>p.getByRole('button',{name,exact:true})
  const interrupted=await account('start')
  await interrupted.locator('[name=age]').first().check()
  await interrupted.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
  await interrupted.getByText(/unsaved answers expired/).waitFor()
  await interrupted.click('#restart')
  await interrupted.locator('[name=age]').first().waitFor()
  assert.equal(await interrupted.locator('[name=age]:checked').count(),0)
  assert.equal(writes,0)
  await interrupted.close()
  const guest=await account('start')
  await guest.locator('[name=age]').first().check()
  await button(guest,'Next').click()
  await guest.getByText('Other',{exact:true}).click()
  await guest.fill('textarea',marker)
  await button(guest,'Save and exit').click()
  await email(guest)
  await verify(guest,'000000')
  await guest.getByText(/code expired/).waitFor()
  await guest.click('#returnGuest')
  assert.equal(await guest.inputValue('textarea'),marker)
  assert.equal(writes,0)
  assert(!JSON.stringify(await guest.evaluate(()=>[localStorage,sessionStorage,location.href])).includes(marker))
  await button(guest,'Save and exit').click()
  await verify(guest)
  await guest.getByText('Save your answers').waitFor()
  assert.equal(writes,0)
  assert(!leaked)
  await guest.locator('#survey input[type=checkbox]').check()
  await button(guest,'Save and exit').click()
  await button(guest,'Resume questionnaire').waitFor()
  assert.equal(record.answers.skinOther,marker)
  assert.equal(writes,1)
  await guest.close()
  const existing=await account('signin')
  await email(existing)
  assert.equal(otp.at(-1),false)
  await verify(existing)
  await existing.getByText('Your skin profile is 20% complete').waitFor()
  await button(existing,'Resume questionnaire').click()
  assert.equal(await existing.inputValue('textarea'),marker)
  await existing.close()
  const conflict=await account('start')
  await conflict.locator('[name=age]').nth(1).check()
  await button(conflict,'Save and exit').click()
  await email(conflict)
  await verify(conflict)
  await conflict.getByText(/Your existing draft/).waitFor()
  conflict.once('dialog',dialog=>dialog.accept())
  await button(conflict,'Discard incoming answers').click()
  await button(conflict,'Resume questionnaire').waitFor()
  assert.equal(writes,1)
  await conflict.close()
  const signup=await account('signup')
  await email(signup)
  await signup.reload()
  await email(signup)
  assert.equal(otp.at(-1),true)
  await verify(signup)
  await button(signup,'Resume questionnaire').waitFor()
  assert.equal(writes,1)
  await signup.close()
  record=null
  const fresh=await account('signin')
  await button(fresh,'Create an account').click()
  await button(fresh,'Sign in').waitFor()
  await email(fresh)
  assert.equal(otp.at(-1),true)
  await verify(fresh)
  await button(fresh,'Start questionnaire').waitFor()
  await fresh.locator('#survey input[type=checkbox]').check()
  await button(fresh,'Start questionnaire').click()
  await fresh.getByText('What is your age group?').waitFor()
  await fresh.close()
  const completed=await account('start')
  for(const id of ['age','skin','concerns','sensitive','tone','allergies','health','routine','sun','budget']){
    await completed.locator('input[name='+id+']').nth(1).check()
    await button(completed,'Next').click()
  }
  await completed.fill('textarea',marker)
  await button(completed,'Next').click()
  await button(completed,'Continue to my report').click()
  await email(completed)
  await verify(completed)
  await completed.locator('#survey input[type=checkbox]').check()
  assert.equal(writes,1)
  await button(completed,'Submit questionnaire').click()
  await completed.getByText('Your suggested routine').waitFor()
  assert.equal(writes,3)
  assert.equal(record.answers.notes,marker)
  assert.equal(record.submitted,true)
  assert(!leaked)
  await completed.close()
  console.log('Connected signup, interruption, sign-in, guest OTP retry, consent, save, conflict and resume passed')
  for (const width of [320,375,390,430,768,1024,1440]) {
    const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'})
    p.setDefaultTimeout(5000)
    await p.goto(origin)
    await p.locator('.cover').waitFor()
    if(width<=1080){
      await p.locator('.siteMenu summary').click()
      await p.locator('.siteMenu a[href="#signin"]').waitFor()
      await p.keyboard.press('Escape')
      assert(!await p.locator('.siteMenu').evaluate(n=>n.open))
    }
    for(const l of await p.locator('.samples label').all()){
      await l.click()
      const panel=p.locator('.frame-'+(await l.getAttribute('for')).slice(5)+' img:visible')
      await panel.scrollIntoViewIfNeeded()
      await panel.evaluate(img=>{img.loading='eager';return img.decode()})
      assert(await panel.isVisible())
    }
    await p.locator('footer a[href="#signin"]').click()
    await p.locator('.swap a').click()
    await p.fill('[name=name]','Mira')
    await p.fill('[name=email]','new@example.com')
    await button(p,'Create account').click()
    await button(p,'Start questionnaire').waitFor()
    console.log(width,'passed')
    await p.close()
  }
  assert.deepEqual(errors,[])
  console.log('Public menu, all preview panels and direct signup passed at seven widths')
} finally {await browser.close();await server.close()}
