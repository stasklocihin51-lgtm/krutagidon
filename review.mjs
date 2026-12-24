/** Run from the project root using node review.mjs (Node 22.13+). */
import assert from 'node:assert/strict'
import {act,view,fresh,join} from './app/engine.js'
import {isEvent,stats,score} from './app/data.js'

function active(v,n){
  const game=fresh(v)
  for(let i=0;i<n;i++) join(game,'Маг '+i,'seat-secret-'+i)
  assert.throws(()=>act(game,1,{action:'start'}))
  assert.throws(()=>act(game,1,{action:'leave',target:0}))
  assert.throws(()=>join(game,' мАг 0 ','dup'))
  act(game,0,{action:'start'});game.auto=false;for(const p of game.players)p.props=[]
  const assigned=game.players.flatMap(p=>p.choices)
  assert.equal(assigned.length,2*n)
  assert.equal(new Set(assigned).size,assigned.length)
  for(let i=0;i<n;i++){
    const snapshot=view(game,i)
    assert.equal(snapshot.players[i].choices.length,2)
    assert.ok(!JSON.stringify(snapshot).includes('seat-secret-'))
    for(let j=0;j<n;j++)if(i!==j){
      assert.deepEqual(snapshot.players[j].choices,[])
      assert.deepEqual(snapshot.players[j].hand,[0,0,0,0,0])
      assert.equal(snapshot.players[j].deck,5)
    }
    const card=game.players[i].choices[0]
    act(game,i,{action:'choose',card})
    assert.throws(()=>act(game,i,{action:'choose',card}))
  }
  assert.equal(game.phase,'game')
  assert.throws(()=>join(game,'Ещё один','extra'))
  return game
}
function allCards(game){
  const piles=['main','market','legend','legends','trash','events','magic','weak','special','revealed']
  const personal=['deck','hand','stay','fam','play','discard']
  const cards=[...piles.flatMap(k=>game[k]),...game.players.flatMap(p=>personal.flatMap(k=>p[k]))]
  assert.ok(cards.every(c=>isEvent(c)||stats[c]))
  return cards.sort((a,b)=>a-b)
}
for(const v of [1,2])for(let n=2;n<=5;n++){
  const g=active(v,n), cards=allCards(g), i=g.turn, j=(i+1)%n, p=g.players[i], other=g.players[j]
  assert.equal(g.deadPool,n*4)
  assert.equal(g.legend.length+g.legends.length+(v===2?g.trash.filter(c=>c>=1433&&c<=1439).length:0),v===1?11-n:40)
  if(v===1)assert.deepEqual(g.legends,[36167])
  assert.equal(g.toppings.length,g.market.length)
  assert.equal(g.magic.length,v===1?16:15)
  assert.equal(g.weak.length,g.magic.length)
  assert.throws(()=>act(g,j,{action:'play',zone:'hand',idx:0,card:other.hand[0]}))
  assert.throws(()=>act(g,j,{action:'buy',zone:'market',idx:0,card:g.market[0]}))
  assert.throws(()=>act(g,j,{action:'end'}))
  assert.throws(()=>act(g,i,{action:'buy',zone:'magic',idx:0,card:36005}))
  assert.throws(()=>act(g,1,{action:'reset'}))
  assert.deepEqual(allCards(g),cards)
  const secret=p.hand[0]
  act(g,i,{action:'move',zone:'hand',idx:0,card:secret,to:'hand',target:j})
  const seen=view(g,i)
  assert.equal(seen.log[0].card,undefined)
  assert.deepEqual(seen.players[j].hand,[0,0,0,0,0,0])
  assert.equal(other.hand.at(-1),secret)
  act(g,i,{action:'adjust',target:j,field:'hp',delta:-10})
  act(g,i,{action:'adjust',target:j,field:'hp',delta:-10})
  assert.equal(other.hp,20)
  assert.equal(other.dead,1)
  assert.equal(g.deadPool,4*n-1)
  assert.equal(g.trophy,i)
  act(g,i,{action:'adjust',field:'power',delta:10})
  act(g,i,{action:'buy',zone:'market',idx:0,card:g.market[0]})
  assert.equal(g.toppings.length,4)
  act(g,i,{action:'end'})
  assert.equal(g.turn,j)
  assert.equal(p.power,0)
  assert.equal(g.toppings.length,5)
  assert.equal(view(g,j).bank+g.players.reduce((s,p)=>s+p.chips,0)+g.toppings.reduce((a,b)=>a+b,0),40)
  while(g.events.length)act(g,j,{action:'event',card:g.events[0]})
  assert.deepEqual(allCards(g),cards)
  act(g,0,{action:'finish'})
  const scores=view(g,j).players.map(p=>score(p).total)
  assert.ok(scores.every(Number.isFinite))
  const lobby=act(g,0,{action:'reset'})
  assert.equal(lobby.phase,'lobby')
  assert.equal(lobby.players.length,n)
  assert.equal(lobby.players[0].token,'seat-secret-0')
}
console.log('PASS 8 tables: seats, privacy, turn order, deaths, chips, card conservation, scores, rematch.')
