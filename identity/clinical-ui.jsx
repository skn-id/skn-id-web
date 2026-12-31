import React,{useEffect,useRef,useState} from 'react'
import {AlertCircle,CheckCircle2,ChevronDown,Clock3,ClipboardList,MessageCircle,ShieldAlert,ShieldCheck,UserRound,LogOut,FileText} from 'lucide-react'

export function FieldSelect({children,...props}){
 return <span className="clinicalSelect"><select {...props}>{children}</select><ChevronDown size={18} strokeWidth={1.8} aria-hidden="true"/></span>
}
export function StatusBadge({state,outcome,overdue=false}){
 const config=outcome==='referred'?['referred','Referred',ShieldAlert]:state==='completed'?['closed','Closed',CheckCircle2]:state==='waiting'?['waiting','Waiting for answers',MessageCircle]:overdue?['overdue','Overdue',AlertCircle]:state==='assigned'?['ready','Ready for review',Clock3]:['neutral',state==='pending'?'Awaiting assignment':'Pending',ClipboardList]
 const [tone,label,Icon]=config
 return <span className={'clinicalBadge '+tone}><Icon size={15} strokeWidth={1.8} aria-hidden="true"/>{label}</span>
}
export function Disclosure({title,subtitle,icon:Icon,children,open=false,className=''}){
 return <details className={'clinicalDisclosure '+className} open={open}><summary>{Icon&&<Icon size={19} strokeWidth={1.8} aria-hidden="true"/>}<span><strong>{title}</strong>{subtitle&&<small>{subtitle}</small>}</span><ChevronDown className="disclosureChevron" size={18} strokeWidth={1.8} aria-hidden="true"/></summary><div className="disclosureBody">{children}</div></details>
}

export function ClinicianAvatar({profile,className=''}){
 const name=profile?.details?.full_name||''
 const initials=name.replace(/^Dr\.?\s+/i,'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(s=>s[0]?.toUpperCase()).join('')
 const [broken,setBroken]=useState(false)
 useEffect(()=>setBroken(false),[profile?.portrait])
 let allowedPortrait=false
 try{allowedPortrait=typeof profile?.portrait==='string'&&new URL(profile.portrait,location.origin).origin===location.origin&&profile.portrait.startsWith('/')}catch{}
 return <span className={'clinicianAvatar '+className} aria-hidden="true">
 {allowedPortrait&&!broken?<img src={profile.portrait} alt="" onError={()=>setBroken(true)}/>:initials||<UserRound size={24} strokeWidth={1.7}/>}
 </span>
}
export function ClinicianIdentity({profile}){
 const details=profile?.details||{}
 const verified=profile?.state==='verified'
 return <section className="clinicianIdentity">
 <ClinicianAvatar profile={profile} className="identityPortrait"/>
 <div className="clinicianIdentityCopy"><h1>{verified?details.full_name+'’s workspace':'Dermatologist workspace'}</h1>
 {verified?<><p className="clinicianCredentials">{[details.qualification,details.specialty].filter(Boolean).join(' · ')}</p>
 <p className="clinicianRegistration"><ShieldCheck size={16} strokeWidth={1.9} aria-hidden="true"/><span>Verified credentials</span><span className="credentialDivider" aria-hidden="true"/> <span>{[details.council,details.registration].filter(Boolean).join(' · ')}</span></p></>:<p className="clinicianCredentials">Complete your professional profile to start reviewing cases.</p>}</div>
 </section>
}
export function ClinicianProfileMenu({profile,verified,onProfile,onTemplates,onSignOut}){
 const ref=useRef(null)
 useEffect(()=>{
  function outside(e){if(ref.current?.open&&!ref.current.contains(e.target))ref.current.open=false}
  function escape(e){if(e.key==='Escape'&&ref.current?.open){ref.current.open=false;ref.current.querySelector('summary')?.focus()}}
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape)
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
 },[])
 function select(action){if(ref.current)ref.current.open=false;action()}
 return <details className="clinicianProfileMenu" ref={ref}>
 <summary aria-label="Open profile menu"><ClinicianAvatar profile={profile}/><span className="profileMenuLabel">Profile</span><ChevronDown size={17} strokeWidth={1.8} aria-hidden="true"/></summary>
 <div className="profilePopover"><div className="profilePopoverIdentity"><b>{profile?.details?.full_name||'Your account'}</b><small>{verified?'Verified dermatologist':'Professional profile'}</small></div>
 <button type="button" className="sub" onClick={()=>select(onProfile)}><UserRound size={18} strokeWidth={1.8} aria-hidden="true"/> My profile</button>
 {verified&&<button type="button" className="sub" onClick={()=>select(onTemplates)}><FileText size={18} strokeWidth={1.8} aria-hidden="true"/> Response templates</button>}
 <button type="button" className="sub signOutOption" onClick={()=>select(onSignOut)}><LogOut size={18} strokeWidth={1.8} aria-hidden="true"/> Sign out</button>
 </div></details>
}
