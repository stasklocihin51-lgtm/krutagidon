'use client'
import {useEffect,useState} from 'react'
import {Shield,Swords,Eye,Check,X,ChevronRight,ChevronLeft,Lightbulb,Hourglass,Wrench,Minus,Plus,Bot} from 'lucide-react'
import {stats,isEvent} from './data'
import {base} from './net'
import {names} from './cards1'
import {price,asLegend,usable,skills,skillId,skillOk} from './cards2'
const img=id=>base+'c/'+id+'.webp'
const Btn=({children,...p})=><button type="button" {...p}>{children}</button>

export function Choice({g,busy,send,color}){
 const q=g.pending,[hidden,hide]=useState(false),[picked,pick]=useState(null)


 if(!q||q.who!==g.me||!q.options)return null
 if(hidden)return <button className="choiceBack" onClick={()=>hide(false)}><Hourglass/>Вернуться к выбору</button>
 const cards=q.options.map((o,k)=>({...o,k})).filter(o=>o.card),rest=q.options.map((o,k)=>({...o,k})).filter(o=>!o.card)
 const go=k=>send('answer',{n:q.n,pick:k}),sel=cards.find(o=>o.k===picked)
 return <div className="overlay choiceShade"><div className={'box popup choice'+(q.defence?' danger':'')} role="dialog" aria-modal="true" aria-label="Нужен твой выбор">
  <div className="choiceHead">{q.card&&<img src={img(q.card)} alt={names[q.card]||''}/>}<div><small>{q.defence?<><Shield/>Тебя атакуют</>:<><Swords/>Твой выбор</>}</small><h2>{q.text}</h2></div></div>
  {cards.length>0&&<div className="row choices">{cards.map(o=><button key={o.k} className={'card pick'+(picked===o.k?' on':'')} aria-pressed={picked===o.k} onClick={()=>pick(o.k)}><img src={img(o.card)} alt={o.label}/><span>{o.zone==='discard'?'из сброса':o.zone==='stay'?'в игре':o.zone==='hand'?'с руки':' '}</span></button>)}</div>}
  {sel?.hint&&<p>{sel.label}: {sel.hint}.</p>}
  <div className="choiceButtons">{cards.length>0&&<Btn className="primary" disabled={busy||!sel} onClick={()=>go(picked)}>{sel?(q.defence?'Защититься: ':'Выбрать: ')+sel.label:'Нажми на карту'}</Btn>}
  {rest.map(o=><Btn key={o.k} disabled={busy} className={cards.length?'':'option'} style={o.player!=null?{'--pc':color[o.player]}:undefined} onClick={()=>go(o.k)}>{o.label}{o.player===g.me?' (ты)':''}{o.player!=null&&<small>♥ {g.players[o.player].hp}</small>}</Btn>)}</div>
  <Btn className="link" onClick={()=>hide(true)}><Eye/>Посмотреть на стол</Btn>
 </div></div>
}

