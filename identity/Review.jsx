import {elapsed} from './review-display.js'
import React,{useEffect,useState,useRef} from 'react'
import {createPortal} from 'react-dom'
import {core,lines} from '../domain/questions.ts'
import {ArrowLeft,ArrowRight,RefreshCw,Search,MessageSquareText} from 'lucide-react'
import {FieldSelect,StatusBadge,ClinicianIdentity,ClinicianProfileMenu} from './clinical-ui.jsx'
import {ProfessionalProfile,CredentialRequests,ClinicianCase,CaseSummary,TemplateLibrary} from './Dermatologist.jsx'

const status={unrequested:'No review requested',pending:'Awaiting assignment',assigned:'Ready for review',waiting:'Waiting for answers',completed:'Review completed',withdrawn:'Request withdrawn'}
const actions={request:'Review requested',assign:'Reviewer assigned',question:'Reviewer question',reply:'User response',approve:'Review decision',refer:'In-person assessment recommended',withdraw:'Sharing withdrawn'}
async function rpc(db,op,args={},endpoint='skn_review'){
 const {data,error}=await db.rpc(endpoint,endpoint==='skn_derma'?{op,args}:{op,...args})
 if(error||!data)throw Error('Unavailable')
 return data
}
export function useReview(db,sid,filter='all',page=0,search='',hideIdle=false){
 const [data,set]=useState(null),[busy,working]=useState(false),[failed,fail]=useState(false)
 const [tick,refresh]=useState(0)
 const lock=useRef(false)
 useEffect(()=>{
   let active=true,seq=0
   async function load(){
     const n=++seq
     try{
       const result=await rpc(db,sid?'view':'queue',sid?{sid}:{rev:page,msg:search?JSON.stringify({filter,search}):filter})
       if(active&&n===seq){set(result);fail(false)}
     }catch{if(active&&n===seq){set(null);fail(true)}}
   }
   load()
   const timer=setInterval(load,30000)
   window.addEventListener('focus',load)
   return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',load)}
 },[db,sid,tick,filter,page,search])
 async function send(op,args={},endpoint='skn_review'){
   if(lock.current||busy||!data)return false
   lock.current=true;working(true)
   try{
     const result=await rpc(db,op,{...(sid?(endpoint==='skn_derma'?{sid,revision:data.revision}:{sid,rev:data.revision}):{}),...args},endpoint)
     set(null);fail(false);refresh(x=>x+1);return result
   }catch{set(null);fail(true);return false}
   finally{lock.current=false;working(false)}
 }
 const controls=hideIdle&&data&&!failed?null:<div className="reviewControls">{!data&&!failed&&<p role="status">Loading review information…</p>}{failed&&<p role="alert">Case unavailable or changed. Refresh before trying again.</p>}
 {(!hideIdle||failed)&&<button className="sub" disabled={busy} onClick={()=>{fail(false);refresh(x=>x+1)}}><RefreshCw size={16} strokeWidth={1.8} aria-hidden="true"/> Refresh</button>}</div>
 return {data,busy,send,controls}
}

