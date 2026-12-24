// Эффекты жетонов дохлых колдунов и колдунских свойств. Тексты лежат в tokens.js.
import {random,shuffle,note,draw} from './core.js'
import {stats,isEvent,isLegend} from './data.js'
import {names,kind,isStay} from './cards1.js'
import {isType,under,skillId} from './cards2.js'
import {propText,own,pain as nasty} from './tokens.js'
import {WEAK,SIGN,nm,cost,worth,foes,ask,choosePlayer,chooseCard,pull,heal,hit,token,gain,weak,trash,top,group,after,tokenFx,playCard,offer,dropCards} from './rules1.js'
import {chips,shame,normal,sure,giveBack} from './rules2.js'
import {attack,attacks,effects,pickToken,loseToken,giveToken} from './rules1.js'

const reveal=function*(g,t){const c=top(g,t);if(c!=null)note(g,nm(g,t)+' раскрывает карту',c);return c}
const dropRandom=(g,t,n)=>{const p=g.players[t];for(let k=0;k<n&&p.hand.length;k++){const c=p.hand.splice(random(p.hand.length),1)[0];p.discard.push(c);note(g,p.name+' сбрасывает случайную карту',c)}}
const burnRandom=zone=>function*(g,t){const p=g.players[t];if(p[zone].length)yield* trash(g,t,p[zone].splice(random(p[zone].length),1)[0])}
const pain=(g,t,n,card)=>hit(g,t,n,{by:null,card})
const legends=p=>p.discard.filter(isLegend).length

