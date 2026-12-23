import {contactErrors,cleanPhone} from './contact'
import {version,wording} from './terms'
function stmt(db:any,sql:string){
 const q=db.prepare(sql)
 return {bind:(...args:any[])=>({run:()=>q.run(...args),get:()=>q.get(...args),all:()=>q.all(...args)})}
}
const reply=(x:any,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'no-store, private'}})
const localDay=()=>new Date(Date.now()+10800000).toISOString().slice(0,10)
export async function GET(req:Request,db:any,owner:boolean){
 if(!owner)return reply({},403)
 const u=new URL(req.url), day=u.searchParams.get('day')||localDay()
 if(u.searchParams.has('backup')){
  const after=u.searchParams.get('after')||''
  const page=await stmt(db,"SELECT * FROM registrations WHERE ref>? ORDER BY ref LIMIT 50").bind(after).all()
  return reply({records:page})
 }
 const data=await stmt(db,"SELECT ref,created,rider,age,guardian,phone,contact,emergency,lang,ticket,media,status,log,version FROM registrations WHERE day=? ORDER BY created DESC").bind(day).all()
 return reply({rows:data,day})
}
export async function POST(req:Request,db:any,owner:boolean){
 if(!req.headers.get("content-type")?.startsWith("application/json")||req.headers.get("sec-fetch-site")==="cross-site")return reply({},403)
 const raw=await req.text()
 if(raw.length>4500)return reply({},413)
 const b=JSON.parse(raw)
 const now=new Date().toISOString()
 if(b.action){
  if(!owner)return reply({},403)
  if(b.action==='delete'){
   await stmt(db,'DELETE FROM registrations WHERE ref=?').bind(b.ref).run()
   return reply({ok:true})
  }
  if(b.action==='Checked'){
   const row=await stmt(db,"SELECT age FROM registrations WHERE ref=?").bind(b.ref).get()
   if(!row || (row.age!=='18+' && b.verified!==true))return reply({},400)
  }
  if(!['Checked','Hold','Completed','Withdraw media'].includes(b.action))return reply({},400)
  const entry=now+' '+b.action+(b.action==='Checked'&&b.verified===true?' • Guardian present, permission and age eligibility verified':'')+'\n'
  const q=b.action==='Withdraw media'?stmt(db,"UPDATE registrations SET media=0,log=log||? WHERE ref=?").bind(entry,b.ref):stmt(db,"UPDATE registrations SET status=?,log=log||? WHERE ref=? AND status!='Completed' AND (?!='Completed' OR status='Checked')").bind(b.action,entry,b.ref,b.action)
  const r=await q.run()
  return reply({ok:r.changes===1},r.changes?200:409)
 }
 const minor=typeof b.age==='string' && /^(?:[7-9]|1[0-7])$/.test(b.age)
 const valid=(s:any)=>typeof s==='string'&&s.trim().length>=2&&s.length<=90&&!/[\x00-\x1f<>]/.test(s)
 if(typeof b.phone!=='string'||typeof b.contact!=='string')return reply({},400)
 b.phone=cleanPhone(b.phone)
 b.contact=cleanPhone(b.contact)
 const terms=wording(b.lang==='sw',minor)
 const phone=(s:any)=>valid(s)&&/^\+?[0-9]{8,15}$/.test(s)
 if(b.version!==version||(!minor&&b.age!=='18+')||!['en','sw'].includes(b.lang)||!valid(b.rider)||!valid(b.emergency)||!phone(b.phone)||!phone(b.contact)||!valid(b.ticket)||(minor&&(!valid(b.guardian)||b.present!==true))||!b.id||!/^[a-f0-9-]{36}$/.test(b.id)||!Array.isArray(b.checks)||b.checks.length!==terms.checks.length||!b.checks.every((v:any)=>v===true)||b.trap)return reply({},400)
 const errors=contactErrors(b,b.lang==='sw',minor)
 if(Object.keys(errors).length)return reply({errors},422)
 const ref='HC-' +crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase()
 const values=[ref,b.id,now,localDay(),b.rider.trim(),b.phone,b.age,minor?b.guardian.trim():'',b.emergency.trim(),b.contact,b.ticket.trim(),b.lang,JSON.stringify({...terms,accepted:b.checks,acceptedBy:minor?b.guardian.trim():b.rider.trim(),media:minor?null:terms.media}),version,!minor&&b.media===true?1:0,'Pending','']
 await stmt(db,'INSERT INTO registrations VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(requestId) DO NOTHING').bind(...values).run()
 const saved=await stmt(db,'SELECT ref,created FROM registrations WHERE requestId=?').bind(b.id).get()
 return saved?reply(saved,201):reply({},503)
}