export function Staff({db,onRole}){
 const [selected,open]=useState(null),[caseDirty,setCaseDirty]=useState(false)
 const [filter,setFilter]=useState('all'),[page,setPage]=useState(0)
 const [query,setQuery]=useState(''),[search,setSearch]=useState('')
 const choose=value=>{setFilter(value);setPage(0)}
 const [tab,setTab]=useState('cases')
 const {data,busy,send,controls}=useReview(db,undefined,filter,page,search,true)
 const isReviewer=data?.role==='reviewer'
 const verified=data?.profile?.state==='verified'
 const order={assigned:0,pending:1,waiting:2,completed:3}
 const filtered=(data?.cases?.filter(c=>filter==='all'||c.state===filter)??[]).sort((a,b)=>(order[a.state]??4)-(order[b.state]??4)||(a.state==='completed'?Date.parse(b.changed_at)-Date.parse(a.changed_at):Date.parse(a.changed_at)-Date.parse(b.changed_at)))
 const derma=(op,args)=>send(op,args,'skn_derma')
 useEffect(()=>{if(data?.role)onRole?.(data.role,data.profile?.state==='verified'?data.profile.details.full_name:null)},[data?.role,data?.profile?.state,data?.profile?.details?.full_name])
 useEffect(()=>{const timer=setTimeout(()=>{setSearch(query.trim());setPage(0)},250);return()=>clearTimeout(timer)},[query])
 useEffect(()=>{if(data&&(!verified||!isReviewer))open(null)},[data?.role,verified])
 const nextCase=filtered.find(c=>c.state==='assigned'&&c.id!==selected)
 function safeNavigate(action){
  if(selected&&caseDirty&&!confirm('Leave this case without saving your changes?'))return
  setCaseDirty(false);action()
 }
 function changeTab(next){safeNavigate(()=>{open(null);setTab(next);window.scrollTo(0,0)})}
 const profileMount=document.getElementById('staffProfileMount')
 const profileMenu=isReviewer&&profileMount?createPortal(<ClinicianProfileMenu profile={data.profile} verified={verified} onProfile={()=>changeTab('profile')} onTemplates={()=>changeTab('templates')} onSignOut={()=>safeNavigate(()=>{open(null);setTab('cases');requestAnimationFrame(()=>document.getElementById('staffLogout').click())})}/>,profileMount):null
 if(selected&&(!data||(isReviewer&&verified)))return <div className="surveyBox dermaDesk">{profileMenu}{!data&&controls}<ClinicianCase key={selected} db={db} id={selected} suspended={!data} onDirtyChange={setCaseDirty} onClose={()=>{setCaseDirty(false);open(null)}} onNext={nextCase?()=>{open(nextCase.id);window.scrollTo(0,0)}:undefined} /></div>
 return <div className="surveyBox dermaDesk">
 {profileMenu}{!isReviewer&&controls}
 {data?.role==='none'&&<p>Staff access is required. Sign-in alone does not grant access to cases.</p>}
 {isReviewer&&<>
 <ClinicianIdentity profile={data.profile}/>
 {verified&&tab!=='cases'&&<button className="sub deskReturn" onClick={()=>changeTab('cases')}><ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true"/> Back to cases</button>}
 <div className="deskTitle"><div><h2>{tab==='profile'||!verified?'Professional profile':tab==='templates'?'Response templates':'Review queue'}</h2></div>{controls}</div>
 {(!verified||tab==='profile')?<ProfessionalProfile key={data.profile?.revision??0} profile={data.profile} save={details=>derma('profile_save',{details,revision:data.profile?.revision??0})} busy={busy}/>:tab==='templates'?<TemplateLibrary templates={data.templates||[]} busy={busy} save={value=>derma(value.id?'template_update':'template_save',value)} remove={id=>derma('template_delete',{id})}/>:<>
 <CaseSummary counts={data.counts} choose={choose} filter={filter}/>
 {filter==='all'&&data.counts?.assigned>0&&<p className="deskMeta">Pending reviews are ordered from oldest to newest.</p>}
 <div className="queueFilter"><label>Search cases<span className="clinicalSearch"><Search size={18} strokeWidth={1.8} aria-hidden="true"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Patient name or case ID" maxLength={80}/></span></label><span className="deskMeta">{data.total??data.cases.length} {(data.total??data.cases.length)===1?'case':'cases'}</span></div>
 </>}
 </>}
 {data?.role==='admin'&&<><CredentialRequests profiles={data.profileRequests||[]} busy={busy} verify={(profile,state,note)=>derma('profile_verify',{user_id:profile.user_id,revision:profile.revision,state,note})}/><h2>Assignments</h2></>}
 {(data?.role==='admin'||(isReviewer&&verified&&tab==='cases'))&&<>
 {data.role==='admin'&&<label>View cases<FieldSelect value={filter} onChange={e=>choose(e.target.value)}>
 <option value="all">All cases</option>
 {['pending','assigned','waiting','completed'].map(k=><option key={k} value={k}>{status[k]}</option>)}
 </FieldSelect></label>}
 {!filtered.length&&<p role="status">{search?'No cases match your search.':filter!=='all'?'No cases match this filter.':'No cases available.'}</p>}
 {data.role==='admin'&&!data.roster?.length&&<p role="status">No reviewers are available for assignment.</p>}
 {isReviewer&&filtered.length>0&&<div className="caseListHeader" aria-hidden="true"><span>Patient</span><span>Concern</span><span>Status</span><span>Last updated</span><span/></div>}
 {filtered.map(c=><section key={c.id} className={'dermaCaseRow'+(isReviewer?' reviewerRow':'')}>
 {isReviewer?<><div className="casePatient"><b>{c.patient_label||'Case '+c.id.slice(0,8)}</b><p>Case {c.id.slice(0,8)}</p></div>
 <div className="caseConcern"><span>{c.concerns?.join(' · ')||'Not specified'}</span>{c.has_note&&<span className="patientNoteFlag"><MessageSquareText size={15} strokeWidth={1.8} aria-hidden="true"/> Additional note</span>}</div>
 <div className="caseState"><StatusBadge state={c.state} outcome={c.outcome} overdue={c.overdue}/></div>
 <div className="caseDate"><time dateTime={c.changed_at}>{elapsed(c.changed_at)}</time><p>{new Date(c.changed_at).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})}</p></div></>:<div><b>{status[c.state]}</b><p>Case {c.id.slice(0,8)} · {new Date(c.changed_at).toLocaleString('en-IN')}</p></div>}
 {data.role==='admin'?['pending','assigned','waiting'].includes(c.state)&&!!data.roster?.length&&<form key={c.revision} onSubmit={e=>{
   e.preventDefault()
   send('assign',{sid:c.id,rev:c.revision,target_id:new FormData(e.target).get('target')})
 }}>
 <label>Reviewer<FieldSelect name="target" required defaultValue={c.reviewer||''} disabled={busy}>
 <option value="">Select reviewer</option>
 {data.roster.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
 </FieldSelect></label>
 <button disabled={busy}>{c.reviewer?'Reassign':'Assign'}</button>
 </form>:<button className="sub" onClick={()=>{setCaseDirty(false);open(c.id);window.scrollTo(0,0)}}>{c.state==='completed'||c.state==='waiting'?'View case':'Open case'}</button>}
 </section>)}
 {(page>0||(data.total??0)>25)&&<div className="queuePages"><button className="sub" disabled={page===0||busy} onClick={()=>setPage(p=>p-1)}><ArrowLeft size={16} aria-hidden="true"/> Previous</button><span>Page {page+1} of {Math.ceil(data.total/25)}</span><button className="sub" disabled={(page+1)*25>=data.total||busy} onClick={()=>setPage(p=>p+1)}>Next <ArrowRight size={16} aria-hidden="true"/></button></div>}
 </>}
 </div>
}