/* ---------- жетоны дохлых колдунов: t владелец, by убийца, death: жетон получен за смерть ---------- */
Object.assign(tokenFx,{
 ta0:function*(g,t){const c=g.legends[0];if(group[c]){note(g,'Групповая атака против '+nm(g,t),c);yield* group[c](g,[t])}},
 ta1:function*(g,t){for(const f of foes(g,t)){const o=yield* chooseCard(g,f,'Переложить карту из своего сброса в сброс · '+nm(g,t)+'?','ta1',['discard'],{skip:'Не перекладывать'});if(o){const c=pull(g.players[f],o);g.players[t].discard.push(c);note(g,nm(g,f)+' подкидывает карту · '+nm(g,t),c)}}},
 ta3:function*(g,t){yield* weak(g,t,2)},
 ta4:function*(g,t,{death}){const p=g.players[t];if(death){p.hp=Math.min(p.hp,11);note(g,p.name+' воскресает с '+p.hp+' жизнями','ta4')}},
 ta5:function*(g,t){draw(g.players[t],1)},
 ta6:function*(g,t){yield* weak(g,t)},
 ta11:function*(g,t){const c=yield* reveal(g,t);if(c==null)return;const f=yield* choosePlayer(g,t,foes(g,t),'Кому отдать «'+names[c]+'» на руку?',c);g.players[f].hand.push(c);note(g,nm(g,f)+' получает карту',c)},
 ta12:burnRandom('hand'),
 ta13:function*(g,t,{by,death}){if(death&&by!=null)hit(g,by,8,{by:t,plain:true,card:'ta13'})},
 ta15:function*(g,t){dropRandom(g,t,2)},
 ta16:function*(g,t){const o=yield* chooseCard(g,t,'Какую карту из сброса уничтожить?','ta16',['discard']);if(o)yield* trash(g,t,pull(g.players[t],o))},
 ta17:burnRandom('discard'),
 ta19:function*(g,t){yield* dropCards(g,t,3,'ta19')},

 tb1:function*(g,t){pain(g,t,g.players[t].chips,'tb1')},
 tb2:function*(g,t){for(const f of foes(g,t))chips(g,f,1)},
 tb6:function*(g,t){if(g.players[t].loser)normal(g,t);else shame(g,t)},
 tb7:function*(g,t){const p=g.players[t],l=p.hand.filter(isLegend);if(!l.length)return;p.hand=p.hand.filter(c=>!isLegend(c));p.deck=shuffle([...p.deck,...l])},
 tb8:function*(g,t){const p=g.players[t];if(!p.discard.length)return;const f=yield* choosePlayer(g,t,foes(g,t),'Кто получит случайную карту из твоего сброса?','tb8',0,true),c=p.discard.splice(random(p.discard.length),1)[0];note(g,nm(g,f)+' получает карту',c);yield* gain(g,f,c)},
 tb9:function*(g,t){const c=yield* reveal(g,t);if(c==null)return;if(yield* sure(g,t,c,'Верхняя карта колоды: «'+names[c]+'»','Уничтожить','Оставить наверху',cost(c)?-worth(c):1))yield* trash(g,t,c);else g.players[t].deck.push(c)},
 tb10:function*(g,t){yield* weak(g,t,legends(g.players[t]))},
 tb11:function*(g,t){let n=0;for(const f of foes(g,t))if(yield* sure(g,f,'tb11','Показать '+nm(g,t)+' средний палец? За каждый палец он сбросит карту','Показать','Пожалеть')){n++;note(g,nm(g,f)+' показывает средний палец · '+nm(g,t))}yield* dropCards(g,t,n,'tb11')},
 tb12:function*(g,t){const c=yield* reveal(g,t);if(c==null)return;g.players[t].deck.push(c);if(isLegend(c))token(g,t)},
 tb13:function*(g,t){
  const p=g.players[t],f=foes(g,t),k=yield* ask(g,{who:t,card:'tb13',text:'С кем поменяться жизнями?',options:f.map(j=>({player:j,label:nm(g,j),w:g.players[j].hp}))}),q=g.players[f[k]]
  const [a,b]=[p.hp,q.hp];p.hp=Math.min(b,p.loser?15:25);q.hp=Math.min(a,q.loser?15:25);note(g,p.name+' и '+q.name+' меняются жизнями','tb13')
 },
 tb14:function*(g,t){const p=g.players[t];if(p.stay.length)p.deck=shuffle([...p.deck,...p.stay.splice(0)])},
 tb15:function*(g,t){if(g.players[t].loser)token(g,t);else shame(g,t)},
 tb16:function*(g,t,{by,death}){if(death&&by!=null&&g.players[by].loser&&(yield* sure(g,by,'tb16','Перестать быть лошарой?','Стать нормальным','Остаться лошарой')))normal(g,by)},
 tb17:function*(g,t){const p=g.players[t],n=Math.ceil(p.chips/2);if(n){p.chips-=n;note(g,p.name+' теряет чипсины · '+n)}},
 tb18:function*(g,t){for(let k=0;k<2&&g.weak.length;k++)g.players[t].deck.unshift(g.weak.pop());note(g,nm(g,t)+' кладёт вялые палочки под низ колоды',WEAK)},
 tb20:function*(g,t){for(const f of foes(g,t)){const o=yield* chooseCard(g,f,'Передать знак на руку · '+nm(g,t)+'?','tb20',['hand','discard'],{filter:c=>c===SIGN,skip:'Не передавать'});if(o){g.players[t].hand.push(pull(g.players[f],o));note(g,nm(g,f)+' передаёт знак · '+nm(g,t),SIGN)}}},
 tb21:function*(g,t){yield* weak(g,t,1,'deck')},
 tb22:function*(g,t){shame(g,t)},
 tb23:function*(g,t){chips(g,t,1)},
 tb24:function*(g,t,{by,death}){if(death&&by!=null)chips(g,by,2)},
 tb25:function*(g,t){const h=g.players[t].hand;if(!h.length)return;const c=h.reduce((m,x)=>cost(x)>cost(m)?x:m);note(g,nm(g,t)+' раскрывает руку: '+h.map(x=>names[x]).join(', '),c);pain(g,t,cost(c),'tb25')},
 tb27:function*(g,t){pain(g,t,4*legends(g.players[t]),'tb27')},
 tb28:function*(g,t){if(!g.main.length)return;const c=g.main.pop();note(g,'Верхняя карта основной колоды',c);if(isEvent(c)){g.trash.push(c);token(g,t)}else g.main.push(c)},
})

