// Автоматические правила: общий движок хода и карты «Крутагидона 1». Карты второй части добавляет rules2.js.
// Каждый эффект — генератор. yield* ask(...) ставит игру на паузу до ответа игрока.
import {check,newSeed,seeded,random,shuffle,note,draw,stock,finished} from './core.js'
import {stats,isEvent,isLegend,hasChip} from './data.js'
import {names,kind,isDefence,isStay} from './cards1.js'
import {under,bones,count,cap,price,asLegend,isWand,ready,usable,skills,skillId,skilled,skillOk} from './cards2.js'
import {label3,tokenText,LASTING,has,life,pain} from './tokens.js'

export const WEAK=36000,SIGN=36001,MAGIC=36005
const STARTERS=[36001,36002,36003,36004,36006]
export const nm=(g,i)=>g.players[i].name
export const cost=c=>stats[c]?.cost||0
export const points=c=>stats[c]?.vp??3
export const worth=c=>c===WEAK?-1:cost(c)+(stats[c]?.power||0)*.6
export const ring=(g,from=g.turn)=>g.players.map((_,k)=>(from+k)%g.players.length)
export const foes=(g,i)=>ring(g,i).slice(1)
export const newFx=()=>({top:0,blood:0,played:0,types:{},ghost:[],used:[],merch:0})

export function* ask(g,q){
 if(q.options.length===1&&!q.show)return 0
 if(g.players[q.who].bot)return best(q)
 return yield q
}
export function best(q){let r=0;q.options.forEach((o,k)=>{if((o.w||0)>(q.options[r].w||0))r=k});return r}
export function* choosePlayer(g,who,list,text,card,n=0,friendly=false){
 if(!list.length)return -1
 const options=list.map(j=>({player:j,label:nm(g,j),w:j===who?-99:friendly?g.players[j].hp:(n>=g.players[j].hp?100:30-g.players[j].hp)}))
 return list[yield* ask(g,{who,text,card,options})]
}
// zones: зоны игрока; одинаковые карты показываются один раз
export function* chooseCard(g,who,text,card,zones,{filter=()=>true,skip,good=false,floor=-.1,owner=who}={}){
 const p=g.players[owner],options=[],seen=new Set()
 for(const zone of zones)p[zone].forEach((c,idx)=>{
  if(!filter(c)||seen.has(zone+c))return
  seen.add(zone+c);options.push({card:c,label:names[c]||'Карта',zone,idx,w:good?worth(c):-worth(c)})
 })
 if(!options.length)return null
 if(skip)options.push({label:skip,w:floor})
 const o=options[yield* ask(g,{who,text,card,options})]
 return o.zone?o:null
}
export const pull=(p,o)=>p[o.zone].splice(o.idx,1)[0]

const harm=n=>n%10===1&&n%100!==11?' урон':' урона'
const lives=n=>n%10===1&&n%100!==11?' жизнь':n%10>1&&n%10<5&&(n%100<10||n%100>20)?' жизни':' жизней'
export function heal(g,i,n){
 const p=g.players[i];if(n<=0)return
 const total=n*2**p.stay.filter(c=>c===36152).length,was=p.hp
 p.hp=Math.max(was,Math.min(cap(p),p.hp+total))
 if(p.hp>was)note(g,p.name+' · +'+(p.hp-was)+lives(p.hp-was))
}
export function hit(g,t,n,ctx){
 const p=g.players[t],from=ctx.src!=null&&!ctx.plain?g.players[ctx.src]:null
 if(from&&(t!==ctx.src||ctx.back)&&from.stay.includes(1432))n*=2
 if(ctx.twice)n*=2
 const arena=ctx.src!=null&&!ctx.plain&&g.players[ctx.src].stay.includes(36153)
 if(arena)n*=2
 if(n<=0)return false
 if(ctx.card===36006&&!ctx.plain&&has(p,'ta2'))n+=3
 p.hp-=n;ctx.dealt=(ctx.dealt||0)+n
 note(g,p.name+' · −'+n+lives(n)+(ctx.by!=null&&ctx.by!==t?' · бьёт '+nm(g,ctx.by)+(ctx.card?',':''):ctx.card?' ·':'')+(ctx.card?' '+(names[ctx.card]||label3(ctx.card)):''),ctx.card)
 if(from&&t!==ctx.src&&ctx.src===g.turn&&from.stay.includes(1423))heal(g,ctx.src,n)
 if(p.hp>0)return false
 p.hp=life(p)
 ctx.kills?.push(t)
 token(g,t,{by:ctx.by??null,death:true,pick:ctx.pick,show:ctx.show,card:ctx.card})
 if(ctx.by!=null&&ctx.by!==t)g.trophy=ctx.by
 note(g,'☠ '+p.name+' погибает и воскресает с '+p.hp+' жизнями'+(ctx.by!=null&&ctx.by!==t?'. Приз забирает '+nm(g,ctx.by):''))
 if(arena&&ctx.by===ctx.src&&t!==ctx.src){const s=g.players[ctx.src];s.discard.push(...s.stay.splice(s.stay.indexOf(36153),1))}
 return true
}
// Жетон дохлого колдуна. «Похотливый маячок» сразу даёт за него мощь в свой ход
// Эффект жетона ждёт в очереди g.due и срабатывает в settle(), когда закончится текущий удар
export function token(g,t,{by=null,death=false,pick=null,show=3,card=null}={}){
 const p=g.players[t];if(!g.deadPool)return false
 g.deadPool--;p.dead++;if(t===g.turn)p.power+=count(p.stay,1424)
 const d={t,by,death,id:null}
 if(g.tokens?.length){
  if(pick!=null){d.pick=pick;d.card=card;d.options=g.tokens.splice(-show)}
  else{d.id=g.tokens.pop();(p.tokens??=[]).push(d.id)}
 }
 (g.due??=[]).push(d);return true
}
export const tokenFx={}
export function* settle(g){
 while(g.due?.length){
  const d=g.due.shift(),p=g.players[d.t]
  if(g.phase!=='game')continue
  if(d.options){
   d.id=d.options.splice(yield* ask(g,{who:d.pick,card:d.card??1416,text:'Какой жетон отдать · '+p.name+'?',options:d.options.map(id=>({card:id,label:tokenText[id],w:d.pick===d.t?-pain(id):pain(id)}))}),1)[0]
   g.tokens=shuffle([...g.tokens,...d.options]);(p.tokens??=[]).push(d.id)
  }
  if(d.death&&d.by===g.turn&&d.by!==d.t&&after.kill&&(yield* after.kill(g,d.by,d.t,d.id)))continue
  if(d.id)yield* applyToken(g,d.t,d.id,d)
 }
}
export function* applyToken(g,t,id,d={}){
 const p=g.players[t]
 note(g,p.name+' · жетон: '+tokenText[id],id)
 if(LASTING.includes(id))return
 if(p.discard.includes(1517)){note(g,'Мрачный Дого отменяет эффект жетона',1517);return}
 yield* tokenFx[id](g,t,{by:null,death:false,...d})
}
// Выбор своего жетона. null: жетон без текста (партия начата до обновления)
export function* pickToken(g,who,owner,text,card,mild=false){
 const list=g.players[owner].tokens||[]
 if(!list.length)return null
 return list[yield* ask(g,{who,card,text,options:list.map(id=>({card:id,label:tokenText[id],w:mild?-pain(id):pain(id)}))})]
}
export function loseToken(g,i,id){const p=g.players[i];p.dead--;if(id)p.tokens.splice(p.tokens.indexOf(id),1)}
export function giveToken(g,i,id){const p=g.players[i];p.dead++;if(id)(p.tokens??=[]).push(id);if(i===g.turn)p.power+=count(p.stay,1424);(g.due??=[]).push({t:i,id,by:null,death:false})}
export function poolToken(g,id){g.deadPool++;if(id)g.tokens=shuffle([...g.tokens||[],id])}
export function* gain(g,i,c,to='discard',from){
 const p=g.players[i]
 if(after.gain)to=yield* after.gain(g,i,c,to,from)
 if(from&&p.fx?.toHand&&to==='discard'&&!(yield* ask(g,{who:i,card:c,text:'Куда взять «'+names[c]+'»?',options:[{label:'На руку',w:1},{label:'В сброс'}]})))to='hand'
 if(to==='discard'&&(isLegend(c)||p.prop==='pb1'&&kind(c)==='Фамильяр')&&p.stay.includes(1258)&&!(yield* ask(g,{who:i,card:c,text:'Сувенирный ларёк: положить легенду наверх колоды?',options:[{label:'Наверх колоды',w:1},{label:'В сброс'}]})))to='deck'
 if(p.fx?.top>0){p.fx.top--;p.deck.push(c);note(g,p.name+' кладёт карту наверх колоды',c)}
 else p[to].push(c)
 if(p.fx?.blood&&i===g.turn&&cost(c)>0)for(let k=0;k<p.fx.blood;k++){
  const t=yield* choosePlayer(g,i,foes(g,i),'Блеватико: кому нанести '+cost(c)+' урона?',36105,cost(c))
  yield* attack(g,i,[t],36105,cost(c),function*(x,ctx){hit(g,x,cost(c),ctx)})
 }
 if(c===1255)yield* weak(g,i,2)
}
export function* weak(g,i,n=1,to){for(let k=0;k<n&&g.weak.length;k++){note(g,nm(g,i)+' получает вялую палочку',WEAK);yield* gain(g,i,g.weak.pop(),to)}}
export function destroy(g,c){(c===WEAK?g.weak:c===MAGIC?g.magic:g.trash).push(c)}
export function* trash(g,i,c){
 if(g.city===i){
  const t=yield* choosePlayer(g,i,foes(g,i),'Р’льех: в чей сброс отправить карту «'+names[c]+'»?',c)
  g.players[t].discard.push(c);note(g,'Р’льех отправляет карту в сброс · '+nm(g,t),c)
 }else{destroy(g,c);note(g,nm(g,i)+' уничтожает карту',c)}
}
export function top(g,i){const p=g.players[i];if(!p.deck.length){p.deck=shuffle(p.discard);p.discard=[]}return p.deck.length?p.deck.pop():null}
export function fromMain(g){
 if(!g.main.length)return null
 const c=g.main.pop();if(!isEvent(c))return c
 g.trash.push(c);note(g,'Открыт беспредел. Он уничтожается без эффекта',c);return null
}

