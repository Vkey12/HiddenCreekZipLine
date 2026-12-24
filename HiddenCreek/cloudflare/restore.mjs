// Turns a private backup into SQL for an empty Cloudflare database. See README.md.
import {readFileSync,writeFileSync} from 'node:fs'
const [,,from,to]=process.argv
if(!from||!to)throw Error('Use: node cloudflare/restore.mjs /private/backup.json /private/restore.sql')
const data=JSON.parse(readFileSync(from,'utf8'))
if(data.format!=='HiddenCreek1'||!Array.isArray(data.records))throw Error('Wrong backup format')
const fields=['ref','requestId','created','day','rider','phone','age','guardian','emergency','contact','ticket','lang','terms','version','media','status','log']
const value=(row,k)=>{
 if(k==='media')return row[k]?'1':'0'
 if(typeof row[k]!=='string')throw Error('Incomplete record')
 return "CAST(X'"+Buffer.from(row[k],'utf8').toString('hex')+"' AS TEXT)"
}
const sql=['DROP TABLE IF EXISTS restore_guard;','CREATE TABLE restore_guard (existing_records integer CHECK(existing_records=0));','INSERT INTO restore_guard SELECT COUNT(*) FROM registrations;']
for(const row of data.records){
 if(!row.ref||!row.requestId||!row.terms||!row.created||!row.day||!row.rider||!row.phone)throw Error('Incomplete record')
 JSON.parse(row.terms)
 sql.push('INSERT INTO registrations ('+fields.join(',')+') VALUES ('+fields.map(k=>value(row,k)).join(',')+');')
}
sql.push('DROP TABLE restore_guard;')
writeFileSync(to,sql.join('\n')+'\n',{mode:0o600,flag:'wx'})
console.log(data.records.length+' registrations ready to restore.')
