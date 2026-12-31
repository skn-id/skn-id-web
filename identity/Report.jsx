import {ApplyRoutine} from './Tracker.jsx'
import {Review} from './Review.jsx'
import React,{useEffect,useState} from 'react'

function Notes({items}){
 return items?.length ? <ul>{items.map((text,i)=><li key={i}>{text}</li>)}</ul>:null
}
export function Report({db,id}){
 const [data,setData]=useState(null)
 const [failed,setFailed]=useState(false)
 const [attempt,retry]=useState(0)
 const [reviewState,setReviewState]=useState(undefined)
 useEffect(()=>{
   let current=true
   setFailed(false)
   db.functions.invoke('preview-report',{body:{submission_id:id}}).then(({data,error})=>{
     if(!current)return
     if(error||data?.report?.stage!=='preliminary')setFailed(true)
     else setData(data)
   }).catch(()=>{if(current)setFailed(true)})
   return ()=>{current=false}
 },[db,id,attempt])
 if(failed)return <div role="alert">Your submission is saved. The report is unavailable right now.<button onClick={()=>retry(n=>n+1)}>Retry report</button></div>
 if(!data)return <p role="status">Loading your report…</p>
 const r=data.report
 const preliminary=<section className="previewReport">
   <small>Preliminary · {new Date(data.created_at).toLocaleDateString('en-IN')}</small>
   <h3>{r.holds.length?'Review needed':'Your suggested routine'}</h3>
   <p>These preliminary recommendations are not a clinical assessment.</p>
   <p>{r.summary}</p>
   <Notes items={r.holds}/>
   <Notes items={r.flags}/>
   {!r.holds.length&&<>
     <p>Prices are illustrative. Check the current pack and price with the retailer.</p>
     {['AM','PM'].map(period=><section key={period}>
       <h4>{period==='AM'?'Morning':'Evening'}</h4>
       {!r[period].length&&<p>No matching steps.</p>}
       {r[period].map((p,i)=><div className="previewStep" key={p.id}>
         <small>{i+1} · {p.category}</small>
         <strong>{p.brand} {p.name}</strong>
         <p>{p.size} · {p.price==null?'Price unavailable':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0}).format(p.price)}</p>
         <p>{p.how}</p>
         {p.why&&<details><summary>Why this product?</summary><p>{p.why}</p></details>}
         <Notes items={p.cautions}/>
       </div>)}
     </section>)}
     <Notes items={r.precautions}/>
   </>}
 </section>
 return <><Review db={db} id={id} report={r} onStatus={setReviewState}/>{reviewState===undefined||reviewState==='referred'?null:reviewState==='completed'?<details className="originalRoutine"><summary>Original recommendations</summary>{preliminary}</details>:preliminary}{reviewState!==undefined&&reviewState!=='referred'&&!r.holds.length&&(r.AM.length>0||r.PM.length>0)&&<ApplyRoutine db={db} id={id}/>}</>
}