/* ---------- атака и защита ---------- */
const REDIRECT=[1500,36426,36427,36429,36430,36431,36432,36433,36434,36435,36436,36437]
const defenceText={36106:'возьмёшь 1 карту и 3 жизни',36107:'возьмёшь 1 карту, атакующий получит 2 урона',36116:'возьмёшь 2 карты и сбросишь одну из них',36120:'просто избежишь атаки',36126:'уйдёт из игры в сброс, возьмёшь 1 карту',36127:'сможешь уничтожить карту',36136:'возьмёшь 1 карту, атакующий получит 5 урона',36141:'сможешь подкинуть карту атакующему',36150:'возьмёшь 1 карту и сможешь уничтожить карту с руки',36428:'возьмёшь 1 карту, атакующий получит вялую палочку',1501:'получишь 6 урона, карта останется на руке',1503:'возьмёшь 1 карту; при 5 жизнях и меньше сможешь обменяться жизнями'}
// guards: защиты второй части. can: условие, keep: карта остаётся на руке, run: что происходит после защиты
export const guards={}
function* defend(g,t,src,card,threat){
 const p=g.players[t],options=[],seen=new Set()
 if(g.players[g.turn].fx?.block?.includes(t)||isEvent(card)&&has(p,'ta10'))return null
 for(const zone of ['hand','stay'])p[zone].forEach((c,idx)=>{
  if(!isDefence(c)||(c===36126)!==(zone==='stay')||seen.has(c)||guards[c]?.can&&!guards[c].can(p))return
  seen.add(c);options.push({card:c,zone,idx,label:names[c],hint:guards[c]?.hint||defenceText[c]||'возьмёшь 1 карту и вернёшь атаку атакующему',w:c===1501||c===1506?threat-6:5-cost(c)*.2})
 })
 if(!options.length)return null
 options.push({label:'Не защищаться',w:threat>=3?-1:9})
 const title=isEvent(card)?'Беспредел':names[card]
 const o=options[yield* ask(g,{who:t,defence:true,card,text:(src==null?'Атака «'+title+'»':nm(g,src)+' атакует: «'+title+'»')+(threat>0?', '+threat+harm(threat):'')+'. Защититься?',options})]
 if(!o.zone)return null
 const c=o.card
 note(g,p.name+' защищается · '+names[c],c)
 if(guards[c]){
  const {keep,over,low,run,back,twice}=guards[c]
  if(!keep){const x=pull(p,o);if(low)p.deck.unshift(x);else p[over?'deck':'discard'].push(x)}
  const foe=src!=null&&src!==t?src:null,redirect=foe!=null&&!!(typeof back==='function'?back(g.players[foe]):back)
  if(run)yield* run(g,t,foe,{card,threat,c})
  return {t,c,redirect,twice}
 }
 if(c===1501){hit(g,t,6,{src,by:src,plain:true,card:c});return {t,c}}
 p.discard.push(pull(p,o))
 const back={src:t,by:t,plain:true,card:c}
 if(c===36116){
  const before=p.hand.length;draw(p,2)
  const fresh=p.hand.slice(before)
  if(fresh.length){const k=yield* ask(g,{who:t,card:c,text:'Какую из взятых карт сбросить?',options:fresh.map(x=>({card:x,label:names[x],w:-worth(x)}))});p.discard.push(...p.hand.splice(before+k,1))}
 }
 if([1500,1503,36106,36107,36126,36136,36150].includes(c)||c>=36426)draw(p,1)
 if(c===36106||c===36431)heal(g,t,3)
 if(src!=null&&src!==t){
  if(c===36107)hit(g,src,2,back)
  if(c===36136)hit(g,src,5,back)
  if(c===36429)hit(g,src,4,back)
  if(c===36428)yield* weak(g,src)
  if(c===36141){const x=yield* chooseCard(g,t,'Какую карту отправить в сброс атакующему?',c,['hand','discard'],{skip:'Никакую'});if(x){const y=pull(p,x);g.players[src].discard.push(y);note(g,p.name+' подкидывает карту · '+nm(g,src),y)}}
  if(c===1503&&p.hp<=5&&g.players[src].hp!==p.hp){
   const k=yield* ask(g,{who:t,card:c,text:'Обменяться жизнями с атакующим?',options:[{label:'Да, взять '+g.players[src].hp,w:g.players[src].hp},{label:'Нет',w:p.hp}]})
   if(!k){[p.hp,g.players[src].hp]=[g.players[src].hp,p.hp];note(g,p.name+' и '+nm(g,src)+' меняются жизнями',c)}
  }
 }
 if(c===36127||c===36150||c===36433){const x=yield* chooseCard(g,t,'Уничтожить карту?',c,c===36127?['hand','discard']:['hand'],{skip:'Не уничтожать'});if(x)yield* trash(g,t,pull(p,x))}
 return {t,c,redirect:src!=null&&src!==t&&REDIRECT.includes(c)}
}
// Сначала все решают, защищаться ли, затем эффект действует по часовой стрелке.
// Во второй части перенаправляется сама атака: от неё тоже можно защититься или вернуть её обратно.
function* bounce(g,from,to,card,threat,effect,ctx,twice){
 if(twice){threat*=2;ctx={...ctx,twice:true}}
 note(g,nm(g,from)+' перенаправляет атаку · '+nm(g,to),card)
 const d=yield* defend(g,to,from,card,threat)
 if(d){if(d.redirect)yield* bounce(g,to,from,card,threat,effect,ctx,d.twice);return}
 yield* effect(to,{...ctx,by:from,back:true})
}
export function* attack(g,src,targets,card,threat,effect,{sure=false,self=false,noBack=false,pick=null}={}){
 const ctx={src,by:src??g.source??null,card,kills:[],pick},safe=[],me=src!=null?g.players[src]:null
 const need=t=>(typeof threat==='function'?threat(t):threat)*(me?.stay.includes(1432)&&t!==src?2:1)
 if(me&&src===g.turn&&me.fx.sure&&targets.length){me.fx.sure--;sure=true}
 if(me?.prop==='pb7'&&isWand(card))sure=true
 if(self&&!sure&&me&&targets[0]===src&&isWand(card)&&after.own&&(yield* after.own(g,src,card)))return {hit:[],safe:[{t:src}],dealt:0,kills:[]}
 for(const t of targets)if(!sure&&!self){const d=yield* defend(g,t,src,card,need(t));if(d)safe.push(d)}
 const hitList=targets.filter(t=>!safe.some(d=>d.t===t))
 if(effect){
  for(const t of hitList){yield* effect(t,ctx);yield* settle(g)}
  for(const d of safe)if(d.redirect&&g.v===2){if(!noBack)yield* bounce(g,d.t,src,card,need(d.t),effect,{...ctx,amount:typeof threat==='function'?threat(d.t):threat},d.twice);yield* settle(g)}
  else if(d.redirect){note(g,nm(g,d.t)+' перенаправляет атаку · '+nm(g,src),d.c);yield* effect(src,{...ctx,by:d.t,back:true})}
 }
 if(me&&src===g.turn&&ctx.dealt&&!me.fx.storm&&me.stay.includes(1430)){me.fx.storm=1;me.power+=ctx.dealt;note(g,me.name+' · +'+ctx.dealt+' мощи · '+names[1430],1430)}
 yield* settle(g)
 return {hit:hitList,safe,dealt:ctx.dealt||0,kills:ctx.kills}
}
export const after={}

