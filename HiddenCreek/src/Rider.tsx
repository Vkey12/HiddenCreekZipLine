"use client"
import {useState,useRef} from 'react'
import {contactErrors,cleanPhone} from './contact'
import {version,wording} from './terms'
export default function Home(){
 const [sw,setSw]=useState(false),[age,setAge]=useState(''),[saved,setSaved]=useState<any>(null),[busy,setBusy]=useState(false),[err,error]=useState(false),[step,go]=useState(0)
 const [issues,showIssues]=useState<Record<string,string>>({})
 function correct(fields:Record<string,string>){
  showIssues(fields)
  go(1)
  requestAnimationFrame(()=>form.current?.querySelector<HTMLInputElement>('[name='+Object.keys(fields)[0]+']')?.focus())
 }
 const id=useRef(''), form=useRef<HTMLFormElement>(null)
 const t=(a:string,b:string)=>sw?b:a,minor=age!==''&&age!=='18+',w=wording(sw,minor)
 function next(n:number){go(n);window.scrollTo(0,0)}
 async function send(e:any){
 e.preventDefault();if(busy)return

 const f=new FormData(form.current!)
 const data:any=Object.fromEntries(f)
 for(const key of ['phone','contact'])data[key]=cleanPhone(data[key])
 const problems=contactErrors(data,sw,minor)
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
 setSaved({...result,media:!minor&&f.has("media"),signer:minor?data.guardian:data.rider});window.scrollTo(0,0)
 }catch{error(true)}finally{setBusy(false)}
 }
 function field(name:string,label:string,phone=false){return <label>{label}<input name={name} type={phone?'tel':'text'} autoComplete="off" required minLength={2} maxLength={phone?30:90} pattern={phone?undefined:'.*\\S.*\\S.*'} placeholder={phone?'0712345678':''} aria-invalid={!!issues[name]} aria-describedby={issues[name]?'error'+name:undefined} onChange={()=>{if(Object.keys(issues).length)showIssues(contactErrors(Object.fromEntries(new FormData(form.current!)),sw,minor))}}/>{issues[name]&&<span role="alert" id={'error'+name}>{issues[name]}</span>}</label>}
 const terms=<div className="terms">{w.terms.map(([a,b],i)=>i===2&&(step===2||saved)?<section key={a}><h3>{a}</h3><p>{b}</p></section>:<details key={a} open={(i===1&&step===0)||!!saved}><summary>{a}</summary><p>{b}</p></details>)}
 {step===0?<details><summary>{w.agreement}</summary><p>{w.responsibility}</p></details>:<section className="agreement"><h2>{w.agreement}</h2><p>{w.responsibility}</p></section>}</div>
 return <main lang={sw?'sw':'en'}><header><div><strong>Hidden Creek</strong><small>RESORT   /   CHEPSEON</small></div>{!saved&&<button type="button" className="alt" disabled={busy} onClick={()=>{setSw(!sw);showIssues({});if(step===2)next(1);form.current?.querySelectorAll('input[type=checkbox]').forEach((c:any)=>c.checked=false)}}>{sw?'English':'Kiswahili'}</button>}</header>
 {saved?<article><small>{t("REGISTRATION RECEIVED","TUMEPOKEA USAJILI WAKO")}</small><h1>{t("Asante! Here’s your number.","Asante! Hii hapa namba yako.")}</h1><h2 className="code">{saved.ref}</h2>{minor&&<p className="ageNote">{t("Please come to the desk together. We’ll check the parent or guardian’s permission and confirm the child can ride before you head to the platform.","Tafadhali njooni pamoja mapokezini. Tutathibitisha ruhusa ya mzazi au mlezi na kuhakiki vigezo vya mtoto kabla ya kwenda kwenye jukwaa.")}</p>}<p>{new Date(saved.created).toLocaleString('en-GB',{timeZone:'Africa/Nairobi'})} EAT</p><p>{t("Show this number and your receipt to our team. You can take a screenshot to keep it handy. Please wait for us to check your eligibility and equipment and give you the go-ahead.","Onyesha mhudumu wetu namba hii pamoja na risiti yako. Unaweza kupiga picha ya skrini ili uitunze. Subiri tukague vifaa, tuhakikishe umetimiza masharti na tukupe ruhusa ya kuanza.")}</p><button onClick={()=>window.print()}>{t("Print or save a copy","Chapisha au hifadhi nakala")}</button><a className="restart" href="/">{t("Register another rider","Sajili mshiriki mwingine")}</a><p>{t("Accepted by","Anayekubali")} · {saved.signer} · {version}</p>{terms}{w.checks.map(c=><p key={c}>✓ {c}</p>)}<p>{t("Photo permission","Ruhusa ya picha")} · {saved.media?t('Yes','Ndiyo'):t('No','Hapana')}</p></article>:<>
 {step===0&&<div className="hero"><svg viewBox="0 0 620 215" aria-hidden="true"><circle cx="482" cy="70" r="37" fill="#ffd071"/><path fill="#91b5a1" d="M0 165Q155 25 282 150Q387 82 422 115Q548 61 620 77V215H0Z"/><path fill="#48806d" d="M0 94Q136 101 262 187L620 107V215H0Z"/><path fill="#164c40" d="M0 131Q99 106 320 215Q502 139 620 137V215H0Z"/><path d="M0 5Q320 69 620 92" stroke="#143f36" fill="none" strokeWidth="3"/><g stroke="#10362e" strokeLinecap="round" strokeWidth="7" fill="none"><path d="M338 59L341 111L368 127L390 116M341 111L355 138L378 141M341 111L325 92L337 76"/><circle cx="319" cy="81" r="9" fill="#ef914f" strokeWidth="3"/></g></svg><b>200 m &nbsp; • &nbsp; KSh 1,000</b></div>}
 <article><small>{t("ZIPLINE REGISTRATION","USAJILI WA ZIPLINE")} &nbsp; {step+1} / 3</small>
 {step===0?<><h1>{t("Karibu Hidden Creek!","Karibu Hidden Creek!")}</h1><p>{t("Joining us for a ride over the river? Please read through the details below. Before you pay, ask our team to check your age, weight and harness fit. Keep your receipt handy for the next step.","Uko tayari kuvuka mto kwa zipline? Tafadhali soma maelezo hapa chini. Kabla ya kulipa, mwombe mhudumu wetu ahakikishe umri na uzito wako vinaruhusiwa na mikanda inakutosha vizuri. Weka risiti yako karibu kwa hatua inayofuata.")}</p><p className="ageNote">{t("Bringing a child aged 7–16? Please come with them, give permission in person and stay until their ride is over. This also applies to 17-year-olds. Only a parent or legal guardian can register a child. Children can’t come on their own.","Je, unakuja na mtoto wa miaka 7–16? Tafadhali njoo naye, toa ruhusa ana kwa ana na ubaki hadi safari yake iishe. Hii inawahusu pia wenye miaka 17. Mzazi au mlezi halali pekee ndiye anayeweza kumsajili mtoto. Watoto hawaruhusiwi kuja peke yao.")}</p>{terms}<button onClick={()=>next(1)}>{t("Start registration","Anza usajili")}</button></>:null}
 <form hidden={!step} ref={form} onSubmit={send} autoComplete="off">
 <div hidden={step!==1}><h1>{t("Who’s riding?","Nani atatumia zipline?")}</h1><label>{t("How old is the rider?","Mshiriki ana miaka mingapi?")}<select required value={age} onChange={e=>{setAge(e.target.value);showIssues({});form.current?.querySelectorAll('input[type=checkbox]').forEach((x:any)=>x.checked=false)}}><option value="" disabled>{t("Choose age","Chagua umri")}</option><option>18+</option>{Array.from({length:11},(_,i)=><option key={i}>{17-i}</option>)}</select></label>
 {minor&&<p>{t("Please hand the phone to your parent or legal guardian. They must be here with you, complete the form and stay until your ride is over. If you came alone, please speak to reception.","Tafadhali mpe mzazi au mlezi wako halali simu ajaze fomu hii. Lazima awe hapa nawe na abaki hadi safari iishe. Ikiwa umekuja peke yako, tafadhali zungumza na wahudumu wa mapokezi.")}</p>}
 {minor&&<label className="check"><input key={age} name="present" required type="checkbox"/>{t("I’m the parent or legal guardian and I’m here with my child. I agree to register them using the details below.","Mimi ni mzazi au mlezi halali na niko hapa na mtoto wangu. Nakubali kumsajili kwa kutumia taarifa zifuatazo.")}</label>}
 {field('rider' ,t('Rider’s full name','Jina kamili la mshiriki'))}
 {minor&&field('guardian',t('Parent or legal guardian’s full name','Jina kamili la mzazi au mlezi halali'))}
 {field('phone',minor?t('Guardian phone','Simu ya mlezi'):t('Mobile number','Simu ya mkononi'),true)}
 {field('ticket',t('Receipt or ticket number','Namba ya risiti au tiketi'))}
 <h2>{t('Who can we call in an emergency?','Tumpigie nani wakati wa dharura?')}</h2><p>{minor?t('Choose someone other than the rider or the parent or guardian here today. Please use their own phone number.','Chagua mtu mwingine tofauti na mtoto na mzazi au mlezi aliye hapa. Tumia namba ya simu ya mtu huyo.'):t('Please give us another person’s full name and a different number where we can reach them.','Tafadhali andika jina kamili la mtu mwingine na namba tofauti tunayoweza kumpigia.')}</p>{field('emergency' ,t('Their full name','Jina la mtu wa dharura'))}{field('contact',t('Their phone number','Namba ya simu'),true)}
 <input hidden name="trap" tabIndex={-1}/><button>{t('Review your details','Hakiki taarifa zako')}</button></div>
 {step===2&&<><h1>{t('Review your details','Hakiki taarifa zako')}</h1><dl className="review">{[['rider',t('Rider','Mshiriki')],['age',t('Age','Umri')],['guardian',t('Guardian','Mlezi')],['phone',t('Phone','Simu')],['ticket',t('Receipt','Risiti')],['emergency',t('Emergency contact','Mtu wa dharura')],['contact',t('Emergency phone','Simu ya dharura')]].map(([key,label])=>{const value=key==='age'?age:form.current?.querySelector<HTMLInputElement>('[name='+key+']')?.value;return value?<div key={key}><dt>{label}</dt><dd>{value}</dd></div>:null})}</dl>{terms}
 <p><b>{t("Accepted by","Anayekubali")}</b> · {form.current?.querySelector<HTMLInputElement>(minor?'[name=guardian]':'[name=rider]')?.value}</p>
 {w.checks.map((c,i)=><label key={i} className="check"><input type="checkbox" name={'c'+i} required/>{c}</label>)}
 {!minor&&<label className="check"><input type="checkbox" name="media"/>{w.media}</label>}
 {err&&<p role="alert">{t('We couldn’t confirm your registration. Please check your connection and try again, or ask us at reception.','Hatujathibitisha usajili. Hakiki mtandao na ujaribu tena au nenda mapokezini.')}</p>}
 <button disabled={busy}>{busy?t('Saving…','Inahifadhi…'):t('Complete registration','Kamilisha usajili')}</button></>}
 <button className="link" type="button" disabled={busy} onClick={()=>next(step-1)}>{t('Back','Rudi')}</button></form></article></>}
 <footer>{t("Need a hand? Ask us at reception or call below.","Unahitaji msaada? Tuulize mapokezini au tupigie simu.")}<br/>Hidden Creek Resort · Chepseon, Kericho<br/><a href="tel:+254700514164">0700 514 164</a></footer></main>}