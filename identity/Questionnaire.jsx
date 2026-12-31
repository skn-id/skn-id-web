import {Staff} from './Review.jsx'
import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {core,details,exclusive,valid,lines,selections,tones,progress} from '../domain/questions.ts'
import './survey.css'

const Tracker=React.lazy(()=>import('./Tracker.jsx').then(m=>({default:m.Tracker})))
const Report=React.lazy(()=>import('./Report.jsx').then(m=>({default:m.Report})))
const review=core.length+1
const table='questionnaire_records'
const fields='id,revision,answers,step,confirmed,submitted,saved_at,submitted_at'
const stamp=s=>new Date(s).toLocaleString('en-IN')
export function mountSurvey(db,owner,options={}){
 const root=createRoot(document.getElementById(options.authenticate?'guest':'survey'))
 root.render(<React.Suspense fallback={<p role="status">Loading…</p>}>{location.pathname==='/tracker'?<Tracker db={db} owner={owner}/>:location.pathname==='/reviewer'?<Staff db={db} onRole={options.onRole}/>:<Survey db={db} owner={owner} {...options}/>}</React.Suspense>)
 return ()=>root.unmount()
}
const emptyDraft=()=>({step:0,answers:{},confirmed:[]})
function Survey({db,owner,authenticate,discard,incoming,first}){
 const [rows,setRows]=useState(authenticate?[]:null),[draft,setDraft]=useState(authenticate?emptyDraft:null)
 const [transfer,setTransfer]=useState(incoming)
 const [saved,setSaved]=useState(false)
 const inFlight=useRef(false)
 const [readOnly,setReadOnly]=useState(null),[consent,setConsent]=useState(false)
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[dirty,setDirty]=useState(false)
 const [conflict,setConflict]=useState(false)
 const title=useRef(null)
 const draftRow=rows?.find(r=>!r.submitted)
 const history=rows?.filter(r=>r.submitted)||[]
 const focus=()=>requestAnimationFrame(()=>title.current?.focus())
 const fromDb=()=>db.from(table)
 const reset=()=>{setDraft(null);setReadOnly(null);setDirty(false);setConflict(false);setConsent(false);focus()}
 async function request(fn){
   if(inFlight.current)return
   inFlight.current=true
   setBusy(true);setError('')
   try{await fn()}catch(e){
     if(['23505','40001','PGRST116'].includes(e.code)){
       setConflict(true);setError('This draft changed elsewhere. Reload the saved version before continuing. Unsaved edits will be lost.')
     }else setError('Could not sync. Check your connection and try again. Keep this page open to retain unsaved edits.')
   }finally{inFlight.current=false;setBusy(false)}
 }
 async function load(){
   const {data,error}=await fromDb().select(fields).eq('owner_id',owner).order('saved_at',{ascending:false})
   if(error)throw error
   setRows(data);reset()
   if(first&&!transfer&&!data.length)focus()
 }
 useEffect(()=>{if(!authenticate)request(load)},[])
 useEffect(()=>{
   if(!dirty&&!transfer)return
   function block(e){e.preventDefault();e.returnValue=true}
   window.addEventListener('beforeunload',block)
   return ()=>window.removeEventListener('beforeunload',block)
 },[dirty,transfer])
 // Keep guest answers in the mounted form until the existing OTP flow succeeds.
 function write(step,exit=false,submit=false){
   if(authenticate){
     if(exit||submit)authenticate(draft,submit)
     else{setDraft({...draft,step});focus()}
     return
   }
   request(async()=>{
     const data={step,answers:draft.answers,confirmed:draft.confirmed}
     const query=draft.id?fromDb().update({...data,revision:draft.revision+1,submitted:submit})
       .eq('id',draft.id).eq('revision',draft.revision).eq('submitted',false)
       :fromDb().insert({...data,consent_version:'fictional-adult-v1'})
     const result=await query.select(fields).single()
     if(result.error)throw result.error
     setRows([result.data,...rows.filter(r=>r.id!==result.data.id)])
     setDirty(false);setConsent(false)
     if(exit||submit){reset();setSaved(exit)
     if(submit)setReadOnly(result.data)}
     else{setDraft(result.data);focus()}
   })
 }
 // Inserts can only create drafts. Submit through the same revision-checked update
 // as an ordinary questionnaire. Never update a saved row without a separate choice.
 function attach(){
   request(async()=>{
     const {step,answers,confirmed}=transfer.draft
     const values={step,answers,confirmed}
     const query=draftRow
       ?fromDb().update({...values,revision:draftRow.revision+1,submitted:false})
         .eq('id',draftRow.id).eq('revision',draftRow.revision).eq('submitted',false)
       :fromDb().insert({...values,consent_version:'fictional-adult-v1'})
     const result=await query.select(fields).single()
     if(result.error)throw result.error
     const row=result.data
     setRows([row,...history]);setTransfer(null);setConsent(false)
     if(transfer.submit){
       setDraft(row)
       const final=await fromDb().update({...values,submitted:true,revision:row.revision+1})
         .eq('id',row.id).eq('revision',row.revision).eq('submitted',false).select(fields).single()
       if(final.error)throw final.error
       setRows([final.data,...history]);reset();setReadOnly(final.data)
     }else setSaved(true)
     focus()
   })
 }
 function change(answers,confirmed=draft.confirmed){
   setDraft({...draft,answers,confirmed});setDirty(true);setConsent(false);setError('')
 }
 const step=draft?.step,q=core[step]
 const percent=progress(draft||draftRow||emptyDraft())
 function choose(option){
   const prev=selections(draft,q.id)
   const chosen=prev.includes(option)?prev.filter(x=>x!==option):exclusive.includes(option)?[option]:[...prev.filter(x=>!exclusive.includes(x)),option]
   const answers={...draft.answers,[q.id]:q.multiple?chosen:option}
   const active=details({answers},q.id)
   for(const [k] of details(draft,q.id))if(!active.some(([key])=>key===k))delete answers[k]
   change(answers,q.id==='allergies'?draft.confirmed.filter(x=>chosen.includes(x)):draft.confirmed)
 }
 const input=(key,label)=><label key={key}>{label}<textarea maxLength={2000} value={draft.answers[key]||''} onChange={e=>change({...draft.answers,[key]:e.target.value})}/></label>
 const summary=record=><>{core.map((item,i)=><div className="answer" key={item.id}><b>{item.label}</b>
 {lines({...record,confirmedAllergies:record.confirmed},item.id).map((line,n)=><p key={n}>{line}</p>)}
 {!readOnly&&<button onClick={()=>write(i)}>Edit {item.label.toLowerCase()}</button>}</div>)}
 <p>Notes · {record.answers.notes||'None'}</p></>
 return <div className="surveyBox">
 <h2 ref={title} tabIndex={-1}>{readOnly?'Your SKN ID':transfer?'Save your answers':draft?'Skin questionnaire':'Your questionnaires'}</h2>
 {!readOnly&&rows&&!transfer&&(!history.length||draftRow||draft)&&<div>
 <p>Your skin profile is {percent}% complete</p>
 <progress value={percent} max="100" aria-label="Skin profile completion"/>
 </div>}
 {saved&&!draft&&!readOnly&&<p role="status">Questionnaire saved.</p>}
 {error&&<p role="alert">{error}</p>}
 {(conflict||(!rows&&error))&&<button disabled={busy} onClick={()=>request(load)}>Reload saved version</button>}
 <fieldset disabled={busy||conflict}>
 {!rows?(!error&&'Loading…'):transfer?<div>
 <p>{progress(transfer.draft)}% complete in this tab.</p>
 {draftRow&&<p>Your existing draft is {progress(draftRow)}% complete. Replacing it will remove those unfinished answers.</p>}
 {history.length>0&&<p>Previous submissions will stay in your history.</p>}
 <label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I’m 18 or older and agree to save my answers to the signed-in account{transfer.submit?' and submit them for my report':''}.</label>
 <button disabled={!consent} onClick={attach}>{draftRow?'Replace saved draft and ':''}{transfer.submit?'Submit questionnaire':'Save and exit'}</button>
 <button className="sub" onClick={()=>{if(confirm('Discard only the new answers from this tab?')){setTransfer(null);reset()}}}>Discard incoming answers</button>
 </div>:readOnly?<><button className="sub" onClick={reset}>Back to history</button><Report key={readOnly.id} db={db} id={readOnly.id}/><details className="submittedAnswers"><summary>Submitted answers</summary>{summary(readOnly)}</details></>:!draft?<div>
 {draftRow?<><p>Draft saved {stamp(draftRow.saved_at)}</p><button onClick={()=>{setDraft(draftRow);focus()}}>Resume questionnaire</button>
 <button className="sub" onClick={()=>{if(window.confirm('Discard this unfinished draft?'))request(async()=>{
 const r=await fromDb().delete().eq('id',draftRow.id).eq('revision',draftRow.revision).select('id').single()
 if(r.error)throw r.error
 await load()
 })}}>Discard draft</button></>:<>
 <label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I am 18 or older and agree to save my answers and submissions to my account.</label>
 <button disabled={!consent} onClick={()=>{setConsent(false);setDraft(emptyDraft());focus()}}>{history.length?'Start another questionnaire':'Start questionnaire'}</button></>}
 {history.length>0&&<h3>Submission history</h3>}
 {history.map(r=><button key={r.id} className="sub" onClick={()=>{setReadOnly(r);focus()}}>View submission and report · {stamp(r.submitted_at)}</button>)}</div>:<>
 <small>{authenticate?'Temporary answers · Only in this tab':dirty?'Unsaved changes':draft.saved_at?'Saved · '+stamp(draft.saved_at):'Choose Next to save each step'}</small>
 {q?<><p>Question {step+1} of {core.length}{q.multiple?' · Select all that apply':''}</p>
 <h3>{q.title}</h3>
 {q.options.map((option,i)=>q.id==='age'&&['Under 18','Prefer not to say'].includes(option)?null:
 <label className="choice" key={option}><input name={q.id} type={q.multiple?'checkbox':'radio'} checked={selections(draft,q.id).includes(option)} onChange={()=>choose(option)}/>
 {q.id==='tone'&&tones[i]&&<i style={{background:tones[i]}}/>}{option}</label>)}
 {q.id==='allergies'&&selections(draft,q.id).filter(x=>!exclusive.includes(x)).map(x=>
 <label key={x}><input type="checkbox" checked={draft.confirmed.includes(x)} onChange={e=>change(draft.answers,e.target.checked?[...draft.confirmed,x]:draft.confirmed.filter(v=>v!==x))}/> Confirmed allergy · {x}</label>)}
 {selections(draft,q.id).length>0&&details(draft,q.id).map(([key,label,required])=>input(key,label+(required?' (required)':' (optional)')))}
 </>:step===core.length?input('notes','Additional notes (optional)'):<>
 {summary(draft)}
 {!authenticate&&<label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Save this final submission to my history. It cannot be edited.</label>}</>}
 {step===review?<button disabled={(!authenticate&&!consent)||!core.every(item=>valid(draft,item))} onClick={()=>write(review,false,true)}>{authenticate?'Continue to my report':'Submit questionnaire'}</button>:
 <button disabled={!!q&&!valid(draft,q)} onClick={()=>write(step+1)}>Next</button>}
 {step>0&&<button className="sub" onClick={()=>write(step-1)}>Back</button>}
 <button className="sub" onClick={()=>write(step,true)}>Save and exit</button>
 {authenticate&&<button className="sub" onClick={discard}>Discard answers</button>}
 </>}
 </fieldset></div>
}