// Решить за игрока ведущий может через 30 секунд, до этого кнопки нет
function Assist({at,busy,send}){
 const [late,set]=useState(false)
 useEffect(()=>{const t=setTimeout(()=>set(true),Math.max(0,at+30500-Date.now()));return ()=>clearTimeout(t)},[at])
 return late&&<Btn disabled={busy} onClick={()=>send('assist')}>Не отвечает? Решить за игрока</Btn>
}
// Место занял бот, или игрок, которого все ждут, пропал со связи
export function Away({g,busy,send}){
 if(g.players[g.me].sub)return <div className="wait" role="status"><Bot/><span>Пока тебя не было, за тебя играет бот.</span><Btn className="primary" disabled={busy} onClick={()=>send('back')}>Вернуться в игру</Btn></div>
 const need=g.phase==='choose'?g.wait||[]:g.pending?[g.pending.who]:[g.turn],i=need.find(i=>i!==g.me&&g.away?.includes(i)&&!g.players[i].bot)
 if(i===undefined)return null
 return <div className="wait" role="status"><Hourglass/><span>{g.players[i].name} не на связи.{g.me===0&&i>0?' Можно подождать или посадить бота. Место за игроком останется.':''}</span>{g.me===0&&i>0&&<Btn disabled={busy} onClick={()=>send('sub',{target:i})}>Посадить бота</Btn>}</div>
}
export function Banners({g,busy,send}){
 const q=g.pending,f=g.fix
 return <><Away g={g} busy={busy} send={send}/>{q&&q.who!==g.me&&<div className="wait" role="status"><Hourglass/><span>{g.players[q.who].name} {q.defence?'решает, защищаться ли':'делает выбор'}…</span>{g.me===0&&<Assist at={q.at} busy={busy} send={send}/>}</div>}
 {f&&<div className="wait fix" role="status"><Wrench/><span>Правка от {g.players[f.by].name}: <b>{f.text}</b></span>{f.need.includes(g.me)&&!f.yes.includes(g.me)?<><Btn className="primary" disabled={busy} onClick={()=>send('vote',{yes:true})}><Check/>Согласен</Btn><Btn disabled={busy} onClick={()=>send('vote',{yes:false})}><X/>Против</Btn></>:<><small>Согласны {f.yes.length} из {f.need.length}</small>{f.by===g.me&&<Btn disabled={busy} onClick={()=>send('vote',{yes:false})}>Отменить</Btn>}</>}</div>}</>
}

export function Fix({g,target,send,busy}){
 const [field,setField]=useState('hp'),[n,setN]=useState(1)
 const people=g.players.filter((p,i)=>!p.bot&&i!==g.me).length
 return <details className="fixForm"><summary><Wrench/>Исправить ошибку</summary><p>{people?'Правка сработает, когда согласятся все живые игроки.':'За столом только боты, правка сработает сразу.'}</p>
 <div className="line"><select aria-label="Что исправить" value={field} onChange={e=>{setField(e.target.value);setN(1)}}><option value="hp">Жизни</option><option value="power">Мощь</option><option value="dead">Жетоны смерти</option><option value="card">Взять карты</option>{g.v===2&&<><option value="chips">Чипсины</option><option value="loser">Жетон лошары</option></>}</select>
 <Btn aria-label="Меньше" disabled={n<=(field==='card'?1:field==='loser'?-1:-10)} onClick={()=>setN(n-1||-1)}><Minus/></Btn><b>{field==='loser'?n>0?'Дать':'Снять':(n>0?'+':'')+n}</b><Btn aria-label="Больше" disabled={n>=(field==='card'?3:field==='loser'?1:10)} onClick={()=>setN(n+1||1)}><Plus/></Btn></div>
 <Btn disabled={busy||!!g.fix||!!g.pending} onClick={()=>send('fix',{target,field,delta:n},true)}>{people?'Предложить правку':'Применить'}</Btn></details>
}

// Сколько мощи и чипсин нужно за карту. Чипсинами платят только за легенды второй части
export function bill(g,z,c){const p=g.players[g.me],pay=price(p,z,stats[c]?.cost||0,c),need=Math.max(0,pay-p.power),max=g.v===2&&asLegend(p,z)?Math.min(p.chips,pay):0;return {pay,max,need:Math.min(need,max),ok:need<=max}}
const free=g=>g.auto&&g.phase==='game'&&g.turn===g.me&&!g.pending&&!g.players[g.me].sub
export function canBuy(g,z,c){return !!(free(g)&&stats[c]&&['market','legends','magic','fam'].includes(z)&&bill(g,z,c).ok)}
export function canUse(g,z,c){return !!(free(g)&&(z==='play'||z==='stay')&&usable(g.players[g.me],c))}

export function canSkill(g){return !!(free(g)&&skillOk(g.players[g.me]))}
export function canRedeem(g){const p=g.players[g.me];return !!(free(g)&&p.tokens?.includes('tb4')&&p.chips>=5)}

