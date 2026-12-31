import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { origin } from './local.cjs'
import { createServer } from 'vite'
import { createRequire } from 'node:module'
const require=createRequire(import.meta.url)
const b=await chromium.launch({channel:'chrome'})
const env={VITE_SUPABASE_URL:'https://fixture.invalid',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',VITE_GOOGLE_ENABLED:'true'}
const previous=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]))
Object.assign(process.env,env)
const server=await createServer({root:'identity',server:{host:'127.0.0.1',port:0}})
await server.listen()
const account='http://127.0.0.1:'+server.httpServer.address().port+'/'
try {
 for(const width of [320,390,768,1440])for(const theme of ['dark','light']){
  const p=await b.newPage({viewport:{width,height:844},reducedMotion:'reduce'})
  await p.addInitScript(t=>localStorage.setItem('skn-theme',t),theme)
  await p.goto(origin)
  const fonts=await p.locator('.cover p').evaluate(el=>{
    const parent=getComputedStyle(el), child=getComputedStyle(el.querySelector('strong'))
    return [parent.fontSize===child.fontSize,parent.fontFamily===child.fontFamily,parent.lineHeight===child.lineHeight]
  })
  assert.deepEqual(fonts,[true,true,true],'Hero emphasis must inherit surrounding typography')
  await p.goto(origin+'/#signin')
  await p.getByRole('button',{name:'Continue with Google'}).waitFor()
  assert(await p.getByLabel('Email address').isVisible())
  const signinLeft=(await p.locator('.entry').boundingBox()).x
  await p.getByRole('button',{name:'Continue with Google'}).click()
  await p.getByText(/Google sign-in is unavailable/).waitFor()
  await p.locator('.swap a').click()
  await p.getByRole('heading',{name:'Create your account'}).waitFor()
  await p.getByRole('button',{name:'Continue with Google'}).waitFor()
  assert(await p.getByLabel('First name').isVisible())
  assert(Math.abs((await p.locator('.entry').boundingBox()).x-signinLeft)<2,'Sign-in and signup gutters differ')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.goto(origin+'/#signin')
  await p.locator('.demo').click()
  await p.locator('.greeting').waitFor()
  await p.reload();await p.locator('.greeting').waitFor()
  const nav=p.getByRole('navigation',{name:'Main'})
  for(const name of ['routine','skn id','home','routine']){
    const away=await p.evaluate(async()=>{
      const main=document.querySelector('main')
      main.scrollTop=220;window.scrollTo(0,220)
      await new Promise(r=>requestAnimationFrame(r))
      return Math.max(main.scrollTop,window.scrollY)
    })
    assert(away>0, 'Expected long page to scroll before switching')
    await nav.getByRole('link',{name,exact:true}).click()
    await p.waitForFunction(()=>document.querySelector('main').scrollTop===0 && window.scrollY===0)
    await p.waitForTimeout(80)
    assert(await p.evaluate(()=>document.querySelector('main').scrollTop===0 && window.scrollY===0))
  }
  await p.locator('#note').fill('unsaved-fixture-note')
  await nav.getByRole('link',{name:'home',exact:true}).click()
  await nav.getByRole('link',{name:'routine',exact:true}).click()
  assert.equal(await p.locator('#note').inputValue(),'unsaved-fixture-note')
  assert(!JSON.stringify(await p.evaluate(()=>localStorage)).includes('unsaved-fixture-note'))
  await p.getByRole('button',{name:'Save note',exact:true}).click()
  await p.getByText('Saved',{exact:true}).waitFor()
  await p.close()
  const q=await b.newPage({viewport:{width,height:844}})
  await q.addInitScript(t=>localStorage.setItem('skn-theme',t),theme)
  await q.route('https://fixture.invalid/**',r=>r.fulfill({json:{}}))
  await q.goto(account+'#signin')
  await q.getByRole('button',{name:'Continue with Google'}).waitFor()
  assert(await q.getByLabel('Email address').isVisible())
  assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.equal(await q.locator('html').getAttribute('data-theme'),theme)
  await q.evaluate(()=>location.hash='signup')
  await q.getByRole('heading',{name:'Create your account'}).waitFor()
  await q.getByRole('button',{name:'Continue with Google'}).waitFor()
  await q.evaluate(()=>location.hash='signin')
  await q.getByRole('heading',{name:'Welcome back'}).waitFor()
  await q.close()
  console.log(width,theme,'navigation and account entry passed')
 }
 const p=await b.newPage({javaScriptEnabled:false})
 await p.goto(origin)
 const questions=await p.locator('#faq details').count()
 assert(questions>=13)
 assert.equal(await p.getByText('All FAQs',{exact:true}).count(),0)
 assert(await p.locator('a[href="#faq"]').count()>0)
 await p.goto(origin+'/faq/')
 assert.equal(await p.locator('.questionsBlock details').count(),questions)
 await p.close()
 console.log('All questions consolidated on homepage; old FAQ link preserved')
}finally{await b.close();await server.close();for(const [k,v] of Object.entries(previous))v===undefined?delete process.env[k]:process.env[k]=v}
