import decks from '../decks.json' with {type:'json'}
import {stats,isEvent,hasChip} from './data.js'
import {check,random,shuffle,normalize,note,draw,stock,finished} from './core.js'
import {autoAct,autoBot,publicPending,rollback,newFx,autoReply} from './rules1.js'
import './rules2.js'
import './rules3.js'
import {tokenText,propText,life} from './tokens.js'
export {check}
function fill(g,init=false){
 for(const [zone,pile,n] of [['market','main',5],['legends','legend',g.v===1?1:3]]){
  while(g[zone].length<n&&g[pile].length){
   let id=g[pile].pop()
   if(isEvent(id)){
    if(init)g.trash.push(id)
    else{g.events.push(id);note(g,id>=1433&&id<=1439?'Мегабеспредел!':'Беспредел!',id)}
    continue
   }
   g[zone].push(id)
   if(zone==='market'){
    g.toppings.push(0)
    if(hasChip(id))g.market.forEach((c,j)=>{if(hasChip(c)&&stock(g)>0)g.toppings[j]++})
   }else if(!init&&g.v===1)note(g,'Новая легенда. Примените групповую атаку',id)
  }
 }
}
export function fresh(v){return {v,phase:'lobby',players:[],log:[],chat:[],promo:false}}
/* ---------- бот вместо ушедшего игрока ----------
 sub:true  играет бот, место можно вернуть; sub:false  игрок уже вернулся, но текущий выбор ещё не закончен.
 Пока чей-то выбор не сделан, признак bot менять нельзя: движок проигрывает ход заново и ответы сместятся */
