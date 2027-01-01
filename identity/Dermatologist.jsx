import {PatientPreview} from './PatientPreview.jsx'
import {compareStep} from './review-display.js'
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {core,lines} from '../domain/questions.ts'
import {useReview} from './Review.jsx'
import {AlertCircle,ArrowLeft,CheckCircle2,ChevronDown,ClipboardList,Clock3,FileText,History,Layers,MessageCircle,MessageSquareText,Save,ShieldAlert,ShieldCheck,Stethoscope,UserRound} from 'lucide-react'
import {FieldSelect,StatusBadge,Disclosure} from './clinical-ui.jsx'
import {starters,templateGroups,personalizeTemplate} from './derma-templates.js'

const profileFields=[
 ['full_name','Full professional name','Dr…'],['qualification','Medical qualifications','Primary and postgraduate qualifications'],
 ['specialty','Specialty','Dermatology'],['council','Medical council','Registering medical council'],
 ['registration','Registration number','Medical registration number'],['clinic','Clinic or hospital and location','Clinic, city and state'],
 ['contact','Professional contact details','Clinic email or phone'],['languages','Languages spoken','List languages']
]
export function ProfessionalProfile({profile,save,busy}){
 const [fields,setFields]=useState(()=>Object.fromEntries(profileFields.map(([k])=>[k,profile?.details?.[k]||''])))
 const [editing,setEditing]=useState(profile?.state!=='verified')
 const [message,setMessage]=useState('')
 return <section className="professionalProfile">
 <p className="deskMeta">{profile?.state==='verified'?'Credentials verified':profile?.state==='pending'?'Awaiting credential verification':profile?.state==='returned'?'Changes requested':'Complete all details to request verification.'}</p>
 {profile?.verification_note&&<p>{profile.verification_note}</p>}
 {!editing?<><dl>{profileFields.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{fields[key]}</dd></div>)}</dl><button className="sub" onClick={()=>setEditing(true)}>Edit professional profile</button></>:<form onSubmit={async e=>{
  e.preventDefault();setMessage('')
  if(await save(fields))setMessage('Profile submitted for verification.')
 }}>
 <p>All fields are required. Details must be verified by an administrator before you can access assigned cases. Changes to verified details require re-verification.</p>
 <div className="profileGrid">{profileFields.map(([key,label,placeholder])=><label key={key}>{label}<input required maxLength={240} value={fields[key]} placeholder={placeholder} disabled={busy} onChange={e=>setFields({...fields,[key]:e.target.value})}/></label>)}</div>
 <p className="deskMeta">Use professional contact details intended for patients, not personal contact information.</p>
 <button disabled={busy}>Submit credentials</button>
 {profile?.state==='verified'&&<button type="button" className="sub" onClick={()=>setEditing(false)}>Cancel</button>}
 {message&&<p role="status">{message}</p>}
 </form>}
 </section>
}
export function CredentialRequests({profiles,busy,verify}){
 if(!profiles.length)return null
 return <section className="credentialRequests"><h2>Credential verification</h2>
 {profiles.map(profile=><details key={profile.user_id+'/'+profile.revision}><summary>{profile.details.full_name} · {profile.state==='verified'?'Verified':profile.state==='returned'?'Changes requested':'Awaiting verification'}</summary>
 <dl>{profileFields.map(([k,l])=><div key={k}><dt>{l}</dt><dd>{profile.details[k]}</dd></div>)}</dl>
 <VerificationForm profile={profile} busy={busy} verify={verify}/>
 </details>)}
 </section>
}
function VerificationForm({profile,busy,verify}){
 const [confirmed,setConfirmed]=useState(false),[note,setNote]=useState('')
 return <form onSubmit={e=>{e.preventDefault();if(confirmed)verify(profile,'verified',note)}}>
 <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I checked these credentials against the relevant medical register and qualification records.</label>
 <label>Verification note<textarea aria-label="Verification note" maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="Record verification source or requested correction" required/></label>
 <button disabled={busy||!confirmed||!note.trim()}>Verify credentials</button>
 <button type="button" className="sub" disabled={busy||!note.trim()} onClick={()=>verify(profile,'returned',note)}>Return for correction</button>
 </form>
}
export function CaseSummary({counts,choose,filter}){
 const cards=[['all','All cases',ClipboardList,'neutral'],['assigned','Pending review',Clock3,'ready'],['waiting','Waiting for answers',MessageCircle,'waiting'],['completed','Closed',CheckCircle2,'closed']]
 const total=(counts?.assigned??0)+(counts?.waiting??0)+(counts?.completed??0)
 return <div className="caseSummary" aria-label="Case overview">{cards.map(([key,label,Icon,tone])=><button className={'summaryCard '+tone} type="button" key={key} aria-pressed={filter===key} onClick={()=>choose(key)}><span className="summaryLabel">{label}<Icon size={20} strokeWidth={1.8} aria-hidden="true"/></span><b>{key==='all'?total:counts?.[key]??0}</b>{key==='assigned'&&counts?.overdue>0&&<small className="summaryOverdue"><AlertCircle size={14} aria-hidden="true"/>{counts.overdue} overdue</small>}</button>)}</div>
}
export function TemplateLibrary({templates,save,remove,busy}){
 const [title,setTitle]=useState(''),[body,setBody]=useState(''),[editing,setEditing]=useState(null)
 function reset(){setEditing(null);setTitle('');setBody('')}
 return <section className="templateLibrary">
 <h3>Custom responses (optional)</h3><p>Add your own reusable patient-facing wording. Never include a patient’s personal details.</p>
 {!templates.length&&<p className="deskMeta">No custom templates yet. Write your first response below.</p>}
 {templates.map(t=><div className="savedTemplate" key={t.id}><div><b>{t.title}</b>{t.body.includes('{{')&&<p className="deskMeta">Needs completion before reuse</p>}<p className="deskMeta">{t.body.slice(0,110)}{t.body.length>110?'…':''}</p></div>
 <div className="templateActions"><button className="sub" type="button" disabled={busy} onClick={()=>{setEditing(t);setTitle(t.title);setBody(t.body)}}>Edit</button><button className="sub" type="button" disabled={busy} onClick={()=>{if(confirm('Delete this template?'))remove(t.id)}}>Delete</button></div></div>)}
 <label>Template name<input maxLength={80} value={title} onChange={e=>setTitle(e.target.value)}/></label>
 <label>Reusable response<textarea aria-label="Reusable response" rows={5} maxLength={2000} value={body} onChange={e=>setBody(e.target.value)}/></label>{body.includes('{{')&&<p role="alert">Save complete wording without placeholders.</p>}
 <button type="button" disabled={busy||!title.trim()||!body.trim()||body.includes('{{')} onClick={async()=>{if(await save({title,body,...(editing?{id:editing.id,updated_at:editing.updated_at}:{})})){reset()}}}>{editing?'Update template':'Save template'}</button>
 {editing&&<button type="button" className="sub" onClick={reset}>Cancel edit</button>}
 <div className="starterLibrary"><h3>Ready-to-send templates</h3><p className="deskMeta">Select only a response that fits the review. Each template is complete and can be used without editing.</p>{Object.entries(templateGroups).map(([kind,label])=><Disclosure title={label} subtitle={starters.filter(t=>t.kind===kind).length+' responses'} icon={FileText} key={kind}>{starters.filter(t=>t.kind===kind).map(t=><Disclosure title={t.title} key={t.id}><p>{t.body}</p></Disclosure>)}</Disclosure>)}</div>
 </section>
}
function TemplatePicker({templates,insert,save,remove,busy,intent,concerns,patientName,questionnaire}){
 const [chosen,setChosen]=useState('')
 const available=starters.filter(t=>t.kind===intent)
 const matching=available.filter(t=>concerns.includes(t.title))
 const suggested=[...matching,...available.filter(t=>t.title==='General review'||t.title==='More information needed'||t.title==='In-person assessment')].slice(0,3)
 const recommended=suggested.length?suggested:available.slice(0,2)
 const readyCustom=templates.filter(t=>!t.body.includes('{{'))
 const all=[...available,...readyCustom]
 useEffect(()=>setChosen(''),[intent])
 function useTemplate(t){
  if(!t)return
  if(insert(personalizeTemplate(t,patientName,questionnaire))!==false)setChosen(String(t.id))
 }
 return <section className="templateSection">
 <div className="compactHeading"><h4>Choose a response</h4><span className="deskMeta">Ready to send</span></div>
 {!!recommended.length&&<div className="quickTemplates">{recommended.map(t=><button className={'sub quickTemplate'+(chosen===String(t.id)?' selected':'')} type="button" key={t.id} aria-pressed={chosen===String(t.id)} disabled={busy} onClick={()=>useTemplate(t)}><FileText size={18} strokeWidth={1.8} aria-hidden="true"/><span>{t.title}</span>{chosen===String(t.id)&&<CheckCircle2 size={17} aria-hidden="true"/>}</button>)}</div>}
 <label>All responses<FieldSelect aria-label="Choose a template" value={chosen} onChange={e=>useTemplate(all.find(x=>String(x.id)===e.target.value))} disabled={busy}>
 <option value="">Choose a template</option><optgroup label={templateGroups[intent]}>{available.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>
 {!!readyCustom.length&&<optgroup label="My saved responses">{readyCustom.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>}</FieldSelect></label>

 </section>
}

function planFrom(r){
 const map=new Map()
 for(const period of ['AM','PM'])for(const x of r?.[period]||[]){
  if(map.has(String(x.id)))map.get(String(x.id)).when='AM/PM'
  else map.set(String(x.id),{id:String(x.id),category:x.category,when:period,how:x.how||'',precaution:x.precaution||''})
 }
 return [...map.values()]
}
const blank={note:'',plan:[],version:null,draftRevision:0,intent:'approve'}
export function ClinicianCase({db,id,onClose,onNext,onDirtyChange,suspended=false}){
 const {data,busy,send,controls}=useReview(db,id,'all',0,'',true)
 const [edit,setEdit]=useState(blank),[dirty,setDirty]=useState(false),[notice,setNotice]=useState('')
 useEffect(()=>{onDirtyChange?.(dirty)},[dirty,onDirtyChange])
 const [preview,setPreview]=useState(false)
 const [saving,setSaving]=useState(false)
 const initialized=useRef(false)
 const noteBox=useRef(null)
 useLayoutEffect(()=>{
  const el=noteBox.current
  if(!el)return
  const fit=()=>{el.style.height='auto';el.style.height=Math.min(420,Math.max(110,el.scrollHeight+2))+'px'}
  fit();window.addEventListener('resize',fit)
  return()=>window.removeEventListener('resize',fit)
 },[edit.note,data?.state])
 const proposal=data?.details?.report
 const draft=data?.draft
 const canEdit=data?.state==='assigned'
 useEffect(()=>{
  if(data&&proposal&&!initialized.current){
   initialized.current=true
   const saved=draft?.content
   setEdit({...blank,note:typeof saved?.note==='string'?saved.note:'',plan:Array.isArray(saved?.plan)?saved.plan:planFrom(proposal),version:draft?.case_revision??data.revision,draftRevision:draft?.draft_revision??0,intent:['approve','question','refer'].includes(saved?.intent)?saved.intent:'approve'})
  }
 },[data,proposal,draft])
 useEffect(()=>{
  if(!dirty)return
  const guard=e=>{e.preventDefault();e.returnValue=true}
  window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)
 },[dirty])
 const stale=!!data&&edit.version!==null&&edit.version!==data.revision
 const draftConflict=!!data&&edit.version!==null&&edit.draftRevision!==(draft?.draft_revision??0)
 function change(next){setEdit(e=>({...e,...next}));setDirty(true);setNotice('')}
 function update(i,patch){change({plan:edit.plan.map((step,n)=>n===i?{...step,...patch}:step)})}
 function close(){if(!dirty||confirm('Leave without saving your changes?')){onClose();window.scrollTo(0,0)}}
 async function command(op,args={}){
  const res=await send(op,args,'skn_derma')
  return res
 }
 async function save(){
  if(stale||draftConflict)return
  setSaving(true)
  const res=await command('draft_save',{draft_revision:edit.draftRevision,content:{note:edit.note,plan:edit.plan,intent:edit.intent}})
  setSaving(false)
  if(res){setEdit(e=>({...e,draftRevision:res.draft_revision}));setDirty(false);setNotice('Draft saved.')}
 }
 async function finish(action){
  if(stale||draftConflict||!edit.note.trim()||edit.note.includes('{{'))return
  if(action==='question'){
   if(await send('question',{msg:edit.note})){setDirty(false);setNotice('Question sent.');setEdit(e=>({...e,note:''}));window.scrollTo(0,0)}
   return
  }
  if(await command(action,{note:edit.note,draft_revision:edit.draftRevision,plan:edit.plan.filter(s=>s.id!=='')})){setDirty(false);setNotice('Review sent.');window.scrollTo(0,0)}
 }
 const candidates=proposal?.alternatives??[...new Map([...(proposal?.AM||[]),...(proposal?.PM||[])].map(x=>[String(x.id),x])).values()]
 const addable=candidates.filter(c=>!edit.plan.some(s=>s.category===c.category))
 const safePlan=edit.plan.filter(s=>s.id!=='')
 const invalid=(!safePlan.length||safePlan.some(s=>!s.how?.trim()||s.how.includes('{{')||s.precaution?.includes('{{')))
 const disabled=busy||stale||draftConflict
 const noteMissing=!edit.note.trim()||edit.note.includes('{{')
 const q={answers:data?.details?.answers||{},confirmedAllergies:data?.details?.confirmed||[]}
 const intent=proposal?.holds?.length&&edit.intent==='approve'?'question':edit.intent
 const original=planFrom(proposal)
 const products=[...(proposal?.AM||[]),...(proposal?.PM||[]),...candidates]
 const changes=edit.plan.map(step=>compareStep(original.find(o=>o.category===step.category),step,products))
 const reply=data?.events?.filter(e=>e.action==='reply'&&e.note).at(-1)
 const canPreview=!!proposal&&canEdit&&!suspended&&!disabled&&!noteMissing&&(intent!=='approve'||(!invalid&&!proposal.holds.length))
 useEffect(()=>{if(!canPreview)setPreview(false)},[canPreview])
 const concerns=Array.isArray(q.answers.concerns)?q.answers.concerns:[]
 function setIntent(value){
  if(value===intent)return
  if(edit.note.trim()&&!confirm('Change the outcome and clear this response?'))return
  change({intent:value,note:''})
 }
 function insertResponse(body){
  if(edit.note.trim()&&edit.note!==body&&!confirm('Replace the current response?'))return false
  change({note:body});return true
 }
 const outcomeOptions=[['approve','Approve routine',CheckCircle2],['question','Ask a question',MessageCircle],['refer','Refer',Stethoscope]]
 return <section className="reviewPanel clinicianReview">
 <div className="caseHeader">
 <div><button className="sub deskBack" onClick={close}><ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true"/> Review queue</button>
 <h1>{!suspended&&data?.patient_label||'Case '+id.slice(0,8)}</h1>{!suspended&&data?.patient_label&&<p className="deskMeta">Case {id.slice(0,8)} · Account name</p>}</div>
 <div className="caseHeaderActions">{!suspended&&data&&<StatusBadge state={data.state} outcome={data.decision?.outcome}/>} {!suspended&&controls}</div>
 </div>
 {notice&&<div role="status" className="clinicalNotice"><CheckCircle2 size={18} aria-hidden="true"/><span>{notice}</span>{data&&['completed','waiting'].includes(data.state)&&onNext&&<button className="sub" onClick={onNext}>Review next case</button>}</div>}{suspended&&<p role="alert">Workspace connection interrupted. Case details are hidden until access is restored. Your unsaved draft remains in this tab.</p>}
 {!suspended&&data&&proposal&&<>
 {(stale||draftConflict)&&canEdit&&<div role="alert" className="clinicalAlert"><AlertCircle size={20} aria-hidden="true"/><div><p>{stale?'Case details changed while you were editing. Review the latest information before submitting.':'A saved draft changed in another session.'}</p>
 {draftConflict?<button className="sub" onClick={()=>{setEdit({...blank,note:draft?.content?.note||'',plan:draft?.content?.plan||planFrom(proposal),version:draft?.case_revision??data.revision,draftRevision:draft?.draft_revision??0,intent:draft?.content?.intent||'approve'});setDirty(false)}}>Load saved draft</button>:<button className="sub" onClick={()=>setEdit(e=>({...e,version:data.revision}))}>Use latest case details</button>}</div></div>}
 <div className="clinicalCase caseWorkspace"><div className="caseContext">
 {typeof q.answers.notes==='string'&&q.answers.notes.trim()&&<section className="clinicalCard patientNoteCard"><div className="sectionHeading"><MessageSquareText size={21} strokeWidth={1.8} aria-hidden="true"/><h3>Additional note from patient</h3></div><p>{q.answers.notes}</p></section>}
 {reply&&<section className="clinicalCard patientNoteCard"><div className="sectionHeading"><h3>Latest patient reply</h3></div><p>{reply.note}</p></section>}
 <section className="clinicalCard safetyCard"><div className="sectionHeading"><ShieldCheck size={21} strokeWidth={1.8} aria-hidden="true"/><h3>Medical context</h3></div>
 <dl className="overviewList">{['allergies','health','sensitive'].map(k=><div key={k}><dt>{core.find(q=>q.id===k).label}</dt><dd>{lines(q,k).join(' · ')||'Not provided'}</dd></div>)}</dl>
 {!!proposal.holds.length&&<div className="clinicalAlert hold"><ShieldAlert size={20} aria-hidden="true"/><div><b>Review hold</b>{proposal.holds.map((t,i)=><p key={i}>{t}</p>)}</div></div>}
 {!![...proposal.flags,...proposal.precautions].length&&<div className="clinicalAlert caution"><AlertCircle size={20} aria-hidden="true"/><div><b>Review considerations</b>{[...proposal.flags,...proposal.precautions].map((t,i)=><p key={i}>{t}</p>)}</div></div>}
 </section>
 <section className="clinicalCard contextCard"><div className="sectionHeading"><UserRound size={21} strokeWidth={1.8} aria-hidden="true"/><h3>Case overview</h3></div>
 <dl className="overviewList">{['age','skin','concerns','budget'].map(k=><div key={k}><dt>{core.find(q=>q.id===k).label}</dt><dd>{lines(q,k).join(' · ')||'Not provided'}</dd></div>)}</dl>
 </section>
 <Disclosure title="Platform assessment" subtitle="Preliminary, not a clinical diagnosis" icon={FileText}><p>{proposal.summary||'No assessment available'}</p></Disclosure>
 <Disclosure title="Submitted answers" subtitle={core.length+' questions'} icon={ClipboardList}><dl className="overviewList">{core.map(question=><div key={question.id}><dt>{question.label}</dt><dd>{lines(q,question.id).join(' · ')||'Not provided'}</dd></div>)}</dl></Disclosure>
 <Disclosure title="Original recommended routine" subtitle={(proposal.AM.length+proposal.PM.length)+((proposal.AM.length+proposal.PM.length)===1?' scheduled step':' scheduled steps')} icon={Layers}>{['AM','PM'].map(period=><section key={period}><h4>{period==='AM'?'Morning':'Evening'}</h4>{proposal[period]?.map((p,i)=><p key={p.id}><b>{i+1}. {[p.brand,p.name].filter(Boolean).join(' ')}</b>{p.how&&<span className="routineDetail">{p.how}</span>}</p>)}{!proposal[period]?.length&&<p>No steps proposed.</p>}</section>)}</Disclosure>
 <Disclosure title="Review activity" subtitle={(data.events?.length??0)+' entries · assignments, messages and decisions'} icon={History}>{data.events?.map((e,i)=><div className="answer" key={i}><small>{e.action==='approve'?'Review decision':e.action==='refer'?'Referral':e.action==='question'?'Question to patient':e.action==='reply'?'Patient response':e.action==='assign'?'Assigned':'Review requested'} · {new Date(e.at).toLocaleString('en-IN')}</small>{e.note&&<p>{e.note}</p>}</div>)}</Disclosure>
 </div><div className="caseAction">
 {data.state==='completed'?<section className="clinicalCard"><div className="sectionHeading"><CheckCircle2 size={21} strokeWidth={1.8} aria-hidden="true"/><h3>{data.decision?.outcome==='referred'?'In-person assessment recommended':'Reviewed routine'}</h3></div>
 {data.decision?.signer&&<p>Signed by {data.decision.signer.full_name} · {data.decision.signer.registration}</p>}
 {data.events?.filter(e=>['approve','refer'].includes(e.action)).map((e,i)=><div className="sentResponse" key={i}><b>Response sent</b><p>{e.note}</p></div>)}
 {data.decision?.report&&['AM','PM'].map(period=><div key={period}><h4>{period==='AM'?'Morning':'Evening'}</h4>{data.decision.report[period].map(p=><p key={p.id}><b>{p.brand} {p.name}</b><span className="routineDetail">{p.how}{p.precaution?' · '+p.precaution:''}</span></p>)}</div>)}
 </section>:!canEdit?<section className="clinicalCard"><div className="sectionHeading"><MessageCircle size={21} strokeWidth={1.8} aria-hidden="true"/><h3>Waiting for answers</h3></div><p>Review the case again once the patient replies.</p>{data.events?.filter(e=>e.action==='question').slice(-1).map((e,i)=><div className="sentResponse" key={i}><b>Question sent</b><p>{e.note}</p></div>)}</section>:<>
 <section className="clinicalCard routineEditor"><div className="sectionHeading"><Layers size={21} strokeWidth={1.8} aria-hidden="true"/><h3>Review the routine</h3><span className="deskMeta">{safePlan.length} {safePlan.length===1?'product':'products'}</span></div>
 {proposal.holds.length?<div className="clinicalAlert hold"><ShieldAlert size={20} aria-hidden="true"/><p>Approval is blocked by a review hold. Ask for clarification or recommend an in-person assessment.</p></div>:<fieldset disabled={disabled}>
 <p className="deskMeta">Open a product to inspect or edit its directions.</p>
 {edit.plan.map((step,i)=><details className="decisionStep" key={step.category||i}><summary><span><strong>{step.category||'Product'}</strong><small>{step.id===''?'Removed':(candidates.find(c=>String(c.id)===step.id)?.name||'Choose product')+' · '+step.when}</small>{changes[i]&&<small className="changeLine">{changes[i]}</small>}</span><ChevronDown className="disclosureChevron" size={18} strokeWidth={1.8} aria-hidden="true"/></summary>
 <div className="stepFields"><label>Product<FieldSelect aria-label={step.category||"Product"} value={step.id} onChange={e=>{
   const next=candidates.find(c=>String(c.id)===e.target.value)
   update(i,{id:e.target.value,how:next?.how||'',precaution:next?.precaution||''})
 }}><option value="">Remove step</option>{candidates.filter(c=>c.category===step.category).map(p=><option key={p.id} value={p.id}>{[p.brand,p.name].filter(Boolean).join(' ')}</option>)}</FieldSelect></label>
 {step.id!==''&&(()=>{const product=candidates.find(p=>String(p.id)===step.id);return <>
 {product?.ingredients&&<p className="deskMeta">Ingredients: {product.ingredients}</p>}
 {product?.cautions?.map((t,n)=><p className="deskMeta" key={n}>{t}</p>)}
 <label>Schedule<FieldSelect aria-label={"Schedule for "+step.category} value={step.when} onChange={e=>update(i,{when:e.target.value})}>{(step.category==='Sunscreen'?['AM']:['AM','PM','AM/PM']).map(t=><option key={t}>{t}</option>)}</FieldSelect></label>
 <label>How to use<textarea aria-label={"How to use "+step.category} maxLength={1000} rows={2} value={step.how} onChange={e=>update(i,{how:e.target.value})}/></label>
 <label>Individual precautions<input aria-label={"Precautions for "+step.category} maxLength={1000} value={step.precaution} onChange={e=>update(i,{precaution:e.target.value})}/></label>
 </>})()}</div>
 </details>)}
 {!!addable.length&&<label>Add a routine category<FieldSelect value="" onChange={e=>{const next=addable.find(c=>c.category===e.target.value);if(next)change({plan:[...edit.plan,{id:String(next.id),category:next.category,when:next.category==='Sunscreen'?'AM':next.times?.includes('PM')?'PM':'AM',how:next.how||'',precaution:''}]})}}><option value="">Choose category</option>{[...new Set(addable.map(c=>c.category))].map(c=><option key={c}>{c}</option>)}</FieldSelect></label>}
 {invalid&&<p role="status">Include at least one product and complete the directions and precautions before approval.</p>}
 </fieldset>}</section>
 <section className="clinicalCard decisionCard"><div className="sectionHeading"><FileText size={21} strokeWidth={1.8} aria-hidden="true"/><h3>Review & response</h3></div>
 <div className="outcomeChoices" aria-label="Review outcome">{outcomeOptions.map(([value,label,Icon])=><button type="button" className={'sub outcomeOption '+value} aria-pressed={intent===value} disabled={disabled||(value==='approve'&&!!proposal.holds.length)} onClick={()=>setIntent(value)} key={value}><Icon size={18} strokeWidth={1.8} aria-hidden="true"/>{label}</button>)}</div>
 <TemplatePicker templates={data.templates||[]} busy={disabled} intent={intent} concerns={concerns} patientName={data.patient_label||''} questionnaire={q} insert={insertResponse} save={value=>command(value.id?'template_update':'template_save',value)} remove={id=>command('template_delete',{id})}/>
 <label>Response to patient<textarea disabled={disabled} ref={noteBox} aria-label="Question or decision note" rows={4} maxLength={2000} value={edit.note} placeholder="Choose a ready-written response above, or write your own." onChange={e=>change({note:e.target.value})}/></label>
 {edit.note.includes('{{')&&<p role="status">Complete any placeholders in your own saved template before sending.</p>}
 </section>
 </>}
 </div></div>
 {canEdit&&<footer className="reviewBar">
  <span role="status">{stale||draftConflict?'Check latest details':saving?'Saving draft…':dirty?'Unsaved changes':edit.draftRevision?'Draft saved':'No changes yet'}</span>
  <div className="decisionButtons">
   <button className="sub" disabled={disabled} onClick={save}><Save size={17} strokeWidth={1.8} aria-hidden="true"/> Save draft</button>
   <button disabled={disabled||(!noteMissing&&!canPreview)} onClick={()=>noteMissing?noteBox.current?.focus():setPreview(true)}>{noteMissing?'Write response':'Preview '+(intent==='approve'?'review':intent==='question'?'question':'referral')}</button>
  </div>
 </footer>}
 {preview&&canPreview&&<PatientPreview intent={intent} patient={data.patient_label||'case '+id.slice(0,8)} note={edit.note} plan={edit.plan} products={products} changes={changes} back={()=>setPreview(false)} send={()=>{setPreview(false);finish(intent)}}/>}
 </>}
 </section>
}
