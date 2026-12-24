import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {randomBytes,timingSafeEqual,createHash} from 'node:crypto'
import {open} from './db.mjs'
import {GET,POST} from './api.mjs'
const env=process.env
if(!env.OWNER_PASSWORD || env.OWNER_PASSWORD.length<20)throw Error('Set OWNER_PASSWORD to a unique random password of at least 20 characters.')
const hash=x=>createHash('sha256').update(x).digest()
const expected=hash(env.OWNER_PASSWORD)
const port=Number(env.PORT||3000)
const origin=new URL(env.PUBLIC_URL||'http://localhost:'+port).origin
const secure=origin.startsWith('https://')
if(!secure&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))throw Error('Use HTTPS for public hosting')
const db=open()
const sessions=new Map(), attempts=new Map()
const validSession=s=>sessions.has(s)&&sessions.get(s)>Date.now()
const name=secure?'__Host-hc':'hc'
function cookie(token,ttl){return name+'='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+ttl+(secure?'; Secure':'')}
const files=new Map([['/','index.html'],['/owner','index.html'],['/owner/','index.html'],['/main.js','main.js'],['/site.css','site.css'],['/favicon.svg','favicon.svg'],['/bricolage.woff2','bricolage.woff2'],['/chevron.svg','chevron.svg']])
const types={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2'}
// Load page files once. Browsers keep them and only ask whether they changed.
const pages=new Map([...new Set(files.values())].map(f=>{
 const raw=readFileSync(new URL('../public/'+f,import.meta.url)),type=types[f.split('.').pop()]
 return [f,{raw,type,zip:f.endsWith('.woff2')?null:gzipSync(raw,{level:9}),tag:'"'+createHash('sha256').update(raw).digest('hex').slice(0,20)+'"'}]
}))
setInterval(()=>{for(const [k,v] of sessions)if(v<Date.now())sessions.delete(k)
 for(const [k,v] of attempts)if(v.until<Date.now())attempts.delete(k)},60000).unref()
function limited(key,limit,ms){
 let a=attempts.get(key)
 if(!a||a.until<Date.now())a={n:0,until:Date.now()+ms}
 attempts.set(key,a)
 return ++a.n>limit
}
createServer(async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; style-src 'self' 'unsafe-inline'")
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 if(secure)res.setHeader('Strict-Transport-Security','max-age=31536000')
 function send(status,body='{}',type='application/json'){res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});res.end(body)}
 try{
 const url=new URL(req.url,origin),p=url.pathname
 if(req.method==='GET'&&p==='/health'){db.prepare('SELECT 1').get();return send(200)}
 if(['GET','HEAD'].includes(req.method)&&files.has(p)){
 const f=files.get(p),{raw,type,zip,tag}=pages.get(f)
 if(f!=='index.html'){
 res.setHeader('Cache-Control','no-cache');res.setHeader('ETag',tag)
 if((req.headers['if-none-match']||'').includes(tag)){res.writeHead(304);return res.end()}
 }
 res.setHeader('Vary','Accept-Encoding')
 if(zip&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){res.setHeader('Content-Encoding','gzip');return send(200,zip,type)}
 return send(200,raw,type)
 }
 const sid=(req.headers.cookie||'').split('; ').find(v=>v.startsWith(name+'='))?.split('=')[1]
 const owner=validSession(sid)
 const ip=req.socket.remoteAddress||'local'
 let body=''
 if(req.method==='POST'){
 if(req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json'))return send(403)
 for await(const chunk of req){body+=chunk.toString('latin1');if(body.length>12800)return send(413)}
 body=Buffer.from(body,'latin1').toString('utf8')
 let obj
 try{obj=JSON.parse(body)}catch{return send(400)}
 if(!obj||Array.isArray(obj)||typeof obj!=='object')return send(400)
 if(p==='/login'){
 if(limited('login'+ip,10,900000))return send(429)
 if(typeof obj.password!=='string'||!timingSafeEqual(expected,hash(obj.password)))return send(403)
 attempts.delete('login'+ip)
 sessions.delete(sid)
 const token=randomBytes(32).toString('hex')
 sessions.set(token,Date.now()+1800000)
 res.setHeader('Set-Cookie',cookie(token,1800));return send(200)
 }
 if(p==='/logout'){sessions.delete(sid);res.setHeader('Set-Cookie',cookie('',0));return send(200)}
 if(!owner&&limited('submit'+ip,120,60000))return send(429)
 }
 if(p!=='/api/register'||!['GET','POST'].includes(req.method))return send(404)
 const input=new Request(url,{method:req.method,headers:{'content-type':'application/json'},body:body||undefined})
 const result=await (req.method==='GET'?GET:POST)(input,db,owner)
 return send(result.status,await result.text())
 }catch{send(500)}
}).listen(port,secure?'0.0.0.0':'127.0.0.1',()=>console.log('Hidden Creek ready on port '+port))