export const side=(g,i)=>[...new Set([(i+1)%g.players.length,(i+g.players.length-1)%g.players.length])]
export function* one(g,i,self,card,n=0,list=foes(g,i)){return self?[i]:[yield* choosePlayer(g,i,list,'«'+names[card]+'»: выбери цель'+(n?' · '+n+harm(n):''),card,n)]}
export const all=(g,i,self)=>self?[i]:foes(g,i)
export function damageEach(n){return function(card){return function*(g,i,self){yield* attack(g,i,all(g,i,self),card,n,function*(t,x){hit(g,t,n,x)},{self})}}}
export function damageOne(n){return function(card){return function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,card,n),card,n,function*(t,x){hit(g,t,n,x)},{self})}}}
export function* dropCards(g,t,n,card){const p=g.players[t];for(let k=0;k<n;k++){const o=yield* chooseCard(g,t,'Выбери карту, которую сбросишь',card,['hand']);if(o)p.discard.push(pull(p,o))}}
export function* dropStay(g,t,card){const p=g.players[t],o=yield* chooseCard(g,t,'Выбери постоянку, которую сбросишь',card,['stay']);if(o)p.discard.push(pull(p,o))}

// self=true: беспредел заставляет сыграть атаку против самого себя
export const attacks={
 36006:function*(g,i,self){
  const t=self?i:yield* choosePlayer(g,i,[...foes(g,i),i],'«Палочка»: выбери цель · 1 урон',36006,1)
  yield* attack(g,i,[t],36006,1,function*(x,ctx){if(hit(g,x,1,ctx)&&!ctx.back)draw(g.players[i],2)},{self:self||t===i})
 },
 36102:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,36102,6,side(g,i)),36102,6,function*(t,x){hit(g,t,6,x)},{self})},
 36104:damageOne(5)(36104),36123:damageOne(10)(36123),36166:damageOne(4)(36166),36430:damageOne(7)(36430),
 36112:damageEach(7)(36112),
 36111:function*(g,i,self){const n=t=>2*g.players[t].discard.filter(isDefence).length;const [t]=yield* one(g,i,self,36111);yield* attack(g,i,[t],36111,n,function*(x,ctx){hit(g,x,n(x),ctx)},{self})},
 36113:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,36113),36113,0,function*(t,x){const c=top(g,t);if(c==null)return;note(g,nm(g,t)+' раскрывает карту',c);g.players[t].deck.push(c);hit(g,t,cost(c),x)},{self})},
 36114:function*(g,i,self){const r=yield* attack(g,i,yield* one(g,i,self,36114),36114,0,function*(t){const p=g.players[t],o=yield* chooseCard(g,t,'Сбрось карту стоимостью 5 или больше',36114,['hand'],{filter:c=>cost(c)>=5});if(o)p.discard.push(pull(p,o))},{self});for(const d of r.safe)hit(g,d.t,5,{src:i,by:i,card:36114})},
 36115:function*(g,i,self){yield* attack(g,i,all(g,i,self),36115,0,function*(t){yield* dropCards(g,t,1,36115)},{self})},
 36118:function*(g,i,self){const list=self?[]:foes(g,i).filter(t=>g.players[t].hp<g.players[i].hp);yield* attack(g,i,list,36118,5,function*(t,x){hit(g,t,5,x)})},
 36128:function*(g,i,self){yield* attack(g,i,all(g,i,self),36128,0,function*(t,x){const c=top(g,t);if(c==null)return;const who=x.by??i;note(g,nm(g,t)+' раскрывает карту',c);const k=yield* ask(g,{who,card:c,text:nm(g,t)+' раскрывает «'+names[c]+'»',options:[{label:'Сбросить её',w:who===t?-worth(c):worth(c)},{label:'Оставить наверху',w:.5}]});g.players[t][k?'deck':'discard'].push(c)},{self})},
 36129:function*(g,i,self){
  if(self||![...g.players[i].hand,...g.players[i].discard].some(c=>cost(c)===0))return
  yield* attack(g,i,yield* one(g,i,false,36129),36129,0,function*(t){if(t===i)return;const p=g.players[i],o=yield* chooseCard(g,i,'Какую карту отдать? · '+nm(g,t),36129,['hand','discard'],{filter:c=>cost(c)===0});if(o)g.players[t].hand.push(pull(p,o))})
 },
 36131:function*(g,i,self){yield* attack(g,i,self?[i]:side(g,i),36131,5,function*(t,x){hit(g,t,5,x)},{self})},
 36133:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,36133,3),36133,3,function*(t,x){hit(g,t,3,x);yield* weak(g,t)},{self})},
 36135:function*(g,i,self){const n=t=>4*g.players[t].discard.filter(isLegend).length;const r=yield* attack(g,i,all(g,i,self),36135,n,function*(t,x){hit(g,t,n(t),x)},{self});if(!r.dealt){const o=yield* chooseCard(g,i,'Урона не было. Уничтожить карту с руки?',36135,['hand'],{skip:'Не уничтожать'});if(o)yield* trash(g,i,pull(g.players[i],o))}},
 36142:function*(g,i,self){const list=foes(g,i),low=Math.min(...list.map(t=>g.players[t].hp));yield* attack(g,i,yield* one(g,i,self,36142,4,list.filter(t=>g.players[t].hp===low)),36142,4,function*(t,x){x.pick=x.by??i;x.show=2;hit(g,t,4,x)},{self})},
 36143:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,36143),36143,0,function*(t,x){const h=g.players[t].hand;if(!h.length)return;const n=Math.max(...h.map(cost)),c=h.find(c=>cost(c)===n);note(g,nm(g,t)+' раскрывает руку: '+h.map(c=>names[c]).join(', '),c);hit(g,t,n,x)},{self})},
 36145:function*(g,i,self){const p=g.players[i],n=2*[...under(p),...p.discard].filter(c=>c===WEAK).length;if(!n){draw(p,1);return}const r=yield* attack(g,i,all(g,i,self),36145,n,function*(t,x){hit(g,t,n,x)},{self});if(!r.dealt)draw(p,1)},
 36146:function*(g,i,self){const n=3*g.players[i].stay.length;if(n)yield* attack(g,i,all(g,i,self),36146,n,function*(t,x){hit(g,t,n,x)},{self})},
 36149:function*(g,i,self){const r=yield* attack(g,i,all(g,i,self),36149,0,function*(t){yield* weak(g,t)},{self});heal(g,i,4*r.safe.length)},
 36151:function*(g,i,self){yield* attack(g,i,all(g,i,self),36151,0,function*(t,x){const p=g.players[t];if(!p.hand.length)return;const c=p.hand.splice(random(p.hand.length),1)[0];p.discard.push(c);note(g,p.name+' сбрасывает случайную карту',c);hit(g,t,cost(c),x)},{sure:true,self})},
 36160:function*(g,i,self){yield* attack(g,i,yield* one(g,i,self,36160),36160,0,function*(t){yield* weak(g,t)},{sure:true,self})},
 36167:function*(g,i,self){yield* attack(g,i,all(g,i,self),36167,1,function*(t,x){hit(g,t,1,x)},{sure:true,self})},
 36427:function*(g,i,self){const p=g.players[i],n=2*[...under(p),...p.discard].filter(c=>kind(c)==='Тварь').length;if(n)yield* attack(g,i,all(g,i,self),36427,n,function*(t,x){hit(g,t,n,x)},{self})},
 36428:function*(g,i,self){yield* attack(g,i,all(g,i,self),36428,0,function*(t){yield* weak(g,t)},{self})},
 36434:function*(g,i,self){const p=g.players[i],n=2*[...under(p),...p.discard].filter(c=>kind(c)==='Волшебник').length;if(n)yield* attack(g,i,all(g,i,self),36434,n,function*(t,x){hit(g,t,n,x)},{self})},
 1501:function*(g,i,self){const n=t=>Math.max(0,10-2*bones(g.players[t]));yield* attack(g,i,all(g,i,self),1501,n,function*(t,x){hit(g,t,n(t),x)},{self})},
}

