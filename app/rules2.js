// Автоматические правила «Крутагидона 2: Чипсихоз». Эффекты написаны по текстам карт и книге правил.
// Файл только дополняет таблицы общего движка из rules1.js.
import {random,shuffle,note,draw,stock} from './core.js'
import {stats,isEvent,isLegend} from './data.js'
import {names} from './cards1.js'
import {isType,isWand,kind2,under,bones,beasts,count,cap} from './cards2.js'
import {WEAK,nm,cost,worth,foes,ring,side,all,one,ask,choosePlayer,chooseCard,pull,heal,hit,token,gain,weak,destroy,trash,top,attack,attacks,effects,events,event,mass,guards,uses,after,offer,circus,playCard,dropCards,dropStay,drawN,damageEach,damageOne,fillLegends,pickToken,loseToken,giveToken,poolToken,applyToken} from './rules1.js'
import {tokenText,LASTING,has} from './tokens.js'

export function chips(g,i,n){const p=g.players[i],k=Math.min(n,stock(g));if(k>0){p.chips+=k;note(g,p.name+' · +'+k+' '+(k===1?'чипсина':k<5?'чипсины':'чипсин'))}return Math.max(0,k)}
export function shame(g,t){const p=g.players[t];if(p.loser)return;p.loser=true;p.hp=Math.min(p.hp,15);note(g,p.name+' становится лошарой');circus(g,t)}
export function normal(g,t){const p=g.players[t];if(!p.loser)return;p.loser=false;note(g,p.name+' больше не лошара')}
// Убийство без урона: жизни не накручиваются и мощь за урон не идёт
function slay(g,t,ctx){return hit(g,t,g.players[t].hp,{...ctx,src:null})}
function lower(g,t,n,card){const p=g.players[t];if(p.hp>n){p.hp=n;note(g,p.name+' · осталось '+n+' жизней',card)}}
const anyone=(g,i)=>[...foes(g,i),i]
const wand=(g,i)=>2*count(g.players[i].stay,1257)+(has(g.players[i],'tb3')?4:0)+(g.players[i].prop==='pb7'?1:0)
const yesno=(yes,no='Нет',w=1)=>[{label:yes,w},{label:no}]
export const sure=function*(g,who,card,text,yes='Да',no='Нет',w=1){return (yield* ask(g,{who,card,text,options:yesno(yes,no,w)}))===0}
function* burn(g,i,card,zones,{must=false,filter,text='Уничтожить карту?'}={}){
 const o=yield* chooseCard(g,i,text,card,zones,{skip:must?undefined:'Не уничтожать',filter})
 if(!o)return false
 yield* trash(g,i,pull(g.players[i],o));return true
}
// Карта соперника после розыгрыша возвращается в его сброс
export function giveBack(g,i,t,c){const p=g.players[i];for(const z of ['play','stay']){const k=p[z].lastIndexOf(c);if(k>=0){g.players[t].discard.push(...p[z].splice(k,1));return true}}return false}

