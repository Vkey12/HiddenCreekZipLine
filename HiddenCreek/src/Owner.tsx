"use client"
import {useState,useEffect} from "react"
export default function Owner(){
 const [locked,setLocked]=useState(false)
 async function signIn(e:any){
  e.preventDefault()
  const password=new FormData(e.currentTarget).get('password')
  try {
   const r=await fetch('/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password})})
   if(!r.ok){msg(r.status===429?'Too many attempts. Wait 15 minutes.':'Sign-in was unsuccessful.');return}
   setLocked(false); await load('')
  }catch{msg('Unable to connect. Try again.')}
 }
 const [rows,set]=useState<any[]>([]),[day,date]=useState(''),[q,find]=useState(''),[message,msg]=useState('Loading…'),[busy,b]=useState(false)
 async function load(d:string){
 b(true);msg('Loading…');set([])
 try{const res=await fetch('/api/register?day='+d,{cache:'no-store'})
 if(res.status===403){setLocked(true);msg('');return}
 if(!res.ok)throw Error()
 const data:any=await res.json();date(data.day);set(data.rows);msg('')
 }catch{msg('Could not load the register. Please refresh.')}finally{b(false)}
 }
 useEffect(()=>{load('');const timer=setTimeout(()=>location.reload(),1800000);return ()=>clearTimeout(timer)},[])
 async function action(ref:string,action:string){
 const child=rows.find(x=>x.ref===ref)?.age!=='18+'
 const verified=action==='Checked'&&child
 if(verified&&!confirm('Is the parent or legal guardian here with the rider? Confirm their authority, in-person permission, agreement to stay, the child’s willingness and eligibility under the approved age, weight and harness limits. If any check fails, cancel and select Hold.'))return
 if(!confirm(action==='delete'?'Permanently delete this registration and consent record?':action==='Checked'?'Confirm receipt, rider identity, guardian permission where needed, briefing, equipment and safety checks have been verified in person?':'Record '+action+' for '+ref+'?'))return
 b(true);try{const r=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ref,action,verified})});if(!r.ok)throw Error()}catch{alert('Change not confirmed. Please check the register.')}await load(day)
 }
 const filtered=rows.filter(x=>[x.ref,x.rider,x.ticket,x.guardian,x.phone].join(' ').toLowerCase().includes(q.toLowerCase()))
 async function backup(){
  if(!confirm("Download all dates, contact details and consent records? Store this private file securely and keep it separate from the website code."))return
  b(true)
  try{
   const records:any[]=[]
   for(;;){
    const response=await fetch('/api/register?backup=1&after='+encodeURIComponent(records.at(-1)?.ref||''),{cache:'no-store'})
    if(!response.ok)throw Error()
    const data:any=await response.json()
    if(!Array.isArray(data.records))throw Error()
    records.push(...data.records)
    if(data.records.length<50)break
   }
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'HiddenCreek1',records})],{type:'application/json'}))
   a.download='HiddenCreekPrivateBackup.json'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }catch{alert("Backup failed. Please sign in and try again.")}finally{b(false)}
 }
 function download(){
 const keys=Object.keys(filtered[0])
 const quote=(v:any)=>'"'+String(v).replace(/^([=+@\\-])/,"'$1").replaceAll('"','""')+'"'
 const csv=[keys,...filtered.map(x=>keys.map(k=>x[k]))].map(a=>a.map(quote).join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Hidden-Creek-'+day+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 return <main><header><strong>Hidden Creek</strong><a href="/">Registration</a></header><article><small>OWNER ACCESS · EAST AFRICA TIME</small><h1>Rider register</h1>
 {locked?<form onSubmit={signIn}><label>Owner password<input required name="password" type="password" autoComplete="current-password"/></label><p role="alert">{message}</p><button>Sign in</button></form>:message?<><p>{message}</p><button disabled={busy} onClick={()=>load(day)}>Refresh</button></>:<>
 <label>Visit date<input type="date" value={day} onChange={e=>load(e.target.value)}/></label><label>Search this date<input type="search" placeholder="Name, receipt, phone or reference" value={q} onChange={e=>find(e.target.value)}/></label>
 <div className="actions"><button onClick={()=>load(day)}>Refresh</button><button className="alt" disabled={!filtered.length} onClick={download}>Export CSV</button></div>
 <p>{filtered.length} of {rows.length} registrations · {rows.filter(x=>x.status==='Pending').length} pending</p>
 {filtered.map(x=><details key={x.ref}><summary>{x.rider} · {x.status}<small>{x.ref} · {new Date(x.created).toLocaleTimeString('en-GB',{timeZone:'Africa/Nairobi'})}</small></summary>
 <p>Age {x.age} · Receipt {x.ticket}<br/>{x.guardian?'Guardian '+x.guardian+' · ':''}{x.phone}<br/>Emergency contact · {x.emergency} {x.contact}</p><p>Terms accepted · {x.version} · {x.lang}<br/>Marketing permission · {x.media?'Yes':'No'}</p><p style={{whiteSpace:'pre-line'}}>{x.log}</p>
 <div className="actions">{[...(x.status==='Completed'?[]:x.status==='Checked'?['Completed','Hold']:['Checked','Hold']),...(x.media?['Withdraw media']:[]),'delete'].map(a=><button key={a} className={a==='delete'?'link':'alt'} disabled={busy} onClick={()=>action(x.ref,a)}>{a==='delete'?'Delete':a}</button>)}</div></details>)}
 <button className="link" disabled={busy} onClick={backup}>Download all records for migration</button>
 <button className="alt" onClick={async()=>{const r=await fetch('/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(r.ok)location.replace('/owner');else alert('Could not sign out. Please try again.')}}>Sign out</button></>}</article></main>}
