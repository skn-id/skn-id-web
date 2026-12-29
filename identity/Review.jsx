import React,{useEffect,useState} from 'react'
import {core,lines} from '../domain/questions.ts'

const status={unrequested:'No review requested',pending:'Awaiting assignment',assigned:'Ready for review',waiting:'Waiting for answers',completed:'Review completed',withdrawn:'Request withdrawn'}
const actions={request:'Review requested',assign:'Reviewer assigned',question:'Reviewer question',reply:'User response',approve:'Review decision',withdraw:'Sharing withdrawn'}
async function rpc(db,op,args={}){
 const {data,error}=await db.rpc('skn_review',{op,...args})
 if(error||!data)throw Error('Unavailable')
 return data
}
function useReview(db,sid){
 const [data,set]=useState(null),[busy,working]=useState(false),[failed,fail]=useState(false)
 const [tick,refresh]=useState(0)
 useEffect(()=>{
   let active=true,seq=0
   async function load(){
     const n=++seq
     try{
       const result=await rpc(db,sid?'view':'queue',sid?{sid}:{})
       if(active&&n===seq){set(result);fail(false)}
     }catch{if(active&&n===seq){set(null);fail(true)}}
   }
   load()
   const timer=setInterval(load,30000)
   window.addEventListener('focus',load)
   return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',load)}
 },[db,sid,tick])
 async function send(op,args={}){
   working(true)
   try{
     await rpc(db,op,{...(sid?{sid,rev:data.revision}:{}),...args})
     set(null);refresh(x=>x+1)
   }catch{set(null);fail(true)}
   finally{working(false)}
 }
 const controls=<>{failed&&<p role="alert">Case unavailable or changed. Refresh before trying again.</p>}
 <button className="sub" disabled={busy} onClick={()=>refresh(x=>x+1)}>Refresh</button></>
 return {data,busy,send,controls}
}

export function Staff({db}){
 const [selected,open]=useState(null)
 const [filter,choose]=useState('all')
 const {data,busy,send,controls}=useReview(db)
 return <div className="surveyBox">
 <p>Development workspace · Fictional cases only</p>
 {controls}
 {data?.role==='none'&&<p>Staff access is required. Sign-in alone does not grant access to cases.</p>}
 {data?.cases&&<>
 <h2>{data.role==='admin'?'Assignments':'Your cases'}</h2>
 <label>View cases<select value={filter} onChange={e=>choose(e.target.value)}>
 <option value="all">All recent cases</option>
 {['pending','assigned','waiting','completed'].map(k=><option key={k} value={k}>{status[k]}</option>)}
 </select></label>
 {!data.cases.length&&<p>No cases available.</p>}
 {data.cases.filter(c=>filter==='all'||c.state===filter).map(c=><section key={c.id} className="previewStep">
 <b>{status[c.state]}</b>
 <p>Case {c.id.slice(0,8)} · {new Date(c.changed_at).toLocaleString('en-IN')}</p>
 {data.role==='admin'?<form key={c.revision} onSubmit={e=>{
   e.preventDefault()
   send('assign',{sid:c.id,rev:c.revision,target_id:new FormData(e.target).get('target')})
 }}>
 <label>Reviewer<select name="target" required defaultValue={c.reviewer||''} disabled={busy||c.state==='completed'}>
 <option value="">Select reviewer</option>
 {data.roster.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
 </select></label>
 {c.state!=='completed'&&<button disabled={busy}>{c.reviewer?'Reassign':'Assign'}</button>}
 </form>:selected===c.id?<><button className="sub" onClick={()=>open(null)}>Close case</button><Review db={db} id={c.id} staff/></>:<button onClick={()=>open(c.id)}>Open case</button>}
 </section>)}
 </>}
 </div>
}

export function Review({db,id,staff=false,report}){
 const {data,busy,send,controls}=useReview(db,id)
 return <section className="reviewPanel"><h3>Development review</h3>
 {controls}
 {data&&<Case key={data.revision||0} {...{data,busy,send,staff,report}}/>}
 </section>
}
function Case({data,busy,send,staff,report}){
 const [note,write]=useState(''),[removed,remove]=useState([])
 const [agree,consent]=useState(false)
 const {state,events=[],details}=data
 const r=details?.report||report
 const approved=events.find(e=>e.action==='approve')
 const selected=approved?.removed||removed
 if(staff&&!details)return <p>Case unavailable.</p>
 const items=r?[...new Map([...r.AM,...r.PM].map(x=>[String(x.id),x])).values()]:[]
 const canDecide=staff&&state==='assigned'
 const canReply=!staff&&state==='waiting'
 return <fieldset disabled={busy}>
 <b>{status[state]}</b>
 {!staff&&state==='unrequested'&&<>
 <label><input type="checkbox" checked={agree} onChange={e=>consent(e.target.checked)}/> Share my fictional questionnaire, report and follow-up messages with an assigned test reviewer. This is not medical care.</label>
 <button disabled={!agree} onClick={()=>send('request')}>Request review</button></>}
 {staff&&<details open><summary>Submitted answers</summary>
 {core.map(q=><p key={q.id}><b>{q.label}</b> · {lines({answers:details.answers,confirmedAllergies:details.confirmed},q.id).join(' · ')}</p>)}
 <p>{details.answers.notes}</p><p>{r.summary}</p>
 {[...r.holds,...r.flags,...r.precautions].map((t,i)=><p key={i}>{t}</p>)}</details>}
 {events.map((e,i)=><div key={i} className="answer"><small>{actions[e.action]} · {new Date(e.at).toLocaleString('en-IN')}</small>{e.note&&<p>{e.note}</p>}</div>)}
 {(staff||approved)&&r&&<>
 <h3>{approved?'Reviewed test routine':'Proposed routine'}</h3>
 {['AM','PM'].map(period=><div key={period}><b>{period}</b>
 {r[period].filter(p=>!selected.includes(String(p.id))).map(p=><p key={p.id}>{p.brand} {p.name} · {p.how}</p>)}</div>)}
 {approved&&items.filter(p=>selected.includes(String(p.id))).map(p=><p key={p.id}>Removed · {p.name}</p>)}
 </>}
 {canDecide&&!r.holds.length&&items.map(p=><label key={p.id}><input type="checkbox" checked={removed.includes(String(p.id))} onChange={e=>remove(e.target.checked?[...removed,String(p.id)]:removed.filter(x=>x!==String(p.id)))}/> Remove {p.name} from both routines</label>)}
 {(canDecide||canReply)&&<>
 <label>{canReply?'Your response':'Question or decision note'}<textarea maxLength={2000} value={note} onChange={e=>write(e.target.value)}/></label>
 {canReply?<button disabled={!note.trim()} onClick={()=>send('reply',{msg:note})}>Send response</button>:<>
 <button disabled={!note.trim()} onClick={()=>send('question',{msg:note})}>Request more information</button>
 {r.holds.length?<p>Approval blocked by a review hold. A new corrected submission is required.</p>:
 <button disabled={!note.trim()||removed.length===items.length} onClick={()=>send('approve',{msg:note,omit:removed})}>Approve test routine</button>}</>}
 </>}
 {!staff&&['pending','assigned','waiting'].includes(state)&&<button className="sub" onClick={()=>{if(window.confirm('End this request and revoke reviewer access? You cannot reopen it.'))send('withdraw')}}>Withdraw review request</button>}
 </fieldset>
}