/* ---------- атаки ---------- */
// Выбранный враг или колдун, заданный урон и продолжение
const strike=(card,n,{list=foes,then,extra=()=>0}={})=>function*(g,i,self){
 const m=(typeof n==='function'?n(g,i):n)+extra(g,i),[t]=yield* one(g,i,self,card,m,list(g,i))
 if(t<0)return
 const r=yield* attack(g,i,[t],card,m,function*(x,ctx){const dead=hit(g,x,m,ctx);if(then)yield* then(g,i,x,dead,ctx)},{self:self||t===i})
 return {...r,t}
}
const spray=(card,n,who=all)=>function*(g,i,self){const m=n(g,i);if(m>0)yield* attack(g,i,who(g,i,self),card,m,function*(t,x){hit(g,t,m,x)},{self})}
const sticks=(card,n,who)=>function*(g,i,self){yield* attack(g,i,yield* who(g,i,self),card,0,function*(t){yield* weak(g,t,n)},{self})}
Object.assign(attacks,{
 36004:strike(36004,1,{list:anyone,extra:wand,then:function*(g,i,t,dead,ctx){if(dead&&!ctx.back)chips(g,i,3)}}),
 36002:strike(36002,1,{list:anyone,extra:wand,then:function*(g,i,t,dead,ctx){
  if(!dead||ctx.back||t===i)return
  for(let k=0;k<2;k++){const o=yield* chooseCard(g,i,'Передать карту из своего сброса на руку · '+nm(g,t)+'?',36002,['discard'],{skip:'Хватит'});if(!o)break;g.players[t].hand.push(pull(g.players[i],o))}
 }}),
 1200:damageOne(6)(1200),1208:damageEach(3)(1208),1209:damageEach(7)(1209),1221:damageEach(5)(1221),1406:damageEach(20)(1406),
 1206:sticks(1206,1,function*(g,i,self){return yield* one(g,i,self,1206,0,side(g,i))}),
 1207:function*(g,i,self){const r=yield* strike(1207,4)(g,i,self);if(r)heal(g,i,r.dealt)},
 1211:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,1211),1211,0,function*(t,x){if(!g.legend.length)return;const c=g.legend.pop();g.trash.push(c);note(g,nm(g,t)+' уничтожает верхнюю карту колоды легенд',c);hit(g,t,cost(c),x)},{self})},
 1214:strike(1214,4,{list:anyone,then:function*(g,i,t){yield* dropCards(g,t,1,1214)}}),
 1217:function*(g,i,self){const r=yield* strike(1217,7)(g,i,self);if(r?.safe.length)draw(g.players[i],1)},
 1223:strike(1223,(g,i)=>Math.max(6,...under(g.players[i]).map(cost))),
 1236:function*(g,i,self){yield* attack(g,i,self?[i]:side(g,i),1236,7,function*(t,x){hit(g,t,7,x)},{self})},
 1250:strike(1250,5,{list:anyone,extra:wand,then:function*(g,i,t,dead){if(dead)shame(g,t)}}),
 1251:function*(g,i,self){const p=g.players[i];if(!p.chips||!(yield* sure(g,i,1251,'Потратить 1 чипсину на атаку в '+(10+wand(g,i))+' урона?','Потратить чипсину')))return;p.chips--;yield* strike(1251,10,{list:anyone,extra:wand})(g,i,self)},
 1252:function*(g,i,self){
  const r=yield* strike(1252,2,{extra:wand})(g,i,self);if(!r?.dealt)return
  const v=g.players[r.t],can=Math.min(v.chips,r.dealt),free=Math.min(stock(g),r.dealt)
  if(r.t===i||!can){chips(g,i,free);return}
  if((yield* ask(g,{who:i,card:1252,text:'Откуда взять чипсины?',options:[{label:'Украсть у '+v.name+' · '+can,w:can+.5},{label:'Из запаса · '+free,w:free}]})))chips(g,i,free)
  else{v.chips-=can;g.players[i].chips+=can;note(g,nm(g,i)+' крадёт чипсины · '+can)}
 },
 1400:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,1400,0,anyone(g,i)),1400,0,function*(t){shame(g,t)},{self});g.players[i].power+=g.players.filter(p=>p.loser).length},
 1403:function*(g,i,self){
  const n=g.players.length,m=10+wand(g,i),[first]=yield* one(g,i,self,1403,m,side(g,i))
  const step=first===(i+1)%n?1:n-1
  for(let t=first;;t=(t+step)%n){
   const r=yield* attack(g,i,[t],1403,m,function*(x,ctx){hit(g,x,m,ctx)},{self})
   if(!r.kills.includes(t)||self||(t+step)%n===i)break
  }
 },
 1404:function*(g,i,self){
  if(self)return
  const options=[...foes(g,i).map(t=>({player:t,label:nm(g,t),w:g.players[t].hp-g.players[i].hp})),{label:'Ни с кем',w:0}]
  const t=options[yield* ask(g,{who:i,card:1404,text:'Венерина маголовка: с кем меняться?',options})].player
  if(t==null)return
  yield* attack(g,i,[t],1404,0,function*(x){
   const a=g.players[i],b=g.players[t],k=yield* ask(g,{who:i,card:1404,text:'Чем меняться?',options:[{label:'Жизнями',w:b.hp-a.hp},...a.loser!==b.loser?[{label:'Статусом лошары',w:a.loser?6:-6},{label:'Жизнями и статусом',w:b.hp-a.hp+(a.loser?6:-6)}]:[],{label:'Не меняться',w:0}]})
   const n=a.loser!==b.loser?4:2
   if(k===n-1)return
   if(k!==1)[a.hp,b.hp]=[b.hp,a.hp]
   if(k)[a.loser,b.loser]=[b.loser,a.loser]
   for(const p of [a,b])p.hp=Math.min(p.hp,cap(p))
   circus(g,i);note(g,a.name+' и '+b.name+' меняются: '+['жизни','статус лошары','жизни и статус'][k],1404)
  })
 },
 1409:function*(g,i,self){if(!g.legends.length)return;const c=g.legends.splice(random(g.legends.length),1)[0];g.trash.push(c);note(g,nm(g,i)+' уничтожает случайную легенду',c);yield* spray(1409,()=>cost(c))(g,i,self)},
 1411:function*(g,i,self){const p=g.players[i];if(self||!p.dead)return;yield* attack(g,i,yield* one(g,i,self,1411),1411,0,function*(t){if(!p.dead||t===i)return;const id=yield* pickToken(g,i,i,'Какой жетон отдать · '+nm(g,t)+'?',1411);loseToken(g,i,id);giveToken(g,t,id);note(g,p.name+' отдаёт жетон дохлого колдуна · '+nm(g,t),1411)})},
 1413:function*(g,i,self){
  if(self)return
  yield* attack(g,i,yield* one(g,i,self,1413),1413,0,function*(t){
   if(t===i)return
   const p=g.players[i],q=g.players[t],four=[];for(let k=0;k<4;k++){const c=top(g,t);if(c!=null)four.push(c)}
   if(!four.length)return
   note(g,q.name+' раскрывает: '+four.map(c=>names[c]).join(', '),four[0])
   const k=yield* ask(g,{who:i,card:1413,show:true,text:'Какую карту сыграть?',options:four.map(c=>({card:c,label:names[c],w:c===1413?-9:worth(c)}))}),c=four.splice(k,1)[0]
   q.discard.push(...four)
   yield* playCard(g,i,c);yield* offer(g,i,c)
   if(giveBack(g,i,t,c))p.fx.ghost.push(c)
  })
 },
 1415:function*(g,i,self){yield* attack(g,i,all(g,i,self),1415,0,function*(t,x){const p=g.players[t];let sum=0;for(let k=0;k<2&&p.hand.length;k++){const c=p.hand.splice(random(p.hand.length),1)[0];p.discard.push(c);sum+=cost(c);note(g,p.name+' сбрасывает случайную карту',c)}hit(g,t,sum,x)},{sure:true,self})},
 1416:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,1416,99),1416,99,function*(t,x){slay(g,t,x)},{self,pick:self?null:i})},
 1418:sticks(1418,2,function*(g,i,self){return all(g,i,self)}),
 1419:spray(1419,(g,i)=>4*bones(g.players[i])),1420:spray(1420,()=>10,(g,i,self)=>self?[i]:side(g,i)),
 1421:function*(g,i,self){for(let k=0;k<4;k++){const r=yield* strike(1421,7,{list:anyone,extra:wand})(g,i,self);g.players[i].power+=3*(r?.kills.length||0)}},
 1422:strike(1422,1,{extra:wand,then:function*(g,i,t,dead,ctx){if(dead&&!ctx.back&&t!==i&&g.phase==='game'){g.winner=i;g.phase='score';note(g,nm(g,i)+' побеждает, добив '+nm(g,t)+' Палочкой-ушаталочкой',1422)}}}),
 1428:strike(1428,7,{list:anyone,extra:wand,then:function*(g,i,t,dead,ctx){
  if(!dead||ctx.back||t===i)return
  const p=g.players[i],from=[['hand','С руки'],['discard','Из сброса']].map(([z,label])=>({z,label,n:Math.min(3,count(p[z],WEAK))})).concat({z:null,label:'Из стопки',n:Math.min(3,g.weak.length)}).filter(o=>o.n)
  if(!from.length)return
  const k=yield* ask(g,{who:i,card:1428,text:'Дать вялые палочки · '+nm(g,t),options:[...from.map(o=>({label:o.label+' · до '+o.n,w:o.n+(o.z?.1:0)})),{label:'Не давать'}]})
  if(k===from.length)return
  const {z,n}=from[k],amount=n-(yield* ask(g,{who:i,card:1428,text:'Сколько палочек дать?',options:Array.from({length:n},(_,j)=>({label:String(n-j),w:n-j}))}))
  for(let j=0;j<amount;j++)if(z){p[z].splice(p[z].indexOf(WEAK),1);yield* gain(g,t,WEAK)}else yield* weak(g,t)
 }}),
 1431:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,1431),1431,0,function*(t){for(let k=0;k<2;k++)token(g,t);note(g,nm(g,t)+' получает жетоны дохлых колдунов',1431)},{self,noBack:true})},
 1510:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,1510),1510,0,function*(t){g.players[t].less=(g.players[t].less||0)+1;note(g,nm(g,t)+' возьмёт на карту меньше в конце хода',1510)},{self})},
 1513:function*(g,i,self){
  if(self)return
  const got=[]
  yield* attack(g,i,foes(g,i),1513,0,function*(t){if(t===i)return;const p=g.players[t],w=p.hand.filter(isWand);if(!w.length)return;p.hand=p.hand.filter(c=>!isWand(c));p.discard.push(...w);for(const c of w){got.push({t,c});note(g,p.name+' сбрасывает палочку',c)}})
  for(const {t,c} of got){
   const d=g.players[t].discard,k=d.lastIndexOf(c)
   if(k<0||g.phase!=='game'||!(yield* sure(g,i,c,'Разыграть «'+names[c]+'» игрока '+nm(g,t)+'?','Разыграть')))continue
   d.splice(k,1);yield* playCard(g,i,c);giveBack(g,i,t,c)
  }
 },
 1515:function*(g,i,self){yield* attack(g,i,all(g,i,self),1515,0,function*(t){lower(g,t,10,1515)},{self});if(!self)lower(g,i,10,1515)},
 1527:sticks(1527,1,function*(g,i,self){return yield* one(g,i,self,1527)}),
 1528:function*(g,i,self){
  if(!under(g.players[i]).some(c=>isLegend(c)||g.players[i].prop==='pb1'&&kind2(c)==='Фамильяр'))return
  yield* share(g,i,1528,8,self)
 },
})
// Урон, который игрок сам распределяет по врагам
function* share(g,i,card,total,self){
 const list=self?[i]:foes(g,i).sort((a,b)=>g.players[a].hp-g.players[b].hp),part={};let left=total
 for(const [k,t] of list.entries()){
  if(k===list.length-1){part[t]=left;break}
  if(!left)break
  part[t]=yield* ask(g,{who:i,card,text:nm(g,t)+': сколько урона? Осталось '+left,options:Array.from({length:left+1},(_,n)=>({label:String(n),w:n===Math.min(left,g.players[t].hp)?1:0}))});left-=part[t]
 }
 yield* attack(g,i,list.filter(t=>part[t]>0).sort((a,b)=>(a-i+g.players.length)%g.players.length-(b-i+g.players.length)%g.players.length),card,t=>part[t],function*(t,x){hit(g,t,x.amount??part[t],x)},{self})
}

