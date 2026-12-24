import assert from 'node:assert/strict'
const endpoint=process.argv[2]+'/api/table'
const call=async (i,action,params={})=>{
 let r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:tokens[i],name:'Тест '+i,action,code,...params})})
 let s=await r.json()
 if(s.error)throw Error(s.error)
 return s
}
// seats: номера клиентов. Сначала свойства, потом фамильяры, последним выбирает владелец трёх фамильяров
const pickAll=async seats=>{
 let s
 for(let round=0;round<3;round++)for(const i of seats){
  s=await call(i,'sync');const p=s.players[s.me]
  if(s.phase!=='choose')return s
  assert(s.players.every((q,j)=>j===s.me||!q.prop&&!q.props.length&&!q.choices.length));assert.equal(s.tokens,undefined)
  if(p.props.length)s=await call(i,'prop',{card:p.props[0],rev:s.rev})
  else if(p.choices.length)s=await call(i,'choose',{card:p.choices[0],rev:s.rev})
 }
 return s
}
const tokens=Array.from({length:6},()=>crypto.randomUUID().replaceAll('-','')+'a1b2c3d4')
let code=process.argv[3]
if(code){let s=await call(1,'join');console.log(s.players.length);process.exit()}
for(let v of [1,2]){
 let s=await call(0,'create',{v});code=s.code
 for(let i=1;i<5;i++)s=await call(i,'join')
 await assert.rejects(call(5,'join'),/мест/)
 s=await call(0,'start',{rev:s.rev})
 s=await pickAll([0,1,2,3,4])
 assert.equal(s.phase,'game')
 let i=s.turn;s=await call(i,'sync')
 assert(s.players.every((p,j)=>j===i?p.hand.every(Boolean):p.hand.every(c=>!c)))
 const at=s.players[i].hand.findIndex(c=>![36004,36006].includes(c))
 const before=s.rev,play={zone:'hand',idx:at,card:s.players[i].hand[at],rev:before}
 await Promise.all([1,2,3].map(n=>call((i+n)%5,'chat',{text:'Привет '+n,rev:before})))
 s=await call(i,'play',play)
 assert.deepEqual(s.chat.map(m=>m.message).sort(),['Привет 1','Привет 2','Привет 3'])
 assert.equal(s.log[0].kind,'game')
 await assert.rejects(call(i,'end',{rev:before}),/Стол обновился/)
 s=await call(i,'end',{rev:s.rev})
 let other=await call((i+1)%5,'sync');assert.equal(other.turn,other.me);assert.equal(other.rev,s.rev)
 console.log('Edition',v,'passed',s.rev)
}
if(globalThis.mockDB){
 let now=Date.now();Date.now=()=>now
 for(let v of [1,2]){
 let s=await call(0,'create',{practice:true,count:4,v});code=s.code
 assert.equal(s.phase,'choose')
 s=await pickAll([0])
 assert.equal(s.phase,'game')
 const run=async()=>{for(let j=1;j<=400&&(s.turn!==0||s.pending);j++){
  now+=2000
  if(s.pending){assert.equal(s.pending.who,0);s=await call(0,'answer',{n:s.pending.n,pick:0,rev:s.rev});continue}
  s=await call(0,'sync')
 }}
 await run()
 s=await call(0,'end',{rev:s.rev})
 while(s.pending)s=await call(0,'answer',{n:s.pending.n,pick:0,rev:s.rev})
 assert.equal(s.turn,1)
 for(let j=1;j<=200&&(s.turn!==0||s.pending);j++){
  now+=2000
  if(s.pending){assert.equal(s.pending.who,0);s=await call(0,'answer',{n:s.pending.n,pick:0,rev:s.rev});continue}
  let [u,w]=await Promise.all([call(0,'sync'),call(0,'sync')])
  assert.equal(u.rev,w.rev);assert.equal(u.rev,s.rev+1);s=u
 }
 assert.equal(s.turn,0)
 s=await call(0,'reset',{rev:s.rev})
 for(let i=4;i>1;i--)s=await call(0,'leave',{target:i,rev:s.rev})
 s=await call(1,'join')
 await assert.rejects(call(1,'addBot',{rev:s.rev}))
 s=await call(0,'start',{rev:s.rev})
 s=await pickAll([0,1])
 assert.equal(s.phase,'game')
 console.log('Concurrent sync, rematch and mixed table passed',v)
 }
}