/* ---------- эффекты карт ---------- */
function recall(type){return function*(g,i,c){
 const p=g.players[i],o=yield* chooseCard(g,i,'Какую карту вернуть из сброса на руку?',c,['discard'],{filter:x=>kind(x)===type,good:true})
 if(o)p.hand.push(pull(p,o));else p.power+=2
}}
function recallAll(type){return function*(g,i){
 const p=g.players[i],back=p.discard.filter(c=>kind(c)===type)
 if(!back.length){p.power+=2;return}
 p.discard=p.discard.filter(c=>kind(c)!==type);p.hand.push(...back)
}}
export const drawN=n=>function*(g,i){draw(g.players[i],n)}
const three=type=>function*(g,i){const p=g.players[i];if(p.discard.filter(c=>kind(c)===type).length>=3)p.power+=3}
function* wild(g,i,options,card){ // случайные беспределы из уничтоженных
 const pool=shuffle(g.trash.filter(isEvent)).slice(0,options)
 if(!pool.length){note(g,'Среди уничтоженных нет беспределов');return}
 const c=pool[yield* ask(g,{who:i,card,text:'Какой беспредел разыграть?',options:pool.map(x=>({card:x,label:names[x]}))})]
 const out=yield* ask(g,{who:i,card:c,text:'Участвовать в этом беспределе самому?',options:[{label:'Не участвовать',w:1},{label:'Участвовать'}]})
 g.trash.splice(g.trash.indexOf(c),1)
 yield* event(g,c,out===0?i:-1)
}
export const effects={
 36100:function*(g,i){g.players[i].fx.top++},
 36101:function*(g,i){const p=g.players[i];if(bones(p)>=3)draw(p,3);else p.power+=2},
 36102:drawN(1),36106:drawN(1),36129:drawN(1),36148:drawN(2),36123:drawN(1),36167:drawN(1),
 36105:function*(g,i){draw(g.players[i],1);g.players[i].fx.blood++},
 36108:recall('Тварь'),36119:recall('Заклинание'),36134:recall('Волшебник'),36140:recall('Сокровище'),
 36162:recallAll('Сокровище'),36164:recallAll('Заклинание'),
 36109:function*(g,i,c){const o=yield* chooseCard(g,i,'Уничтожить карту из своего сброса?',c,['discard'],{skip:'Не уничтожать'});if(o)yield* trash(g,i,pull(g.players[i],o))},
 36117:function*(g,i,c){const p=g.players[i],x=top(g,i);if(x==null)return;const k=yield* ask(g,{who:i,card:x,text:'Верхняя карта колоды: «'+names[x]+'»',options:[{label:'Взять на руку',w:worth(x)},{label:'Уничтожить',w:.3}]});if(k)yield* trash(g,i,x);else p.hand.push(x)},
 36144:function*(g,i){const p=g.players[i],x=top(g,i);if(x==null)return;const k=yield* ask(g,{who:i,card:x,text:'Верхняя карта колоды: «'+names[x]+'»',options:[{label:'Вернуть наверх',w:worth(x)},{label:'Уничтожить',w:.3}]});if(k)yield* trash(g,i,x);else p.deck.push(x)},
 36118:function*(g,i){heal(g,i,2)},
 36120:function*(g,i,c){const t=yield* choosePlayer(g,i,foes(g,i),'Кто вместе с тобой возьмёт 1 карту?',c,0,true);draw(g.players[i],1);draw(g.players[t],1)},
 36121:function*(g,i){const p=g.players[i];if(p.fx.played===1){p.discard.push(...p.hand.splice(0));draw(p,4)}},
 36122:function*(g,i){draw(g.players[i],1);heal(g,i,2)},
 36124:function*(g,i){const p=g.players[i];p.power=Math.max(0,p.power-bones(p))},
 36125:function*(g,i,c){const p=g.players[i];draw(p,2);const o=yield* chooseCard(g,i,'Сбрось карту и получи жизни, равные её стоимости',c,['hand'],{good:p.hp<10});if(!o)return;p.discard.push(pull(p,o));heal(g,i,cost(o.card));if(p.hp===cap(p)&&p.dead){const id=yield* pickToken(g,i,i,'Какой жетон вернуть в стопку?',c);loseToken(g,i,id);poolToken(g,id);note(g,p.name+' возвращает жетон дохлого колдуна',c)}},
 36126:function*(g,i){heal(g,i,3)},
 36137:function*(g,i){const x=top(g,i);if(x==null)return;g.players[i].deck.push(x);note(g,nm(g,i)+' раскрывает карту',x);heal(g,i,cost(x))},
 36139:function*(g,i){const p=g.players[i];p.power+=bones(p)},
 36158:function*(g,i,c){draw(g.players[i],3);hit(g,i,3,{by:i,card:c})},
 36159:function*(g,i){const p=g.players[i];heal(g,i,[...under(p),...p.hand,...p.discard].filter(c=>STARTERS.includes(c)).length)},
 36161:function*(g,i){const p=g.players[i],was=g.main.length;if(!was)return;const c=g.main.pop();if(isEvent(c)){g.trash.push(c);p.power+=3;note(g,p.name+' открывает беспредел: +3 мощи',c)}else{p.deck.push(c);note(g,p.name+' кладёт карту наверх колоды',c)}},
 36163:function*(g,i,c){yield* wild(g,i,1,c)},
 36168:function*(g,i){const p=g.players[i];draw(p,1);for(const z of ['hand','discard']){const k=p[z].indexOf(WEAK);if(k>=0)yield* trash(g,i,p[z].splice(k,1)[0])}},
 36169:function*(g,i){g.players[i].power*=2},
 36005:function*(g,i,c){
  const p=g.players[i],list=foes(g,i).filter(t=>g.players[t].deck.length+g.players[t].discard.length)
  const k=yield* ask(g,{who:i,card:c,text:'Шальная магия: что выбираешь?',options:[{label:'+2 мощи',w:1},...list.map(t=>({player:t,label:'Сыграть верхнюю карту · '+nm(g,t)}))]})
  if(!k){p.power+=2;return}
  const t=list[k-1],x=top(g,t)
  yield* playCard(g,i,x)
  if(p.play.includes(x))yield* offer(g,i,x)
  const at=p.play.lastIndexOf(x);if(at>=0)g.players[t].discard.push(...p.play.splice(at,1))
 },
 36426:function*(g,i,c){const p=g.players[i],two=[top(g,i),top(g,i)].filter(x=>x!=null);if(!two.length)return;const k=yield* ask(g,{who:i,card:c,text:'Две верхние карты колоды. Уничтожить одну?',options:[...two.map(x=>({card:x,label:names[x],w:-worth(x)})),{label:'Оставить обе',w:-.1}]});const gone=k<two.length?two.splice(k,1)[0]:null;p.deck.push(...two.reverse());if(gone!=null)yield* trash(g,i,gone)},
 36429:function*(g,i){const p=g.players[i];p.power+=2*bones(p)},
 36431:function*(g,i){heal(g,i,6)},
 36432:function*(g,i,c){yield* wild(g,i,2,c)},
 36433:function*(g,i,c){const options=[...g.market.map(x=>({card:x,label:names[x]})),{label:'Не менять',w:1}];const k=yield* ask(g,{who:i,card:c,text:'Уничтожить и заменить карту на барахолке?',options});if(k>=g.market.length)return;const x=g.market.splice(k,1)[0];g.toppings.splice(k,1);destroy(g,x);note(g,nm(g,i)+' уничтожает карту с барахолки',x);yield* refill(g)},
 36435:three('Сокровище'),36437:three('Заклинание'),
 1500:function*(g,i){const p=g.players[i],before=p.hand.length;draw(p,2);const fresh=p.hand.slice(before);if(fresh.length){note(g,p.name+' раскрывает: '+fresh.map(c=>names[c]).join(', '),fresh[0]);heal(g,i,fresh.reduce((s,c)=>s+cost(c),0))}},
 1503:function*(g,i,c){const p=g.players[i];for(let k=0;k<2;k++){const o=yield* chooseCard(g,i,'Какую карту положить под низ колоды?',c,['discard'],{good:true,skip:k?'Хватит':'Никакую',floor:2});if(!o)break;p.deck.unshift(pull(p,o))}},
}