/* ---------- эффекты карт ---------- */
const discount=function*(g,i){g.players[i].fx.merch+=2}
const cadaver=function*(g,i){chips(g,i,bones(g.players[i]))}
const showTop=function*(g,i){const c=top(g,i);if(c!=null)note(g,nm(g,i)+' раскрывает карту',c);return c}
Object.assign(effects,{
 1201:drawN(1),1204:drawN(2),1219:drawN(2),1236:drawN(1),1400:drawN(2),1406:drawN(3),1417:drawN(2),1521:drawN(2),1525:drawN(1),
 1210:function*(g,i,c){
  const got=[];for(let k=0;k<3&&g.main.length;k++){const x=g.main.pop();got.push(x);destroy(g,x);note(g,'Уничтожена карта основной колоды',x)}
  const wild=got.filter(isEvent);if(!wild.length)return
  const k=yield* ask(g,{who:i,card:c,text:'Сыграть беспредел и получить +3 мощи?',options:[...wild.map(x=>({card:x,label:names[x],w:1})),{label:'Не играть'}]})
  if(k===wild.length)return
  g.trash.splice(g.trash.lastIndexOf(wild[k]),1);yield* event(g,wild[k],-1,i);g.players[i].power+=3
 },
 1212:function*(g,i){g.players[i].fx.brat=(g.players[i].fx.brat||0)+1},
 1213:function*(g,i,c){const t=yield* choosePlayer(g,i,foes(g,i),'Кто вместе с тобой возьмёт 1 карту?',c,0,true);draw(g.players[i],1);draw(g.players[t],1)},
 1216:function*(g,i){const p=g.players[i],x=yield* showTop(g,i);if(x==null)return;if(yield* ask(g,{who:i,card:x,text:'Верхняя карта колоды: «'+names[x]+'»',options:[{label:'+'+cost(x)+' мощи',w:cost(x)},{label:'Уничтожить',w:.5}]}))yield* trash(g,i,x);else{p.deck.push(x);p.power+=cost(x)}},
 1218:function*(g,i){chips(g,i,g.players.filter(p=>p.loser).length)},
 1221:function*(g,i,c){yield* burn(g,i,c,['discard'])},
 1222:function*(g,i,c){const x=yield* showTop(g,i);if(x==null)return;if(yield* ask(g,{who:i,card:x,text:'Верхняя карта колоды: «'+names[x]+'»',options:[{label:'Атаковать на '+cost(x)+' урона',w:cost(x)},{label:'Уничтожить',w:.5}]})){yield* trash(g,i,x);return}g.players[i].deck.push(x);yield* strike(c,cost(x))(g,i,false)},
 1237:function*(g,i){if(beasts(g.players[i])>1)g.players[i].power+=2},
 1238:function*(g,i,c){const p=g.players[i];if(p.chips&&p.hand.length+p.discard.length&&(yield* burn(g,i,c,['hand','discard'],{text:'Потратить 1 чипсину и уничтожить карту?'})))p.chips--},
 1240:function*(g,i){const p=g.players[i];draw(p,1);p.power+=p.stay.length+Number(g.trophy===i)},
 1241:discount,1242:cadaver,1243:cadaver,1244:cadaver,1245:cadaver,1246:cadaver,
 1248:function*(g,i,c){const p=g.players[i];if(p.fx.played!==1||!(yield* sure(g,i,c,'Сбросить всю руку и взять 4 карты?','Сбросить и взять 4','Оставить руку',p.hand.length<4?1:-1)))return;p.discard.push(...p.hand.splice(0));draw(p,4)},
 1249:function*(g,i){g.players[i].power+=2*bones(g.players[i])},
 1259:function*(g,i){circus(g,i)},
 1407:function*(g,i,c){draw(g.players[i],2);const t=yield* choosePlayer(g,i,foes(g,i),'Кто не сможет защищаться в этот ход?',c);(g.players[i].fx.block??=[]).push(t);note(g,nm(g,t)+' не может защищаться в этот ход',c)},
 1412:function*(g,i){g.players[i].fx.toHand=1},
 1414:function*(g,i){draw(g.players[i],2);chips(g,i,2)},
 1415:function*(g,i){for(const t of ring(g,i))draw(g.players[t],2)},
 1424:function*(g,i){g.players[i].power+=bones(g.players[i])},
 1425:function*(g,i,c){while(g.players[i].discard.length&&(yield* burn(g,i,c,['discard'],{text:'Уничтожить карту из сброса? Можно сколько угодно'})));},
 1426:function*(g,i){draw(g.players[i],1);chips(g,i,3)},
 1427:function*(g,i,c){const p=g.players[i];if(!bones(p)){p.power+=7;return}if(p.dead&&(yield* sure(g,i,c,'Уничтожить свой жетон дохлого колдуна?','Уничтожить'))){loseToken(g,i,yield* pickToken(g,i,i,'Какой жетон уничтожить?',c));note(g,p.name+' уничтожает жетон дохлого колдуна',c)}},
 1505:function*(g,i,c){yield* burn(g,i,c,['hand'],{filter:x=>cost(x)>0})},
 1506:function*(g,i,c){hit(g,i,6,{by:i,card:c})},
 1508:function*(g,i,c){let n=0;for(const t of foes(g,i))if(g.players[t].chips){g.players[t].chips--;n++}g.players[i].chips+=n;if(n)note(g,'Колдуны отдают чипсины · '+n,c);else if(yield* sure(g,i,c,'Чипсин ни у кого нет. Взять 3 из запаса?'))chips(g,i,3)},
 1511:function*(g,i,c){
  const p=g.players[i]
  if(!p.discard.length||!(yield* ask(g,{who:i,card:c,text:'Кентик-плацентик: что выбираешь?',options:[{label:'+3 мощи',w:1},{label:'Случайная карта из сброса'}]}))){p.power+=3;return}
  const k=random(p.discard.length),x=p.discard[k],m=2*(stats[x]?.power||0)
  if(yield* sure(g,i,x,'Уничтожить «'+names[x]+'» и получить +'+m+' мощи?','Уничтожить','Оставить')){p.discard.splice(k,1);p.power+=m;yield* trash(g,i,x)}
 },
 1514:function*(g,i,c){const p=g.players[i],o=yield* chooseCard(g,i,'Положить заклинание из сброса наверх колоды?',c,['discard'],{filter:x=>isType(x,'Заклинание'),good:true,skip:'Не класть'});if(o)p.deck.push(pull(p,o))},
 1516:function*(g,i,c){for(const t of foes(g,i)){const q=g.players[t],o=yield* chooseCard(g,t,'Отдать карту игроку '+nm(g,i)+'? Он получит +3 мощи',c,['hand'],{skip:'Не отдавать',floor:.9});if(!o)continue;g.players[i].hand.push(pull(q,o));g.players[i].power+=3;note(g,q.name+' отдаёт карту · '+nm(g,i))}},
 1519:function*(g,i){g.players[i].fx.sure=(g.players[i].fx.sure||0)+1},
 1520:function*(g,i,c){const t=yield* choosePlayer(g,i,foes(g,i),'Кто сбросит случайную карту?',c),p=g.players[t];if(!p.hand.length)return;const x=p.hand.splice(random(p.hand.length),1)[0];p.discard.push(x);note(g,p.name+' сбрасывает случайную карту',x)},
 1523:function*(g,i){const p=g.players[i];draw(p,1);p.power+=bones(p)},
 1524:function*(g,i){draw(g.players[i],1);g.players[i].fx.merch+=2},
})

