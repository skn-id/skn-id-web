import {guestFlow} from "./guest.js"
import {createClient} from '@supabase/supabase-js'
import {mountSurvey} from './Questionnaire.jsx'
let stopSurvey
const el = id => document.getElementById(id)
const say = text => el('message').textContent = text
// Match the website's brand theme while keeping the connected account logic unchanged.
const root = document.documentElement
function setTheme(mode) {
  root.dataset.theme = mode
  el('identityTheme').textContent = mode==='dark'?'☀':'☾'
  el('identityTheme').setAttribute('aria-label','Switch to '+(mode==='dark'?'light':'dark')+' theme')
  try { localStorage.setItem('skn-theme',mode) } catch {}
}
let theme='dark'
try { if (localStorage.getItem('skn-theme')==='light') theme='light' } catch {}
setTheme(theme)
el('identityTheme').onclick=()=>setTheme(root.dataset.theme==='dark'?'light':'dark')

const {VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:key} = import.meta.env
if (!url || !key?.startsWith('sb_publishable_')) say('Account access is currently unavailable. Please try again later.')
else {
 // A link may open a new tab. Share only the PKCE verifier across tabs.
 const area = k => k.endsWith('-code-verifier') ? localStorage : sessionStorage
 const storage = {
   getItem:k=>area(k).getItem(k),
   setItem:(k,v)=>area(k).setItem(k,v),
   removeItem:k=>area(k).removeItem(k)
 }
 const db = createClient(url,key,{auth:{flowType:'pkce',storage}})
 el('google').hidden = import.meta.env.VITE_GOOGLE_ENABLED !== 'true'
 const auth = db.auth
 const entry = location.pathname==='/' ? location.hash : ''
 let signup = entry==='#signup'
 let first = signup || entry==='#start'
 let registering = first
 if (first || entry==='#signin') sessionStorage.removeItem('account-return')
 function login(message){
   el('title').textContent = registering ? 'Create your account' : 'Welcome back'
   el('changeMode').textContent=registering?'Sign in':'Create an account'
   el('login').hidden=false
   el('google').hidden=!!guest.pending || import.meta.env.VITE_GOOGLE_ENABLED!=='true'
   el('oauthDivider').hidden=el('google').hidden
   say(message)
 }
 const guest=guestFlow(login)
 el('changeMode').onclick=()=>{
   registering=!registering
   signup=registering
   first=signup || entry==='#start'
   el('code').hidden=true
   el('verify').reset()
   login(guest.pending?'Use the email code in this tab to keep your answers.':signup?'Save your answers and keep track of your routine.':'Use your registered email address.')
   el('email').focus()
 }
 let running=false
 const check = result => {if(result.error) throw result.error; return result.data}
 async function run(action){
   if(running)return
   running=true
   const buttons = document.querySelectorAll('button:not(#survey button, #guest button)')
   buttons.forEach(b=>b.disabled=true)
   try {await action()} catch (err) {
     say(err.status===429?'Too many requests. Please wait before trying again.':
       err.code==='otp_expired'?'That code expired. Request a new email.':
       'We could not complete that request. Check your connection and try again.')
   }
   finally {running=false;buttons.forEach(b=>b.disabled=false)}
 }
 function bind(id,action){
   const node=el(id)
   node.addEventListener(node.tagName==='FORM'?'submit':'click',event=>{event.preventDefault();run(action)})
 }
 let email, userId, exists
 async function refresh(){
   if(['/reviewer','/tracker'].includes(location.pathname))sessionStorage.setItem('account-return',location.pathname)
   if(location.pathname==='/'&&['/reviewer','/tracker'].includes(sessionStorage.getItem('account-return'))&&check(await auth.getSession()).session){
     history.replaceState(null,'',sessionStorage.getItem('account-return'))
   }
   const staff=location.pathname==='/reviewer'
   const tracking=location.pathname==='/tracker'
   el('tracker').href=tracking?'/':'/tracker'
   el('tracker').textContent=tracking?'My account':'Daily tracker'
   const nav=el('workspace')
   nav.href=staff?'/':'/reviewer'
   nav.textContent=staff?'My account':'Reviewer workspace'
   el('retryAccount').hidden=true
   el('display').value=''
   el('profile').hidden=true
   el('login').hidden=true
   if (!check(await auth.getSession()).session){
     el('account').hidden=true
     if(entry==='#start')guest.start()
     else login(signup?'Create your account to build your personalised routine.':'Sign in to pick up where you left off.')
     return
   }
   el('retryAccount').hidden=false
   const user=check(await auth.getUser()).user
   userId=user.id
   sessionStorage.removeItem('account-return')
   if(staff||tracking){
     el('retryAccount').hidden=true
     el('account').hidden=false
     stopSurvey?.()
     el('title').textContent=tracking?'Your routine':'Reviewer workspace'
     say('Signed in as '+check(await auth.getUser()).user.email)
     stopSurvey=mountSurvey(db,userId)
     return
   }
   const record=check(await db.from('profiles').select('display_name').eq('user_id',userId).maybeSingle())
   exists=!!record
   el('display').value=record?.display_name??''
   el('profile').hidden=false
   el('retryAccount').hidden=true
   el('account').hidden=false
   el('account').classList.toggle('surveyFirst',first || !record)
   el('title').textContent=first || !record?'Your skin profile':'Your profile'
   stopSurvey?.()
   const incoming=guest.pending
   guest.clear()
   stopSurvey=mountSurvey(db,userId,{incoming,first:first || !record})
   say('Signed in as '+user.email)
 }
 bind('retryAccount',refresh)
 bind('emailForm',async()=>{
   const address=el('email').value.trim()
   check(await auth.signInWithOtp({email:address,options:{shouldCreateUser:registering,emailRedirectTo:location.origin+'/'}}))
   email=address
   el('code').hidden=false
   if(guest.pending){
     el('code').open=true
     say('Enter the email code here. A link opened in a different tab cannot carry these answers.')
     return
   }
   say('Check '+email+' for a sign-in link. Open the latest link in this browser on this device.')
 })
 bind('verify',async()=>{
   check(await auth.verifyOtp({email,token:el('otp').value.trim(),type:'email'}))
   el('verify').reset()
   el('code').hidden=true
   await refresh()
 })
 bind('google',async()=>check(await auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}})))
 bind('profile',async()=>{
   const data={display_name:el('display').value.trim()}
   if(!data.display_name)return say('Enter a display name.')
   const table=db.from('profiles')
   const result=await (exists?table.update(data).eq('user_id',userId):table.insert(data)).select('user_id').single()
   if(result.error?.code==='23505'){await refresh();say('This profile was created in another tab. Review it before saving.');return}
   check(result)
   exists=true
   say('Profile saved.')
 })
 bind('logout',async()=>{check(await auth.signOut({scope:'local'}));location.replace('/')})
 auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){guest.clear();stopSurvey?.();stopSurvey=undefined;el('display').value='';el('account').hidden=true;el('login').hidden=false;say('Signed out.')}})
 run(async()=>{
   const callback = new URL(location.href)
   const {error}=await auth.initialize()
   if(callback.searchParams.has('code')||callback.searchParams.has('error')||callback.hash.includes('error=')){
     history.replaceState(null,'','/')
   }
   await refresh()
   if(error||callback.searchParams.has('error')||callback.hash.includes('error=')||
      (callback.searchParams.has('code')&&!userId)) say('This link could not be used. Request a fresh email in this browser.')
 })
}