/* ---------- групповые атаки легенд и беспределы ---------- */
export function* mass(g,who,card,threat,effect){return yield* attack(g,null,who,card,threat,effect)}
export const group={
 36158:function*(g,who){const r=yield* mass(g,who,36158,8);for(const t of r.hit){const p=g.players[t],left=who.length>1?(t+1)%g.players.length:t,o=yield* chooseCard(g,t,'Карта уйдёт в сброс · '+nm(g,left)+'. Он получит двойной урон от её стоимости',36158,['hand'],{good:true});if(!o)continue;g.players[left].discard.push(pull(p,o));hit(g,left,2*cost(o.card),{by:null,card:36158})}},
 36159:function*(g,who){yield* mass(g,who,36159,5,function*(t,x){hit(g,t,5,x);yield* weak(g,t)})},
 36160:function*(g,who){yield* mass(g,who,36160,6,function*(t){const p=g.players[t];for(const type of ['Затравка','Заклинание','Волшебник','Сокровище','Тварь','Место','Легенда','Фамильяр'])while(p.hand.filter(c=>kind(c)===type).length>1){const o=yield* chooseCard(g,t,'Останется 1 карта типа «'+type+'». Какую уничтожить?',36160,['hand'],{filter:c=>kind(c)===type});yield* trash(g,t,pull(p,o))}})},
 36161:function*(g,who){yield* mass(g,who,36161,4,function*(t){const p=g.players[t],five=[];for(let k=0;k<5;k++){const c=top(g,t);if(c!=null)five.push(c)}const out=five.filter(c=>cost(c)>=1);p.deck.push(...five.filter(c=>cost(c)<1).reverse());p.discard.push(...out);if(out.length)note(g,p.name+' сбрасывает с колоды: '+out.map(c=>names[c]).join(', '),out[0])})},
 36162:function*(g,who){yield* mass(g,who,36162,7,function*(t,x){hit(g,t,7,x)})},
 36163:function*(g,who){yield* mass(g,who,36163,4,function*(t){yield* dropCards(g,t,2,36163);yield* dropStay(g,t,36163)})},
 36164:function*(g,who){const n=t=>3*g.players[t].hand.filter(c=>points(c)>=1).length;yield* mass(g,who,36164,n,function*(t,x){hit(g,t,n(t),x)})},
 36165:function*(g,who){const low=Math.min(...g.players.map(p=>p.hp));yield* mass(g,who.filter(t=>g.players[t].hp>low),36165,t=>g.players[t].hp-low,function*(t){g.players[t].hp=low;note(g,nm(g,t)+' · осталось '+low+' жизней',36165)})},
 36166:function*(g,who){const n=t=>g.players[t].hand.filter(c=>cost(c)>=4).length;yield* mass(g,who.filter(t=>n(t)),36166,3,function*(t){yield* weak(g,t,n(t))})},
 36168:function*(g,who){const n=g.market.filter(c=>kind(c)==='Тварь').length;if(n)yield* mass(g,who,36168,3,function*(t){yield* weak(g,t,n)})},
 36169:function*(g,who){yield* mass(g,who.filter(t=>g.players[t].hand.some(c=>cost(c)>=5)),36169,4,function*(t){const p=g.players[t];p.discard.push(...p.hand.filter(c=>cost(c)>=5));p.hand=p.hand.filter(c=>cost(c)<5)})},
}
const yes=(a,b,w=0)=>[{label:a,w},{label:b}]
const handSum=p=>p.hand.reduce((s,c)=>s+cost(c),0)
export const events={
 36400:function*(g,who,c){for(const t of who){const p=g.players[t],k=yield* ask(g,{who:t,card:c,text:'Сбросить руку и взять 2 карты?',options:yes('Сбросить и взять 2','Получить вялую палочку',p.hand.length<4?1:-1)});if(k)yield* weak(g,t);else{p.discard.push(...p.hand.splice(0));draw(p,2)}}},
 36401:function*(g,who,c){const m=Math.max(...who.map(t=>g.players[t].hp));yield* mass(g,who.filter(t=>g.players[t].hp===m),c,6,function*(t,x){hit(g,t,6,x)})},
 36402:function*(g,who,c){const r=yield* mass(g,who,c,2),open=[];for(const t of r.hit){const x=top(g,t);if(x!=null){open.push({t,x});note(g,nm(g,t)+' раскрывает карту',x)}}if(!open.length)return;const hi=Math.max(...open.map(o=>cost(o.x))),lo=Math.min(...open.map(o=>cost(o.x))),low=open.filter(o=>cost(o.x)===lo);let k=0;for(const o of open)if(hi>lo&&cost(o.x)===hi)g.players[low[k++%low.length].t].discard.push(o.x);else g.players[o.t].deck.push(o.x)},
 36403:function*(g,who,c){for(const t of who){const p=g.players[t];while(p.hp>4&&p.hand.length){const o=yield* chooseCard(g,t,'Потратить 4 жизни и уничтожить карту с руки?',c,['hand'],{skip:'Хватит',floor:p.hp>12?.5:9});if(!o)break;p.hp-=4;yield* trash(g,t,pull(p,o))}}},
 36404:function*(g,who,c){const m=Math.max(...who.map(t=>handSum(g.players[t])));yield* mass(g,who.filter(t=>handSum(g.players[t])===m),c,4,function*(t){yield* weak(g,t,2)})},
 36405:function*(g,who,c){yield* mass(g,who,c,3,function*(t,x){const p=g.players[t],two=[top(g,t),top(g,t)].filter(y=>y!=null);if(!two.length)return;const k=yield* ask(g,{who:t,card:c,show:true,text:'Какую карту уничтожить? Вторую возьмёшь на руку и получишь урон, равный её стоимости',options:two.map(y=>({card:y,label:names[y],w:-worth(y)}))});const gone=two.splice(k,1)[0];if(two.length)p.hand.push(two[0]);yield* trash(g,t,gone);if(two.length)hit(g,t,cost(two[0]),x)})},
 36406:function*(g,who,c){
  const hp=who.map(t=>g.players[t].hp),lo=Math.min(...hp),hi=Math.max(...hp);if(lo===hi)return
  const a=yield* choosePlayer(g,g.turn,who.filter(t=>g.players[t].hp===lo),'Кто из самых хилых меняется жизнями?',c),b=yield* choosePlayer(g,g.turn,who.filter(t=>g.players[t].hp===hi),'Кто из самых могучих меняется жизнями?',c)
  g.players[a].hp=hi;g.players[b].hp=lo;note(g,nm(g,a)+' и '+nm(g,b)+' меняются жизнями',c)
 },
 36407:function*(g,who){for(const t of who){const p=g.players[t];p.deck=shuffle([...p.deck,...p.hand,...p.discard]);p.hand=[];p.discard=[];draw(p,5)}},
 36408:function*(g,who,c){yield* mass(g,who,c,2,function*(t){const p=g.players[t];if(p.hand.length)yield* trash(g,t,p.hand.splice(random(p.hand.length),1)[0]);if(g.magic.length)yield* gain(g,t,g.magic.pop(),'hand')})},
 36409:function*(g,who,c){for(const t of who){const k=yield* ask(g,{who:t,card:c,text:'Получить верхнюю карту основной колоды и уничтожить верхнюю карту своей?',options:yes('Да','Нет',1)});if(k)continue;const x=fromMain(g);if(x!=null){note(g,nm(g,t)+' получает карту',x);yield* gain(g,t,x)}const y=top(g,t);if(y!=null)yield* trash(g,t,y)}},
 36410:function*(g,who,c){for(const t of who){const p=g.players[t];if(!p.hand.length)continue;const m=Math.max(...p.hand.map(cost)),o=yield* chooseCard(g,t,'Уничтожить самую дорогую карту с руки и получить 13 жизней?',c,['hand'],{filter:x=>cost(x)===m,skip:'Нет',floor:p.hp<8?-9:-.1});if(o){yield* trash(g,t,pull(p,o));heal(g,t,13)}}},
 36411:function*(g,who,c,skip){for(const x of shuffle(g.trash.filter(isEvent)).slice(0,2)){const k=g.trash.indexOf(x);if(k<0)continue;g.trash.splice(k,1);yield* event(g,x,skip)}},
 36412:function*(g,who,c){for(const t of who){const p=g.players[t],o=yield* chooseCard(g,t,'Уничтожить карту? За каждое её победное очко возьмёшь карту с основной колоды',c,['hand','discard'],{skip:'Не уничтожать'});if(!o)continue;yield* trash(g,t,pull(p,o));for(let k=0;k<points(o.card);k++){const x=fromMain(g);if(x!=null)p.hand.push(x)}}},
 36413:function*(g,who,c){yield* mass(g,who,c,0,function*(t){const p=g.players[t],s=p.discard.filter(x=>x===SIGN);p.discard=p.discard.filter(x=>x!==SIGN);p.deck.push(...s)})},
 36414:function*(g,who){for(const t of who)for(const x of [...g.players[t].hand])if(attacks[x]){note(g,nm(g,t)+' атакует сам себя',x);yield* attacks[x](g,t,true)}},
 36415:function*(g,who,c){yield* mass(g,who.filter(t=>g.players[t].hp>=10),c,5,function*(t,x){hit(g,t,5,x)})},
 36416:function*(g,who){for(const x of [...g.market])if(attacks[x]&&who.length>1){note(g,'Атака с барахолки · '+names[x],x);yield* attacks[x](g,g.turn,false)}},
 36417:function*(g,who,c){
  const inn=who.filter(t=>g.players[t].dead),ids=[]
  for(const t of inn){const id=yield* pickToken(g,t,t,'Какой жетон отдать на обмен?',c);loseToken(g,t,id);ids.push(id)}
  const mixed=shuffle(ids);inn.forEach((t,k)=>giveToken(g,t,mixed[k]))
 },
 36418:function*(g,who){const t=(g.turn+g.players.length-1)%g.players.length,p=g.players[t];if(!who.includes(t))return;for(const z of ['hand','discard']){const o=yield* chooseCard(g,t,z==='hand'?'Уничтожить карту с руки?':'Уничтожить карту из сброса?',36418,[z],{skip:'Не уничтожать'});if(o)yield* trash(g,t,pull(p,o))}},
 36419:function*(g,who){const t=(g.turn+1)%g.players.length;if(who.includes(t))draw(g.players[t],2)},
 36420:function*(g,who,c){yield* mass(g,who,c,4,function*(t,x){const y=fromMain(g);if(y==null)return;g.players[t].hand.push(y);note(g,nm(g,t)+' берёт карту',y);hit(g,t,cost(y),x)})},
 36421:function*(g,who,c){yield* mass(g,who.filter(t=>g.players[t].hp<=10),c,3,function*(t,x){hit(g,t,3,x)})},
 36422:function*(g,who){const c=g.legends[0];if(group[c])yield* group[c](g,who)},
 36423:function*(g,who){const m=Math.min(...who.map(t=>handSum(g.players[t])));for(const t of who.filter(t=>handSum(g.players[t])===m))draw(g.players[t],2)},
 36424:function*(g,who,c){yield* mass(g,who,c,2,function*(t){if(g.weak.length){g.players[t].deck.push(g.weak.pop());note(g,nm(g,t)+' получает вялую палочку наверх колоды',WEAK)}})},
 36425:function*(g,who,c){yield* mass(g,who.filter(t=>g.players[t].stay.length),c,3,function*(t){yield* dropStay(g,t,c)})},
}
// by: колдун, чья карта вызвала беспредел. Он считается источником урона
export function* event(g,c,skip=-1,by=null){
 const was=g.source??null;g.source=by
 g.events.push(c);note(g,(c>=1433&&c<=1439?'Мегабеспредел! ':'Беспредел! ')+names[c],c)
 const who=ring(g).filter(t=>t!==skip)
 yield* events[c](g,who,c,skip)
 yield* settle(g)
 g.events.splice(g.events.lastIndexOf(c),1);g.trash.push(c);g.source=was
}
export function* fillLegends(g,n){
 while(g.legends.length<n&&g.legend.length){
  const c=g.legend.pop()
  if(isEvent(c))yield* event(g,c);else g.legends.push(c)
 }
}
export function* refill(g){
 while(g.market.length<5&&g.main.length){
  const c=g.main.pop()
  if(isEvent(c)){yield* event(g,c);continue}
  g.market.push(c);g.toppings.push(0)
  if(hasChip(c))g.market.forEach((x,j)=>{if(hasChip(x)&&stock(g)>0)g.toppings[j]++})
 }
 if(g.v===2){yield* fillLegends(g,3);return}
 while(!g.legends.length&&g.legend.length){
  const c=g.legend.pop();g.legends.push(c)
  note(g,'Новая легенда · '+names[c]+(group[c]?'. Групповая атака!':''),c)
  if(group[c])yield* group[c](g,ring(g))
 }
}