export function Coach({g}){
 const [off,setOff]=useState(true)
 useEffect(()=>setOff(localStorage.getItem('kruta-coach')==='off'),[])
 if(off||!g.auto)return null
 const p=g.players[g.me],mine=g.turn===g.me
 const buys=[...g.legends.map(c=>['legends',c]),...g.market.map(c=>['market',c]),...g.magic.slice(0,1).map(c=>['magic',c]),...p.fam.map(c=>['fam',c])].filter(([z,c])=>canBuy(g,z,c)),ready=[...p.play,...p.stay].find(c=>canUse(g,'play',c))
 const text=g.pending?.who===g.me?'Игра ждёт твоего выбора.':!mine?'Сейчас ходит '+g.players[g.turn].name+'. Если тебя атакуют, игра спросит, защищаться ли.':p.hand.length?(p.power?'Доиграй карты с руки. ':'Нажимай на карты в руке или на «Сыграть всё». ')+'Мощь ⚡, урон и добор посчитаются сами.':ready?'У карты «'+names[ready]+'» есть свойство: нажми на неё среди сыгранных карт и примени.':canSkill(g)&&skillId(p)!=='pa5'?'Готово твоё колдунское свойство. Нажми «'+skills[skillId(p)].name+'».':buys.length?'У тебя '+p.power+' ⚡'+(g.v===2&&p.chips?' и чипсины: '+p.chips+' (ими можно доплатить за легенду)':'')+'. Карты с золотой рамкой тебе по карману: нажми на любую и купи.':'Больше ничего не купить. Нажимай «Завершить ход»: игра сама раздаст новую руку.'
 return <div className="coach"><Lightbulb/><span>{text}</span><Btn aria-label="Выключить подсказки" onClick={()=>{localStorage.setItem('kruta-coach','off');setOff(true)}}><X/></Btn></div>
}

export function EventFlash({g}){
 const [card,setCard]=useState(null),[seen,setSeen]=useState(null)
 const last=g.log.find(e=>e.card&&(isEvent(e.card)&&/^(Беспредел|Мегабеспредел)!/.test(e.text)||/^Новая легенда/.test(e.text)))
 useEffect(()=>{if(seen!==null&&last&&last.id!==seen&&g.auto)setCard(last);setSeen(last?.id||'')},[last?.id])
 useEffect(()=>{if(!card)return;const t=setTimeout(()=>setCard(null),5000);return ()=>clearTimeout(t)},[card])
 if(!card||g.pending?.who===g.me)return null
 return <button className="flash" onClick={()=>setCard(null)}><img src={img(card.card)} alt=""/><span><b>{isEvent(card.card)?card.text.split('!')[0]+'!':'Новая легенда'}</b>{isEvent(card.card)?'Эффект применяется сам':card.text.includes('атака')?'Она бьёт по всем: читай жёлтый текст':'Её можно купить'}</span></button>
}