function seat(g,t,change){for(const list of [g.players,g.pending?.base.players])if(list)Object.assign(list[t],change)}
function subs(g){
 while(g.pending&&g.players[g.pending.q.who].sub)autoReply(g)
 if(!g.pending)for(const p of g.players)if(p.sub)p.bot=true;else if(p.sub===false){delete p.sub;delete p.bot}
}
function pickFor(g,p){
 if(p.props.length)pickProp(p,p.props[random(p.props.length)])
 if(p.choices.length)pickFam(g,p,p.choices[random(p.choices.length)])
 ready(g)
}
export function join(g,name,token){
 check(typeof name==='string'&&name.trim().length>0&&name.length<=18,'Укажи имя длиной до 18 знаков')
 name=name.trim()
 const same=p=>p.name.toLowerCase()===name.toLowerCase()
 if(g.phase!=='lobby'){
  // Войти посреди партии можно только на место, за которое сейчас играет бот
  const seats=g.players.filter(p=>p.sub),q=seats.find(same)||seats[0]
  check(q,'Партия уже идёт. Чтобы пустить тебя за стол, ведущий может нажать на имя ушедшего игрока и посадить вместо него бота')
  check(!g.players.some(p=>p!==q&&same(p)),'Такое имя уже занято')
  note(g,name+' садится за стол'+(same(q)?'':' вместо игрока '+q.name))
  seat(g,g.players.indexOf(q),{name,token,sub:false});subs(g);return
 }
 check(g.players.length<5,'Все пять мест заняты')
 check(!g.players.some(same),'Такое имя уже занято')
 g.players.push({name,token});note(g,name+' за столом')
}
// Короткая партия: меньше жетонов смерти и легенд, остальные правила те же
// (числа подобраны прогонами ботов: партия короче примерно на треть)
const SHORT={dead:n=>Math.ceil(1.5*n),legends1:2,legends2:n=>6+n}
function start(g){
 const n=g.players.length,one=g.v===1
 check(n>=2,'Нужен ещё хотя бы один игрок')
 const ids=(all,s)=>shuffle(Object.keys(all).filter(id=>id.startsWith(s))),props=ids(propText,one?'pa':'pb')
 const dead=g.short?SHORT.dead(n):n*4
 let fam=shuffle([...decks[one?151:10],...g.promo?decks[one?123:5]:[]])
 Object.assign(g,{phase:'choose',auto:true,pending:null,fix:null,turn:g.players.some(p=>p.bot)?0:random(n),round:1,trophy:-1,city:-1,deadPool:dead,tokens:ids(tokenText,one?'ta':'tb').slice(0,dead),due:[],main:shuffle(decks[one?149:8]),legend:one?[...shuffle(decks[150].filter(x=>x!==36167)).slice(0,g.short?SHORT.legends1:10-n),36167]:g.short?shuffle([...shuffle(decks[9].filter(x=>!isEvent(x))).slice(0,SHORT.legends2(n)),...shuffle(decks[9].filter(isEvent)).slice(0,2)]):shuffle(decks[9]),magic:Array(one?16:15).fill(36005),weak:Array(one?16:15).fill(36000),market:[],legends:[],events:[],toppings:[],trash:[],revealed:[],special:one?[]:g.promo?[36002,1518]:[36002]})
 for(const p of g.players){
  Object.assign(p,{choices:fam.splice(0,2),fam:[],hp:20,chips:0,power:0,loser:false,bonus:0,dead:0,hand:[],deck:shuffle([...Array(6).fill(36001),one?36006:36004,36003,36003,36003]),discard:[],play:[],stay:[],tokens:[],prop:null,extra:[],props:props.splice(0,one&&n===5?1:2),trait:'',limit:5,fx:newFx()})
  draw(p,5)
 }
 g.spare=fam
 for(const p of g.players)if(p.bot){pickProp(p,p.props[random(p.props.length)]);if(!p.third)pickFam(g,p,p.choices[random(2)])}
 fill(g,true);note(g,'Выберите колдунское свойство и фамильяра')
}
// Свойство «оставь обоих фамильяров и выбери третьего» ждёт, пока выберут остальные
function pickProp(p,id){p.prop=id;p.props=[];if(id==='pb1'){p.fam=p.choices;p.choices=[];p.third=true}}
function pickFam(g,p,c){
 if(p.third){g.spare.splice(g.spare.indexOf(c),1);p.fam.push(c);delete p.third}
 else{g.spare?.push(...p.choices.filter(x=>x!==c));p.fam=[c]}
 p.choices=[]
}
function ready(g){
 if(g.players.some(p=>p.props?.length||!p.fam.length))return
 const p=g.players.find(p=>p.third)
 if(p){p.choices=g.spare.slice();if(!p.bot)return;pickFam(g,p,p.choices[random(p.choices.length)])}
 delete g.spare
 g.players.forEach((p,i)=>{
  p.board=p.fam[0];p.hp=life(p)
  if(p.prop==='pb8'){g.trophy=i;g.turn=i}
  if(p.prop==='pb7'&&g.special.includes(36002)){
   const all=[...p.deck,...p.hand];all[all.indexOf(36001)]=36002;g.special[g.special.indexOf(36002)]=36001
   p.deck=shuffle(all);p.hand=[];draw(p,5)
  }
 })
 g.phase='game';note(g,'Первый ход • '+g.players[g.turn].name)
}
// Кого ждём на выборе свойства и фамильяра
function waiting(g){const all=g.players.map((_,i)=>i),slow=all.filter(i=>g.players[i].props?.length||!g.players[i].fam.length);return slow.length?slow:all.filter(i=>g.players[i].third)}
export function view(g,me){
 normalize(g)
 let {main,legend,players,pending,logSeq,tokens,due,spare,...rest}=g
 return {...rest,...g.phase==='choose'?{wait:waiting(g)}:{},pending:publicPending(g,me),main:main?.length,legend:legend?.length,me,bank:main?stock(g):0,players:players.map(({token,hand,deck,choices,props,third,...p},i)=>({...p,...g.phase==='choose'&&i!==me?{prop:null}:{},props:i===me?props||[]:[],third:i===me&&!!third,choices:i===me?choices:[],hand:i===me||g.phase==='score'?hand:hand?.map(()=>0),deck:g.phase==='score'?deck:deck?.length}))}
}
export function act(g,i,b){const next=perform(g,i,b);subs(next||g);return next}
function perform(g,i,b){
 let {action:a,target:t=i,zone:z,idx:k,card:c,to,delta:d,field:f}=b
 const p=g.players[i],q=g.players[t],host=i===0,mine=g.turn===i
 check(p&&Number.isInteger(t)&&q)
 const say=(s,id)=>note(g,p.name+' · '+s,id)
 if(a==='chat'){check(!p.bot&&typeof b.text==='string'&&b.text.trim()&&b.text.length<=200);const message=b.text.trim();note(g,p.name+' · '+message,undefined,{author:p.name,message});return}
 if(a==='reset'){check(host);let n=fresh(g.v);n.promo=g.promo;if(g.short)n.short=true;n.chat=g.chat.slice();n.log=n.chat.slice();n.players=g.players.map(({name,token,bot,sub})=>({name,token,bot:sub===undefined?bot:undefined}));return n}
 if(a==='sub'){
  check(host&&t>0&&!q.bot&&!q.sub&&['choose','game'].includes(g.phase));seat(g,t,{sub:true})
  if(g.fix?.need.includes(t))g.fix=null
  note(g,'За игрока '+q.name+' теперь играет бот');if(g.phase==='choose'){q.bot=true;pickFor(g,q)}return
 }
 if(a==='back'){check((host||t===i)&&q.sub);seat(g,t,{sub:false});note(g,q.name+' возвращается в игру');return}
 check(!p.sub,'Сейчас за тебя играет бот. Нажми «Вернуться в игру»')
 if(g.phase==='lobby'){
  if(a==='promo'){check(host);g.promo=!g.promo}
  else if(a==='short'){check(host);g.short=!g.short}
  else if(a==='addBot'){
   check(host);check(g.players.length<5,'Все пять мест заняты')
   const name=['Пирокс','Хмырь','Моргала','Кекс','Искра','Мрак'].find(n=>!g.players.some(x=>x.name.toLowerCase()===n.toLowerCase()))
   join(g,name,null);g.players.at(-1).bot=true
  }
  else if(a==='start'){check(host);start(g)}
  else if(a==='leave'){check(t>0&&(host||t===i));g.players.splice(t,1);note(g,q.name+' покидает стол')}
  else check(false)
  return
 }
 if(g.phase==='choose'){
  if(a==='prop'){check(p.props?.includes(c));pickProp(p,c);say('колдунское свойство выбрано')}
  else{check(a==='choose');check(!p.props?.length,'Сначала выбери колдунское свойство');check(p.choices.includes(c));pickFam(g,p,c);say('фамильяр выбран',c)}
  ready(g);return
 }
 if(a==='adjust'&&f==='bonus'){check((t===i||host)&&Number.isInteger(d)&&Math.abs(d)<=10);q.bonus+=d;say('поправка ПО у '+q.name+' '+(d>0?'+':'')+d);return}
 if(a==='resume'){check(host&&g.phase==='score');g.phase='game';delete g.winner;delete g.over;return}
 check(g.phase==='game')
 if(a==='pause'){check(host&&g.players.some(x=>x.bot));g.paused=!g.paused;say(g.paused?'боты на паузе':'боты продолжают игру');return}
 if(a==='finish'){check(host);rollback(g);g.fix=null;g.phase='score';g.over='Ведущий завершил партию';note(g,'Подсчёт очков');return}
 if(g.auto&&a!=='trait')return autoAct(g,i,b)
 if(a==='end'){
  check(mine||host&&b.force,'Сейчас ход другого игрока')
  check(!g.events.length||host&&b.force,'Сначала разберите события')
  g.botStage=0;let u=g.players[g.turn]
  u.discard.push(...u.hand,...u.play);u.hand=[];u.play=[];u.power=0
  let prize=g.trophy===g.turn
  draw(u,u.limit+Number(prize&&g.v===1))
  if(prize&&g.v===2&&stock(g)>0)u.chips++
  if(prize&&g.v===1&&u.bot&&u.hand.length>u.limit){
   const lowest=u.hand.map(c=>stats[c]?.power||0)
   u.discard.push(...u.hand.splice(lowest.indexOf(Math.min(...lowest)),1))
  }else if(prize&&g.v===1)note(g,u.name+' сбрасывает одну карту за приз')
  g.over=finished(g);if(g.over){g.phase='score';note(g,g.over+'. Подсчёт очков');return}
  delete g.over
  g.turn=(g.turn+1)%g.players.length;g.round++;note(g,'Ход '+g.round+' · '+g.players[g.turn].name);fill(g);return
 }
 if(a==='wand'){
  check(mine&&t!==i&&(c===1422||g.players.some(x=>x.bot))&&z==='hand'&&Number.isInteger(k)&&p.hand[k]===c&&[36004,36006,1422].includes(c))
  check(g.deadPool>0,'Жетоны кончились')
  act(g,i,{action:'play',zone:'hand',idx:k,card:c});wand(g,i,t,c);return
 }
 if(a==='adjust'){
  check(Number.isInteger(d)&&[1,2,3,5,10].includes(Math.abs(d))&&['hp','power','chips','dead','limit'].includes(f))
  check(t===i||mine||host)
  let v=q[f]+d
  if(f==='hp'){
   v=Math.min(q.loser?15:25,v)
   if(v<=0){check(g.deadPool>0,'Жетоны кончились');q.dead++;g.deadPool--;v=q.loser?15:20;if(t!==i)g.trophy=i;note(g,q.name+' получает жетон и воскресает')}
  }
  if(f==='chips')check(g.v===2&&d<=stock(g),'Не хватает чипсин')
  if(f==='dead'){check(d<=g.deadPool);g.deadPool-=d}
  if(f==='limit')check(v>=1&&v<=12)
  check(v>=0&&v<=999)
  q[f]=v;say(q.name+' · '+({power:'мощь',chips:'чипсины',hp:'жизни',dead:'жетоны',limit:'лимит руки'})[f]+' '+v);return
 }
 if(a==='trait'){check(typeof b.text==='string'&&b.text.length<=90);p.trait=b.text.trim();say('обновлено свойство');return}
 if(a==='loser'){check(g.v===2&&(t===i||mine||host));q.loser=!q.loser;if(q.loser)q.hp=Math.min(q.hp,15);say(q.name+(q.loser?' получает жетон лошары':' сдаёт жетон лошары'));return}
 if(a==='trophy'||a==='city'){check((mine||host)&&(a==='trophy'||g.v===1));g[a]=g[a]===t?-1:t;say((a==='trophy'?'Приз':'Р’льех')+' · '+(g[a]<0?'на столе':q.name));return}
 if(a==='draw'){check(t===i&&p.deck.length+p.discard.length>0,'Колода пуста');draw(p,1);say('берёт карту');return}
 if(a==='reveal'){
  check(mine||i===t&&z==='deck')
  let pile=z==='deck'?q.deck:z==='main'?g.main:z==='legend'?g.legend:null
  if(z==='deck'&&!pile.length){q.deck=shuffle(q.discard);q.discard=[];pile=q.deck}
  check(pile?.length,'Колода пуста');let id=pile.pop();g.revealed.push(id);say('вскрыта карта · '+(z==='deck'?q.name:z==='main'?'основная колода':'легенды'),id);return
 }
 if(a==='event'){check(mine&&g.events.length&&g.events[0]===c);g.trash.push(g.events.shift());say('событие разыграно',c);return}
 if(a==='fill'){check(mine);fill(g);say('пополнение барахолки');return}
 const personal=['hand','discard','play','stay','fam'].includes(z)
 check(personal||['market','legends','weak','magic','trash','revealed','special'].includes(z))
 let src=personal?p[z]:g[z]
 check(Number.isInteger(k)&&src[k]===c&&Number.isInteger(c),'Карта уже перемещена')
 function take(){
  src.splice(k,1)
  if(z==='market')q.chips+=g.toppings.splice(k,1)[0]
 }
 if(a==='buy'){
  check(stats[c])
  check(mine&&i===t&&['market','legends','magic','fam'].includes(z))
  let cost=stats[c].cost, chips=b.chips||0
  check(Number.isInteger(chips)&&chips>=0&&chips<=cost&&chips<=p.chips&&(!chips||z==='legends'&&g.v===2))
  check(p.power>=cost-chips,'Недостаточно мощи')
  p.power-=cost-chips;p.chips-=chips;take();p.discard.push(c);say('покупка за '+cost,c);return
 }
 if(a==='play'){
  check(mine&&z==='hand'&&stats[c]);take();p.play.push(c);let power=b.alt?0:stats[c].power;p.power+=power;say('розыгрыш'+(power?' · +'+power+' мощи':''),c);return
 }
 check(a==='move'&&(personal||mine||z==='weak'&&i===t))
 check(['deck','hand','stay','play','discard','trash','main','legend','revealed','bottom','market','legends'].includes(to))
 if(isEvent(c))check(['trash','main','legend','revealed'].includes(to),'Событие нельзя добавить в личную колоду или на барахолку')
 if(to==='market'||to==='legends')check(mine&&g[to].length<(to==='market'?5:g.v===1?1:3))
 if(to==='main'||to==='legend')check(mine)
 take()
 if(to==='bottom')q.deck.unshift(c)
 else if(['trash','main','legend','revealed','market','legends'].includes(to)){g[to].push(c);if(to==='market')g.toppings.push(0)}
 else q[to].push(c)
 let label={hand:'рука',deck:'верх колоды',bottom:'низ колоды',discard:'сброс',stay:'постоянки',play:'сыграно',trash:'уничтожено',main:'основная колода',legend:'колода легенд',revealed:'открыто',market:'барахолка',legends:'легенды'}[to]
 say((['deck','hand','stay','play','discard','bottom'].includes(to)?q.name+' · ':'')+label,z==='hand'&&['hand','deck','bottom'].includes(to)?undefined:c)
}