/* ---------- действия хода ---------- */
// uses: свойства, которые игрок включает сам (условия лежат в cards2.js)
export const uses={}
function* activate(g,i,c){
 const p=g.players[i];(p.fx.used??=[]).push(c)
 note(g,p.name+' применяет свойство «'+names[c]+'»',c)
 yield* uses[c](g,i,c)
}
// Чужая карта сразу вернётся владельцу, поэтому её свойство предлагается прямо сейчас
export function* offer(g,i,c){
 if(!uses[c]||!usable(g.players[i],c))return
 if(!(yield* ask(g,{who:i,card:c,text:'Применить свойство «'+names[c]+'» сейчас? Потом карта вернётся владельцу',options:[{label:'Применить',w:1},{label:'Не применять'}]})))yield* activate(g,i,c)
}
export function circus(g,i){const p=g.players[i],n=count(p.stay,1259)-(p.fx.circus||0);if(i===g.turn&&p.loser&&n>0){p.fx.circus=(p.fx.circus||0)+n;p.power+=2*n}}
function* begin(g){
 const i=g.turn,p=g.players[i]
 const n=p.stay.filter(c=>[1231,1232,1255].includes(c)).length+count(p.stay,1424)*bones(p)
 if(n){p.power+=n;note(g,p.name+' · +'+n+' мощи от постоянок')}
 circus(g,i)
 if(p.stay.includes(1405)&&g.weak.length&&!(yield* ask(g,{who:i,card:1405,text:'Виагрус: взять на руку вялую палочку? Она даст 3 мощи',options:[{label:'Взять',w:1},{label:'Не брать'}]})))yield* weak(g,i,1,'hand')
}
export function* playCard(g,i,c){
 const p=g.players[i],type=kind(c),power=c===MAGIC?0:stats[c].power
 p[isStay(c)?'stay':'play'].push(c)
 p.power+=power+(isWand(c)?count(p.stay,1257):0)+(c===WEAK?3*count(p.stay,1405):0);p.fx.played++
 const first=type&&!p.fx.types[type];if(type)p.fx.types[type]=1
 note(g,p.name+' играет «'+names[c]+'»'+(power?' · +'+power+' мощи':''),c)
 if(effects[c])yield* effects[c](g,i,c)
 if(attacks[c])yield* attacks[c](g,i,false)
 yield* settle(g)
 if(after.play&&i===g.turn)yield* after.play(g,i,c)
 const place={Волшебник:36154,Тварь:36155,Сокровище:36156,Заклинание:36157}[type]
 if(first&&place&&p.stay.includes(place)){draw(p,1);note(g,p.name+' берёт карту · '+names[place],place)}
}
const SIMPLE=[36000,36001,36003]
function* turn(g,s){yield* flow(g,s);yield* settle(g);if(after.turn){yield* after.turn(g);yield* settle(g)}}
function* flow(g,s){
 const p=g.players[s.i]
 if(s.a==='play'){p.hand.splice(s.k,1);yield* playCard(g,s.i,s.c)}
 if(s.a==='simple'){
  const list=p.hand.filter(c=>SIMPLE.includes(c)),sum=list.reduce((n,c)=>n+stats[c].power+(c===WEAK?3*count(p.stay,1405):0),0)
  p.hand=p.hand.filter(c=>!SIMPLE.includes(c));p.play.push(...list);p.power+=sum;p.fx.played+=list.length
  if(list.some(c=>c!==WEAK))p.fx.types['Затравка']=1
  note(g,p.name+' играет простые карты: '+list.length+(sum?' · +'+sum+' мощи':''),list.includes(SIGN)?SIGN:list[0])
  if(after.play)yield* after.play(g,s.i,null)
 }
 if(s.a==='buy'){
  const pay=price(p,s.z,cost(s.c),s.c),chips=s.chips||0
  p.power-=pay-chips;p.chips-=chips
  const src=s.z==='fam'?p.fam:g[s.z];src.splice(s.k,1);const topping=s.z==='market'?g.toppings.splice(s.k,1)[0]:0
  if(s.c===1509)g.levi=s.i
  // Легенда побеждена: свойства от Константина возвращаются в коробку
  if(s.z==='legends')for(const q of g.players)if(q.extra?.length){note(g,q.name+' возвращает лишнее свойство',36165);delete q.extra}
  p.chips+=topping
  note(g,p.name+' покупает «'+names[s.c]+'» за '+pay+(chips?' (чипсин: '+chips+')':'')+(topping?' · +'+topping+' чипсин':''),s.c)
  yield* gain(g,s.i,s.c,'discard',s.z==='market'||s.z==='legends')
 }
 if(s.a==='use')yield* activate(g,s.i,s.c)
 if(s.a==='skill'){p.fx.skill=1;yield* after.skill(g,s.i)}
 if(s.a==='redeem'){p.chips-=5;loseToken(g,s.i,'tb4');note(g,p.name+' тратит 5 чипсин и уничтожает жетон','tb4')}
 if(s.a==='end'){
  const low=p.play.filter(c=>c===36436)
  p.discard.push(...p.hand,...p.play.filter(c=>c!==36436));p.deck.unshift(...low)
  const extra=after.end?after.end(p):0
  p.hand=[];p.play=[];p.power=0;p.fx=newFx();g.botStage=0
  draw(p,Math.max(0,p.limit+count(p.stay,1256)+(p.hp===cap(p)?2*count(p.stay,1423):0)-(p.less||0)+extra));p.less=0
  if(g.v===2&&g.trophy===s.i&&stock(g)>0&&!has(p,'tb29'))p.chips++
  if(g.v===1&&g.trophy===s.i){draw(p,1);const o=yield* chooseCard(g,s.i,'Главный приз дал лишнюю карту. Какую сбросить?',null,['hand']);if(o)p.discard.push(pull(p,o))}
  g.over=finished(g);if(g.over){g.phase='score';note(g,g.over+'. Подсчёт очков');return}
  delete g.over
  g.turn=(g.turn+1)%g.players.length;g.round++
  const next=g.players[g.turn];next.fx=newFx()
  note(g,'Ход '+g.round+' · '+next.name)
  yield* refill(g)
  if(g.v===2)yield* begin(g)
  const gold=next.stay.filter(c=>c===36130).length;if(gold)heal(g,g.turn,gold*next.stay.length)
 }
}

