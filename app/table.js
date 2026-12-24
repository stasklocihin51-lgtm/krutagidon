// Общий обработчик стола. store: где лежат комнаты (база на сервере или память браузера ведущего)
import {check,act,view,fresh,join,stepBot,botTurn} from './engine.js'
const reply=(obj,status=200)=>({obj,status})
// Кто давно не выходил на связь. Это знает только браузер ведущего: он один видит все запросы
const QUIET=20000
function absent(game,store){return game.players.flatMap((p,i)=>p.token&&!p.sub&&Date.now()-(store.seen.get(p.token)??store.since)>QUIET?[i]:[])}
export async function handle(b,store){
 try{
 let {code,token,action}=b
 check(typeof token==='string'&&/^[a-f0-9]{40}$/.test(token),'Нет ключа игрока')
 if(action==='create'){
  code=Array.from(crypto.getRandomValues(new Uint8Array(7)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('')
  let game=fresh(b.v===2?2:1);join(game,b.name,token)
  if(b.short===true)act(game,0,{action:'short'})
  if(b.practice===true){
   check(Number.isInteger(b.count)&&b.count>=1&&b.count<=4)
   for(let j=0;j<b.count;j++)act(game,0,{action:'addBot'})
   act(game,0,{action:'start'})
  }
  await store.add(code,JSON.stringify(game))
  return reply({code,rev:1,...view(game,0)})
 }
 check(typeof code==='string'&&/^[A-Z2-9]{7}$/.test(code),'Проверь код комнаты')
 for(let retry=0;retry<4;retry++){
  let row=await store.get(code)
  check(row,'Комната не найдена')
  let game=JSON.parse(row.body),rev=row.rev
  store.seen?.set(token,Date.now())
  const show=(game,rev,i)=>({code,rev,...store.seen?{away:absent(game,store)}:{},...view(game,i)})
  let i=game.players.findIndex(x=>(!x.bot||x.sub!==undefined)&&x.token===token)
  if(action==='join'&&i<0){join(game,b.name,token);i=game.players.findIndex(x=>x.token===token)}
  else{
   if(i<0)return reply({error:'Зайди в комнату по коду',missing:true},403)
   if(action==='sync'||action==='join'){
    if(action==='sync'&&botTurn(game)&&!game.paused&&Date.now()>=(game.botAt||0)){
     stepBot(game)
     game.lastActionRev=rev+1
     game.botAt=Date.now()+850
    }else return reply(b.rev===rev&&(!store.seen||String(b.away||'')===String(absent(game,store)))?{same:true}:show(game,rev,i))
   }else{
   game.lastActionRev??=rev
   const current=Number.isSafeInteger(b.rev)&&b.rev>=(game.lastActionRev??rev)&&b.rev<=rev
   if(!current&&!['chat','choose','prop','trait','sub','back'].includes(action))return reply({error:'Стол обновился. Повтори действие',state:show(game,rev,i)},409)
   const wasBot=botTurn(game),prevRound=game.round
   game=act(game,i,b)||game
   if(action!=='chat')game.lastActionRev=rev+1
   if(botTurn(game)&&(!wasBot||prevRound!==game.round||action==='pause'))game.botAt=Date.now()+700
   }
  }
  const saved=await store.save(code,rev,JSON.stringify(game))
  if(saved)return reply(action==='leave'&&i===b.target?{left:true}:show(game,rev+1,i))
 }
 return reply({error:'Повтори действие'},409)
 }catch(e){if(e.message.includes('D1')||e.message.includes('SQL')){console.error(e);return reply({error:'База комнат временно недоступна'},500)}return reply({error:e.message},400)}
}
