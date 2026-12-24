"use client"
import {useState,useRef,useEffect} from 'react'
import {contactErrors,cleanPhone} from './contact'
import {version,wording} from './terms'
import Scene,{TeaRows} from './Scene'
const remembered=()=>{try{return sessionStorage.getItem('lang')==='sw'}catch{return false}}
export default function Home(){
 const [sw,setSw]=useState(remembered),[age,setAge]=useState(''),[saved,setSaved]=useState<any>(null),[busy,setBusy]=useState(false),[err,error]=useState(false),[step,go]=useState(0)
 const [issues,showIssues]=useState<Record<string,string>>({})
 function correct(fields:Record<string,string>){
  showIssues(fields)
  if(step===2&&Object.keys(fields).some(k=>!/^c\d/.test(k)))move(1)
  requestAnimationFrame(()=>[...form.current!.querySelectorAll<HTMLInputElement>('[name]')].find(x=>fields[x.name])?.focus())
 }
 const id=useRef(''), form=useRef<HTMLFormElement>(null)
 const t=(a:string,b:string)=>sw?b:a,minor=age!==''&&age!=='18+',w=wording(sw,minor)
 // Each step is a history entry, so the phone's Back button goes back one step.
 function move(n:number){history.replaceState({step:n},'');go(n)}
 function next(n:number){history.pushState({step:n},'');go(n);window.scrollTo(0,0);focusTitle()}
 useEffect(()=>{
  history.replaceState({step:0},'')
  const back=(e:PopStateEvent)=>{
   let n=Number(e.state?.step)||0
   if(n===2&&!form.current?.checkValidity())n=1
   go(n);error(false);showIssues({});window.scrollTo(0,0);focusTitle()
  }
  // Paper copies need the full terms, whatever is folded on screen.
  let folded:HTMLDetailsElement[]=[]
  const unfold=()=>{folded=[...document.querySelectorAll<HTMLDetailsElement>('details:not([open])')];folded.forEach(d=>d.open=true)}
  const refold=()=>{folded.forEach(d=>d.open=false);folded=[]}
  addEventListener('popstate',back);addEventListener('beforeprint',unfold);addEventListener('afterprint',refold)
  return ()=>{removeEventListener('popstate',back);removeEventListener('beforeprint',unfold);removeEventListener('afterprint',refold)}
 },[])
 useEffect(()=>{document.documentElement.lang=sw?'sw':'en';try{sessionStorage.setItem('lang',sw?'sw':'en')}catch{}},[sw])
 function problemsIn(){
  const all:Record<string,string>=contactErrors(Object.fromEntries(new FormData(form.current!)),sw,minor)
  for(const x of form.current!.querySelectorAll<HTMLInputElement>('[required]'))if(!x.checkValidity())all[x.name]=x.type==='checkbox'?t('Please tick this box to continue.','Tafadhali weka alama kwenye kisanduku hiki ili kuendelea.'):x.name==='age'?t('Please choose the rider’s age.','Tafadhali chagua umri wa mshiriki.'):!x.value.trim()?t('Please fill this in.','Tafadhali jaza sehemu hii.'):all[x.name]||t('Please enter at least 2 characters.','Tafadhali andika angalau herufi 2.')
  return all
 }
 // While someone corrects the form, clear errors as they are fixed without adding new ones.
 function recheck(e:any){
  if(e.target.name==='age'||!Object.keys(issues).length)return
  const now=problemsIn()
  showIssues(Object.fromEntries(Object.keys(issues).filter(k=>now[k]).map(k=>[k,now[k]])))
 }
 const problem=(name:string)=>issues[name]&&<span role="alert" id={'error'+name}>{issues[name]}</span>
 const flag=(name:string)=>({'aria-invalid':!!issues[name],'aria-describedby':issues[name]?'error'+name:undefined})
 // Move screen readers and keyboards to the new step's heading.
 function focusTitle(){requestAnimationFrame(()=>[...document.querySelectorAll<HTMLElement>('h1')].find(h=>h.offsetParent)?.focus({preventScroll:true}))}
 function language(){
  setSw(!sw);showIssues({});if(step===2)move(1)
  form.current?.querySelectorAll('input[type=checkbox]').forEach((c:any)=>c.checked=false)
 }
 async function send(e:any){
 e.preventDefault();if(busy)return

 const f=new FormData(form.current!)
 const data:any=Object.fromEntries(f)
 for(const key of ['phone','contact'])data[key]=cleanPhone(data[key])
 const problems=problemsIn()
 if(Object.keys(problems).length){correct(problems);return}
 showIssues({})
 if(step===1){next(2);return}
 if(!id.current)id.current=crypto.randomUUID()
 setBusy(true);error(false)
 try{
 const res=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,id:id.current,age,present:minor&&f.has('present'),version,lang:sw?'sw':'en',checks:w.checks.map((_,i)=>f.has('c'+i)),media:f.has('media')})})
 if(res.status===422){const result:any=await res.json();correct(result.errors);return}
 if(!res.ok)throw Error()
 const result:any=await res.json();if(!result.ref)throw Error()
 setSaved({...result,media:!minor&&f.has("media"),signer:minor?data.guardian:data.rider,rider:data.rider,age,ticket:data.ticket});window.scrollTo(0,0);focusTitle()
 }catch{error(true)}finally{setBusy(false)}
 }
 function field(name:string,label:string,phone=false){return <label>{label}<input name={name} type={phone?'tel':'text'} autoComplete="off" required minLength={2} maxLength={phone?30:90} pattern={phone?undefined:'.*\\S.*\\S.*'} placeholder={phone?'0712345678':''} {...flag(name)}/>{problem(name)}</label>}
 const terms=<div className="terms">{w.terms.map(([a,b],i)=>i===2&&(step===2||saved)?<section key={a} className="risk"><h3>{a}</h3><p>{b}</p></section>:<details key={a} open={i===1&&step===0&&!saved}><summary>{a}</summary><p>{b}</p></details>)}
 {step===0?<details><summary>{w.agreement}</summary><p>{w.responsibility}</p></details>:<section className="agreement"><h2>{w.agreement}</h2><p>{w.responsibility}</p></section>}</div>
 return <main className="guest" lang={sw?'sw':'en'} data-step={saved?3:step}>
 <div className="stage">
 <header><div className="brand"><strong>Hidden Creek</strong><span>Resort, Chepseon</span></div>{!saved&&<button type="button" className="lang" disabled={busy} onClick={language} aria-label={sw?'Switch to English':'Badili kwenda Kiswahili'}><span aria-hidden="true" className={sw?'':'on'}>English</span><span aria-hidden="true" className={sw?'on':''}>Kiswahili</span></button>}</header>
 {step===0&&!saved?<h1 tabIndex={-1}>Karibu Hidden Creek!</h1>:<ol className="route" aria-hidden="true">{[t('Read','Soma'),t('Your details','Taarifa zako'),t('Review','Hakiki')].map((x,i)=><li key={i} className={saved||i<step?'done':i===step?'now':''}>{x}</li>)}</ol>}
 <div className="vista"><Scene/>
 {step===0&&!saved&&<dl className="facts"><div><dt>{t('Over the river','Kuvuka mto')}</dt><dd>200 m</dd></div><div><dt>{t('Highest point','Kimo cha juu')}</dt><dd>60 m</dd></div><div><dt>{t('Per ride','Kwa safari')}</dt><dd>KSh 1,000</dd></div></dl>}
 </div></div>
 <div className="sheet">
 {saved?<article><p className="where">{t("Registration received","Tumepokea usajili wako")}</p><h1 tabIndex={-1}>{t("Asante! Here’s your number.","Asante! Hii hapa namba yako.")}</h1>
 <section className="pass"><p className="passname">{saved.rider}</p>
 <dl><div><dt>{t('Age','Umri')}</dt><dd>{saved.age}</dd></div><div><dt>{t('Receipt','Risiti')}</dt><dd>{saved.ticket}</dd></div>{minor&&<div className="wide"><dt>{t('Guardian','Mlezi')}</dt><dd>{saved.signer}</dd></div>}</dl>
 <h2 className="code">{saved.ref}</h2><p className="when">{new Date(saved.created).toLocaleString('en-GB',{timeZone:'Africa/Nairobi',dateStyle:'medium',timeStyle:'short'})} EAT</p>
 <TeaRows/><p className="from"><b>Hidden Creek Resort</b><span>Chepseon, Kericho, 0700 514 164</span></p></section>
 {minor&&<p className="ageNote">{t("Please come to the desk together. We’ll check the parent or guardian’s permission and confirm the child can ride before you head to the platform.","Tafadhali njooni pamoja mapokezini. Tutathibitisha ruhusa ya mzazi au mlezi na kuhakiki vigezo vya mtoto kabla ya kwenda kwenye jukwaa.")}</p>}<p>{t("Show this number and your receipt to our team. You can take a screenshot to keep it handy. Please wait for us to check your eligibility and equipment and give you the go-ahead.","Onyesha mhudumu wetu namba hii pamoja na risiti yako. Unaweza kupiga picha ya skrini ili uitunze. Subiri tukague vifaa, tuhakikishe umetimiza masharti na tukupe ruhusa ya kuanza.")}</p>
 <button onClick={()=>window.print()}>{t("Print or save a copy","Chapisha au hifadhi nakala")}</button><a className="restart" href="/">{t("Register another rider","Sajili mshiriki mwingine")}</a>
 <details className="signed"><summary>{t("What you agreed to","Uliyokubali")}</summary><p>{t("Accepted by","Anayekubali")} · {saved.signer} · {version}</p>{terms}<ul className="agreed">{w.checks.map(c=><li key={c}>{c}</li>)}</ul><p>{t("Photo permission","Ruhusa ya picha")} · {saved.media?t('Yes','Ndiyo'):t('No','Hapana')}</p></details></article>:<>
 <article><p className="where">{t("Zipline registration","Usajili wa zipline")}<span>{step+1} / 3</span></p>
 {step===0?<><p className="lead">{t("Joining us for a ride over the river? Please read through the details below. Before you pay, ask our team to check your age, weight and harness fit. Keep your receipt handy for the next step.","Uko tayari kuvuka mto kwa zipline? Tafadhali soma maelezo hapa chini. Kabla ya kulipa, mwombe mhudumu wetu ahakikishe umri na uzito wako vinaruhusiwa na mikanda inakutosha vizuri. Weka risiti yako karibu kwa hatua inayofuata.")}</p><p className="ageNote">{t("Bringing a child aged 7–16? Please come with them, give permission in person and stay until their ride is over. This also applies to 17-year-olds. Only a parent or legal guardian can register a child. Children can’t come on their own.","Je, unakuja na mtoto wa miaka 7–16? Tafadhali njoo naye, toa ruhusa ana kwa ana na ubaki hadi safari yake iishe. Hii inawahusu pia wenye miaka 17. Mzazi au mlezi halali pekee ndiye anayeweza kumsajili mtoto. Watoto hawaruhusiwi kuja peke yao.")}</p>{terms}<div className="dock"><button onClick={()=>next(1)}>{t("Start registration","Anza usajili")}</button></div></>:null}
 <form hidden={!step} ref={form} onSubmit={send} onChange={recheck} noValidate autoComplete="off">
 <div hidden={step!==1}><h1 tabIndex={-1}>{t("Who’s riding?","Nani atatumia zipline?")}</h1><label className="age">{t("How old is the rider?","Mshiriki ana miaka mingapi?")}<select name="age" required {...flag("age")} value={age} onChange={e=>{setAge(e.target.value);showIssues({});form.current?.querySelectorAll('input[type=checkbox]').forEach((x:any)=>x.checked=false)}}><option value="" disabled>{t("Choose age","Chagua umri")}</option><option>18+</option>{Array.from({length:11},(_,i)=><option key={i}>{17-i}</option>)}</select>{problem('age')}</label>
 {minor&&<p className="ageNote">{t("Please hand the phone to your parent or legal guardian. They must be here with you, complete the form and stay until your ride is over. If you came alone, please speak to reception.","Tafadhali mpe mzazi au mlezi wako halali simu ajaze fomu hii. Lazima awe hapa nawe na abaki hadi safari iishe. Ikiwa umekuja peke yako, tafadhali zungumza na wahudumu wa mapokezi.")}</p>}
 {minor&&<label className="check"><input key={age} name="present" required type="checkbox" {...flag("present")}/><span>{t("I’m the parent or legal guardian and I’m here with my child. I agree to register them using the details below.","Mimi ni mzazi au mlezi halali na niko hapa na mtoto wangu. Nakubali kumsajili kwa kutumia taarifa zifuatazo.")}{problem("present")}</span></label>}
 {field('rider' ,t('Rider’s full name','Jina kamili la mshiriki'))}
 {minor&&field('guardian',t('Parent or legal guardian’s full name','Jina kamili la mzazi au mlezi halali'))}
 {field('phone',minor?t('Guardian phone','Simu ya mlezi'):t('Mobile number','Simu ya mkononi'),true)}
 {field('ticket',t('Receipt or ticket number','Namba ya risiti au tiketi'))}
 <h2 className="split">{t('Who can we call in an emergency?','Tumpigie nani wakati wa dharura?')}</h2><p>{minor?t('Choose someone other than the rider or the parent or guardian here today. Please use their own phone number.','Chagua mtu mwingine tofauti na mtoto na mzazi au mlezi aliye hapa. Tumia namba ya simu ya mtu huyo.'):t('Please give us another person’s full name and a different number where we can reach them.','Tafadhali andika jina kamili la mtu mwingine na namba tofauti tunayoweza kumpigia.')}</p>{field('emergency' ,t('Their full name','Jina la mtu wa dharura'))}{field('contact',t('Their phone number','Namba ya simu'),true)}
 <input hidden name="trap" tabIndex={-1}/><button>{t('Review your details','Hakiki taarifa zako')}</button></div>
 {step===2&&<><h1 tabIndex={-1}>{t('Review your details','Hakiki taarifa zako')}</h1><dl className="review">{[['rider',t('Rider','Mshiriki')],['age',t('Age','Umri')],['guardian',t('Guardian','Mlezi')],['phone',t('Phone','Simu')],['ticket',t('Receipt','Risiti')],['emergency',t('Emergency contact','Mtu wa dharura')],['contact',t('Emergency phone','Simu ya dharura')]].map(([key,label])=>{const value=key==='age'?age:form.current?.querySelector<HTMLInputElement>('[name='+key+']')?.value;return value?<div key={key}><dt>{label}</dt><dd>{value}</dd></div>:null})}</dl>{terms}
 <p><b>{t("Accepted by","Anayekubali")}</b> · {form.current?.querySelector<HTMLInputElement>(minor?'[name=guardian]':'[name=rider]')?.value}</p>
 {w.checks.map((c,i)=><label key={i} className="check"><input type="checkbox" name={'c'+i} required {...flag('c'+i)}/><span>{c}{problem('c'+i)}</span></label>)}
 {!minor&&<label className="check"><input type="checkbox" name="media"/>{w.media}</label>}
 {err&&<p className="problem" role="alert">{t('We couldn’t confirm your registration. Please check your connection and try again, or ask us at reception.','Hatujathibitisha usajili. Hakiki mtandao na ujaribu tena au nenda mapokezini.')}</p>}
 <button disabled={busy}>{busy?t('Saving…','Inahifadhi…'):t('Complete registration','Kamilisha usajili')}</button></>}
 <button className="link" type="button" disabled={busy} onClick={()=>history.back()}>{t('Back','Rudi')}</button></form></article></>}
 <footer><TeaRows/><div>{t("Need a hand? Ask us at reception or call below.","Unahitaji msaada? Tuulize mapokezini au tupigie simu.")}<br/>Hidden Creek Resort · Chepseon, Kericho<br/><a href="tel:+254700514164">0700 514 164</a></div></footer></div></main>}