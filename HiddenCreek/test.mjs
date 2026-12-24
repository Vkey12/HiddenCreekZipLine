import {spawn,spawnSync} from 'node:child_process'
import {randomBytes,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const dir=mkdtempSync(tmpdir()+'/creek-'),port=32000+Math.floor(Math.random()*5000)
const url='http://127.0.0.1:'+port
const env={...process.env,PORT:String(port),PUBLIC_URL:url,DATA_DIR:dir+'/a',OWNER_PASSWORD:randomBytes(24).toString('hex')}
const version=readFileSync('src/terms.ts','utf8').match(/version='([^']+)'/)[1]
let c,token=''
async function start(){c=spawn(process.execPath,['server/start.mjs'],{env,stdio:['ignore','pipe','inherit']});await once(c.stdout,'data')}
async function stop(){if(c&&c.exitCode===null&&!c.killed){c.kill();await once(c,'exit')}}
async function call(path,body,code=200,cookie=token){
 const r=await fetch(url+path,{method:body?'POST':'GET',headers:{Origin:url,'Content-Type':'application/json',Cookie:cookie},body:body?JSON.stringify(body):undefined})
 assert.equal(r.status,code,path)
 if(path==='/login'&&code===200)token=r.headers.get('set-cookie').split(';')[0]
 return r.json()
}
const path='/api/register',login=()=>call('/login',{password:env.OWNER_PASSWORD})
try{
 await start()
 for(const p of ['/','/owner','/main.js','/site.css','/favicon.svg','/bricolage.woff2','/chevron.svg'])assert.equal((await fetch(url+p)).status,200)
 await call(path,undefined,403)
 await call(path+'?backup=1',undefined,403)
 await call('/server/schema.sql',undefined,404)
 await call('/login',{password:'wrong'},403)
 const input={id:randomUUID(),age:'18+',rider:'Fictional Guest',phone:'0700000001',emergency:'Other Guest',contact:'0700000002',lang:'en',ticket:'TEST',media:true,checks:[true,true,true,true],version}
 await call(path,{...input,contact:'+254700000001'},422)
 await call(path,{...input,emergency:'fictional guest'},422)
 const a=await call(path,input,201)
 assert.equal((await call(path,input,201)).ref,a.ref)
 const child={...input,id:randomUUID(),age:'7',lang:'sw',guardian:'Sample Guardian'}
 await call(path,child,400)
 const b=await call(path,{...child,present:true},201)
 await call(path,{action:'Checked',ref:a.ref},403)
 await login()
 await call(path,{action:'Checked',ref:b.ref},400)
 await call(path,{action:'Checked',ref:b.ref,verified:true})
 await call(path,{action:'Completed',ref:b.ref})
 await call(path,{action:'Withdraw media',ref:a.ref})
 await stop(); await start()
 await call(path,undefined,403)
 await login()
 const rows=(await call(path)).rows
 assert.equal(rows.length,2)
 assert(rows.every(r=>!r.media))
 const backup=await call(path+'?backup=1')
 assert.equal(backup.records.length,2)
 assert.equal(JSON.parse(backup.records.find(r=>r.ref===b.ref).terms).acceptedBy,child.guardian)
 await call('/logout',{})
 await call(path,undefined,403)
 await stop()
 const file=dir+'/test.json'
 writeFileSync(file,JSON.stringify({format:'HiddenCreek1',...backup}))
 env.DATA_DIR=dir+'/b'
 const restore=()=>spawnSync(process.execPath,['server/import.mjs',file],{env})
 assert.equal(restore().status,0);assert.notEqual(restore().status,0)
 await start();await login()
 assert.deepEqual((await call(path+'?backup=1')).records,backup.records)
 console.log('Passed: forms, privacy, login, duplicate checks, guardian consent, ride status, storage, logout, export and restore.')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
