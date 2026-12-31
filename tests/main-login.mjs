import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const origin=process.env.LOGIN_TEST_ORIGIN || 'http://localhost:3000'
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844}})
 const user={id:'00000000-0000-4000-8000-000000000001',email:'synthetic@example.com',user_metadata:{full_name:'Test Person'}}
 const errors=[]
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
 await ctx.route('https://*.supabase.co/**',async route=>{
   const req=route.request(),url=new URL(req.url()),path=url.pathname
   let json={}
   if(path==='/auth/v1/authorize'){
     assert.equal(url.searchParams.get('redirect_to'),origin+'/')
     assert.equal(url.searchParams.get('provider'),'google')
     assert(url.searchParams.has('code_challenge'))
     return route.fulfill({status:302,headers:{location:origin+'/?code=mockgoogle'}})
   }
   if(path==='/auth/v1/otp')assert.equal(url.searchParams.get('redirect_to'),origin+'/')
   if(path==='/auth/v1/verify'||path==='/auth/v1/token')json={user,access_token:'fixture',refresh_token:'test',expires_in:3600,token_type:'bearer'}
   if(path==='/auth/v1/user')json=user
   if(path==='/rest/v1/profiles')json=[]
   await route.fulfill({json})
 })
 const p=await ctx.newPage()
 ctx.setDefaultTimeout(5000)
 const click=(name)=>p.getByRole('button',{name,exact:true}).first().click()
 const home=async()=>{await p.locator('.avatar').waitFor();assert.equal(new URL(p.url()).hash,'#home')}
 const logout=async()=>{await p.locator('.avatar').click();await click('Sign out');await p.getByText('Welcome back').waitFor()}
 await p.goto(process.env.MAIN_ENTRY||origin)
 await p.getByRole('link',{name:'Sign in',exact:true}).first().click()
 await p.getByText('Continue with Google').waitFor()
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
 if(process.env.SCREENSHOT)await p.screenshot({path:process.env.SCREENSHOT,fullPage:true})
 await click('Continue with Google');await home();await p.reload();await home();await logout()
 console.log('Google redirect, refresh and logout passed')
 const email=async()=>{await p.fill('[name=email]',user.email);await click('Continue with email');await p.locator('[name=otp]').waitFor()}
 await email();await p.fill('[name=otp]','123456');await click('Verify code');await home();await logout()
 console.log('Email OTP passed')
 await email();const other=await ctx.newPage();await other.goto(origin+'/?code=mockmail');await other.locator('.avatar').waitFor();await home();await other.close();await logout()
 console.log('Email link in another tab passed')
 const start=async()=>{await p.goto(origin+'/');await p.locator('.cover .primary').first().click();await p.locator('.qbar').first().waitFor()}
 for (const method of ['google','email']) {
   await start()
   for (const answer of ['25–34','Oily','Acne','No reaction','Monk 8','Fragrance','None','Basic routine','High','Flexible']) {
     await p.getByLabel(answer,{exact:true}).first().check()
     await click('Continue')
   }
   const marker='fictional-'+method
   await p.fill('textarea',marker)
   await click('Continue')
   await click('Get my SKN ID')
   await p.locator('form.entry input[type=checkbox]').check()
   if(method==='google'){
     await p.fill('[name=email]','different@example.com')
     await click('Continue with Google')
   }else{
     await email()
     const callback=await ctx.newPage()
     await callback.goto(origin+'/?code=mail2')
     await callback.getByText(/Return to your original questionnaire tab/).waitFor()
     await callback.close()
   }
   await p.getByText('Confirm your account').waitFor()
   await p.reload()
   await click('Use new answers')
   await p.locator('.pending').first().waitFor()
   await p.reload()
   await p.locator('.pending').first().waitFor()
   const saved=await p.evaluate(id=>JSON.parse(localStorage['skn-'+id+'-history']),user.id)
   assert.equal(saved.length,method==='google'?1:2)
   assert.equal(saved[0].answers.notes,marker)
   assert(JSON.stringify(saved[0].answers).includes('Acne'))
   assert.equal(await p.evaluate(()=>sessionStorage.getItem('skn-pending-questionnaire-v1')),null)
   await logout()
   console.log(method+' full questionnaire, account confirmation and reload passed')
 }
 await start();await p.getByLabel('25–34',{exact:true}).check();await click('Continue')
 await click('Save & Exit')
 await click('Continue with Google');await p.getByRole('alert').waitFor()
 await p.locator('input[type=checkbox]').check()
 await click('Continue with Google')
 await p.getByText('Confirm your account').waitFor()
 await click('Use new answers')
 await p.locator('.completion').waitFor()
 await click('Resume questionnaire')
 await p.getByText('Oily',{exact:true}).waitFor()
 assert.deepEqual(errors,[])
 console.log('Consent, Google redirect and questionnaire recovery passed')
}finally{await browser.close()}