// Bots use only public zones and their own hand. Step boundaries are persisted in the room.
function hurt(g,i,target,amount,card){
 const p=g.players[target]
 if(!g.deadPool||amount<=0)return false
 p.hp-=amount
 note(g,g.players[i].name+' → '+p.name+' · урон '+amount,card)
 if(p.hp>0)return false
 p.dead++;g.deadPool--;p.hp=p.loser?15:20
 if(target!==i)g.trophy=i
 note(g,p.name+' получает жетон и воскресает')
 return true
}
function wand(g,i,target,id){
 if(!hurt(g,i,target,1,id))return
 if(id===1422){g.winner=i;g.phase='score';g.botStage=0;note(g,g.players[i].name+' побеждает, добив '+g.players[target].name+' Палочкой-ушаталочкой',id);return}
 const p=g.players[i]
 if(id===36006)draw(p,2)
 if(id===36004)p.chips+=Math.min(3,stock(g))
}
const hits={36102:6,36104:5,36123:10,36133:3,36142:4,36166:4,1200:6,1207:4,1214:4,1217:7,1250:5,1252:2}
const allHits={36112:7,36167:1,1208:3,1209:7,1221:5}
const draws={36102:1,36105:1,36106:1,36117:1,36122:1,36123:1,36129:1,36148:2,36158:3,36167:1,36168:1,1201:1,1204:2,1213:1,1219:2,1236:1,1240:1,1400:2,1406:3,1407:2,1414:2,1417:2,1426:1}
function botPlay(g,i){
 const p=g.players[i],n=g.players.length
 const enemies=shuffle(g.players.map((_,j)=>j).filter(j=>j!==i)).sort((a,b)=>g.players[a].hp-g.players[b].hp)
 const neighbors=[...new Set([(i+1)%n,(i+n-1)%n])]
 const weak=t=>{if(g.weak.length)g.players[t].discard.push(g.weak.pop())}
 const heal=x=>p.hp=Math.min(p.loser?15:25,p.hp+x)
 const chips=x=>p.chips+=Math.min(stock(g),x)
 while(g.events.length){
  const c=g.events.shift();g.trash.push(c)
  note(g,'Тренировка · эффект события пропущен',c)
 }
 p.power+=p.stay.filter(c=>[1231,1232,1255].includes(c)).length
 let guard=0
 while(p.hand.length&&guard++<50){
  let idx=p.hand.findIndex(c=>draws[c])
  if(idx<0)idx=p.hand.findIndex(c=>c!==36169)
  if(idx<0)idx=0
  const c=p.hand[idx]
  if(isEvent(c)||!stats[c]){g.trash.push(...p.hand.splice(idx,1));continue}
  act(g,i,{action:'play',zone:'hand',card:c,idx})
  const t=c===36102?neighbors[0]:enemies[0]
  if(draws[c])draw(p,draws[c])
  if(c===36101){if(p.dead>=3)draw(p,3);else p.power+=2}
  if(c===36124)p.power=Math.max(0,p.power-p.dead)
  if(c===36139)p.power+=p.dead
  if(c===36169)p.power*=2
  if([36004,36006].includes(c))wand(g,i,t,c)
  if(c===36002)hurt(g,i,t,1)
  if(c===36118||c===36122)heal(2)
  if(c===36126)heal(3)
  if(c===36158)hurt(g,i,i,3)
  if(c===36118)for(const j of enemies)if(g.players[j].hp<p.hp)hurt(g,i,j,5)
  if(c===36131||c===1236)for(const j of neighbors)hurt(g,i,j,c===36131?5:7)
  if(c===1420)for(const j of neighbors)hurt(g,i,j,10)
  if(c===1421)for(let k=0;k<4;k++)if(hurt(g,i,t,7))p.power+=3
  if(hits[c]){
   const killed=hurt(g,i,t,hits[c])
   if(c===1250&&killed){g.players[t].loser=true;g.players[t].hp=15}
  }
  if(allHits[c])for(const j of enemies)hurt(g,i,j,allHits[c])
  if(c===36133||c===36160)weak(t)
  if(c===1206)weak(neighbors[0])
  if(c===36149)enemies.forEach(weak)
  if(c===1207)heal(4)
  if(c===1213)draw(g.players[t],1)
  if(c===1218)chips(g.players.filter(x=>x.loser).length)
  if(c===1240)p.power+=p.stay.length
  if(c>=1242&&c<=1246)chips(p.dead+p.stay.filter(x=>x>=1242&&x<=1246).length)
  if(c===1249)p.power+=2*p.dead
  if(c===1251&&p.chips){p.chips--;hurt(g,i,t,10)}
  if(c===1252){const amount=Math.min(2,g.players[t].chips);g.players[t].chips-=amount;chips(2)}
  if(c===1256)p.limit=Math.min(12,p.limit+1)
  if([1231,1232,1255,1256,1242,1243,1244,1245,1246].includes(c))p.stay.push(p.play.pop())
 }
 note(g,p.name+' · на покупку '+p.power+' мощи')
}
function botShop(g,i){
 const p=g.players[i]
 for(let attempt=0;attempt<15;attempt++){
  const offers=[]
  for(const zone of ['legends','market','magic','fam']){
   const list=zone==='fam'?p.fam:zone==='magic'?g.magic.slice(0,1):g[zone]
   list.forEach((card,idx)=>{
    const s=stats[card]
    if(!s||!s.cost)return
    const chips=Math.max(0,s.cost-p.power)
    if(chips&&(zone!=='legends'||chips>p.chips))return
    const value=(s.vp||0)*2+s.power*1.6+(draws[card]||0)*2.1+(hits[card]||0)*0.45+(allHits[card]||0)*0.75+s.cost*.25+(zone==='legends'?8:0)+(zone==='market'?g.toppings[idx]*1.3:0)
    offers.push({zone,idx,card,chips,value})
   })
  }
  if(!offers.length)break
  const best=offers.sort((a,b)=>b.value-a.value)[0]
  act(g,i,{action:'buy',...best})
  if(best.card===1255)for(let k=0;k<2&&g.weak.length;k++)p.discard.push(g.weak.pop())
  if(p.play.includes(36105))hurt(g,i,(i+1)%g.players.length,stats[best.card].cost)
 }
}
export function botTurn(g){return !!(g.phase==='game'&&!g.pending&&g.players[g.turn]?.bot)}
export function stepBot(g){
 check(botTurn(g)&&!g.paused)
 if(g.auto)return autoBot(g)
 const i=g.turn
 if(!g.botStage){botPlay(g,i);g.botStage=1}
 else if(g.botStage===1){botShop(g,i);g.botStage=2}
 else act(g,i,{action:'end'})
}
