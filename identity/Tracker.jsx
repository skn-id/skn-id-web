import React,{useEffect,useState,useRef} from 'react'
import {Bell} from 'lucide-react'
import {ReminderForm,useReminders} from '../src/components/Reminders'
import {indiaDay} from '../domain/india.ts'

export async function tracker(db,op='read',chosen=null,rev=null,args={}){
 const {data,error}=await db.rpc('skn_tracker',{op,chosen,rev,args})
 if(error||!data?.today)throw error||Error('Unavailable')
 return data
}
export function ApplyRoutine({db,id}){
 const [day,set]=useState(null),[status,say]=useState(''),[busy,wait]=useState(false)
 async function apply(){
   wait(true)
   try{
     if(!day){
       const current=await tracker(db)
       if(current.done.length){say('Today already has completed steps. Keep this plan or uncheck them before replacing it.');return}
       set(current);say('Use this routine for today and future days? This replaces the current plan and resets its schedule. If your review is complete, the signed routine will be applied.')
     }else{
       await tracker(db,'apply',day.today,day.revision,{id})
       set(null);say('Routine saved. Open Daily tracker to see your plan or set reminders.')
     }
   }catch{set(null);say('Could not apply this routine. Refresh and check the latest report and tracker.')}
   finally{wait(false)}
 }
 return <div><p role="status">{status}</p>
 <button disabled={busy} onClick={apply}>{day?'Confirm replacement':'Use in daily tracker'}</button>
 {day&&<button className="sub" disabled={busy} onClick={()=>{set(null);say('')}}>Cancel</button>}</div>
}
const dateAt=(day)=>new Date(day+'T12:00:00Z')
const format=(day,options)=>dateAt(day).toLocaleDateString('en-IN',{...options,timeZone:'UTC'})
function offset(day,n){
 const d=dateAt(day.slice(0,7)+'-01')
 d.setUTCMonth(d.getUTCMonth()+n)
 return d.toISOString().slice(0,10)
}
function ReminderButton({owner,t,failed,rest}){
 const dialog=useRef(null)
 const [open,toggle]=useState(false)
 const [message,say]=useState('')
 const due=period=>!failed&&!t.clinical_referral&&t.day===t.today&&t.today===indiaDay(Date.now())&&
   t.steps.some(s=>s.period===period&&!rest(s)&&!t.done.includes(s.key))
 const model=useReminders('skn-'+owner+'-routine-alerts',{AM:due('AM'),PM:due('PM')},say)
 return <><button className="sub" aria-label="Routine reminders" onClick={()=>{toggle(true);dialog.current.showModal()}}><Bell size={18}/> Routine reminders</button>
 <p role="status">{model.problem||message}</p>
 <dialog ref={dialog} aria-label="Routine reminders" onClose={()=>toggle(false)}>
 <h2>Routine reminders</h2>
 {open&&<ReminderForm model={model} scope="tracker on today’s date" close={()=>{dialog.current.close();say('Reminder preferences saved.')}}/>}
 <button className="sub" onClick={()=>dialog.current.close()}>Close</button>
 </dialog></>
}
export function Tracker({db,owner}){
 const [t,set]=useState(null),[products,catalogue]=useState([])
 const [message,say]=useState(''),[busy,wait]=useState(false),[dirty,edit]=useState(false)
 const [notes,write]=useState(''),[feeling,choose]=useState(''),[failed,fail]=useState(false)
 const lock=useRef(false)
 async function sync(op='read',args={},date=t?.day,quiet=false){
   if(lock.current)return
   lock.current=true;wait(true)
   if(!quiet)say('')
   try{
     const data=await tracker(db,op,date,t?.revision,args)
     if(!products.length){
       const res=await db.from('preview_products').select('id,name,brand,category,size').eq('release','preview-1').order('id')
       if(res.error)throw res.error
       catalogue(res.data)
     }
     set(data);fail(false)
     if(!dirty||op==='journal'||op==='read'){write(data.notes);choose(data.feeling);edit(false)}
     if(op==='journal')say('Check-in saved.')
   }catch(e){
     fail(true)
     say(e?.message==='stale tracker'?'Another session saved changes. Reload before editing.':'Unable to sync. Check your connection and reload.')
   }finally{lock.current=false;wait(false)}
 }
 useEffect(()=>{sync()},[])
 useEffect(()=>{
   if(!t||failed)return
   const update=()=>{
     if(dirty||busy||document.hidden)return
     const follow=t.day===t.today&&indiaDay(Date.now())!==t.today
     sync('read',{},follow?null:t.day,true)
   }
   const timer=setInterval(update,60000)
   window.addEventListener('focus',update)
   return ()=>{clearInterval(timer);window.removeEventListener('focus',update)}
 },[t,dirty,busy,failed])
 useEffect(()=>{
   if(!dirty)return
   const block=e=>{e.preventDefault();e.returnValue=true}
   window.addEventListener('beforeunload',block)
   return ()=>window.removeEventListener('beforeunload',block)
 },[dirty])
 function navigate(day){
   if(!dirty||window.confirm('Discard unsaved notes and load the saved version?'))sync('read',{},day)
 }
 if(!t)return <div role="status">{message||'Loading tracker…'}{failed&&<button onClick={()=>sync()}>Retry</button>}</div>
 const today=t.day===t.today
 const date=t.days.find(d=>d.date===t.day)??{due:0,completed:0,journal:false}
 const percent=date.due?Math.round(date.completed*100/date.due):0
 const rest=s=>s.anchor&&(Date.parse(t.day)-Date.parse(s.anchor))%172800000!==0
 const bookmarks=products.filter(p=>t.saved.includes(p.id))
 function product(p){
   const saved=t.saved.includes(p.id)
   return <div className="trackerProduct" key={p.id}><span>{p.brand} {p.name} · {p.size}</span>
    <button type="button" className="sub" aria-label={(saved?'Unsave ':'Save ')+p.name} onClick={()=>sync(saved?'unsave':'save',{id:p.id})}>{saved?'Unsave':'Save'}</button></div>
 }
 return <section className="surveyBox tracker">
 <p className="trackerTimezone">India time</p>
 {t.clinical_referral&&<p role="alert">Your dermatologist recommended an in-person assessment for the report behind this routine. New routine checks and reminders are paused. You can still record how your skin feels and view earlier activity.</p>}
 <ReminderButton owner={owner} t={t} failed={failed} rest={rest}/>
 <p role="status">{message}</p>
 {failed&&<button onClick={()=>navigate(t.day)}>Reload saved version</button>}
 <fieldset disabled={busy||failed}>
 <div className="monthBar">
 <button className="sub" aria-label="Previous month" disabled={t.day<'2000-02'} onClick={()=>navigate(offset(t.day,-1))}>‹</button>
 <b>{format(t.day,{month:'long',year:'numeric'})}</b>
 <button className="sub" aria-label="Next month" disabled={t.day.slice(0,7)===t.today.slice(0,7)} onClick={()=>navigate(offset(t.day,1))}>›</button></div>
 <div className="monthGrid">
 {['Su','Mo','Tu','We','Th','Fr','Sa'].map(s=><span key={s}>{s}</span>)}
 {t.days.map((d,i)=><button key={d.date} style={!i?{gridColumnStart:dateAt(d.date).getUTCDay()+1}:undefined}
 aria-label={d.date+' · '+d.completed+' of '+d.due+(d.journal?' · check-in':'')}
 aria-pressed={d.date===t.day} onClick={()=>navigate(d.date)}
 className={d.due&&d.completed===d.due?'complete':''}>
 {i+1}<span>{d.due?d.completed+'/'+d.due:'–'}{d.journal?' •':''}</span></button>)}
 </div>
 <p>Completed / due · A dot marks a check-in.</p>
 {!today&&<button className="sub" onClick={()=>navigate(null)}>Today</button>}
 <h3>{format(t.day,{weekday:'long',day:'numeric',month:'short'})}</h3>
 {date.due?<><b>{date.completed} of {date.due} steps · {percent}%</b><progress value={percent} max="100" aria-label="Daily routine completion"/></>:<p>{t.steps.length?'Rest day':'No plan for this date. Open a submitted report and choose Use in daily tracker.'}</p>}
 {['AM','PM'].map(period=><div key={period}><h3>{period==='AM'?'Morning':'Evening'}</h3>
 {!t.steps.some(s=>s.period===period)&&<p className="emptyPeriod">No {period==='AM'?'morning':'evening'} steps scheduled.</p>}
 {t.steps.filter(s=>s.period===period).map(s=>{
   const done=t.done.includes(s.key)
   return <div key={s.key} className="previewStep">
   <label><input type="checkbox" disabled={!today||!!rest(s)||(t.clinical_referral&&!done)} checked={done} onChange={()=>sync(done?'uncheck':'check',{key:s.key})}/>{s.name}</label>
   <small>{s.category} · {rest(s)?'Rest day':s.anchor?'Alternate days':'Daily'}</small>
   <p>{s.how}</p>
   {today&&!t.clinical_referral&&<button className="sub" onClick={()=>sync(s.anchor?'daily':'alternate',{key:s.key})}>{s.anchor?'Switch to daily':'Every other day from today'}</button>}
   </div>
 })}
 </div>)}
 <h3>Daily check-in</h3>
 <label>How did your skin feel?<select value={feeling} onChange={e=>{choose(e.target.value);edit(true)}}>
 <option value="">No selection</option>{['Comfortable','Dry','Oily','Irritated','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Personal notes<textarea maxLength={2000} value={notes} onChange={e=>{write(e.target.value);edit(true)}}/></label>
 <button disabled={!dirty} onClick={()=>sync('journal',{notes,feeling})}>Save check-in</button>
 <h3>Saved products ({bookmarks.length})</h3>
 {!bookmarks.length&&<p className="emptyPeriod">No saved products yet.</p>}
 {bookmarks.map(product)}
 <details><summary>Browse products</summary>{products.filter(p=>!t.saved.includes(p.id)).map(product)}</details>
 </fieldset></section>
}
