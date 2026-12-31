import React, {useEffect, useRef, useState} from "react";
import {raw, write} from "../data/storage";
import "./reminders.css";

const slots = ["AM","PM"] as const;
type Slot = typeof slots[number];
const names = {AM:"Morning", PM:"Evening"};
const defaults = {
  AM:{on:false,time:"08:00"}, PM:{on:false,time:"21:00"}, browser:false,
};
type Schedule = typeof defaults;

function readSchedule(key:string|null):Schedule {
  if (!key) return defaults;
  try {
    const value = JSON.parse(raw(key) || "null");
    if (typeof value?.browser === "boolean" && slots.every(slot =>
      typeof value[slot]?.on === "boolean" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value[slot].time)
    )) return value;
  } catch { /* Invalid data never enables an alert. */ }
  return defaults;
}
function permission() {
  return window.isSecureContext && typeof Notification !== "undefined" &&
    typeof Notification.requestPermission === "function" ? Notification.permission : "unsupported";
}
function zone() {
  const id = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return id==="Asia/Calcutta" || id==="Asia/Kolkata" ? "India Standard Time" : id || "local time";
}

// Compare wall-clock time, including local offset changes. Do not replay missed reminders.
export function useReminders(key:string|null, pending:Record<Slot,boolean>, alert:(message:string)=>void) {
  const [schedule,set] = useState(()=>readSchedule(key));
  const [problem,warn] = useState("");
  const latest = useRef({pending,alert});
  latest.current = {pending,alert};
  useEffect(()=>{
    if (!key) return;
    function sync(event:StorageEvent) {
      if (!event.key || event.key===key) set(readSchedule(key));
    }
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[key]);
  useEffect(()=>{
    if (!key || !slots.some(slot=>schedule[slot].on)) return;
    function tick() {
      const now = new Date();
      const clock = now.toTimeString().slice(0,5);
      const date = now.toLocaleDateString("en-CA");
      for(const slot of slots) {
        if(!schedule[slot].on || clock!==schedule[slot].time || !latest.current.pending[slot]) continue;
        const stamp = key+"-"+slot;
        if(raw(stamp)===date) continue;
        write(stamp,date);
        const message = names[slot]+" routine";
        latest.current.alert(message);
        if(schedule.browser) {
          const fallback = ()=>warn("Browser alerts are unavailable. Reminders will appear here instead.");
          if(permission()!=="granted") {fallback();continue}
          try {
            const n = new Notification("skn id",{body:message,tag:"skn-routine-"+slot});
            n.onerror=fallback;
          } catch { fallback() }
        }
      }
    }
    tick();
    const timer=window.setInterval(tick,15000);
    return ()=>clearInterval(timer);
  },[key,schedule]);
  return {schedule,problem,save(next:Schedule) {
    if(!key)return;
    write(key,JSON.stringify(next));
    set(next);
    warn("");
  }};
}

export function ReminderForm({model,close,scope="app"}:{
  model:ReturnType<typeof useReminders>;close:()=>void;scope?:string;
}): React.ReactElement {
  const [draft,set] = useState(model.schedule);
  const [busy,wait] = useState(false);
  const [status,update] = useState(permission);
  const [error,fail] = useState("");
  const active = slots.some(slot=>draft[slot].on);
  const available = status==="default" || status==="granted";
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false}},[]);
  return <form className="reminderForm" onSubmit={async event=>{
    event.preventDefault();
    if(busy)return;
    const browser=active && available && draft.browser;
    if(browser && permission()!=="granted"){
      wait(true);
      try {
        const result=await Notification.requestPermission();
        update(result);
        if(result!=="granted"){
          set({...draft,browser:false});
          fail("Browser alerts weren’t enabled. Save again for in-app reminders only.");
          return;
        }
      } catch {
        update("unsupported");set({...draft,browser:false});
        fail("Couldn’t enable browser alerts. Save again for in-app reminders only.");
        return;
      } finally {wait(false)}
    }
    if(!mounted.current)return;
    model.save({...draft,browser});
    close();
  }}>
    <p>For unfinished steps while this {scope} is open. Times follow your device ({zone().replaceAll("_"," ")}).</p>
    {slots.map(slot=><div key={slot}>
      <label>{names[slot]} routine
        <input role="switch" type="checkbox" className="toggle" checked={draft[slot].on}
          onChange={e=>set({...draft,[slot]:{...draft[slot],on:e.target.checked}})}/>
      </label>
      <input type="time" aria-label={names[slot]+" reminder time"} required
        disabled={!draft[slot].on} value={draft[slot].time}
        onChange={e=>set({...draft,[slot]:{...draft[slot],time:e.target.value}})}/>
    </div>)}
    {active && (available ? <label>Also show browser alerts
      <input role="switch" type="checkbox" className="toggle" checked={draft.browser}
        onChange={e=>set({...draft,browser:e.target.checked})}/>
    </label> : <p>{status==="denied"?"Browser alerts are blocked in site settings.":"This browser can’t show alerts."} In-app reminders are still available.</p>)}
    <p>Saved on this device. Closing the tab stops delivery. Background tabs may delay alerts.</p>
    {(error||model.problem)&&<p role="status">{error||model.problem}</p>}
    <button className="primary" disabled={busy}>{busy?"Waiting for permission…":"Save preferences"}</button>
  </form>
}
