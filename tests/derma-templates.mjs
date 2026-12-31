import assert from 'node:assert/strict'
import {starters,personalizeTemplate} from '../identity/derma-templates.js'
assert.equal(starters.length,26)
for(const t of starters){
 const text=personalizeTemplate(t,'Aarohi Rao',{answers:{skin:'Oily in some areas and dry in others',concerns:['Acne','Dryness'],budget:'Under ₹1,000'}})
 assert(text.startsWith('Hi Aarohi, '),t.title)
 assert(!text.includes('{{')&&!text.includes('undefined'),t.title)
 assert(text.length<=2000)
 const anonymous=personalizeTemplate(t,'',{answers:{}})
 assert(anonymous.length>40&&!anonymous.includes('undefined')&&!anonymous.includes('{{'),t.title)
}
const acne=starters.find(t=>t.title==='Acne')
assert.match(personalizeTemplate(acne,'Aarohi Rao',{answers:{skin:'Dry or tight',concerns:['Acne']}}),/you notice dryness or tightness after washing/)
const custom={id:1,body:'A complete clinician-authored response.'}
assert.equal(personalizeTemplate(custom,'Aarohi',{}),custom.body)
console.log('All 26 ready-written responses personalize without placeholders; custom wording unchanged.')
