import {origin} from './local.cjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const browser=await chromium.launch({channel:'chrome'})
const widths=[320,375,390,430,768,1024,1440]
const errors=[]
async function page(width,theme,mode='unsupported'){
  const p=await browser.newPage({viewport:{width,height:844},timezoneId:'Asia/Kolkata',reducedMotion:'reduce'})
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(({theme,mode})=>{
    localStorage.setItem('skn-theme',theme)
    window.requests=0
    window.fired=0
    Object.defineProperty(window,'Notification',{value: mode==='unsupported'?undefined:class {
      static permission='default'
      static async requestPermission(){window.requests++;return this.permission=mode==='denied'?'denied':'granted'}
      constructor(){if(mode==='error')throw Error('Unavailable');window.fired++}
    }})
  },{theme,mode})
  return p
}
const get=(p,name)=>p.getByRole('button',{name,exact:true}).first()
const y=p=>p.evaluate(()=>window.scrollY)
async function stable(p,action){
  await p.waitForTimeout(120)
  const before=await y(p)
  await action()
  await p.waitForTimeout(140)
  assert(Math.abs(before-await y(p))<3,'Scroll changed from '+before+' to '+await y(p))
}
async function routine(p){
  await p.goto(origin+'/#signin')
  await p.locator('.demo').click()
  await p.locator('.greeting').waitFor()
  await p.evaluate(()=>location.hash='routine')
  await get(p,'Routine reminders').click()
  await p.locator('.reminderForm').waitFor()
}
try{
  const first=await page(390,'dark')
  await routine(first)
  await first.keyboard.press("Escape")
  await first.evaluate(()=>localStorage.setItem('skn-tracker',JSON.stringify({days:{},checks:{},manual:[]})))
  await first.reload()
  await first.locator('.addStep').click()
  await first.locator('dialog button.stat').first().click()
  await get(first,'Save routine').click()
  await get(first,'Set reminders').click()
  assert.equal(await first.locator('.reminderForm :checked').count(),0)
  await first.close()
  for (const mode of ['granted','error','denied','unsupported']){
    const p=await page(390,'dark',mode)
    await p.clock.setFixedTime(new Date('2026-12-30T02:30:00Z'))
    await routine(p)
    assert.equal(await p.getByLabel('Morning reminder time').inputValue(),'08:00')
    assert.equal(await p.getByLabel('Evening reminder time').inputValue(),'21:00')
    assert.equal(await p.locator('.reminderForm :checked').count(),0)
    await p.getByRole('switch',{name:'Morning routine'}).check()
    assert.equal(await p.evaluate(()=>window.requests),0)
    if(mode!=='unsupported')await p.getByRole('switch',{name:/browser alerts/}).check()
    await get(p,'Save preferences').click()
    if(mode==='denied'){
      await p.getByText(/weren’t enabled/).waitFor()
      await get(p,'Save preferences').click()
    }
    await p.locator('.reminderForm').waitFor({state:'hidden'})
    await p.waitForFunction(()=>JSON.parse(localStorage['skn-alerts']||'[]')[0]?.title==='Morning routine')
    assert.equal(await p.evaluate(()=>window.requests),mode==='unsupported'?0:1)
    assert.equal(await p.evaluate(()=>window.fired),mode==='granted'?1:0)
    if(mode==='error')await p.getByText(/unavailable. Reminders/).waitFor()
    await p.reload()
    await get(p,'Routine reminders').click()
    await p.getByRole('switch',{name:'Morning routine'}).uncheck()
    await get(p,'Save preferences').click()
    await p.waitForFunction(()=>!JSON.parse(localStorage['skn-routine-alerts']).AM.on)
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage['skn-alerts']).filter(n=>n.title==='Morning routine').length),1)
    console.log('Reminder',mode,'passed')
    await p.close()
  }
  for(const width of widths)for(const theme of ['dark','light']){
    const p=await page(width,theme)
    await p.goto(origin)
    await p.locator('.cover').waitFor()
    await p.evaluate(()=>document.fonts.ready)
    assert.equal(await p.locator('a[href="#create"],.floatingID').count(),0)
    assert.equal(await p.locator('.cover').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(0, 0, 0)')
    assert.equal(await p.locator('.frame-id img:visible').getAttribute('class'),theme)
    const card=await p.locator('.frame-id img:visible').evaluate(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,radius:getComputedStyle(e).borderTopLeftRadius}))
    assert(Math.abs(card.width/card.height-700/556)<0.006,'Card screenshot must not be letterboxed')
    assert.equal(card.radius,'6.5% 8.2%','Card clip must match the captured radius')
    assert.equal(await p.locator('.publicBar .wordmark').count(),1)
    assert.equal(await p.locator('.publicBar .lockup').count(),0)
    assert.equal(await p.locator('footer .lockup').count(),1)
    assert.match(await p.locator('.cover').innerText(),/free dermatologist review/)
    assert.equal(await p.locator('.cover h1').innerText(),'Your skin,\nunderstood')
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    for(const label of await p.locator('.samples label').all()) {
      assert((await label.boundingBox()).height>=44)
      await label.click()
      const id=(await label.getAttribute('for')).slice(5)
      const image=p.locator('.frame-'+id+' img:visible')
      await image.evaluate(e=>e.decode())
      assert(await image.evaluate(e=>e.naturalWidth===Number(e.getAttribute('width')) && e.naturalHeight===Number(e.getAttribute('height'))))
    }
    for(const group of await p.locator('.samples').all())await group.locator('label').first().click()

    await p.locator('.coverLinks .siteTextLink').click()
    await p.waitForTimeout(230)
    assert(Math.abs((await p.locator('#how').boundingBox()).y-24)<3,'anchor offset')
    await stable(p,()=>p.locator('.publicBar .icon').evaluate(el=>el.click()))
    await p.locator('#faq summary').first().evaluate(el=>el.scrollIntoView({block:'center'}))
    await stable(p,()=>p.locator('#faq summary').first().click())
    await stable(p,()=>p.locator('#faq summary').first().click())
    await p.locator('footer a[href="#signin"]').evaluate(el=>el.scrollIntoView({block:'center'}))
    const position=await y(p)
    await p.locator('footer a[href="#signin"]').click()
    await p.locator('.swap a').waitFor()
    await p.goBack()
    await p.locator('.cover').waitFor()
    await p.waitForTimeout(160)
    assert(Math.abs(await y(p)-position)<4,'back at '+await y(p)+' expected '+position)
    await routine(p)
    await p.getByRole('switch',{name:'Evening routine'}).check()
    await p.getByLabel('Evening reminder time').fill('21:30')
    assert(await p.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
    if([320,1440].includes(width)){
      await p.addScriptTag({path:createRequire(import.meta.url).resolve('axe-core/axe.min.js')})
      assert.deepEqual(await p.evaluate(async()=> (await axe.run(document.querySelector('dialog'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes[0].target])),[])
    }
    await get(p,'Save preferences').click()
    await p.locator('.avatar').click()
    await get(p,'Notification preferences').click()
    await p.locator('dialog button').filter({hasText:'Routine reminders'}).click()
    assert.equal(await p.getByLabel('Evening reminder time').inputValue(),'21:30')
    await p.keyboard.press('Escape')
    await p.close()
    console.log(width,theme,'passed')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
