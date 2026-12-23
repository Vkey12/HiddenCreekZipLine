import {open} from './db.mjs'
import {readFileSync} from 'node:fs'
if(!process.argv[2])throw Error('Supply the path to the private backup JSON file')
const data=JSON.parse(readFileSync(process.argv[2],'utf8'))
if(data.format!=='HiddenCreek1'||!Array.isArray(data.records))throw Error('Wrong backup format')
const db=open()
const fields=db.prepare('PRAGMA table_info(registrations)').all().map(x=>x.name)
const insert=db.prepare('INSERT INTO registrations VALUES ('+fields.map(()=>'?').join(',')+')')
db.exec('BEGIN IMMEDIATE')
try{
 if(db.prepare('SELECT COUNT(*) n FROM registrations').get().n)throw Error('Import requires an empty database. Restore to a fresh directory.')
 for(const row of data.records){
 if(!row.ref||!row.requestId||!row.terms||!row.created||!row.day||!row.rider||!row.phone)throw Error('Incomplete record')
 JSON.parse(row.terms)
 insert.run(...fields.map(k=>row[k]))
 }
 db.exec('COMMIT')
 console.log(data.records.length+' registrations restored.')
}catch(e){db.exec('ROLLBACK');throw e}finally{db.close()}
