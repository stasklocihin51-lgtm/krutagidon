import {DatabaseSync} from 'node:sqlite'
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_thin_raider.sql','utf8'))
globalThis.mockDB={prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}}}}
const file='./app/api/table/mock.mjs'
writeFileSync(file,readFileSync('./app/api/table/route.js','utf8').replace("import {env} from 'cloudflare:workers'","const env={DB:globalThis.mockDB}"))
try{
 const {POST}=await import(file)
 globalThis.fetch=async (url,params)=>POST(new Request('https://localhost/api/table',params))
 await import('./network-test.mjs')
}finally{unlinkSync(file)}