/* ---------- свойства, которые включает сам игрок ---------- */
const spend=function*(g,i,c){const p=g.players[i],k=p.stay.indexOf(c);if(k>=0)p.stay.splice(k,1);else p.play.splice(p.play.indexOf(c),1);p.fx.used.pop();yield* trash(g,i,c)}
Object.assign(uses,{
 1205:function*(g,i,c){yield* spend(g,i,c);if(g.players[i].loser&&(yield* sure(g,i,c,'Перестать быть лошарой?','Стать нормальным','Остаться лошарой')))normal(g,i);heal(g,i,7)},
 1215:function*(g,i,c){yield* spend(g,i,c);for(let k=0;k<2;k++)if(!(yield* burn(g,i,c,['hand'],{text:'Уничтожить карту с руки? · '+(k+1)+' из 2'})))break},
 1224:function*(g,i){chips(g,i,1)},
 1226:function*(g,i,c){yield* burn(g,i,c,['hand','discard'])},
 1227:function*(g,i){g.players[i].power+=3*beasts(g.players[i])},
 1230:function*(g,i,c){yield* spend(g,i,c);yield* attack(g,i,yield* one(g,i,false,c,0,anyone(g,i)),c,0,function*(t){shame(g,t)})},
 1234:(g,i)=>strike(1234,9)(g,i,false),
 1235:(g,i)=>spray(1235,(g,i)=>3*beasts(g.players[i]))(g,i,false),
 1410:function*(g,i){g.players[i].power*=2},
 1417:function*(g,i,c){
  const five=g.legend.splice(-5),can=five.filter(x=>!isEvent(x))
  if(can.length){const x=can[yield* ask(g,{who:i,card:c,show:true,text:'Какую легенду положить наверх своей колоды?',options:can.map(x=>({card:x,label:names[x],w:worth(x)}))})];five.splice(five.indexOf(x),1);g.players[i].deck.push(x);note(g,nm(g,i)+' забирает легенду наверх колоды')}
  g.legend.push(...five)
 },
 1429:function*(g,i,c){const list=under(g.players[i]);list.splice(list.indexOf(c),1);yield* strike(c,Math.max(0,...list.map(cost)))(g,i,false)},
})
// Браталити: убитый не берёт жетон, его вместе с легендой забирает убийца
after.kill=function*(g,i,t,id){
 const p=g.players[i],q=g.players[t]
 if(!p.fx.brat||!q.dead)return false
 p.fx.brat--
 if(!(yield* sure(g,i,1212,'Браталити: забрать себе жетон игрока '+nm(g,t)+' и получить легенду?','Забрать жетон и легенду')))return false
 loseToken(g,t,id);giveToken(g,i,id)
 if(!g.legends.length)return true
 const c=g.legends.splice(yield* ask(g,{who:i,card:1212,text:'Какую легенду получить?',options:g.legends.map(c=>({card:c,label:names[c],w:worth(c)}))}),1)[0]
 note(g,p.name+' получает легенду',c);yield* gain(g,i,c,'discard',true);return true
}
// Зародыш Левиафана мстит чужаку и уплывает к хозяину
after.turn=function*(g){
 if(g.levi==null)return
 g.players.forEach((p,i)=>{
  const k=p.hand.indexOf(1509);if(k<0||i===g.levi)return
  p.hand.splice(k,1);const owner=g.players[g.levi];owner.deck=shuffle([...owner.deck,1509])
  hit(g,i,20,{by:null,card:1509})
 })
}

