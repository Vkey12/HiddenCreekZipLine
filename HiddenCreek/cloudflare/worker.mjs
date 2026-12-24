// Cloudflare version of server/start.mjs. The registration rules in server/api.mjs are shared.
import {GET,POST} from '../server/api.mjs'
const headers={
 'Cache-Control':'private, no-store',
 'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; style-src 'self' 'unsafe-inline'",
 'Referrer-Policy':'no-referrer',
 'X-Content-Type-Options':'nosniff',
 'Strict-Transport-Security':'max-age=31536000'
}
const send=(status,body='{}',type='application/json',extra={})=>new Response(body,{status,headers:{...headers,'Content-Type':type+'; charset=utf-8',...extra}})
const text=new TextEncoder()
const hex=bytes=>[...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('')
// Give D1 the same shape as node:sqlite, which api.mjs expects.
const adapt=d1=>({prepare(sql){const q=d1.prepare(sql);return {
 run:async(...a)=>({changes:(await q.bind(...a).run()).meta.changes}),
 get:async(...a)=>(await q.bind(...a).first())??undefined,
 all:async(...a)=>(await q.bind(...a).all()).results
}}})
// Keyed by the owner password: stored ids reveal nothing, and changing the password ends every session.
async function keyed(secret,value){
 const key=await crypto.subtle.importKey('raw',text.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return hex(await crypto.subtle.sign('HMAC',key,text.encode(value)))
}
function same(a,b){let d=a.length^b.length;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
// One IPv6 customer holds a whole /64, so count that as one visitor.
function visitor(ip){
 if(!ip.includes(':'))return ip
 const [head,tail]=ip.split('::'),a=head?head.split(':'):[],b=tail?tail.split(':'):[]
 return [...a,...Array(Math.max(0,8-a.length-b.length)).fill('0'),...b].slice(0,4).map(x=>x.replace(/^0+(?=.)/,'')).join(':')
}
// Counts in one statement so simultaneous requests cannot slip past. Stops writing once over the limit.
async function limited(db,id,limit,ms){
 const now=Date.now()
 const row=await db.prepare('INSERT INTO attempts VALUES (?1,1,?2) ON CONFLICT(id) DO UPDATE SET n=CASE WHEN until<?3 THEN 1 ELSE n+1 END,until=CASE WHEN until<?3 THEN ?2 ELSE until END WHERE until<?3 OR n<?4 RETURNING n').bind(id,now+ms,now,limit).first()
 return !row
}
async function read(req,max){
 const chunks=[];let size=0
 if(req.body)for await(const c of req.body){size+=c.byteLength;if(size>max)return null;chunks.push(c)}
 const all=new Uint8Array(size);let at=0
 for(const c of chunks){all.set(c,at);at+=c.byteLength}
 return new TextDecoder().decode(all)
}
async function handle(req,env){
 const url=new URL(req.url),p=url.pathname,secure=url.protocol==='https:'
 if(!secure&&!['localhost','127.0.0.1'].includes(url.hostname))return send(403)
 const password=env.OWNER_PASSWORD
 if(typeof password!=='string'||password.length<20){console.error('Set OWNER_PASSWORD to at least 20 characters.');return send(503)}
 if(['GET','HEAD'].includes(req.method)&&(p==='/owner'||p==='/owner/')){
  const page=await env.ASSETS.fetch(new URL('/',url))
  return page.ok?send(200,req.method==='HEAD'?null:page.body,'text/html'):send(500)
 }
 if(req.method==='GET'&&p==='/health'){await env.DB.prepare('SELECT 1').first();return send(200)}
 const name=secure?'__Host-hc':'hc'
 const cookie=(token,ttl)=>({'Set-Cookie':name+'='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+ttl+(secure?'; Secure':'')})
 if(!((p==='/api/register'&&['GET','POST'].includes(req.method))||(req.method==='POST'&&['/login','/logout'].includes(p))))return send(404)
 const ip=visitor(req.headers.get('cf-connecting-ip')||'local')
 const token=(req.headers.get('cookie')||'').split('; ').find(v=>v.startsWith(name+'='))?.split('=')[1]
 const sid=token?await keyed(password,'session '+token):''
 let body
 if(req.method==='POST'){
  if(req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/json'))return send(403)
  body=await read(req,12800)
  if(body===null)return send(413)
  let obj
  try{obj=JSON.parse(body)}catch{return send(400)}
  if(!obj||Array.isArray(obj)||typeof obj!=='object')return send(400)
  if(p==='/login'){
   const id=await keyed(password,'login '+ip)
   if(await limited(env.DB,id,10,900000))return send(429)
   if(typeof obj.password!=='string'||!same(await keyed(password,'password '+password),await keyed(password,'password '+obj.password)))return send(403)
   const fresh=hex(crypto.getRandomValues(new Uint8Array(32))),now=Date.now()
   await env.DB.batch([
    env.DB.prepare('DELETE FROM attempts WHERE id=? OR until<?').bind(id,now),
    env.DB.prepare('DELETE FROM sessions WHERE id=? OR until<?').bind(sid,now),
    env.DB.prepare('INSERT INTO sessions VALUES (?,?)').bind(await keyed(password,'session '+fresh),now+1800000)
   ])
   return send(200,'{}','application/json',cookie(fresh,1800))
  }
  if(p==='/logout'){
   if(sid)await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(sid).run()
   return send(200,'{}','application/json',cookie('',0))
  }
 }
 const owner=!!sid&&!!await env.DB.prepare('SELECT 1 FROM sessions WHERE id=? AND until>?').bind(sid,Date.now()).first()
 if(req.method==='POST'&&!owner&&await limited(env.DB,await keyed(password,'submit '+ip),120,60000))return send(429)
 const input=new Request(url,{method:req.method,headers:{'content-type':'application/json'},body})
 const result=await (req.method==='GET'?GET:POST)(input,adapt(env.DB),owner)
 return send(result.status,await result.text())
}
export default {async fetch(req,env){
 // Log only the kind of error, never form details.
 try{return await handle(req,env)}catch(e){console.error('Request failed:',e?.name);return send(500)}
}}
