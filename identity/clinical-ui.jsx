import React from 'react'
import {AlertCircle,CheckCircle2,ChevronDown,Clock3,ClipboardList,MessageCircle,ShieldAlert} from 'lucide-react'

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