const wizard=(prop,tok)=>({t:'Ты не просто колдун, а особенный',c:[prop,tok],x:['До первого хода выбери колдунское свойство: оно работает всю партию. Потом выбери фамильяра, вместе с ним придёт твой колдун.','Умер? Тянешь жетон дохлого колдуна. Его эффект срабатывает сам, а розовые и оранжевые «постоянки» остаются с тобой до конца.']})
const slides1=[
 {t:'Цель: набрать больше победных очков',c:[36138,36166],x:['Ты колдун с 20 жизнями и слабой колодой. Каждый ход ты играешь карты, покупаешь новые и бьёшь врагов.','Очки ★ напечатаны в левом нижнем углу карт. В конце считаются все карты твоей колоды.']},
 {t:'Сыграй карты с руки',c:[36001,36104],x:['Мышью: наведи на карту, чтобы прочитать, и нажми, чтобы сыграть. На телефоне карта откроется крупно с кнопкой «Сыграть». Лимита нет, а «Сыграть всё» разыграет руку за тебя.','Мощь ⚡, урон, лечение и добор игра посчитает сама. Если нужна цель, она спросит.']},
 {t:'Потрать мощь на покупки',c:[36103,36005],x:['Цена карты указана в круге справа внизу. Доступное подсвечено золотой рамкой.','Купленная карта идёт в сброс и попадёт на руку позже. Фамильяра тоже надо купить: он стоит 6.']},
 wizard('pa2','ta2'),
 {t:'Атакуй и защищайся',c:[36104,36136],x:['Красный значок с мечами: атака. Синий щит: защита. Если тебя бьют, игра предложит защитные карты с твоей руки.','У кого кончились жизни, тот тянет случайный жетон смерти (−3 очка и подлянка) и воскресает с 20. Убийца забирает главный приз.']},
 {t:'Заверши ход',c:[36401,36159],x:['Остаток руки и сыгранное уйдут в сброс, мощь сгорит, а ты возьмёшь 5 новых карт. Постоянки с флажком остаются в игре.','Беспределы и групповые атаки легенд срабатывают сами. Партия кончается, когда иссякнут легенды, основная колода или жетоны смерти.']},
]
const slides2=[
 {t:'Цель: набрать больше победных очков',c:[1203,1408],x:['Ты колдун с 20 жизнями и слабой колодой. Каждый ход ты играешь карты, покупаешь новые и бьёшь врагов.','Очки ★ напечатаны в левом нижнем углу карт. В конце считаются все карты твоей колоды.']},
 {t:'Сыграй карты с руки',c:[36001,1224],x:['Нажми на карту и выбери «Сыграть». Лимита нет: можно сыграть всю руку. Мощь ⚡, урон и добор игра посчитает сама.','Значок ❋ значит, что свойство включаешь ты сам, один раз за ход. Такая карта светится среди сыгранных: нажми на неё.']},
 {t:'Копи чипсины и покупай',c:[1214,1401],x:['Доступные карты подсвечены золотой рамкой. Обычные карты покупают за мощь, а за легенды можно доплатить чипсинами: 1 чипсина = 1 мощь.','Если на карте барахолки лежат чипсины ▲, ты заберёшь их вместе с ней. Фамильяр стоит 6 мощи.']},
 wizard('pb4','tb24'),
 {t:'Атакуй, защищайся и не будь лошарой',c:[1200,1230],x:['Красный значок с мечами: атака. Синий щит: защита. Если тебя бьют, игра предложит защитные карты с твоей руки.','У кого кончились жизни, тот тянет случайный жетон смерти (−3 очка и подлянка), а убийца забирает приз и по чипсине в конце хода. Лошара 🤡 живёт максимум с 15 жизнями и теряет 5 очков.']},
 {t:'Заверши ход',c:[1115,1434],x:['Остаток руки и сыгранное уйдут в сброс, мощь сгорит, а ты возьмёшь 5 новых карт. Чипсины и постоянки с флажком остаются.','Беспределы и мегабеспределы срабатывают сами. Партия кончается, когда иссякнут легенды, основная колода или жетоны смерти.']},
]
export function Tour({done,v}){
 const slides=v===2?slides2:slides1
 const [k,setK]=useState(0),s=slides[k],end=k===slides.length-1
 return <div className="overlay tourShade"><div className="box popup tour" role="dialog" aria-modal="true" aria-label="Обучение">
  <div className="eyebrow">Как играть · {k+1} из {slides.length}</div><h2>{s.t}</h2>
  <div className="tourCards">{s.c.map(c=><img key={c} src={img(c)} alt={names[c]}/>)}</div>
  {s.x.map(x=><p key={x}>{x}</p>)}
  <div className="dots">{slides.map((_,j)=><i key={j} className={j===k?'on':''}/>)}</div>
  <div className="tourNav">{k?<Btn onClick={()=>setK(k-1)}><ChevronLeft/>Назад</Btn>:<Btn onClick={done}>Пропустить</Btn>}<Btn className="primary" onClick={()=>end?done():setK(k+1)}>{end?'Играть!':'Дальше'}{!end&&<ChevronRight/>}</Btn></div>
 </div></div>
}