/* ---------- защита ---------- */
const take=n=>function*(g,t){draw(g.players[t],n)}
const twin={hint:'вернёшь на руку другую тварь из сброса',run:function*(g,t,foe,{c}){const p=g.players[t],last=p.discard.lastIndexOf(c),o=yield* chooseCard(g,t,'Какую тварь вернуть на руку?',c,['discard'],{good:true,filter:x=>isType(x,'Тварь')&&(x!==c||p.discard.indexOf(c)!==last)});if(o)p.hand.push(pull(p,o))}}
const back={hint:'возьмёшь 1 карту и вернёшь атаку атакующему',back:true,run:take(1)}
const plant={hint:'сможешь подкинуть эту карту атакующему и взять 3 карты',run:function*(g,t,foe,{c}){if(foe==null||!(yield* sure(g,t,c,'Подкинуть эту карту в сброс игроку '+nm(g,foe)+' и взять 3 карты?','Подкинуть')))return;const p=g.players[t];g.players[foe].discard.push(...p.discard.splice(p.discard.lastIndexOf(c),1));draw(p,3)}}
Object.assign(guards,{
 1200:{hint:'возьмёшь 1 карту',run:take(1)},1204:{hint:'возьмёшь 2 карты',run:take(2)},1517:{hint:'возьмёшь 1 карту',run:take(1)},1524:{hint:'возьмёшь 2 карты',run:take(2)},1528:{hint:'возьмёшь 1 карту',run:take(1)},1507:{hint:'возьмёшь 1 карту',run:take(1)},
 1512:{hint:'возьмёшь 1 карту и сможешь применить случайный жетон к атакующему',run:function*(g,t,foe,{c}){
  draw(g.players[t],1);if(foe==null||!g.tokens?.length)return
  const id=g.tokens[random(g.tokens.length)];note(g,nm(g,t)+' раскрывает жетон: '+tokenText[id],id)
  if(!LASTING.includes(id)&&(yield* sure(g,t,id,'Применить этот жетон к '+nm(g,foe)+'?','Применить','Не применять')))yield* applyToken(g,foe,id)
 }},
 1518:{low:true,back:true,twice:true,hint:'карта уйдёт под низ колоды, возьмёшь 2 карты и вернёшь атаку в двойном размере',run:take(2)},
 1523:{hint:'возьмёшь 1 карту и сможешь обменяться жетонами с атакующим',run:function*(g,t,foe,{c}){
  const p=g.players[t],q=foe!=null?g.players[foe]:null
  draw(p,1)
  if(!p.tokens?.length||!q?.tokens?.length||!(yield* sure(g,t,c,'Обменяться жетонами дохлых колдунов с '+q.name+'? Сработают эффекты обоих','Обменяться','Нет',-1)))return
  const mine=yield* pickToken(g,t,t,'Какой жетон отдать?',c),his=yield* pickToken(g,t,foe,'Какой жетон забрать?',c,true)
  loseToken(g,t,mine);loseToken(g,foe,his);giveToken(g,t,his);giveToken(g,foe,mine)
 }},
 1201:{hint:'возьмёшь 1 карту, атакующий получит 3 урона',run:function*(g,t,foe,{c}){draw(g.players[t],1);if(foe!=null)hit(g,foe,3,{src:t,by:t,plain:true,card:c})}},
 1202:{hint:'сможешь уничтожить карту с руки',run:function*(g,t,foe,{c}){yield* burn(g,t,c,['hand'])}},
 1220:{over:true,hint:'карта ляжет наверх твоей колоды'},
 1228:twin,1229:twin,
 1247:{hint:'возьмёшь 1 карту и 1 чипсину',run:function*(g,t){draw(g.players[t],1);chips(g,t,1)}},
 1253:{keep:true,can:p=>p.chips>0&&p.hp>1,hint:'потратишь 1 жизнь и 1 чипсину, карта останется на руке',run:function*(g,t){g.players[t].chips--;g.players[t].hp--}},
 1254:{hint:'получишь 2 чипсины',run:function*(g,t){chips(g,t,2)}},
 1402:{hint:'возьмёшь 3 карты, а лошаре вернёшь его атаку',back:p=>p.loser,run:take(3)},
 1414:{hint:'возьмёшь 2 карты и 2 чипсины',run:function*(g,t){draw(g.players[t],2);chips(g,t,2)}},
 1504:plant,1509:plant,
 1505:{hint:'сможешь отдать атакующему карту с руки',run:function*(g,t,foe,{c}){if(foe==null)return;const p=g.players[t],o=yield* chooseCard(g,t,'Какую карту отдать · '+nm(g,foe)+'?',c,['hand'],{skip:'Никакую'});if(o)g.players[foe].hand.push(pull(p,o))}},
 1506:{keep:true,hint:'получишь 6 урона, карта останется на руке',run:function*(g,t,foe,{c}){hit(g,t,6,{by:null,card:c})}},
 1508:{keep:true,can:p=>p.chips>=3,hint:'заплатишь 3 чипсины и возьмёшь карту',run:function*(g,t){g.players[t].chips-=3;draw(g.players[t],1)}},
 1510:back,1519:back,1521:back,1527:back,
 1511:{hint:'возьмёшь карту и накрутишь столько жизней, сколько урона нёс удар',run:function*(g,t,foe,{threat}){draw(g.players[t],1);heal(g,t,Math.min(threat,25))}},
 1513:{hint:'возьмёшь карту, а чужую палочку сразу разыграешь сам',run:function*(g,t,foe,{card}){draw(g.players[t],1);if(foe!=null&&isWand(card)&&attacks[card]&&card!==1513)yield* attacks[card](g,t,false)}},
 1514:{hint:'если атакующий здоровее, его жизни сравняются с твоими',run:function*(g,t,foe,{c}){if(foe!=null)lower(g,foe,g.players[t].hp,c)}},
 1515:{hint:'возьмёшь карту, а при 10 жизнях и меньше сможешь накрутить до 20',run:function*(g,t,foe,{c}){const p=g.players[t];draw(p,1);if(p.hp<=10&&(yield* sure(g,t,c,'Накрутить жизни до '+Math.min(20,cap(p))+'?')))heal(g,t,20-p.hp)}},
 1516:{hint:'сможешь уничтожить до 2 карт с руки или из сброса',run:function*(g,t,foe,{c}){for(let k=0;k<2;k++)if(!(yield* burn(g,t,c,['hand','discard'])))break}},
 1520:{hint:'возьмёшь 1 карту, атакующий получит 6 урона',run:function*(g,t,foe,{c}){draw(g.players[t],1);if(foe!=null)hit(g,foe,6,{src:t,by:t,plain:true,card:c})}},
 1522:{hint:'сможешь вернуть на руку все «Палочки» из сброса',run:function*(g,t,foe,{c}){const p=g.players[t],w=p.discard.filter(isWand);if(w.length&&(yield* sure(g,t,c,'Взять из сброса все «Палочки»? · '+w.length))){p.discard=p.discard.filter(x=>!isWand(x));p.hand.push(...w)}}},
 1525:{keep:true,can:p=>p.hand.length>1,hint:'сбросишь другую случайную карту, эта останется на руке',run:function*(g,t,foe,{c}){const p=g.players[t],list=p.hand.map((_,k)=>k);list.splice(p.hand.indexOf(c),1);const x=p.hand.splice(list[random(list.length)],1)[0];p.discard.push(x);note(g,p.name+' сбрасывает случайную карту',x)}},
 1526:{hint:'посмотришь верхнюю карту основной колоды и сможешь её взять',run:function*(g,t){const x=g.main.at(-1);if(x==null)return;if(isEvent(x)){yield* ask(g,{who:t,card:x,show:true,text:'Сверху беспредел, взять его нельзя',options:[{label:'Понятно'}]});return}if(yield* sure(g,t,x,'Взять «'+names[x]+'» на руку?','Взять','Оставить')){g.main.pop();g.players[t].hand.push(x)}}},
})

