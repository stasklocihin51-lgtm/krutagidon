// Игра без сервера: ведущий и четыре гостя в отдельных процессах, связь через настоящих пересыльщиков
import {fork} from 'node:child_process'
import assert from 'node:assert/strict'
const mem={};globalThis.localStorage=new Proxy(mem,{get:(o,k)=>k==='getItem'?x=>o[x]??null:k==='setItem'?(x,v)=>{o[x]=String(v)}:k==='removeItem'?x=>{delete o[x]}:o[k]})
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});globalThis.addEventListener??=()=>{}
if(process.send){
 const {table,watch}=await import('./app/p2p.js')
 process.on('message',async m=>{if(m.watch)return watch(m.watch,()=>process.send({signal:Date.now()}));let s;try{s=await table(m.b)}catch(e){s={error:e.message}}process.send({n:m.n,s})})
 process.send({ready:1})
}else{
 let signal;const kids=[],wait=new Map();let n=0
 for(let i=0;i<5;i++)await new Promise(ok=>{const k=fork(process.argv[1]);k.on('message',m=>m.signal?signal?.(m.signal):m.ready?ok():(wait.get(m.n)(m.s),wait.delete(m.n)));kids.push(k)})
 const token=i=>String(i).repeat(40),times=[];let code=''
 const raw=(i,action,x={})=>{const id=++n,t=Date.now();return new Promise(ok=>{wait.set(id,s=>{if(i)times.push(Date.now()-t);ok(s)});kids[i].send({n:id,b:{token:token(i),name:'Тест '+i,action,code,...x}})})}
 const call=async(i,a,x)=>{const s=await raw(i,a,x);assert(!s.error,a+': '+s.error);return s}
 let s=await call(0,'create',{v:2});code=s.code
 await Promise.all([1,2,3,4].map(i=>call(i,'join')))
 s=await call(0,'sync');assert.equal(s.players.length,5);assert.equal(new Set(s.players.map(p=>p.name)).size,5)
 s=await call(0,'start',{rev:s.rev})
 for(let r=0;r<3;r++)await Promise.all([0,1,2,3,4].map(async i=>{let q=await call(i,'sync');const p=q.players[q.me];if(q.phase!=='choose')return;if(p.props.length)await call(i,'prop',{card:p.props[0],rev:q.rev});else if(p.choices.length)await call(i,'choose',{card:p.choices[0],rev:q.rev})}))
 // места за столом заняты в порядке подключения, поэтому сопоставляем процессы с местами
 const seat={};for(const i of [0,1,2,3,4]){const q=await call(i,'sync');assert.equal(q.phase,'game');seat[q.me]=i;q.players.forEach((p,j)=>j!==q.me&&assert(!Array.isArray(p.hand)||p.hand.every(c=>!c)))}
 let steps=0;const until=Date.now()+30000
 while(Date.now()<until&&s.phase!=='score'){
  s=await call(0,'sync');const who=seat[s.pending?s.pending.who:s.turn];s=await call(who,'sync');const p=s.players[s.me]
  if(s.pending)s=await call(who,'answer',{n:s.pending.n,pick:0,rev:s.rev})
  else if(p.hand.length)s=await call(who,'play',{zone:'hand',idx:0,card:p.hand[0],rev:s.rev})
  else s=await call(who,'end',{rev:s.rev})
  steps++
 }
 times.sort((a,b)=>a-b)
 console.log('P2P: PASS · игроков 5 · действий',steps,'· раунд',s.round,'· ответ гостю, мс: медиана',times[times.length>>1],'· 95%',times[Math.floor(times.length*.95)],'· максимум',times.at(-1))
 // ведущий сделал действие: гость узнаёт сам, без опроса
 kids[1].send({watch:code});await new Promise(r=>setTimeout(r,1500));const push=[]
 for(let i=0;i<8;i++){const t=Date.now(),got=new Promise((ok,no)=>{signal=ok;setTimeout(()=>no(Error('сигнал не дошёл')),6000)});await call(0,'chat',{text:'раз '+i});push.push(await got-t);await new Promise(r=>setTimeout(r,700))}
 console.log('Сигнал гостю о чужом ходе, мс:',push.join(' '))
 // чужой код и пропавший ведущий
 assert((await raw(1,'sync',{token:'f'.repeat(40)})).missing)
 kids[0].kill();const t=Date.now(),e=await raw(1,'chat',{text:'ау'});assert.match(e.error,/Ведущий не на связи/);console.log('Без ведущего гость получает понятный ответ через',Date.now()-t,'мс')
 kids.forEach(k=>k.kill());process.exit()
}
