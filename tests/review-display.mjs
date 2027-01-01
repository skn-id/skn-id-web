import assert from 'node:assert/strict'
import {compareStep,elapsed} from '../identity/review-display.js'

const products=[{id:1,brand:'A',name:'Wash'},{id:2,brand:'B',name:'Wash'}]
const original={id:'1',when:'AM',how:'Rinse',precaution:''}
const compare=patch=>compareStep(original,{...original,...patch},products)
assert.equal(compare({how:' Rinse '}),'')
assert.equal(compare({id:''}),'Removed A Wash')
assert.equal(compare({id:'2',when:'PM',how:'Wash',precaution:'Avoid eyes'}),'Replaces A Wash · AM → PM · Directions changed · Precautions changed')
assert.equal(compareStep(null,original,products),'Added')
assert.equal(compareStep(null,{id:''},products),'')
const start='2026-01-01T00:00:00Z'
for(const [minutes,label] of [[-1,'Just now'],[1,'1 min ago'],[65,'1 hr ago'],[1440,'1 day ago'],[4321,'3 days ago']]){
 assert.equal(elapsed(start,Date.parse(start)+minutes*60000),label)
}
console.log('Reviewer change summaries and queue timing passed')
