"use client"
import {useState,useEffect,useRef} from "react"
type Ask={title:string,text?:string,list?:string[],yes:string,danger?:boolean}
const states=['Pending','Checked','Hold','Completed']
const labels:Record<string,string>={Checked:'Mark checked',Completed:'Mark completed',Hold:'Put on hold','Withdraw media':'Withdraw photo permission',delete:'Delete'}
const time=(x:string)=>new Date(x).toLocaleTimeString('en-GB',{timeZone:'Africa/Nairobi',hour:'2-digit',minute:'2-digit'})
// The log is stored in UTC. Show it in the same time zone as everything else.
const local=(log:string)=>log.trim().replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z/gm,x=>new Date(x).toLocaleString('en-GB',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' ·')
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
 const [status,only]=useState(''),[notice,note]=useState(''),[ask,setAsk]=useState<Ask|null>(null)
 const dialog=useRef<HTMLDialogElement>(null),answer=useRef<(v:boolean)=>void>(()=>{})
 useEffect(()=>{if(ask&&!dialog.current?.open)dialog.current?.showModal()},[ask])
 function confirmed(q:Ask){return new Promise<boolean>(done=>{answer.current=done;setAsk(q)})}
 function reply(v:boolean){dialog.current?.close();setAsk(null);answer.current(v)}
 async function load(d:string){
 b(true)
 // Keep the list on screen when refreshing the same day.
 if(!d||d!==day){msg('Loading…');set([])}
 try{const res=await fetch('/api/register?day='+d,{cache:'no-store'})
 if(res.status===403){setLocked(true);set([]);msg('');return}
 if(!res.ok)throw Error()
 const data:any=await res.json();date(data.day);set(data.rows);msg('')
 }catch{msg('Could not load the register. Please refresh.')}finally{b(false)}
 }
 useEffect(()=>{load('');const timer=setTimeout(()=>location.reload(),1800000);return ()=>clearTimeout(timer)},[])
 async function action(ref:string,action:string){
 const row=rows.find(x=>x.ref===ref),child=row?.age!=='18+',who=row?.rider||ref
 const verified=action==='Checked'&&child
 if(!await confirmed(action==='Checked'?{title:'Check in '+who+(child?', age '+row?.age:'')+'?',text:'Confirm each of these has been verified in person:',list:[...(child?['The parent or legal guardian is here with the rider','Their authority and in-person permission','They agree to stay until the ride is over','The child is willing to ride','The child is eligible under the approved age, weight and harness limits']:[]),'Receipt and rider identity','Briefing, equipment and safety checks'],yes:'All confirmed'}
  :action==='delete'?{title:'Delete '+who+'?',text:'This permanently deletes the registration and consent record.',yes:'Delete',danger:true}
  :{title:labels[action]+'?',text:who+', '+ref,yes:labels[action]}))return
 b(true);note('');try{const r=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ref,action,verified})});if(!r.ok)throw Error()}catch{note('Change not confirmed. Please check the register.')}await load(day)
 }
 const filtered=rows.filter(x=>(!status||x.status===status)&&[x.ref,x.rider,x.ticket,x.guardian,x.phone].join(' ').toLowerCase().includes(q.toLowerCase()))
 async function backup(){
  if(!await confirmed({title:"Download all records?",text:"The file holds all dates, contact details and consent records. Store this private file securely and keep it separate from the website code.",yes:"Download records"}))return
  b(true);note('')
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
  }catch{note("Backup failed. Please sign in and try again.")}finally{b(false)}
 }
 function download(){
 const keys=Object.keys(filtered[0])
 const quote=(v:any)=>'"'+String(v).replace(/^([=+@\\-])/,"'$1").replaceAll('"','""')+'"'
 const csv=[keys,...filtered.map(x=>keys.map(k=>x[k]))].map(a=>a.map(quote).join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Hidden-Creek-'+day+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 async function signOut(){
  try{const r=await fetch('/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error();location.replace('/owner')}
  catch{note('Could not sign out. Please try again.')}
 }
 const signedIn=!locked&&!message
 return <main className={'owner'+(locked?' locked':'')}><header><div className="brand"><strong>Hidden Creek</strong><span>Owner access</span></div>{signedIn&&<button className="alt" onClick={signOut}>Sign out</button>}</header>
 <div className="title"><h1>Rider register</h1>{signedIn&&<input type="date" aria-label="Visit date" value={day} onChange={e=>{if(e.target.value)load(e.target.value)}}/>}</div>
 {locked?<form className="signin" onSubmit={signIn}><label>Owner password<input required name="password" type="password" autoComplete="current-password"/></label><p role="alert">{message}</p><button>Sign in</button></form>:message?<div className="blank"><p role="status">{message}</p><button className="alt" disabled={busy} onClick={()=>load(day)}>Refresh</button></div>:<>
 <div className="tools"><input type="search" aria-label="Search this date" placeholder="Name, receipt, phone or reference" value={q} onChange={e=>find(e.target.value)}/></div>
 <div className="filters" role="group" aria-label="Filter by status">{['',...states].map(x=><button key={x} aria-pressed={status===x} onClick={()=>only(x)}><b>{x?rows.filter(y=>y.status===x).length:rows.length}</b>{x||'All'}</button>)}</div>
 {notice&&<p className="problem" role="alert">{notice}</p>}
 <div className="count"><p role="status">Showing {filtered.length} of {rows.length}</p><button className="link" disabled={busy} onClick={()=>load(day)}>{busy?'Refreshing…':'Refresh'}</button></div>
 {!filtered.length&&<div className="blank"><p>{rows.length?'No riders match this search or status.':'No registrations for this date yet.'}</p>{!!rows.length&&<button className="alt" onClick={()=>{find('');only('')}}>Show all riders</button>}</div>}
 <div className="rows">{filtered.map(x=><details key={x.ref}><summary><span className="who">{x.rider}</span><span className={x.age==='18+'?'years':'years child'}>{x.age==='18+'?'Adult':'Child, '+x.age}</span><span className="receipt">{x.ticket}</span><time>{time(x.created)}</time><span className="status" data-status={x.status}>{x.status}</span></summary>
 <div className="record"><div className="actions">{[...(x.status==='Completed'?[]:x.status==='Checked'?['Completed','Hold']:['Checked','Hold']),...(x.media?['Withdraw media']:[]),'delete'].map((a,i)=><button key={a} className={a==='delete'?'link danger':i===0&&a!=='Withdraw media'?'':'alt'} disabled={busy} onClick={()=>action(x.ref,a)}>{labels[a]}</button>)}</div><dl><div><dt>Reference</dt><dd>{x.ref}</dd></div>{x.guardian&&<div><dt>Guardian</dt><dd>{x.guardian}</dd></div>}<div><dt>{x.guardian?'Guardian phone':'Phone'}</dt><dd><a href={'tel:'+x.phone}>{x.phone}</a></dd></div><div><dt>Emergency contact</dt><dd>{x.emergency}<br/><a href={'tel:'+x.contact}>{x.contact}</a></dd></div><div><dt>Photo permission</dt><dd>{x.media?'Yes':'No'}</dd></div><div><dt>Terms accepted</dt><dd>{x.version}, {x.lang==='sw'?'Kiswahili':'English'}</dd></div></dl>
 {x.log&&<p className="log">{local(x.log)}</p>}
</div></details>)}</div>
 <p className="zone">Times are East Africa Time.</p>
 <div className="extras"><button className="link" disabled={!filtered.length} onClick={download}>Export this list as CSV</button><button className="link" disabled={busy} onClick={backup}>Download all records for migration</button></div></>}
 <a className="guestlink" href="/">Open the guest form</a>
 <dialog ref={dialog} aria-labelledby="question" onCancel={e=>{e.preventDefault();reply(false)}}><h2 id="question">{ask?.title}</h2>{ask?.text&&<p>{ask.text}</p>}{ask?.list&&<ul>{ask.list.map(x=><li key={x}>{x}</li>)}</ul>}<div className="actions"><button className="alt" autoFocus onClick={()=>reply(false)}>Cancel</button><button className={ask?.danger?'red':''} onClick={()=>reply(true)}>{ask?.yes}</button></div></dialog></main>}
