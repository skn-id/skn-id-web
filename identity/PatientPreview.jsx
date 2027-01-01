import React,{useLayoutEffect,useRef} from 'react'
import {productName} from './review-display.js'

export function PatientPreview({intent,patient,note,plan,products,changes,back,send}){
 const dialog=useRef(null)
 useLayoutEffect(()=>{
  const el=dialog.current
  el.showModal()
  return ()=>el.close()
 },[])
 const approve=intent==='approve'
 const title=approve?'Reviewed routine':intent==='refer'?'In-person assessment recommended':'Question for the patient'
 return <dialog className="patientPreview" ref={dialog} aria-labelledby="previewTitle" onCancel={back}>
  <div className="previewContent">
   <h2 id="previewTitle" tabIndex={-1} autoFocus>Preview for {patient}</h2>
   <h3>{title}</h3>
   <p>{note.trim()}</p>
   {approve&&['AM','PM'].map(period=>{
    const steps=plan.filter(s=>s.id&&(s.when===period||s.when==='AM/PM'))
    return <section key={period}>
     <h3>{period==='AM'?'Morning':'Evening'} ({period})</h3>
     {steps.length?<ol>{steps.map(step=><li key={step.id}>
      <strong>{productName(products,step.id)}</strong>
      <p>{step.how.trim()}</p>
      {step.precaution?.trim()&&<p>Precaution: {step.precaution.trim()}</p>}
     </li>)}</ol>:<p>No steps scheduled.</p>}
    </section>
   })}
   {approve&&<section className="changeSummary"><h3>Changes for your review only</h3>
    {changes.some(Boolean)?<ul>{changes.map((change,i)=>change&&<li key={i}>{plan[i]?.category} · {change}</li>)}</ul>:<p>Routine unchanged.</p>}
   </section>}
   <p className="deskMeta">{intent==='question'?'Only the question will be sent.':(approve?'':'No routine will be sent. ')+'This decision will be signed and timestamped.'}</p>
  </div>
  <div className="previewActions"><button className="sub" onClick={back}>Back to edit</button>
   <button onClick={send}>{approve?'Approve & send review':intent==='question'?'Send question':'Send referral'}</button></div>
 </dialog>
}
