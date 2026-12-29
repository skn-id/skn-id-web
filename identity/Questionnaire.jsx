import {Tracker} from './Tracker.jsx'
import {Staff} from './Review.jsx'
import {Report} from './Report.jsx'
import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {core,details,exclusive,valid,lines,selections,tones} from '../domain/questions.ts'
import './survey.css'

const review=core.length+1
const table='questionnaire_records'
const fields='id,revision,answers,step,confirmed,submitted,saved_at,submitted_at'
const stamp=s=>new Date(s).toLocaleString('en-IN')
export function mountSurvey(db,owner){
 const root=createRoot(document.getElementById('survey'))
 root.render(location.pathname==='/tracker'?<Tracker db={db}/>:location.pathname==='/reviewer'?<Staff db={db}/>:<Survey db={db} owner={owner}/>)
 return ()=>root.unmount()
}
function Survey({db,owner}){
 const [rows,setRows]=useState(null),[draft,setDraft]=useState(null)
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
   if(busy)return
   setBusy(true);setError('')
   try{await fn()}catch(e){
     if(['23505','40001','PGRST116'].includes(e.code)){
       setConflict(true);setError('This draft changed elsewhere. Reload the saved version before continuing. Unsaved edits will be lost.')
     }else setError('Could not sync. Check your connection and try again. Keep this page open to retain unsaved edits.')
   }finally{setBusy(false)}
 }
 async function load(){
   const {data,error}=await fromDb().select(fields).eq('owner_id',owner).order('saved_at',{ascending:false})
   if(error)throw error
   setRows(data);reset()
 }
 useEffect(()=>{request(load)},[])
 useEffect(()=>{
   if(!dirty)return
   function block(e){e.preventDefault();e.returnValue=true}
   window.addEventListener('beforeunload',block)
   return ()=>window.removeEventListener('beforeunload',block)
 },[dirty])
 function write(step,exit=false,submit=false){
   request(async()=>{
     const data={step,answers:draft.answers,confirmed:draft.confirmed}
     const query=draft.id?fromDb().update({...data,revision:draft.revision+1,submitted:submit})
       .eq('id',draft.id).eq('revision',draft.revision).eq('submitted',false)
       :fromDb().insert({...data,consent_version:'fictional-adult-v1'})
     const result=await query.select(fields).single()
     if(result.error)throw result.error
     setRows([result.data,...rows.filter(r=>r.id!==result.data.id)])
     setDirty(false);setConsent(false)
     if(exit||submit){reset()
     if(submit)setReadOnly(result.data)}
     else{setDraft(result.data);focus()}
   })
 }
 function change(answers,confirmed=draft.confirmed){
   setDraft({...draft,answers,confirmed});setDirty(true);setConsent(false);setError('')
 }
 const step=draft?.step,q=core[step]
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
 <h2 ref={title} tabIndex={-1}>{readOnly?'Your SKN ID':draft?'Skin questionnaire':'Your questionnaires'}</h2>
 <p>Development only. Use fictional adult answers. No photos, clinical review or real health information.</p>
 {error&&<p role="alert">{error}</p>}
 {(conflict||(!rows&&error))&&<button disabled={busy} onClick={()=>request(load)}>Reload saved version</button>}
 <fieldset disabled={busy||conflict}>
 {!rows?(!error&&'Loading…'):readOnly?<><button className="sub" onClick={reset}>Back to history</button><Report key={readOnly.id} db={db} id={readOnly.id}/><h3>Submitted answers</h3>{summary(readOnly)}</>:!draft?<div>
 {draftRow?<><p>Draft saved {stamp(draftRow.saved_at)}</p><button onClick={()=>{setDraft(draftRow);focus()}}>Resume draft</button>
 <button className="sub" onClick={()=>{if(window.confirm('Discard this unfinished draft?'))request(async()=>{
 const r=await fromDb().delete().eq('id',draftRow.id).eq('revision',draftRow.revision).select('id').single()
 if(r.error)throw r.error
 await load()
 })}}>Discard draft</button></>:<>
 <label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I am 18 or older and agree to save fictional answers and submissions to my development account.</label>
 <button disabled={!consent} onClick={()=>{setConsent(false);setDraft({step:0,answers:{},confirmed:[]});focus()}}>{history.length?'Start another questionnaire':'Start questionnaire'}</button></>}
 {history.length>0&&<h3>Submission history</h3>}
 {history.map(r=><button key={r.id} className="sub" onClick={()=>{setReadOnly(r);focus()}}>View submission and report · {stamp(r.submitted_at)}</button>)}</div>:<>
 <small>{dirty?'Unsaved changes':draft.saved_at?'Saved · '+stamp(draft.saved_at):'Choose Next to save each step'}</small>
 {q?<><p>Question {step+1} of {core.length}{q.multiple?' · Select all that apply':''}</p>
 <h3>{q.title}</h3>
 {q.options.map((option,i)=>q.id==='age'&&['Under 18','Prefer not to say'].includes(option)?null:
 <label className="choice" key={option}><input name={q.id} type={q.multiple?'checkbox':'radio'} checked={selections(draft,q.id).includes(option)} onChange={()=>choose(option)}/>
 {q.id==='tone'&&tones[i]&&<i style={{background:tones[i]}}/>}{option}</label>)}
 {q.id==='allergies'&&selections(draft,q.id).filter(x=>!exclusive.includes(x)).map(x=>
 <label key={x}><input type="checkbox" checked={draft.confirmed.includes(x)} onChange={e=>change(draft.answers,e.target.checked?[...draft.confirmed,x]:draft.confirmed.filter(v=>v!==x))}/> Confirmed allergy · {x}</label>)}
 {selections(draft,q.id).length>0&&details(draft,q.id).map(([key,label,required])=>input(key,label+(required?' (required)':' (optional)')))}
 </>:step===core.length?input('notes','Additional fictional notes (optional)'):<>
 {summary(draft)}
 <label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Save this final submission to my history. It cannot be edited.</label></>}
 {step===review?<button disabled={!consent||!core.every(item=>valid(draft,item))} onClick={()=>write(review,false,true)}>Submit questionnaire</button>:
 <button disabled={!!q&&!valid(draft,q)} onClick={()=>write(step+1)}>Next</button>}
 {step>0&&<button className="sub" onClick={()=>write(step-1)}>Back</button>}
 <button className="sub" onClick={()=>write(step,true)}>Save and exit</button>
 </>}
 </fieldset></div>
}
