import {act,view,fresh,join,stepBot,botTurn} from './app/engine.js'
import {score} from './app/data.js'
import assert from 'node:assert/strict'
function inventory(g){
 const all=['main','market','legend','legends','trash','events','magic','weak','special','revealed'].flatMap(k=>g[k])
 return all.concat(g.players.flatMap(p=>['deck','hand','stay','fam','play','discard'].flatMap(k=>p[k]))).sort().join(',')
}
let matches=0,steps=0
for(let v=1;v<=2;v++)for(let n=1;n<=4;n++)for(let test=0;test<12;test++){
 let g=fresh(v)
 join(g,'Игрок','private')
 for(let j=0;j<n;j++)act(g,0,{action:'addBot'})
 if(n===4)assert.throws(()=>act(g,0,{action:'addBot'}))
 act(g,0,{action:'start'});g.auto=false;for(const p of g.players){p.props=[];p.prop=null;if(p.third){delete p.third;p.choices=[];p.fam.pop()}}
 assert.equal(g.phase,'choose');assert.equal(g.turn,0)
 assert(g.players.slice(1).every(p=>p.bot&&p.fam.length===1&&!p.choices.length))
 act(g,0,{action:'choose',card:g.players[0].choices[0]})
 const after=inventory(g)
 act(g,0,{action:'end'})
 act(g,0,{action:'pause'});assert.throws(()=>stepBot(g))
 act(g,0,{action:'pause'})
 for(let k=0;k<2000&&g.phase==='game';k++){
  if(botTurn(g))stepBot(g)
  else{
   while(g.events.length)act(g,0,{action:'event',card:g.events[0]})
   act(g,0,{action:'end'})
  }
  steps++
  assert(g.players.every(p=>Number.isFinite(p.hp)&&p.hp>0&&p.power>=0&&p.chips>=0))
  assert.equal(g.toppings.length,g.market.length)
  if(k%13===0)assert.equal(inventory(g),after)
 }
 assert.equal(g.phase,'score')
 assert.equal(inventory(g),after)
 assert(view(g,0).players.every(p=>Number.isFinite(score(p).total)))
 g=act(g,0,{action:'reset'});act(g,0,{action:'start'});g.auto=false;for(const p of g.players){p.props=[];p.prop=null;if(p.third){delete p.third;p.choices=[];p.fam.pop()}}
 assert(g.players.slice(1).every(p=>p.bot&&p.fam.length))
 matches++
}
console.log('Full bot tests passed',matches,steps)
