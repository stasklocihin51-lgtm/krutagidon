import {env} from 'cloudflare:workers'
import {handle} from '../../table.js'
const store={
 add:(code,body)=>env.DB.prepare('INSERT INTO rooms (code,rev,body,updated) VALUES (?,1,?,?)').bind(code,body,Date.now()).run(),
 get:code=>env.DB.prepare('SELECT rev,body FROM rooms WHERE code=?').bind(code).first(),
 save:async(code,rev,body)=>(await env.DB.prepare('UPDATE rooms SET body=?,rev=rev+1,updated=? WHERE code=? AND rev=?').bind(body,Date.now(),code,rev).run()).meta.changes>0
}
export async function POST(request){
 let b;try{const raw=await request.text();if(raw.length>=1500)throw 0;b=JSON.parse(raw)}catch{return Response.json({error:'Неверный запрос'},{status:400})}
 const {obj,status}=await handle(b,store)
 return Response.json(obj,{status,headers:{'Cache-Control':'private, no-store'}})
}