/* ---------- беспределы и мегабеспределы ---------- */
const handTop=p=>Math.max(0,...p.hand.map(cost)),handSum=p=>p.hand.reduce((s,c)=>s+cost(c),0)
function* newLegends(g,n){for(const c of g.legends.splice(0)){g.trash.push(c)}note(g,'Барахолка легенд уничтожена');yield* fillLegends(g,n)}
Object.assign(events,{
 1100:function*(g,who,c){for(const t of who){const p=g.players[t];if(yield* sure(g,t,c,'Сбросить руку и взять 5 карт или получить 5 урона?','Сбросить и взять 5','Получить 5 урона',p.hand.length<5||p.hp<=10||t===g.turn?1:-1)){p.discard.push(...p.hand.splice(0));draw(p,5)}else hit(g,t,5,{by:g.source??null,card:c})}},
 1101:function*(g,who,c){for(const t of who){const p=g.players[t];if(!p.loser)continue;const o=[...p.chips?[{label:'Потратить 1 чипсину',w:2,f:()=>p.chips--}]:[],...p.hp>5?[{label:'Потратить 5 жизней',w:1,f:()=>{p.hp-=5}}]:[],{label:'Остаться лошарой'}];if(o.length===1)continue;const k=yield* ask(g,{who:t,card:c,text:'Перестать быть лошарой?',options:o.map(({label,w})=>({label,w}))});if(o[k].f){o[k].f();normal(g,t)}}},
 1102:function*(g,who,c){for(const t of who)if(g.players[t].hp>10&&(yield* sure(g,t,c,'Опустить свои жизни до 10 и получить чипсину?','Да','Нет',g.players[t].hp<14?1:-1))){lower(g,t,10,c);chips(g,t,1)}},
 1103:function*(g){yield* newLegends(g,4)},
 1104:function*(g,who,c){for(const t of who){const p=g.players[t],two=[top(g,t),top(g,t)].filter(x=>x!=null);if(!two.length)continue;note(g,p.name+' сбрасывает с колоды: '+two.map(x=>names[x]).join(', '),two[0]);if(yield* sure(g,t,two[0],'Уничтожить обе: '+two.map(x=>names[x]).join(', ')+'?','Уничтожить обе','Оставить в сбросе',two.reduce((s,x)=>s+(cost(x)?-worth(x):.8),0)))for(const x of two)yield* trash(g,t,x);else p.discard.push(...two)}},
 1105:function*(g,who,c){const inn=[];for(const t of who)if(yield* sure(g,t,c,'Кто круче? Самая дорогая рука возьмёт 2 карты, остальные участники сбросят руку. Твоя рука: '+handSum(g.players[t]),'Участвовать','Пас',handSum(g.players[t])-9))inn.push(t);if(!inn.length)return;for(const t of inn)note(g,nm(g,t)+' раскрывает руку: '+handSum(g.players[t]));const m=Math.max(...inn.map(t=>handSum(g.players[t]))),win=inn.filter(t=>handSum(g.players[t])===m);for(const t of inn){const p=g.players[t];if(win.includes(t))draw(p,2);else p.discard.push(...p.hand.splice(0))}},
 1106:function*(g,who,c){const n=t=>handTop(g.players[t]);yield* mass(g,who,c,n,function*(t,x){hit(g,t,n(t),x)})},
 1107:function*(g,who,c){for(const t of who){const p=g.players[t];while(p.hand.length){const k=random(p.hand.length),x=p.hand[k];note(g,p.name+' раскрывает карту',x);const o=[{label:'Уничтожить',w:cost(x)?-worth(x):1},...p.hp>2&&p.hand.length>1?[{label:'Потратить 2 жизни на другую карту',w:-1}]:[],{label:'Оставить'}],a=yield* ask(g,{who:t,card:x,text:'Выпала «'+names[x]+'»',options:o});if(!a){p.hand.splice(k,1);yield* trash(g,t,x)}if(a===1&&o.length===3){p.hp-=2;continue}break}}},
 1108:function*(g,who,c){for(const t of who){const p=g.players[t],n=Math.floor(p.chips/2);if(yield* burn(g,t,c,['hand','discard'],{text:'Уничтожить карту? Это стоит чипсин: '+n}))p.chips-=n}},
 1109:function*(g,who,c){for(const t of who)chips(g,yield* choosePlayer(g,t,foes(g,t),'Какой враг получит чипсину?',c,0,false),1)},
 1110:function*(g){g.market.forEach((_,k)=>{if(stock(g)>0)g.toppings[k]++})},
 1111:function*(g,who,c){const low=Math.min(...who.map(t=>g.players[t].hp)),t=yield* choosePlayer(g,who.includes(g.turn)?g.turn:who[0],who.filter(t=>g.players[t].hp===low),'Кто из самых хилых станет лошарой?',c);yield* mass(g,[t],c,0,function*(t){shame(g,t);heal(g,t,15)})},
 1112:function*(g,who){for(const t of who)chips(g,t,1);yield* newLegends(g,3)},
 1113:function*(g,who){for(const t of who)if(!g.players[t].loser)chips(g,t,1)},
 1114:function*(g,who,c){const v=g.players.map(()=>0);for(const t of who)v[yield* choosePlayer(g,t,who.length>1?[...who.filter(x=>x!==t),t]:who,'Кто станет лошарой? Голосуй',c)]++;const m=Math.max(...v);if(m)v.forEach((n,t)=>{if(n===m)shame(g,t)})},
 1115:function*(g,who,c){yield* mass(g,who,c,5,function*(t,x){hit(g,t,5,x)})},
 1116:function*(g,who,c){yield* mass(g,who.filter(t=>g.players[t].stay.length),c,3,function*(t){for(let n=Math.ceil(g.players[t].stay.length/2);n>0;n--)yield* dropStay(g,t,c)})},
 1117:function*(g,who,c){for(const t of who){const p=g.players[t];p.discard.push(...p.deck.splice(0));yield* burn(g,t,c,['discard'],{must:true,text:'Какую карту из сброса уничтожить?'})}},
 1118:function*(g,who,c){for(const t of who)chips(g,t,2);const n=t=>g.players[t].chips;yield* mass(g,who.filter(t=>n(t)),c,n,function*(t,x){hit(g,t,n(t),x)})},
 1119:function*(g,who,c){for(const t of who){const p=g.players[t];if(p.loser&&p.hp<=3)continue;if((yield* burn(g,t,c,['hand','discard'],{text:p.loser?'Потратить 3 жизни и уничтожить карту?':'Уничтожить карту?'}))&&p.loser)p.hp-=3}},
 1433:function*(g,who,c){const n=Math.max(0,...g.legends.map(cost));if(n)yield* mass(g,who,c,n,function*(t,x){hit(g,t,n,x)})},
 1434:function*(g,who,c){yield* mass(g,who,c,3,function*(t){yield* weak(g,t,3,'hand')})},
 1435:function*(g,who){for(const t of who)chips(g,t,bones(g.players[t]))},
 1436:function*(g,who,c){yield* mass(g,who,c,0,function*(t){if(g.players[t].loser)normal(g,t);else shame(g,t)})},
 1437:function*(g,who,c){yield* mass(g,who,c,t=>Math.max(0,g.players[t].hp-5),function*(t){lower(g,t,5,c)})},
 1438:function*(g,who,c){yield* mass(g,who,c,4,function*(t,x){if(!g.main.length)return;const y=g.main.pop();g.trash.push(y);note(g,nm(g,t)+' уничтожает карту основной колоды',y);if(isEvent(y))slay(g,t,x)})},
 1439:function*(g,who,c){for(const t of who){if(g.players[t].loser){yield* burn(g,t,c,['hand','discard']);continue}yield* burn(g,t,c,['hand'],{text:'Уничтожить карту с руки?'});yield* burn(g,t,c,['discard'],{text:'Уничтожить карту из сброса?'})}},
})
