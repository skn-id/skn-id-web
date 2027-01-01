export function elapsed(timestamp,now=Date.now()){
 const minutes=Math.max(0,Math.floor((now-Date.parse(timestamp))/60000))
 if(!Number.isFinite(minutes))return ''
 if(minutes<1)return 'Just now'
 if(minutes<60)return minutes+' min ago'
 if(minutes<1440)return Math.floor(minutes/60)+' hr ago'
 const days=Math.floor(minutes/1440)
 return days+(days===1?' day ago':' days ago')
}

export function productName(products,id){
 const item=products.find(p=>String(p.id)===String(id))
 return item?[item.brand,item.name].filter(Boolean).join(' '):'Unavailable product'
}

export function compareStep(original,step,products){
 if(!step.id)return original?'Removed '+productName(products,original.id):''
 if(!original)return 'Added'
 const changes=[]
 if(original.id!==step.id)changes.push('Replaces '+productName(products,original.id))
 if(original.when!==step.when)changes.push(original.when+' → '+step.when)
 if(original.how.trim()!==step.how?.trim())changes.push('Directions changed')
 if((original.precaution||'').trim()!==(step.precaution||'').trim())changes.push('Precautions changed')
 return changes.join(' · ')
}
