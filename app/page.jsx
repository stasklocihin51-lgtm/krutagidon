'use client'
import {useEffect,useRef,useState} from 'react'
import {Users,Bot,Pause,Play,ScrollText,Copy,LogOut,Plus,Minus,X,Flame,Zap,Heart,Skull,MessageCircle,Settings,Check,Crown,UserRound,Layers,Eye,Dices,Triangle,Star,Send,Volume2,VolumeX,Shield,BookOpen,SquareArrowOutUpRight,RotateCcw} from 'lucide-react'
import {base,p2p,table,watch} from './net'
import {useFx,Peek,mouse,wake,useMute} from './fx'
import {stats,score,isEvent} from './data'
import {Activity,Social} from './social'
import {Choice,Banners,Away,Fix,Coach,EventFlash,Tour,canBuy,canUse,canSkill,canRedeem,bill} from './auto'
import {names} from './cards1'
import {powers,ready,asLegend,skills,skillId,skilled} from './cards2'
import {tokenText,propText,label3,board} from './tokens'
const img=id=>base+'c/'+id+'.webp'
const title=v=>v===1?'Крутагидон':'Чипсихоз'
const color=['#61ddff','#ff6da5','#ffce46','#92eb88','#cc99ff']
const label={market:'Барахолка',legends:'Легенды',magic:'Шальная магия',weak:'Вялые палочки',hand:'Рука',discard:'Сброс',play:'Сыграно',stay:'Постоянки',fam:'Фамильяр',revealed:'Открытые карты',special:'Палочка-хреналочка',trash:'Уничтоженные',events:'Событие',deck:'Колода',city:'Р’льех',trophy:'Главный приз',choices:'Фамильяр',props:'Колдунское свойство'}
const face=q=>board(q.board)
const key=code=>'kruta-v1-'+code
function Button({children,...props}){return <button type="button" {...props}>{children}</button>}
function clean(x){return x.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,7)}
export default function Game(){
 const [g,setG]=useState(null),[name,N]=useState(''),[code,C]=useState(''),[v,V]=useState(1),[joining,J]=useState(false),[busy,B]=useState(false),[toast,T]=useState(''),[modal,M]=useState(null),[offline,O]=useState(false),[last,L]=useState(''),[msg,W]=useState(''),[dest,D]=useState('discard'),[who,H]=useState(0),[chips,F]=useState(0),[trait,R]=useState(''),[old,A]=useState(null)
 const [count,setCount]=useState(1),[short,setShort]=useState(false)
 const [wide,setWide]=useState(false),[dock,setDock]=useState(null),[read,markRead]=useState(''),[focusLog,focus]=useState(0)
 const [tour,setTour]=useState(false)
 const {pops,banner}=useFx(g),[mute,toggleMute]=useMute()
 const live=useRef(null),lock=useRef(false),timer=useRef(null)
 const me=g?.me,p=g?.players[me],host=me===0,mine=g?.turn===me&&!g?.players[me].sub,game=g?.phase==='game',two=g?.v===2,auto=!!g?.auto
 const visible=!!g&&(dock??(wide&&game)),messages=g?.chat||[]
 const unread=visible?0:(messages.findIndex(e=>e.id===read)<0?messages.length:messages.findIndex(e=>e.id===read))
 useEffect(()=>{const media=window.matchMedia('(min-width:1150px) and (min-height:570px)');const resize=()=>{setWide(media.matches);setDock(null)};resize();media.addEventListener('change',resize);return ()=>media.removeEventListener('change',resize)},[])
 useEffect(()=>{if(visible&&messages.length)markRead(messages[0].id)},[visible,messages[0]?.id])
 const tourKey=(g?.v??v)===2?'kruta-tour-2':'kruta-tour'
 const botActive=game&&g.players[g.turn]?.bot,withBots=g?.players.some(x=>x.bot)
 useEffect(()=>{if(auto&&g?.phase==='choose'&&!localStorage.getItem(tourKey))setTour(true)},[auto,g?.phase,tourKey])
 function endTour(){localStorage.setItem(tourKey,'1');setTour(false)}
 const flash=t=>{T(t);clearTimeout(timer.current);timer.current=setTimeout(()=>T(''),3300)}
 function close(){M(null);A(null)}
 function ask(text,run){A(null);M({type:'ask',text,run})}
 function home(){live.current=null;W('');setDock(null);markRead('');setG(null);close();O(false);J(false);C('');history.replaceState(null,'',base);L(localStorage.getItem('kruta-last')||'')}
 function accept(s){if(s.code===live.current?.code&&s.rev<live.current.rev)return;live.current=s;setG(s)}
 async function send(action,fields={},hide=false){
  const sync=action==='sync',before=live.current
  if(lock.current)return
  if(!sync){lock.current=true;B(true)}
  try{
   const room=fields.code||before?.code||code
   let token=action==='create'?null:localStorage.getItem(key(room))
   if(!token)token=Array.from(crypto.getRandomValues(new Uint8Array(20)),a=>a.toString(16).padStart(2,'0')).join('')
   const s=await table({name:name.trim(),v,code:room,token,rev:before?.rev,away:before?.away,action,...fields})
   if(sync&&(before!==live.current||lock.current))return
   O(false)
   if(s.left||s.missing){localStorage.removeItem('kruta-last');home();if(s.missing){J(true);C(room);flash(s.error)}return}
   if(s.error){if(s.state){accept(s.state);close()}flash(s.error);return}
   if(s.same)return
   if(!before){localStorage.setItem(key(s.code),token);localStorage.setItem('nickname',s.players[s.me].name);localStorage.setItem('kruta-last',s.code);history.replaceState(null,'',base+'?room='+s.code);C(s.code);N(s.players[s.me].name)}
   if(hide||s.phase!==before?.phase)close()
   else if(s.turn!==before?.turn)M(cur=>cur?.type==='card'&&cur.z!=='view'?null:cur)
   accept(s)
   if(action==='chat')W(cur=>cur===fields.text?'':cur)
  }catch{if(sync)O(true);else flash('Нет связи со столом. Попробуй ещё раз.')}
  finally{if(!sync){B(false);lock.current=false}}
 }
 useEffect(()=>{
  let room=clean(new URLSearchParams(location.search).get('room')||'')
  N(localStorage.getItem('nickname')||'');L(localStorage.getItem('kruta-last')||'')
  if(room){J(true);C(room);if(localStorage.getItem(key(room)))send('sync',{code:room})}
 },[])
 useEffect(()=>{if(g?.code)return watch(g.code,()=>send('sync'))},[g?.code])
 useEffect(()=>{addEventListener('pointerdown',wake);return ()=>removeEventListener('pointerdown',wake)},[])
 useEffect(()=>{
  let pending=false
  const tick=setInterval(async ()=>{
   if(!live.current||document.hidden||pending)return
   pending=true
   try{await send('sync')}finally{pending=false}
  },botActive&&!g?.paused?1050:2000)
  const esc=e=>{if(e.key==='Escape'){if(modal)close();else if(visible)setDock(false)}};window.addEventListener('keydown',esc)
  return ()=>{clearInterval(tick);window.removeEventListener('keydown',esc)}
 },[botActive,g?.paused,!!modal,visible])
 async function copy(link=false){let s=link?new URL(base+'?room='+g.code,location.href).href:g.code;try{await navigator.clipboard.writeText(s);flash(link?'Ссылка скопирована':'Код скопирован')}catch{prompt('Скопируй для друзей',s)}}
 function open(type,extra={}){A(null);M({type,...extra});if(type==='player')R(p.trait||'')}
 // Сыграть руку подряд. Остановится, если карта просит выбора
 async function playAll(){
  for(let n=0;n<40;n++){
   const s=live.current,q=s?.players[s.me]
   if(!s||s.phase!=='game'||s.turn!==s.me||s.pending||!q.hand.length)return
   const simple=q.hand.filter(c=>[36000,36001,36003].includes(c)).length>1
   await send(simple?'simple':'play',simple?{}:{card:q.hand[0],zone:'hand',idx:0},true)
   if(live.current===s)return
   await new Promise(r=>setTimeout(r,260))
  }
 }
 function card(id,z='view',k=0,owner=me){
  // Мышью карту видно при наведении, поэтому нажатие сразу играет её
  if(z==='hand'&&owner===me&&auto&&game&&mine&&!g.pending&&!modal&&mouse())return busy?undefined:send('play',{card:id,zone:z,idx:k},true)
  if(modal)A(modal)
  M({type:'card',id,z,k,owner});H(me);D(z==='discard'?'hand':'discard');F(g.auto&&game&&stats[id]?bill(g,z,id).need:0)
 }
 function row(z,cards,owner=me,cls=''){
  return <div className={'row '+cls}>{cards.map((id,k)=><button className={'card'+(canBuy(g,z,id)||owner===me&&canUse(g,z,id)?' can':'')} key={k+'-'+id} title={names[id]||tokenText[id]||propText[id]} onClick={()=>card(id,z,k,owner)}><img alt={names[id]||tokenText[id]||propText[id]||(label[z]||'Карта')+' '+(k+1)} src={img(id)}/>{z==='market'&&!!g.toppings[k]&&<b className="chip">▲ {g.toppings[k]}</b>}</button>)}</div>
 }
 function player(q,i){
  return <button key={i} title={g.away?.includes(i)?'Не на связи: закрыл или свернул игру':undefined} style={{'--pc':color[i]}} className={'seat '+(i===g.turn&&game?'active ':'')+(pops.some(x=>x.i===i&&(x.kind==='down'||x.kind==='dead'))?'struck':'')} onClick={()=>open('player',{i})}>
   <b className={'avatar'+(face(q)?' face':'')} style={face(q)?{backgroundImage:'url('+img(face(q).img)+')'}:undefined}>{face(q)?null:q.bot?<Bot/>:q.name.slice(0,1).toUpperCase()}</b><span><strong>{q.name}{q.sub?' · играет бот':q.bot?' · бот':''}{g.away?.includes(i)&&' 💤'}{me===i?' • ты':''} {g.trophy===i&&'🏆'}{g.city===i&&'🐙'}{q.loser&&' 🤡'}</strong>
   <small>{q.hp===undefined?i===0?'Ведущий':q.bot?'Автоход':'В комнате':<><Heart size={14} fill="#ff6086" color="#ff6086"/>{q.hp} <Zap size={14} color="gold" fill="gold"/>{q.power} <Skull size={14}/>{q.dead} {two&&<><Triangle size={13} color="orange" fill="orange"/>{q.chips}</>}</>}</small></span>{game&&<i className={'hp'+(q.hp<7?' low':'')} style={{width:Math.min(100,q.hp*100/(q.prop==='pb8'?25:q.loser?15:20))+'%'}}/>}{pops.filter(x=>x.i===i).map((x,k)=><em key={x.id} className={'pop '+x.kind} style={{right:12+k*46}}>{x.text}</em>)}</button>
 }
 function skill(){
  const s=skills[skillId(p)]
  return s&&mine&&<Button className={canSkill(g)?'skill ready':'skill'} title={canSkill(g)?propText[skillId(p)]:skilled(p)?s.why:'Уже применено в этот ход'} disabled={busy||!canSkill(g)} onClick={()=>send('skill',{},true)}><Zap/>{s.name}</Button>
 }
 function adjust(q,i,f,text){
  return <div className="adjust" key={f}><span>{text}</span>{[ -1,0,1 ].map(d=>d===0?<b key={0}>{q[f]}</b>:<Button key={d} disabled={busy||!(me===i||host||mine&&f!=='bonus')} onClick={()=>send('adjust',{target:i,field:f,delta:d})}>{d>0?<Plus/>:<Minus/>}</Button>)}</div>
 }
 const basic=<><h2>Как играть</h2><p>Создай комнату и отправь друзьям ссылку или код. За столом от 2 до 5 игроков. Ведущий начинает партию, когда все собрались.</p><Button onClick={()=>{close();setTour(true)}}><BookOpen/>Пройти обучение</Button>{!g||auto?<><h3>Твой ход</h3><p>1. Сыграй любые карты с руки в любом порядке. Мощь, урон, лечение и добор считаются сами. Если нужна цель или решение, игра спросит.</p><p>2. Покупай карты, пока хватает мощи: с барахолки, легенду, шальную магию или своего фамильяра.{(g?.v??v)===2&&' За легенды можно доплатить чипсинами: 1 чипсина заменяет 1 мощь.'} Доступные подсвечены золотой рамкой. Покупка уходит в сброс.</p><p>3. Заверши ход. Рука и сыгранные карты уйдут в сброс, мощь сгорит, а ты возьмёшь 5 новых карт.</p><h3>Атака и защита</h3><p>От каждой атаки можно защититься одной картой со щитом. Неизбежную атаку отразить нельзя. При 0 жизней ты воскресаешь с 20 жизнями, а убийца забирает главный приз.</p><h3>Жетоны дохлого колдуна</h3><p>За каждую смерть ты тянешь случайный жетон: −3 очка и эффект. Мгновенные эффекты срабатывают сами, постоянки действуют до конца партии. Свои и чужие жетоны видны по нажатию на имя игрока.</p><h3>Колдунское свойство</h3><p>Перед партией ты выбираешь одно из двух. Почти все работают сами, а для остальных рядом с рукой появится кнопка.</p>{(g?.v??v)===2&&<><h3>Свойства, чипсины и лошара</h3><p>Карты со значком ❋ и некоторые постоянки ты включаешь сам, раз в ход. Когда свойство доступно, карта светится среди сыгранных: нажми на неё.</p><p>Чипсины дают карты, беспределы и главный приз. Лошара не может иметь больше 15 жизней и теряет 5 очков в конце.</p><p>«Сердце мага по-эпичному» даёт +2 очка, если карта лежит в протекторе. Онлайн это не считается: договоритесь и внесите поправку в итогах.</p></>}<h3>Конец партии</h3><p>Партия заканчивается, когда кончаются легенды, жетоны смерти или карты для барахолки. Побеждает тот, у кого больше очков.</p><h3>Если что-то пошло не так</h3><p>Нажми имя игрока и выбери «Исправить ошибку». Живые игроки подтвердят правку.</p></>:<><h3>Тренировка с ботами</h3><p>Выбери от одного до четырёх ботов на главном экране или добавь их в комнату с друзьями. Первым ходит ведущий. Боты разыгрывают карты, атакуют и покупают усиления. Они учитывают часть эффектов и пропускают текст событий на своём ходу. Свои эффекты применяй вручную. Для стартовой палочки в тренировке доступна кнопка атаки. Если добиваешь Палочкой-ушаталочкой, выбери цель через «Сыграть и атаковать» для мгновенной победы.</p><h3>Чат и история</h3><p>Нажми «Чат» вверху или плашку последнего действия. В истории можно открыть карту по миниатюре. Сообщения видны всем за столом и сохраняются при реванше.</p><h3>Твой ход</h3><p>Нажми карту в руке и сыграй её. Базовая мощь начисляется автоматически. Дополнительные эффекты, атаки и защиту применяйте сами через карты и планшеты игроков.</p><p>Покупки уходят в сброс. В конце хода рука и сыгранные карты сбрасываются. Для атаки нажми имя соперника и уменьши его жизни. Перенеси постоянки в их зону заранее. Сайт доберёт новую руку и передаст ход.</p><h3>Особые действия</h3><p>Открой карту и выбери «Переместить», чтобы передать её или применить эффект. Счётчики, приз и предел руки доступны по нажатию на имя. Через «Стопки» можно раскрыть верхнюю карту. События разбираются по очереди вручную.</p><p>Планшеты и жетоны пока обозначены именами и счётчиками. Свойство можно записать вручную. В конце внесите поправки за особые эффекты и звёздочки.</p></>}<small>18+ · Иллюстрации карт из предоставленного модуля Tabletop Simulator. Cryptozoic Entertainment / Hobby World.</small></>
 function results(){
  const list=g.players.map((x,i)=>({...score(x,g.players),x,i})).sort((a,b)=>Number(b.i===g.winner)-Number(a.i===g.winner)||b.total-a.total||b.legends-a.legends||a.x.dead-b.x.dead)
  const top=list.filter(r=>r===list[0]||g.winner==null&&r.total===list[0].total&&r.legends===list[0].legends&&r.x.dead===list[0].x.dead)
  const signed=n=>(n>0?'+':'−')+Math.abs(n)
  return <div className="box lobby"><div className="eyebrow">{g.winner!=null?'Удар Палочкой-ушаталочкой':g.over||'Партия окончена'}</div>
  <div className="champion"><Crown/>{top.length>1?'Ничья: '+top.map(r=>r.x.name).join(' и '):list[0].i===me?'Победа за тобой!':'Побеждает '+list[0].x.name+'!'}</div>
  {list.map(({x,i,total,legends,own,tokens,loser})=><button className={'result'+(top.some(r=>r.i===i)?' first':'')} key={i} onClick={()=>open('player',{i})}><span><b>{x.name}{i===me?' • ты':''}</b><small>карты {own}{!!tokens&&' · жетоны '+signed(tokens)}{!!loser&&' · лошара '+signed(loser)}{!!x.bonus&&' · поправка '+signed(x.bonus)}</small><small>легенд: {legends} · смертей: {x.dead}</small></span><strong>{total} ПО</strong></button>)}
  <small>При равенстве очков побеждает тот, у кого больше легенд, а потом тот, кто реже умирал. Нажми имя, чтобы увидеть все карты игрока или добавить очки вручную.</small>
  {host?<div className="actions"><Button className="primary" onClick={()=>ask('Начать заново всей компанией?',()=>send('reset'))}>Ещё партию</Button>{g.over==='Ведущий завершил партию'&&<Button onClick={()=>send('resume')}>Вернуться к партии</Button>}</div>:<p>Новую партию начнёт {g.players[0].name}.</p>}</div>
 }
 function panel(){
  let m=modal
  if(m.type==='rules')return basic
  if(!g)return null
  if(m.type==='ask')return <><h2>Точно?</h2><p>{m.text}</p><div className="actions"><Button className="primary" disabled={busy} onClick={()=>{close();m.run()}}>Да</Button><Button onClick={close}>Отмена</Button></div></>
  let q=g.players[m.i],i=m.i
  if(m.type==='settings')return <><h2>Комната {g.code}</h2><div className="actions"><Button onClick={()=>copy(true)}><Copy/>Пригласить по ссылке</Button><Button onClick={()=>open('rules')}><BookOpen/>Как играть</Button>{host&&game&&<><Button onClick={()=>{ask('Передать ход следующему игроку?',()=>send('end',{force:true},true))}}>Пропустить ход игрока</Button><Button onClick={()=>{ask('Перейти к подсчёту очков?',()=>send('finish'))}}>Завершить партию</Button></>}{host&&g.phase!=='lobby'&&<Button onClick={()=>{ask('Сбросить партию и вернуться в комнату всей компанией?',()=>send('reset'))}}><RotateCcw/>Начать заново</Button>}{!host&&g.phase==='lobby'&&<Button onClick={()=>send('leave',{target:me})}>Освободить место</Button>}<Button onClick={toggleMute}>{mute?<VolumeX/>:<Volume2/>}{mute?'Включить звук':'Выключить звук'}</Button><Button onClick={home}><LogOut/>Главное меню</Button></div><p>Для возвращения на своё место открой ссылку комнаты в том же браузере. С другого устройства можно сесть на место, за которое ведущий посадил бота.</p></>
  if(m.type==='player'&&q)return <><h2>{q.name}</h2>{g.phase==='lobby'?host&&i!==0?<Button onClick={()=>send('leave',{target:i},true)}>Освободить место</Button>:<p>{i===0?'Ведущий':'За столом'}</p>:<>
  {host&&i>0&&(game||g.phase==='choose')&&(q.sub?<><p>За игрока играет бот. {q.name} вернётся сам, когда откроет ссылку комнаты.</p><Button disabled={busy} onClick={()=>send('back',{target:i},true)}>Вернуть место игроку</Button></>:!q.bot&&<Button disabled={busy} onClick={()=>ask('Посадить бота вместо игрока '+q.name+'? Место останется за игроком, вернуться можно в любой момент.',()=>send('sub',{target:i},true))}><Bot/>Посадить бота вместо игрока</Button>)}
  {face(q)&&<div className="wizard"><button className="card" onClick={()=>card(face(q).img)}><img src={img(face(q).img)} alt={face(q).name}/></button><div><strong>{face(q).name}</strong>{[q.prop,...q.extra||[]].filter(Boolean).map(id=><button key={id} className="card prop" onClick={()=>card(id)}><img src={img(id)} alt={propText[id]}/></button>)}{i===me&&game&&skill()}</div></div>}
  {q.tokens?.length>0&&<><h3>Жетоны дохлого колдуна · {q.dead}</h3>{row('view',q.tokens,i,'grid skulls')}{i===me&&q.tokens.includes('tb4')&&game&&<Button disabled={busy||!canRedeem(g)} onClick={()=>send('redeem',{},true)}>Уничтожить жетон −8 за 5 чипсин</Button>}</>}
  <p>{q.hand.length} в руке · {q.deck.length??q.deck} в колоде</p>
  {game&&auto&&<Fix g={g} target={i} send={send} busy={busy}/>}{game&&!auto&&<>{adjust(q,i,'hp','Жизни')}{adjust(q,i,'power','Мощь')}{adjust(q,i,'dead','Жетоны смерти')}{two&&adjust(q,i,'chips','Чипсины')}{adjust(q,i,'limit','Предел руки')}
  <div className="actions">{(mine||host)&&<><Button onClick={()=>send('trophy',{target:i})}>{g.trophy===i?'Вернуть приз':'Передать приз'}</Button>{!two&&<Button onClick={()=>send('city',{target:i})}>{g.city===i?'Вернуть':'Передать'} Р’льех</Button>}</>}{two&&(mine||host||me===i)&&<Button onClick={()=>send('loser',{target:i})}>{q.loser?'Снять':'Дать'} жетон лошары</Button>}{(mine||i===me)&&<Button onClick={()=>send('reveal',{zone:'deck',target:i},true)}><Eye/>Вскрыть верхнюю карту</Button>}</div>
  {i===me?<form className="line" onSubmit={e=>{e.preventDefault();send('trait',{text:trait},true)}}><input placeholder="Колдун и его свойство" value={trait} maxLength={90} onChange={e=>R(e.target.value)}/><button><Check/></button></form>:<p>{q.trait||'Свойство не указано'}</p>}</>}
  {g.phase==='score'?<>{adjust(q,i,'bonus','Поправка ПО')}{row('view',score(q,g.players).cards,i,'grid')}</>:['fam','play','stay','discard'].map(z=>q[z].length>0&&<div key={z}><h3>{label[z]}</h3>{row(z,q[z],i,'grid')}</div>)}</>}</>
  if(m.type==='stock')return <><h2>Стопки и жетоны</h2><p>До конца партии осталось: жетонов смерти {g.deadPool}, карт для барахолки {g.main}, легенд {g.legend}. Она закончится, как только что-то одно иссякнет.</p><p>{two&&'Чипсин в запасе: '+g.bank}</p>{!auto&&<div className="actions">{['main','legend'].map((z,j)=><Button key={z} disabled={!mine||!g[z]} onClick={()=>send('reveal',{zone:z},true)}><Eye/>{j?'Легенды':'Основная'} · {g[z]}</Button>)}<Button disabled={!mine} onClick={()=>send('fill',{},true)}>Пополнить рынок</Button></div>}
  <div className="objects">{[two?'obj11_0':'obj22_0',...two?['obj137_0','obj14_0']:['obj20_0']].map((id,j)=><button key={id} onClick={()=>card(id)}><img src={img(id)} alt=""/>{j===0?'Приз':two?j===1?'Меню':'Лошара':'Р’льех'}</button>)}</div>
  {g.special.length>0&&<><h3>Особые карты</h3>{row('special',g.special)}</>}
  <h3>Уничтожено · {g.trash.length}</h3>{row('trash',g.trash,me,'grid')}</>
  if(m.type==='card'){
   const {z,id,k,owner}=m,own=me===owner,st=stats[id],cost=auto&&st?bill(g,z,id).pay:st?.cost,params={card:id,zone:z,idx:k}
   const action=(a,more={})=>send(a,{...params,...more},true)
   const buy=game&&mine&&own&&['magic','legends','market','fam'].includes(z)
   const move=game&&!auto&&own&&!isEvent(id)&&!['choices','view','events'].includes(z)&&(mine||['hand','play','stay','discard','weak','fam'].includes(z))
   return <div className="inspect"><img className="large" src={img(id)} alt={label[z]||'Карта'}/><div className="tools"><h2>{names[id]||label3(id)||label[z]||'Обзор'}</h2>
   {(tokenText[id]||propText[id])&&<p>{tokenText[id]||propText[id]}.</p>}{tokenText[id]&&<small>Любой такой жетон отнимает 3 очка.</small>}
   {z==='props'&&<Button className="primary" disabled={busy} onClick={()=>action('prop')}>Выбрать это свойство</Button>}
   {z==='choices'&&board(id)&&<p>Твой колдун: {board(id).name}</p>}
   {st&&<p>Стоимость {st.cost} · ПО {st.vp??'✱'}</p>}
   {z==='choices'&&<Button className="primary" onClick={()=>action('choose')}>Выбрать фамильяра</Button>}
   {z==='events'&&mine&&<Button className="primary" onClick={()=>action('event')}>Эффект применён</Button>}
   {game&&!auto&&mine&&z==='hand'&&withBots&&[36004,36006].includes(id)&&<><h3>Сыграть и атаковать</h3>{g.players.map((x,j)=>j!==me&&<Button key={j} className="strike" onClick={()=>action('wand',{target:j})}><Zap/>{x.name} · −1 жизнь{id===1422&&x.hp===1?' · Победа!':''}</Button>)}</>}
   {game&&mine&&z==='hand'&&st&&<><Button className="primary" onClick={()=>action('play')}>Сыграть {st.power&&!(auto&&id===36005)?' · +'+st.power+' мощи':''}</Button>{!auto&&st.power>0&&<Button onClick={()=>action('play',{alt:true})}>Сыграть без мощи</Button>}</>}
   {auto&&game&&mine&&own&&['play','stay'].includes(z)&&powers[id]&&<><p>{powers[id].text}</p><Button className="primary" disabled={busy||!canUse(g,z,id)} onClick={()=>action('use')}><Zap/>Применить свойство</Button>{!canUse(g,z,id)&&<small>{g.pending?'Сначала закончи текущий выбор':!ready(p,id)?'Уже применено в этот ход':powers[id].why}</small>}</>}
   {buy&&st&&<>{asLegend(p,z)&&two&&p.chips>0&&<label>Оплатить чипсинами<select value={chips} onChange={e=>F(+e.target.value)}>{Array.from({length:Math.min(cost,p.chips)+1},(_,j)=><option key={j}>{j}</option>)}</select></label>}<Button className="primary" disabled={p.power<cost-chips} onClick={()=>action('buy',{chips})}>Купить за {cost-chips} ⚡{chips>0&&' и '+chips+' ▲'}</Button><small>{cost<st.cost?'Со скидкой. ':cost>st.cost?'Дороже из-за жетона дохлого колдуна. ':''}{p.power<cost-chips?'Не хватает '+(cost-chips-p.power)+' мощи. ':''}Доступно {p.power} мощи</small></>}
   {move&&<><h3>По эффекту карты</h3><select aria-label="Куда переместить" value={dest} onChange={e=>D(e.target.value)}>{Object.entries({discard:'В сброс',hand:'В руку',deck:'Наверх колоды',bottom:'Под колоду',stay:'В постоянки',play:'К сыгранным',trash:'Уничтожить',revealed:'Открыть на столе',...mine?{main:'В основную колоду',legend:'В колоду легенд',market:'На барахолку',legends:'В открытые легенды'}:{}}).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select>
   {['discard','hand','deck','bottom','play','stay'].includes(dest)&&<select aria-label="Получатель" value={who} onChange={e=>H(+e.target.value)}>{g.players.map((x,j)=><option key={j} value={j}>{x.name}{j===me?' (ты)':''}</option>)}</select>}
   <Button onClick={()=>action('move',{to:dest,target:['discard','hand','deck','bottom','play','stay'].includes(dest)?who:me})}>Переместить</Button></>}
   {old&&<Button onClick={()=>{M(old);A(null)}}>Назад</Button>}</div></div>
  }
 }
 return <main className={(g?'inroom ':'')+(game?'playing ':'')+(wide&&visible?'docked':'')}>
 <header><button className="brand" onClick={()=>g?open('settings'):home()}><Dices/>СТОЛ ДРУЗЕЙ</button>
 <nav>{g&&<><Button onClick={()=>copy()}>{g.code} <Copy/></Button><Button className="chatSwitch" aria-label="Чат" aria-expanded={visible} onClick={()=>setDock(!visible)}><MessageCircle/>Чат{!!unread&&<b>{unread}</b>}</Button></>}
 {!g&&<span className="count"><Users/> 2–5 игроков</span>}
 <Button aria-label={g?'Комната':'Правила'} onClick={()=>open(g?'settings':'rules')}>{g?<Settings/>:<><BookOpen/> Правила</>}</Button></nav></header>
 {offline&&<div className="offline">{p2p&&!host?'Ждём ведущего. Игра продолжится, когда он откроет вкладку':'Восстанавливаем соединение…'}</div>}
 {!g?<div className="center"><div className="welcome">
 <div className="logo"><span>ЭПИЧНЫЕ СХВАТКИ БОЕВЫХ МАГОВ</span><h1>КРУТАГИДОН</h1></div>
 <form className="box start" onSubmit={e=>{e.preventDefault();send(joining?'join':'create',joining?{}:{short})}}>
 <div className="tabs">{['Создать комнату','Войти по коду'].map((s,i)=><Button key={s} onClick={()=>J(!!i)} className={joining===!!i?'on':''}>{s}</Button>)}</div>
 <label>Твоё имя<div className="input"><UserRound/><input autoComplete="nickname" value={name} onChange={e=>N(e.target.value)} placeholder="Имя колдуна" required maxLength={18}/></div></label>
 {joining?<label>Код комнаты<input required minLength={7} maxLength={7} value={code} onChange={e=>C(clean(e.target.value))} placeholder="7 символов" autoCapitalize="characters"/></label>:<div><label>Выбери игру</label><div className="versions">{[1,2].map(j=><Button aria-pressed={v===j} className={'version v'+j+(v===j?' chosen':'')} key={j} onClick={()=>V(j)}><img alt="" src={img(j===1?'obj22_0':'obj11_0')}/><span><b>Крутагидон {j}</b><small>{j===1?'Всё считается само':'То же самое плюс чипсины'}</small></span><i>{v===j&&<Check/>}</i></Button>)}</div></div>}
 {!joining&&<label className="line quick"><input type="checkbox" checked={short} onChange={e=>setShort(e.target.checked)}/><span>Короткая партия<small>Быстрее примерно на треть: меньше жетонов смерти и легенд</small></span></label>}
 <button disabled={busy||!name.trim()||joining&&code.length!==7} className="primary big">{joining?<Users/>:<Dices/>}{busy?'Подключение…':joining?'Войти в комнату':'Создать комнату'}</button>
 {!joining&&<div className="practice"><Button disabled={busy} onClick={()=>send('create',{practice:true,short,count,name:name.trim()||'Игрок'})}><Bot/>Играть с ботами</Button><div className="botcount">{[1,2,3,4].map(n=><Button key={n} aria-label={'Ботов — '+n} aria-pressed={count===n} onClick={()=>setCount(n)}>{n}</Button>)}</div></div>}
 {last&&!joining&&<Button className="link" onClick={()=>send('sync',{code:last})}>Вернуться за стол {last}</Button>}</form></div></div>:
 <div className={game?'board':'center'}>
 {g.phase==='lobby'&&<div className="box lobby"><div className="eyebrow">{title(g.v)} · {g.players.length}/5 игроков</div><h2>Комната <button className="code" onClick={()=>copy()}>{g.code} <Copy/></button></h2>
 <Button className="invite" onClick={()=>copy(true)}><Copy/>Скопировать ссылку для друзей</Button>
 {p2p&&host&&<small>Стол живёт в твоём браузере: пока играете, не закрывай эту вкладку. Если закрыл случайно, открой ссылку снова, и партия продолжится.</small>}
 <div className="seats">{g.players.map(player)}</div>{host&&g.players.length<5&&<Button className="addbot" disabled={busy} onClick={()=>send('addBot')}><Bot/>Добавить бота <Plus/></Button>}
 {host&&withBots&&<small>Нажми имя бота, чтобы освободить место для друга.</small>}
 <label className="line quick"><input type="checkbox" checked={!!g.short} disabled={!host||busy} onChange={()=>send('short')}/><span>Короткая партия<small>Быстрее примерно на треть: меньше жетонов смерти и легенд</small></span></label>
 <label className="line"><input type="checkbox" checked={g.promo} disabled={!host} onChange={()=>send('promo')}/>Дополнительные промофамильяры</label>
 {host?<Button className="primary big" disabled={busy||g.players.length<2} onClick={()=>send('start')}>{g.players.length<2?'Ждём ещё игрока':'Начать партию'}</Button>:<p>Партию начнёт {g.players[0].name}.</p>}</div>}
 {g.phase==='choose'&&<div className="box lobby"><Away g={g} busy={busy} send={send}/>{p.props?.length>0?<><div className="eyebrow">Шаг 1 из 2</div><h2>{p.props.length>1?'Выбери колдунское свойство':'Твоё колдунское свойство'}</h2><p>Оно работает всю партию. Нажми, чтобы прочитать и подтвердить.</p>{row('props',p.props,me,'propPicks')}<h3>Твои фамильяры</h3><p>Одного из них выберешь следующим шагом.</p></>:<><h2>{p.choices.length?p.third?'Выбери третьего фамильяра':'Выбери фамильяра':'Готово'}</h2><p>{p.choices.length?'Нажми на карту, чтобы прочитать её и подтвердить выбор. С фамильяром придёт и его колдун.':p.third?'Третьего фамильяра выберешь, когда остальные закончат.':'Ждём: '+(g.wait||[]).map(i=>g.players[i].name).join(', ')+'.'}</p></>}{row(p.props?.length?'view':p.choices.length?'choices':'view',p.choices.length?p.choices:p.fam,me,'picks')}{withBots&&!auto&&<small>Боты ходят автоматически. Сложные эффекты и события в их ход могут быть пропущены.</small>}<p>Готовы {g.players.filter(x=>x.fam.length).length} из {g.players.length}</p></div>}
 {game&&<>
 <div className="players">{g.players.map(player)}</div>
 <Activity g={g} busy={busy} send={send} open={open} show={()=>{setDock(true);focus(n=>n+1)}}/>
 <Banners g={g} busy={busy} send={send}/>
 {!auto&&g.events.length>0&&<button className="event" onClick={()=>card(g.events[0],'events')}>Беспредел! Открыть событие · {g.events.length}</button>}
 {g.revealed.length>0&&<section><h3>Открыто на столе</h3>{row('revealed',g.revealed)}</section>}
 <div className="table"><section className="market"><h3>Барахолка <small>В колоде {g.main}</small></h3>{row('market',g.market)}</section>
 <section className="legend"><h3>{two?'Барахолка легенд':'Легенда'} <small>Ещё {g.legend}</small></h3>{row('legends',g.legends)}</section>
 <section className="reserve"><h3>Запас <small title="Жетонов смерти до конца партии">☠ {g.deadPool}</small></h3><div className="row">{['magic','weak'].map(z=><button key={z} className={'card'+(z==='magic'&&canBuy(g,z,36005)?' can':'')} disabled={!g[z].length} onClick={()=>card(g[z][0],z)}><img alt={label[z]} src={img(z==='magic'?36005:36000)}/><b className="chip">{g[z].length}</b></button>)}</div></section></div>
 {<div className="played">{g.players.map((x,j)=>[...x.play,...x.stay].length>0&&<section key={j}><h3 style={{color:color[j]}}>{x.name}</h3>{x.play.length>0&&row('play',x.play,j)}{x.stay.length>0&&<><small>Постоянки</small>{row('stay',x.stay,j)}</>}</section>)}{g.players.every(x=>!x.play.length&&!x.stay.length)&&<span>Здесь появятся сыгранные карты</span>}</div>}
 <section className="desk"><Coach g={g}/><div className="control"><h3>Твоя рука · {p.hand.length}</h3>{auto?<><div className="power"><b>⚡ {p.power}</b>{two&&<b className="chips">▲ {p.chips}</b>}</div>{mine&&p.hand.length>0&&<Button className="playAll" disabled={busy||!!g.pending} onClick={playAll}>Сыграть всё</Button>}{skill()}<span className="deckCount">Колода · {p.deck}</span></>:<><div className="power"><Button aria-label="Уменьшить мощь" onClick={()=>send('adjust',{field:'power',delta:-1})}><Minus/></Button><b>⚡ {p.power}</b><Button aria-label="Увеличить мощь" onClick={()=>send('adjust',{field:'power',delta:1})}><Plus/></Button></div>
 <Button onClick={()=>send('draw')}>Добрать · {p.deck}</Button></>}<Button onClick={()=>open('player',{i:me})}>Сброс · {p.discard.length}</Button>
 <Button disabled={!mine||busy||g.events.length>0||!!g.pending} className="primary" onClick={()=>{const idle=[...p.play,...p.stay].find(c=>canUse(g,'play',c));if(!p.hand.length&&!idle)send('end');else ask(auto?!p.hand.length?'Свойство карты «'+names[idle]+'» ещё не применено. Завершить ход?':'На руке остались карты. Они уйдут в сброс. Завершить ход?':'Сбросить остаток руки и передать ход?',()=>send('end'))}}>Завершить ход</Button></div>
 <div className="hand">{row('hand',p.hand)}{p.fam.length>0&&<div className="familiar">{row('fam',p.fam)}<small>Фамильяр</small></div>}</div></section></>}
 {g.phase==='score'&&results()}
 </div>}
 {visible&&<><div className="socialShade" onClick={()=>setDock(false)}/><Social g={g} color={color} hide={()=>setDock(false)} card={card} msg={msg} W={W} busy={busy} send={send} focusLog={focusLog}/></>}
 {modal&&<div className="overlay" onClick={close}><div role="dialog" aria-modal="true" className={'box popup pop-'+modal.type} onClick={e=>e.stopPropagation()}><Button className="close" aria-label="Закрыть" onClick={close}><X/></Button>{panel()}</div></div>}
 {game&&auto&&<><Choice key={g.pending?.n+'-'+g.pending?.at} g={g} busy={busy} send={send} color={color}/><EventFlash g={g}/></>}
 {banner>0&&!tour&&<div className="myTurn" key={banner} role="status">Твой ход!</div>}<Peek/>
 {tour&&<Tour done={endTour} v={g?.v??v}/>}
 {toast&&<div className="toast" role="status">{toast}</div>}
 </main>
}
