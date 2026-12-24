import {act,view,fresh,join} from './app/engine.js'
import {stats,isEvent,score} from './app/data.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import decks from './decks.json' with {type:'json'}
for(let c of Object.values(decks).flat()){assert(fs.existsSync('public/c/'+c+'.webp'));assert(isEvent(c)||stats[c],c)}
for(let v of [1,2])for(let n=2;n<=5;n++)for(let r=0;r<20;r++){
 let g=fresh(v)
 for(let i=0;i<n;i++)join(g,'name'+i,'tok'+i)
 if(n===5)assert.throws(()=>join(g,'new','six'))
 act(g,0,{action:'start'});g.auto=false;for(const p of g.players)p.props=[]
 assert.equal(g.market.length,5);assert(!g.market.some(isEvent));assert.equal(g.legends.length,v===1?1:3)
 if(v===1)assert.equal(g.legends[0],36167)
 for(let i=0;i<n;i++)act(g,i,{action:'choose',card:g.players[i].choices[0]})
 assert.equal(g.phase,'game')
 for(let turn=0;turn<40&&g.phase==='game';turn++){
  let i=g.turn,p=g.players[i],j=(i+1)%n
  assert(!/tok\d/.test(JSON.stringify(view(g,j))));assert(view(g,j).players[i].hand.every(c=>!c));assert.throws(()=>act(g,j,{action:'end'}))
  while(g.events.length)act(g,i,{action:'event',card:g.events[0]})
  while(p.hand.length)act(g,i,{action:'play',zone:'hand',idx:0,card:p.hand[0]})
  act(g,i,{action:'adjust',delta:10,field:'power'})
  act(g,i,{action:'buy',zone:'market',idx:0,card:g.market[0]})
  act(g,i,{action:'end'});assert.equal(p.hand.length,5);assert(Number.isFinite(score(p).total))
 }
}
console.log('Both editions tested • 160 matches')
