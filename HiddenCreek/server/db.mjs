import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
process.umask(0o077)
export function open(){
 const dir=resolve(process.env.DATA_DIR||'./data')
 mkdirSync(dir,{recursive:true,mode:0o700})
 const db=new DatabaseSync(resolve(dir,'hiddencreek.sqlite'))
 db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;')
 db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
 return db
}