/* ---------- запуск, пауза и продолжение ---------- */
const clone=x=>JSON.parse(JSON.stringify(x))
function city(g){g.city=g.players.findIndex(p=>[...p.hand,...p.deck,...p.discard,...p.play,...p.stay].includes(36151))}
function commit(g,h){for(const k of Object.keys(g))delete g[k];Object.assign(g,h)}
function execute(g,run){
 const h=clone(run.base),chat=g.chat,paused=g.paused
 h.chat=chat;h.paused=paused;h.fix=g.fix;h.logSeq=(h.logSeq||0)+1
 seeded(run.seed,()=>{
  city(h)
  const it=turn(h,run.spec);let r=it.next(),k=0
  while(!r.done){
   if(k<run.answers.length)r=it.next(run.answers[k++])
   else{h.pending={...run,q:r.value,at:Date.now()};break}
  }
  city(h)
 })
 commit(g,h)
}
function start(g,spec){const base=clone({...g,chat:[],pending:undefined});execute(g,{base,spec,seed:newSeed(),answers:[]})}
function answer(g,k){const {base,spec,seed,answers}=g.pending;execute(g,{base,spec,seed,answers:[...answers,k]})}
export const autoReply=g=>answer(g,best(g.pending.q))
export function rollback(g){if(g.pending){const h=clone(g.pending.base);h.chat=g.chat;commit(g,h)}}