export function Review({db,id,staff=false,report,onStatus}){
 const {data,busy,send,controls}=useReview(db,id)
 const [note,write]=useState(''),[removed,remove]=useState([]),[editedRevision,setRevision]=useState(null)
 const stale=!!data&&editedRevision!==null&&editedRevision!==data.revision&&!!(note.trim()||removed.length)
 useEffect(()=>{onStatus?.(data?.decision?.outcome==='referred'?'referred':data?.state)},[data?.state,data?.decision?.outcome])
 useEffect(()=>{
   if(!note.trim()&&!removed.length)return
   const block=e=>{e.preventDefault();e.returnValue=true}
   window.addEventListener('beforeunload',block)
   return ()=>window.removeEventListener('beforeunload',block)
 },[note,removed])
 async function submit(op,args){
   if(stale)return
   if(await send(op,args)){write('');remove([]);setRevision(null)}
 }
 return <section className="reviewPanel"><h3>Dermatologist review</h3>
 {controls}
 {stale&&<div role="alert"><p>Case details changed while you were editing. Review the latest information before submitting.</p><button className="sub" type="button" onClick={()=>setRevision(data.revision)}>Use latest case details</button></div>}
 {data&&<Case key={data.revision||0} data={data} busy={busy} send={submit} staff={staff} report={report} note={note} write={v=>{write(v);if(!stale)setRevision(data.revision)}} removed={removed} remove={v=>{remove(v);if(!stale)setRevision(data.revision)}} stale={stale}/>}
 </section>
}
function Case({data,busy,send,staff,report,note,write,removed,remove,stale}){
 const [agree,consent]=useState(false)
 const {state,events=[],details}=data
 const r=data.decision?.report||details?.report||report
 const approved=events.find(e=>e.action==='approve')
 const selected=data.decision?.report?[]:approved?.removed||removed
 if(staff&&(!details||!r))return <p role="alert">Case details are unavailable.</p>
 const items=r?[...new Map([...r.AM,...r.PM].map(x=>[String(x.id),x])).values()]:[]
 const canDecide=staff&&state==='assigned'
 const canReply=!staff&&state==='waiting'
 return <fieldset disabled={busy} className={staff?'clinicalCase':'patientCase'}>
 <b className="caseStatus">{data.decision?.outcome==='referred'?'In-person assessment recommended':status[state]}</b>
 {data.decision?.signer&&<div className="signedReview"><strong>{data.decision.signer.full_name}</strong><p>{data.decision.signer.qualification} · {data.decision.signer.specialty}</p><p>{data.decision.signer.council} · Registration {data.decision.signer.registration}</p><p>{data.decision.signer.clinic} · {data.decision.signer.contact}</p><small>Signed {new Date(data.decision.at).toLocaleString('en-IN')}</small></div>}
 <div className="caseContext">
 {!staff&&state==='unrequested'&&<>
 <label><input type="checkbox" checked={agree} onChange={e=>consent(e.target.checked)}/> I agree to share my questionnaire, report and follow-up messages with the assigned reviewer.</label>
 <button disabled={!agree} onClick={()=>send('request')}>Request review</button></>}
 {staff&&<details open><summary>Submitted answers</summary>
 {core.map(q=><p key={q.id}><b>{q.label}</b> · {lines({answers:details.answers,confirmedAllergies:details.confirmed},q.id).join(' · ')}</p>)}
 <p>{details.answers.notes}</p><p>{r.summary}</p>
 {[...r.holds,...r.flags,...r.precautions].map((t,i)=><p key={i}>{t}</p>)}</details>}
 {events.map((e,i)=><div key={i} className="answer"><small>{actions[e.action]} · {new Date(e.at).toLocaleString('en-IN')}</small>{e.note&&<p>{e.note}</p>}</div>)}
 </div><div className="caseAction">
 {(staff||approved)&&r&&data.decision?.outcome!=='referred'&&<>
 <h3>{approved?'Reviewed routine':'Proposed routine'}</h3>
 {['AM','PM'].map(period=><div key={period}><b>{period}</b>
 {r[period].filter(p=>!selected.includes(String(p.id))).map(p=><p key={p.id}>{[p.brand,p.name].filter(Boolean).join(' ')}{p.how?' · '+p.how:''}{p.precaution?' · '+p.precaution:''}</p>)}
 {!r[period].some(p=>!selected.includes(String(p.id)))&&<p>No steps scheduled.</p>}</div>)}
 {approved&&items.filter(p=>selected.includes(String(p.id))).map(p=><p key={p.id}>Removed · {p.name}</p>)}
 </>}
 {canDecide&&!r.holds.length&&items.map(p=><label key={p.id}><input type="checkbox" checked={removed.includes(String(p.id))} onChange={e=>remove(e.target.checked?[...removed,String(p.id)]:removed.filter(x=>x!==String(p.id)))}/> Remove {p.name} from both routines</label>)}
 {(canDecide||canReply)&&<>
 <label>{canReply?'Your response':'Question or decision note'}<textarea maxLength={2000} value={note} onChange={e=>write(e.target.value)}/></label>
 {canReply?<button disabled={stale||!note.trim()} onClick={()=>send('reply',{msg:note})}>Send response</button>:<>
 <button className="sub" disabled={stale||!note.trim()} onClick={()=>send('question',{msg:note})}>Request more information</button>
 {r.holds.length?<p>Approval blocked by a review hold. A new corrected submission is required.</p>:
 <button disabled={stale||!note.trim()||removed.length===items.length} onClick={()=>send('approve',{msg:note,omit:removed})}>Approve routine</button>}</>}
 </>}
 {!staff&&['pending','assigned','waiting'].includes(state)&&<button className="sub" onClick={()=>{if(window.confirm('End this request and revoke reviewer access? You cannot reopen it.'))send('withdraw')}}>Withdraw review request</button>}
 </div></fieldset>
}
