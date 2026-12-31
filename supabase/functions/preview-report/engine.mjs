import {products} from '../../../domain/mock.ts'
import {rankedListings} from '../../../domain/sources.ts'
import {recommend} from '../../../domain/recommend.ts'
import {preferences,core,valid} from '../../../domain/questions.ts'

export const release='preview-1'
export const catalogue=products.map(p=>({
  release,id:p.id,brand:p.brand,name:p.name,category:p.category,size:p.size,
  price_inr:p.price??null,ingredients:p.ingredients,attributes:p.attributes,
  listings:rankedListings(p)
}))
function equal(a,b){
 if(a===b)return true
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false
 return Object.keys(a).length===Object.keys(b).length && Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]))
}
export function generate(row,items){
 if(!equal(items,catalogue))throw Error('Catalogue mismatch')
 const q={version:2,answers:row.answers,confirmedAllergies:row.confirmed,step:'review',consent:true,completed:core.map(x=>x.id)}
 if(!row.submitted||row.schema_version!==2||!core.every(item=>valid(q,item)))throw Error('Invalid submission')
 const r=recommend({questionnaire:q,preferences:preferences(q),firstName:''})
 const routine=r.holds.length?[]:r.routine.map(step=>{
   const product=items[step.id]
   const option=r.alternatives.find(x=>x.id===step.id)
   if(!product||!option)throw Error('Missing product')
   return {...step,brand:product.brand,name:product.name,size:product.size,
     price:product.price_inr,why:option.why,cautions:option.precautions}
 })
 const alternatives=r.holds.length?[]:r.alternatives.map(option=>{
   const product=items[option.id]
   if(!product)throw Error('Missing product')
   return {...option,brand:product.brand,name:product.name,size:product.size,
     price:product.price_inr,ingredients:product.ingredients,cautions:option.precautions}
 })
 const text=r.summary.replace(/^,\s*/,'')
 return {stage:r.stage,engine:r.engine,summary:text.charAt(0).toUpperCase()+text.slice(1),
   flags:r.flags,holds:r.holds,alternatives,precautions:r.holds.length?[]:r.precautions,
   AM:routine.filter(x=>x.when.includes('AM')),PM:routine.filter(x=>x.when.includes('PM'))}
}