/* ---------- колдунские свойства ---------- */
const spell=c=>kind(c)==='Заклинание'||isType(c,'Заклинание'),wizard=c=>kind(c)==='Волшебник'||isType(c,'Волшебник')
// Карта получена: куда её положить
after.gain=function*(g,i,c,to,from){
 const p=g.players[i]
 if(i===g.turn&&p.fx)(p.fx.got??=[]).push(c)
 if(p.prop==='pb3'&&wizard(c)){chips(g,i,1);if(p.loser&&(yield* sure(g,i,'pb3','Перестать быть лошарой?','Стать нормальным','Остаться лошарой')))normal(g,i)}
 if(to!=='discard')return to
 if(own(p,'pa0')&&from&&cost(c)<=4){note(g,p.name+' кладёт карту наверх колоды',c);return 'deck'}
 if((p.prop==='pb2'&&isType(c,'Тварь')||p.prop==='pb6'&&isStay(c))&&(yield* sure(g,i,c,'Положить «'+names[c]+'» наверх колоды?','Наверх колоды','В сброс')))return 'deck'
 return to
}
// Карта сыграна в свой ход. c=null: сыграны простые карты
after.play=function*(g,i,c){
 const p=g.players[i],fx=p.fx,type=c==null?'':kind(c)
 if(own(p,'pa2')&&!fx.four&&Object.keys(fx.types).length>3){fx.four=1;p.power++;draw(p,1);note(g,p.name+' · 4 разных типа: +1 мощь и карта','pa2')}
 if(c==null)return
 if(own(p,'pa3')&&(type==='Волшебник'||type==='Тварь')){
  const seen=(fx.seen??={})[type]??=[];if(!seen.includes(c)){seen.push(c);if(seen.length===2){p.power+=2;note(g,p.name+' · +2 мощи от свойства','pa3')}}
 }
 if(own(p,'pa4')&&type==='Сокровище'&&(fx.loot=(fx.loot||0)+1)===2){const o=yield* chooseCard(g,i,'Какую карту из сброса положить наверх колоды?','pa4',['discard'],{good:true,skip:'Никакую'});if(o)p.deck.push(pull(p,o))}
 if(own(p,'pa6')&&spell(c)){const x=top(g,i);if(x!=null)(yield* sure(g,i,x,'Верхняя карта твоей колоды: «'+names[x]+'»','Сбросить','Оставить наверху',.7-worth(x)))?p.discard.push(x):p.deck.push(x)}
 if(own(p,'pa7')&&type==='Тварь')heal(g,i,stats[c].vp||0)
 if(p.prop==='pb6'&&isStay(c))chips(g,i,1)
}
// Сколько карт свойство добавит к новой руке
after.end=p=>{const got=p.fx?.got||[];return own(p,'pa1')?got.filter(c=>kind(c)==='Волшебник').length:p.prop==='pb0'?got.filter(spell).length:0}
after.skill=function*(g,i){
 const p=g.players[i]
 const id=skillId(p)
 note(g,p.name+' применяет колдунское свойство',id)
 if(id==='pa5'&&!hit(g,i,4,{by:i,card:'pa5'}))draw(p,1)
 if(id==='pb4')chips(g,i,1)
 if(id==='pb9'){
  const list=foes(g,i).filter(t=>g.players[t].deck.length+g.players[t].discard.length),t=yield* choosePlayer(g,i,list,'Чью верхнюю карту сыграть?','pb9')
  if(t<0)return
  const c=top(g,t)
  yield* playCard(g,i,c);yield* offer(g,i,c)
  if(giveBack(g,i,t,c))p.fx.ghost.push(c)
 }
}
// Гробница Нила: избежал собственной палочки, значит пробудил «Нила»
after.own=function*(g,i,card){
 const p=g.players[i],k=p.hand.indexOf(1507),n=g.special.indexOf(1518)
 if(k<0||n<0||!(yield* sure(g,i,1507,'Избежать своей атаки «'+names[card]+'», уничтожить «Гробницу Нила» и получить «Нила»?','Пробудить Нила')))return false
 p.hand.splice(k,1);draw(p,1);yield* trash(g,i,1507);g.special.splice(n,1)
 note(g,p.name+' пробуждает «'+names[1518]+'»!',1518);yield* gain(g,i,1518);return true
}

/* ---------- карты первой части, которые работают с жетонами ---------- */
// Константин: ещё одно случайное свойство до следующей побеждённой легенды
effects[36165]=function*(g,i,c){
 const p=g.players[i],free=Object.keys(propText).filter(id=>id.startsWith('pa')&&!g.players.some(q=>own(q,id)))
 if(!free.length){note(g,'Свободных колдунских свойств не осталось',c);return}
 const id=free[random(free.length)];(p.extra??=[]).push(id)
 note(g,p.name+' получает свойство до следующей побеждённой легенды: '+propText[id],id)
}
// Некромантика: с «Большим костецом» можно обменяться жетонами, сработают эффекты обоих
attacks[36110]=function*(g,i,self){
 const p=g.players[i],list=foes(g,i).filter(t=>g.players[t].tokens?.length)
 if(self||!under(p).includes(36132)||!p.tokens?.length||!list.length)return
 const best=t=>Math.min(...g.players[t].tokens.map(nasty)),mine=Math.max(...p.tokens.map(nasty))
 const options=[...list.map(t=>({player:t,label:nm(g,t),w:mine-best(t)})),{label:'Не меняться',w:0}]
 const t=options[yield* ask(g,{who:i,card:36110,text:'Некромантика: с кем обменяться жетонами дохлых колдунов?',options})].player
 if(t==null)return
 yield* attack(g,i,[t],36110,0,function*(x,ctx){
  const who=ctx.by??i,other=x===who?t:x,a=g.players[who],b=g.players[other]
  if(who===other||!a.tokens?.length||!b.tokens?.length)return
  const his=yield* pickToken(g,who,other,'Какой жетон забрать · '+b.name+'?',36110,true),own=yield* pickToken(g,who,who,'Какой свой жетон отдать?',36110)
  loseToken(g,who,own);loseToken(g,other,his);giveToken(g,who,his);giveToken(g,other,own)
  note(g,a.name+' и '+b.name+' меняются жетонами',36110)
 })
}