const FIX={hp:'жизни',power:'мощь',dead:'жетоны смерти',card:'карты с колоды',chips:'чипсины',loser:'жетон лошары'}
function applyFix(g,{target,field,delta}){
 const q=g.players[target]
 if(field==='hp')q.hp=Math.max(1,Math.min(cap(q),q.hp+delta))
 if(field==='power')q.power=Math.max(0,q.power+delta)
 if(field==='dead')for(let k=0;k<Math.abs(delta);k++){
  if(delta>0){if(!g.deadPool)break;g.deadPool--;q.dead++;if(g.tokens?.length)(q.tokens??=[]).push(g.tokens.pop())}
  else{if(!q.dead)break;const id=q.tokens?.at(-1);loseToken(g,target,id);poolToken(g,id)}
 }
 if(field==='card')draw(q,delta)
 if(field==='chips')q.chips+=Math.max(-q.chips,Math.min(stock(g),delta))
 if(field==='loser'){q.loser=delta>0;q.hp=Math.min(q.hp,cap(q))}
}
export function autoAct(g,i,b){
 const {action:a,zone:z,idx:k,card:c}=b,p=g.players[i],host=i===0,mine=g.turn===i,q=g.pending
 if(a==='answer'){
  check(q&&q.q.who===i&&b.n===q.answers.length,'Этот выбор уже сделан')
  check(Number.isInteger(b.pick)&&b.pick>=0&&b.pick<q.q.options.length);answer(g,b.pick);return
 }
 if(a==='assist'){check(host&&q&&q.q.who!==i&&Date.now()-q.at>=30000,'Игроку даётся 30 секунд на ответ');note(g,'Ведущий пропускает выбор игрока '+nm(g,q.q.who));answer(g,best(q.q));return}
 if(a==='vote'){
  check(g.fix,'Правка уже решена')
  if(!b.yes){check(i===g.fix.by||g.fix.need.includes(i));note(g,p.name+' отклоняет правку');g.fix=null;return}
  check(g.fix.need.includes(i)&&!g.fix.yes.includes(i));check(!q,'Сначала закончите текущий выбор')
  g.fix.yes.push(i)
  if(g.fix.need.every(x=>g.fix.yes.includes(x))){applyFix(g,g.fix);note(g,'Правка принята всеми · '+g.fix.text);g.fix=null}
  return
 }
 check(!q,'Ждём выбор игрока '+(q?nm(g,q.q.who):''))
 if(a==='fix'){
  const {target,field,delta}=b;check(Number.isInteger(target)&&g.players[target]&&Object.hasOwn(FIX,field)&&(g.v===2||!['chips','loser'].includes(field))&&Number.isInteger(delta)&&delta&&Math.abs(delta)<=10&&(field!=='card'||delta>0&&delta<=3)&&!g.fix)
  const need=g.players.map((_,j)=>j).filter(j=>j!==i&&!g.players[j].bot),text=nm(g,target)+': '+(field==='loser'?(delta>0?'дать':'снять')+' жетон лошары':FIX[field]+' '+(delta>0?'+':'')+delta)
  if(need.length){g.fix={by:i,target,field,delta,text,need,yes:[]};note(g,p.name+' предлагает правку · '+text)}
  else{applyFix(g,{target,field,delta});note(g,'Ручная правка · '+text)}
  return
 }
 if(a==='end'){check(mine||host&&b.force,'Сейчас ход другого игрока');start(g,{a,i:g.turn});return}
 check(mine,'Сейчас ход другого игрока')
 if(a==='simple'){check(p.hand.some(x=>SIMPLE.includes(x)));start(g,{a,i});return}
 if(a==='play'){check(z==='hand'&&Number.isInteger(k)&&p.hand[k]===c&&stats[c],'Карта уже перемещена');start(g,{a,i,k,c});return}
 if(a==='buy'){
  check(['market','legends','magic','fam'].includes(z)&&Number.isInteger(k))
  const src=z==='fam'?p.fam:g[z];check(src[k]===c&&stats[c],'Карта уже перемещена')
  const pay=price(p,z,cost(c),c),chips=b.chips||0
  check(Number.isInteger(chips)&&chips>=0&&chips<=Math.min(p.chips,pay)&&(!chips||g.v===2&&asLegend(p,z)),'Чипсинами можно платить только за легенды')
  check(p.power>=pay-chips,'Не хватает мощи: нужно '+(pay-chips)+', у тебя '+p.power)
  start(g,{a,i,z,k,c,chips});return
 }
 if(a==='use'){
  check(['play','stay'].includes(z)&&Number.isInteger(k)&&p[z][k]===c&&uses[c],'Карта уже перемещена')
  check(ready(p,c),'Это свойство уже применено в этот ход');check(usable(p,c),'Сейчас это свойство применить нельзя')
  start(g,{a,i,c});return
 }
 if(a==='skill'){check(skillId(p),'У тебя нет такого свойства');check(skilled(p),'Свойство уже применено в этот ход');check(skillOk(p),skills[skillId(p)].why);start(g,{a,i});return}
 if(a==='redeem'){check(has(p,'tb4')&&p.chips>=5,'Нужно 5 чипсин');start(g,{a,i});return}
 check(false,'По правилам так нельзя. Ошибку можно исправить через «Предложить правку»')
}
export function autoBot(g){
 const i=g.turn,p=g.players[i]
 if(!g.botStage){
  if(p.hand.some(c=>SIMPLE.includes(c))){start(g,{a:'simple',i});return}
  if(p.hand.length){
   const order=c=>c===1248&&!p.fx.played&&p.hand.length<4?9:c===36169?-9:c===36121?-5:[36102,36105,36106,36148,36122,36123,36158,36167,36168,1201,1204,1213,1219,1236,1240,1400,1406,1407,1414,1415,1417,1426,1519,1521,1523,1524,1525].includes(c)?5:worth(c)*.1
   const k=p.hand.reduce((m,c,j)=>order(c)>order(p.hand[m])?j:m,0)
   start(g,{a:'play',i,k,c:p.hand[k]});return
  }
  const now=[...p.play,...p.stay].filter(c=>usable(p,c)&&(c!==1205||p.loser||p.hp<=cap(p)-7)&&(c!==1215||p.hand.some(x=>worth(x)<=.6))).sort((a,b)=>(a===1410)-(b===1410))
  if(now.length){start(g,{a:'use',i,c:now[0]});return}
  if(has(p,'tb4')&&p.chips>=5){start(g,{a:'redeem',i});return}
  if(skillOk(p)&&(skillId(p)!=='pa5'||p.hp>14)){start(g,{a:'skill',i});return}
  g.botStage=1;return
 }
 if(g.botStage===1){
  const offers=[]
  for(const z of ['legends','market','magic','fam'])(z==='fam'?p.fam:z==='magic'?g.magic.slice(0,1):g[z]).forEach((c,k)=>{const pay=price(p,z,cost(c),c),chips=Math.max(0,pay-p.power);if(!chips||asLegend(p,z)&&g.v===2&&chips<=p.chips)offers.push({z,k,c,chips,w:cost(c)+points(c)*1.5+(attacks[c]?1:0)+(isLegend(c)?8:0)+(z==='market'?g.toppings[k]:0)})})
  if(offers.length){const {z,k,c,chips}=offers.sort((a,b)=>b.w-a.w)[0];start(g,{a:'buy',i,z,k,c,chips});return}
  g.botStage=2;return
 }
 start(g,{a:'end',i})
}
export function publicPending(g,me){
 if(!g.pending)return null
 const {q,answers,at}=g.pending
 if(q.who!==me)return {who:q.who,at,defence:q.defence,n:answers.length}
 return {who:q.who,at,defence:q.defence,n:answers.length,text:q.text,card:q.card,options:q.options.map(({label,card,player,hint,zone})=>({label,card,player,hint,zone}))}
}
