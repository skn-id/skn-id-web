import React,{useEffect,useRef,useState} from 'react'
import {core,lines} from '../domain/questions.ts'
import {useReview} from './Review.jsx'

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
 const cards=[['all','All cases'],['assigned','Pending review'],['waiting','Waiting for answers'],['completed','Closed']]
 const total=(counts?.assigned??0)+(counts?.waiting??0)+(counts?.completed??0)
 return <div className="caseSummary" aria-label="Case overview">{cards.map(([key,label])=><button type="button" key={key} aria-pressed={filter===key} onClick={()=>choose(key)}><span>{label}</span><b>{key==='all'?total:counts?.[key]??0}</b>{key==='assigned'&&counts?.overdue>0&&<small>{counts.overdue} overdue</small>}</button>)}</div>
}
const common=[
 ['General review','Reported concerns and context'],['Balanced skin','Current routine and goals'],['Combination skin','Different areas of the face and reported concerns'],['Uncertain skin type','Information needed to clarify skin type'],['No active concern','Current routine and maintenance goals'],['Multiple concerns','Priority concerns and trade-offs'],
 ['Sensitive or reactive skin','Reported reactions and tolerance'],['Allergy or ingredient concern','Known allergies and product labels'],
 ['Current treatments or health context','Current treatments and information needed'],
 ['Routine or product adjustment','Changes and reasons'],['Budget or preference adjustment','Patient preferences and product constraints'],
 ['More information needed','Information needed before a decision'],['In-person assessment','Reason remote review is insufficient']
]
const concerns=core.find(q=>q.id==='concerns').options.filter(x=>!['None','Other'].includes(x))
const starters=[...concerns.map(x=>[x,x+' history and findings']),...common].map(([title,subject])=>({
 id:'starter-'+title,title,body:title==='More information needed'
 ? 'Before I can complete your review, I need to clarify {{specific information}}. Please tell me {{question}}.'
 : title==='In-person assessment'
 ? 'Based on the information you shared, {{clinical assessment}}. An in-person assessment is recommended because {{reason}}. {{Follow-up and urgency instructions}}.'
 : 'I reviewed your information about '+subject.toLowerCase()+'.\nMy assessment: {{individual assessment}}\nRoutine or product decisions: {{changes and reasoning}}\nPrecautions and follow-up: {{individual instructions}}'
}))
export function TemplateLibrary({templates,save,remove,busy}){
 const [title,setTitle]=useState(''),[body,setBody]=useState(''),[editing,setEditing]=useState(null)
 function reset(){setEditing(null);setTitle('');setBody('')}
 return <section className="templateLibrary">
 <h3>My response templates</h3><p>Prepare reusable clinical wording for your own reviews. Do not include patient names, identifiers or medical records.</p>
 {!templates.length&&<p className="deskMeta">No custom templates yet. Write your first response below.</p>}
 {templates.map(t=><div className="savedTemplate" key={t.id}><div><b>{t.title}</b><p className="deskMeta">{t.body.slice(0,110)}{t.body.length>110?'…':''}</p></div>
 <div className="templateActions"><button className="sub" type="button" disabled={busy} onClick={()=>{setEditing(t);setTitle(t.title);setBody(t.body)}}>Edit</button><button className="sub" type="button" disabled={busy} onClick={()=>{if(confirm('Delete this template?'))remove(t.id)}}>Delete</button></div></div>)}
 <label>Template name<input maxLength={80} value={title} onChange={e=>setTitle(e.target.value)}/></label>
 <label>Reusable response<textarea aria-label="Reusable response" rows={5} maxLength={2000} value={body} onChange={e=>setBody(e.target.value)}/></label>
 <button type="button" disabled={busy||!title.trim()||!body.trim()} onClick={async()=>{if(await save({title,body,...(editing?{id:editing.id,updated_at:editing.updated_at}:{})})){reset()}}}>{editing?'Update template':'Save template'}</button>
 {editing&&<button type="button" className="sub" onClick={reset}>Cancel edit</button>}
 <details className="starterLibrary"><summary>Built-in review structures ({starters.length})</summary>{starters.map(t=><details key={t.id}><summary>{t.title}</summary><p>{t.body}</p></details>)}</details>
 </section>
}
function TemplatePicker({templates,insert,save,remove,busy}){
 const [chosen,setChosen]=useState(''),[managing,setManaging]=useState(false)
 const all=[...starters,...templates]
 const t=all.find(x=>String(x.id)===chosen)
 return <section className="templateSection">
 <h4>Response templates</h4>
 <p className="deskMeta">Select a structure or a saved response. Complete every placeholder and tailor it to this case before sending.</p>
 <div className="templateSelect"><label>Choose a template<select value={chosen} onChange={e=>setChosen(e.target.value)}>
 <option value="">Select a template</option><optgroup label="Review structures">{starters.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>
 {!!templates.length&&<optgroup label="My saved responses">{templates.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>}</select></label>
 <button className="sub" type="button" disabled={!t||busy} onClick={()=>insert(t.body)}>Insert template</button></div>
 <button className="sub manageTemplates" type="button" onClick={()=>setManaging(!managing)}>{managing?'Close template library':'Manage my templates'}</button>
 {managing&&<TemplateLibrary templates={templates} busy={busy} save={save} remove={remove}/>}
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
const blank={note:'',plan:[],version:null,draftRevision:0}
export function ClinicianCase({db,id,onClose,suspended=false}){
 const {data,busy,send,controls}=useReview(db,id)
 const [edit,setEdit]=useState(blank),[dirty,setDirty]=useState(false),[notice,setNotice]=useState('')
 const initialized=useRef(false)
 const proposal=data?.details?.report
 const draft=data?.draft
 const canEdit=data?.state==='assigned'
 useEffect(()=>{
  if(data&&proposal&&!initialized.current){
   initialized.current=true
   const saved=draft?.content
   setEdit({...blank,note:typeof saved?.note==='string'?saved.note:'',plan:Array.isArray(saved?.plan)?saved.plan:planFrom(proposal),version:draft?.case_revision??data.revision,draftRevision:draft?.draft_revision??0})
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
  const res=await command('draft_save',{draft_revision:edit.draftRevision,content:{note:edit.note,plan:edit.plan}})
  if(res){setEdit(e=>({...e,draftRevision:res.draft_revision}));setDirty(false);setNotice('Draft saved.')}
 }
 async function finish(action){
  if(stale||draftConflict||!edit.note.trim()||edit.note.includes('{{'))return
  if(action==='question'){
   if(await send('question',{msg:edit.note})){setDirty(false);setNotice('Question sent.');setEdit(e=>({...e,note:''}))}
   return
  }
  if(!confirm(action==='refer'?'Send your in-person assessment recommendation?':'Send your signed review and final routine to the patient?'))return
  if(await command(action,{note:edit.note,draft_revision:edit.draftRevision,plan:edit.plan.filter(s=>s.id!=='')})){setDirty(false);setNotice('Review sent.')}
 }
 const candidates=proposal?.alternatives??[...new Map([...(proposal?.AM||[]),...(proposal?.PM||[])].map(x=>[String(x.id),x])).values()]
 const addable=candidates.filter(c=>!edit.plan.some(s=>s.category===c.category))
 const safePlan=edit.plan.filter(s=>s.id!=='')
 const invalid=(!safePlan.length||safePlan.some(s=>!s.how?.trim()||s.how.includes('{{')||s.precaution?.includes('{{')))
 const disabled=busy||stale||draftConflict
 const noteMissing=!edit.note.trim()||edit.note.includes('{{')
 const q={answers:data?.details?.answers||{},confirmedAllergies:data?.details?.confirmed||[]}
 const labelState={assigned:'Ready for review',waiting:'Waiting for answers',completed:'Completed'}
 return <section className="reviewPanel clinicianReview"><button className="sub deskBack" onClick={close}>← Review queue</button><h2>{!suspended&&data?.patient_label||'Case '+id.slice(0,8)}</h2>{!suspended&&data?.patient_label&&<p className="deskMeta">Account name · Case {id.slice(0,8)}</p>}
 {!suspended&&controls}{notice&&<p role="status">{notice}</p>}{suspended&&<p role="alert">Workspace connection interrupted. Case details are hidden until access is restored. Your unsaved draft remains in this tab.</p>}
 {!suspended&&data&&proposal&&<>
 <p className="deskMeta">{labelState[data.state]||data.state}</p>
 {(stale||draftConflict)&&canEdit&&<div role="alert"><p>{stale?'Case details changed while you were editing. Review the latest information before submitting.':'A saved draft changed in another session.'}</p>
 {draftConflict?<button className="sub" onClick={()=>{setEdit({...blank,note:draft?.content?.note||'',plan:draft?.content?.plan||planFrom(proposal),version:draft?.case_revision??data.revision,draftRevision:draft?.draft_revision??0});setDirty(false)}}>Load saved draft</button>:<button className="sub" onClick={()=>setEdit(e=>({...e,version:data.revision}))}>Use latest case details</button>}</div>}
 <div className="clinicalCase"><div className="caseContext">
 <h3>Safety & medical context</h3>
 <dl>{['allergies','health','sensitive'].map(k=><div key={k}><dt>{core.find(q=>q.id===k).label}</dt><dd>{lines(q,k).join(' · ')||'Not provided'}</dd></div>)}</dl>
 {!![...proposal.holds,...proposal.flags,...proposal.precautions].length&&<div className="clinicalFlags">{[...proposal.holds,...proposal.flags,...proposal.precautions].map((t,i)=><p key={i}>{t}</p>)}</div>}
 <h3>Platform assessment</h3><p className="deskMeta">Preliminary skincare assessment, not a clinical diagnosis</p><p>{proposal.summary||'No assessment available'}</p>
 <h3>Original recommended routine</h3>{['AM','PM'].map(period=><section key={period}><b>{period==='AM'?'Morning':'Evening'}</b>{proposal[period]?.map((p,i)=><p key={p.id}>{i+1}. {[p.brand,p.name].filter(Boolean).join(' ')}{p.how?' · '+p.how:''}</p>)}{!proposal[period]?.length&&<p>No steps proposed.</p>}</section>)}
 <details open><summary>Submitted answers ({core.length})</summary><dl>{core.map(question=><div key={question.id}><dt>{question.label}</dt><dd>{lines(q,question.id).join(' · ')||'Not provided'}</dd></div>)}<div><dt>Additional notes</dt><dd>{q.answers.notes||'None added'}</dd></div></dl></details>
 <h3>Case history</h3>{data.events?.map((e,i)=><div className="answer" key={i}><small>{e.action==='approve'?'Review decision':e.action==='refer'?'Referral':e.action==='question'?'Question to patient':e.action==='reply'?'Patient response':e.action==='assign'?'Assigned':'Review requested'} · {new Date(e.at).toLocaleString('en-IN')}</small>{e.note&&<p>{e.note}</p>}</div>)}
 </div><div className="caseAction">
 {data.state==='completed'?<><h3>{data.decision?.outcome==='referred'?'In-person assessment recommended':'Reviewed routine'}</h3>
 {data.decision?.signer&&<p>Signed by {data.decision.signer.full_name} · {data.decision.signer.registration}</p>}
 {data.decision?.report&&['AM','PM'].map(period=><div key={period}><b>{period}</b>{data.decision.report[period].map(p=><p key={p.id}>{p.brand} {p.name} · {p.how}{p.precaution?' · '+p.precaution:''}</p>)}</div>)}
 </>:!canEdit?<p>Waiting for the patient's response. Review again once they reply.</p>:<>
 <h3>Review the routine</h3>
 {proposal.holds.length?<p role="alert">Approval blocked by a review hold. Request clarification or recommend an in-person assessment.</p>:<fieldset disabled={disabled}>
 {edit.plan.map((step,i)=><details className="decisionStep" key={step.category||i} open={i===0}><summary><span>{step.category||'Product'}<small>{step.id===''?'Removed':(candidates.find(c=>String(c.id)===step.id)?.name||'Choose product')+' · '+step.when}</small></span></summary>
 <label>{step.category||'Product'}<select aria-label={step.category||"Product"} value={step.id} onChange={e=>{
   const next=candidates.find(c=>String(c.id)===e.target.value)
   update(i,{id:e.target.value,how:next?.how||step.how,precaution:''})
 }}><option value="">Remove step</option>{candidates.filter(c=>c.category===step.category).map(p=><option key={p.id} value={p.id}>{[p.brand,p.name].filter(Boolean).join(' ')}</option>)}</select></label>
 {step.id!==''&&(()=>{const product=candidates.find(p=>String(p.id)===step.id);return <>
 {product?.ingredients&&<small>{product.ingredients}</small>}
 {product?.cautions?.map((t,n)=><p className="deskMeta" key={n}>{t}</p>)}
 <label>Schedule<select aria-label={"Schedule for "+step.category} value={step.when} onChange={e=>update(i,{when:e.target.value})}>{(step.category==='Sunscreen'?['AM']:['AM','PM','AM/PM']).map(t=><option key={t}>{t}</option>)}</select></label>
 <label>How to use<textarea aria-label={"How to use "+step.category} maxLength={1000} rows={2} value={step.how} onChange={e=>update(i,{how:e.target.value})}/></label>
 <label>Individual precautions<input aria-label={"Precautions for "+step.category} maxLength={1000} value={step.precaution} onChange={e=>update(i,{precaution:e.target.value})}/></label>
 </>})()}
 </details>)}
 {!!addable.length&&<label>Add routine category<select value="" onChange={e=>{const next=addable.find(c=>c.category===e.target.value);if(next)change({plan:[...edit.plan,{id:String(next.id),category:next.category,when:next.category==='Sunscreen'?'AM':next.times?.includes('PM')?'PM':'AM',how:next.how||'',precaution:''}]})}}><option value="">Select category</option>{[...new Set(addable.map(c=>c.category))].map(c=><option key={c}>{c}</option>)}</select></label>}
 </fieldset>}
 <TemplatePicker templates={data.templates||[]} busy={busy} insert={body=>{if(!edit.note.trim()||confirm('Replace your current note with this template?'))change({note:body})}} save={value=>command(value.id?'template_update':'template_save',value)} remove={id=>command('template_delete',{id})}/>
 <label>Question or decision note<textarea aria-label="Question or decision note" rows={7} maxLength={2000} value={edit.note} placeholder="Write your individual assessment, changes, and follow-up." onChange={e=>change({note:e.target.value})}/></label>
 {edit.note.includes('{{')&&<p role="status">Complete the template placeholders before sending.</p>}
 <div className="decisionButtons"><button className="sub" disabled={disabled} onClick={save}>Save draft</button><button className="sub" disabled={disabled||noteMissing} onClick={()=>finish('question')}>Request more information</button><button className="sub" disabled={disabled||noteMissing} onClick={()=>finish('refer')}>Recommend in-person assessment</button>
 <button disabled={disabled||noteMissing||invalid||!!proposal.holds.length} onClick={()=>finish('approve')}>Approve routine</button></div>
 <p className="deskMeta">Submitting your review records your verified professional identity and a timestamp. The patient can choose whether to apply the final routine to their tracker.</p>
 </>}
 </div></div>
 </>}
 </section>
}
