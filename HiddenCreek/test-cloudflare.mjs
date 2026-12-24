// Runs the Cloudflare version on this computer with temporary fictional records. Nothing goes online.
import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {randomBytes,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const dir=mkdtempSync(tmpdir()+'/creek-cf-'),port=37000+Math.floor(Math.random()*5000)
const url='http://127.0.0.1:'+port,bin='node_modules/wrangler/bin/wrangler.js',path='/api/register'
const env={...process.env,WRANGLER_SEND_METRICS:'false',CI:'1'}
const run=(...a)=>promisify(execFile)(process.execPath,[bin,...a],{env})
const sql=(store,...a)=>run('d1','execute','hidden-creek','--local','--persist-to',store,'--json',...a)
const migrate=store=>run('d1','migrations','apply','hidden-creek','--local','--persist-to',store)
const version=readFileSync('src/terms.ts','utf8').match(/version='([^']+)'/)[1]
let password=randomBytes(24).toString('hex'),c,token=''
async function start(store){
 writeFileSync(dir+'/env','OWNER_PASSWORD='+password+'\n',{mode:0o600})
 c=spawn(process.execPath,[bin,'dev','--local','--ip','127.0.0.1','--port',String(port),'--inspector-port',String(port+5000),'--persist-to',store,'--env-file',dir+'/env'],{env,stdio:['ignore','pipe','pipe']})
 let out='';c.stdout.on('data',x=>out+=x);c.stderr.on('data',x=>out+=x)
 for(let i=0;i<150;i++){
  if(c.exitCode!==null)break
  try{if((await fetch(url+'/health')).status===200)return}catch{}
  await new Promise(r=>setTimeout(r,200))
 }
 throw Error('Local server did not start\n'+out)
}
async function stop(){if(c&&c.exitCode===null&&!c.killed){c.kill();await once(c,'exit')}}
async function call(p,body,code=200,{cookie=token,ip='192.0.2.1',origin=url}={}){
 const r=await fetch(url+p,{method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,'CF-Connecting-IP':ip},body:body?JSON.stringify(body):undefined})
 assert.equal(r.status,code,p)
 if(p==='/login'&&code===200)token=r.headers.get('set-cookie').split(';')[0]
 return r.json()
}
const login=o=>call('/login',{password},200,o)
try{
 assert.equal(readFileSync('migrations/0001_register.sql','utf8'),readFileSync('server/schema.sql','utf8'))
 const a1=dir+'/a',b1=dir+'/b'
 await Promise.all([migrate(a1),migrate(b1)])
 await start(a1)
 for(const p of ['/','/owner','/main.js','/site.css','/favicon.svg','/bricolage.woff2','/chevron.svg']){
  const r=await fetch(url+p)
  assert.equal(r.status,200,p)
  assert.match(r.headers.get('content-security-policy')||'',/default-src 'self'/,p)
  if(p==='/'||p==='/owner'){assert.match(r.headers.get('cache-control'),/no-store/,p);assert.match(await r.text(),/main\.js/)}
 }
 for(const p of ['/server/schema.sql','/wrangler.jsonc','/_headers'])assert.equal((await fetch(url+p)).status,404,p)
 await call(path,undefined,403)
 await call(path+'?backup=1',undefined,403)
 await call('/login',{password:'wrong'},403)
 await call('/login',{password},403,{origin:'https://elsewhere.example'})
 const input={id:randomUUID(),age:'18+',rider:"Fictional O'Guest",phone:'0700000001',emergency:'Other Guest',contact:'0700000002',lang:'en',ticket:'TEST',media:true,checks:[true,true,true,true],version}
 await call(path,input,403,{origin:'https://elsewhere.example'})
 await call(path,{...input,rider:'x'.repeat(13000)},413)
 await call(path,{...input,contact:'+254700000001'},422)
 await call(path,{...input,emergency:"fictional o'guest"},422)
 const twice=await Promise.all([call(path,input,201),call(path,input,201)]),a=twice[0]
 assert.equal(twice[1].ref,a.ref)
 const child={...input,id:randomUUID(),age:'7',lang:'sw',guardian:'Sample Guardian'}
 await call(path,child,400)
 const b=await call(path,{...child,present:true},201)
 await call(path,{action:'Checked',ref:a.ref},403)
 await login()
 await call(path,{action:'Checked',ref:b.ref},400)
 await call(path,{action:'Completed',ref:b.ref},409)
 await call(path,{action:'Checked',ref:b.ref,verified:true})
 await call(path,{action:'Completed',ref:b.ref})
 await call(path,{action:'Withdraw media',ref:a.ref})
 const spare=await call(path,{...input,id:randomUUID()},201)
 await call(path,{action:'delete',ref:spare.ref})
 // Ten wrong passwords lock out that visitor only, even when sent together.
 const tries=await Promise.all(Array.from({length:14},()=>fetch(url+'/login',{method:'POST',headers:{Origin:url,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.66'},body:'{"password":"wrong"}'}).then(r=>r.status)))
 assert.equal(tries.filter(x=>x===403).length,10);assert.equal(tries.filter(x=>x===429).length,4)
 await call('/login',{password},429,{ip:'192.0.2.66'})
 await login({ip:'192.0.2.67'})
 // The register survives a restart, and changing the password ends old sessions.
 await stop();await start(a1)
 assert.equal((await call(path)).rows.length,2)
 await stop();password=randomBytes(24).toString('hex');await start(a1)
 await call(path,undefined,403)
 await login()
 const rows=(await call(path)).rows
 assert.equal(rows.length,2);assert(rows.every(r=>!r.media))
 const backup=await call(path+'?backup=1')
 assert.equal(backup.records.length,2)
 assert.equal(JSON.parse(backup.records.find(r=>r.ref===b.ref).terms).acceptedBy,child.guardian)
 const old=token
 await call('/logout',{})
 await call(path,undefined,403,{cookie:old})
 await stop()
 writeFileSync(dir+'/test.json',JSON.stringify({format:'HiddenCreek1',...backup}))
 await promisify(execFile)(process.execPath,['cloudflare/restore.mjs',dir+'/test.json',dir+'/restore.sql'])
 await sql(b1,'--file',dir+'/restore.sql')
 await assert.rejects(sql(b1,'--file',dir+'/restore.sql'))
 await start(b1);await login()
 assert.deepEqual((await call(path+'?backup=1')).records,backup.records)
 console.log('Passed on Cloudflare: pages, privacy, forms, duplicate checks, guardian consent, ride status, login limit, sessions, storage, export and restore.')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
