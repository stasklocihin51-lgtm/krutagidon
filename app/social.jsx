'use client'
import {useEffect,useRef,useState} from 'react'
import {Layers,Flame,Bot,Pause,Play,ScrollText,MessageCircle,Send,X,ArrowDown} from 'lucide-react'
import {base} from './net'
import {names} from './cards1'
import {label3} from './tokens'
const events=g=>g.log.filter(e=>e.kind!=='chat')
function Detail({entry}){return <span>{entry.text}{entry.card&&!names[entry.card]&&!label3(entry.card)&&<small> · карта №{entry.card}</small>}</span>}
export function Activity({g,show,send,open,busy}){
 const active=g.players[g.turn],mine=g.me===g.turn,bots=g.players.some(p=>p.bot)
 const log=events(g),last=log.find(e=>e.round&&!/^(Первый ход • |Ход \d+ · )| · на покупку | · фамильяр выбран$|^Выберите по одному/.test(e.text))
 const hint=g.pending?(g.pending.who===g.me?'Сделай выбор':'Ждём: '+g.players[g.pending.who].name):active.bot?g.paused?'Боты на паузе':['Разыгрывает карты','Выбирает покупку','Завершает ход'][g.botStage||0]:g.events.length?'На столе событие':mine?(active.hand.length?'Выбери карту в руке':'Купи карту или закончи ход'):'Ждём действия игрока'
 return <div className="activity"><div className="actor">{active.bot?<Bot/>:<Flame/>}<div><b>Ход {g.round} · {mine?'Твой ход':active.name}</b><small>{hint}</small></div></div><button className="notice" onClick={show} aria-label="Открыть историю ходов">{last?.card?<img src={base+'c/'+last.card+'.webp'} alt=""/>:<ScrollText/>}<div role="status">{last?<Detail entry={last}/>:<span>Карты розданы. Первым ходит {active.name}.</span>}</div></button><div className="barTools">{bots&&g.me===0&&<button disabled={busy} onClick={()=>send('pause')}>{g.paused?<><Play/>Продолжить</>:<><Pause/>Пауза</>}</button>}<button onClick={()=>open('stock')}><Layers/>Стопки</button></div></div>
}
export function Social({g,color,hide,card,msg,W,busy,send,focusLog}){
 const feed=useRef(null),history=useRef(null),follow=useRef(true);const [below,setBelow]=useState(false)
 const chat=g.chat||[],all=events(g),head=/^(?:Ход \d+ · |Первый ход • )/,log=all.filter(e=>!head.test(e.text)),turnOf=n=>all.find(e=>e.round===n&&/^Ход \d+ · /.test(e.text))?.text
 function bottom(){if(feed.current){feed.current.scrollTop=feed.current.scrollHeight;follow.current=true;setBelow(false)}}
 useEffect(()=>{if(follow.current||chat[0]?.author===g.players[g.me].name)bottom();else setBelow(true)},[chat[0]?.id])
 useEffect(()=>{if(history.current)history.current.scrollTop=0},[focusLog])
 function submit(e){e.preventDefault();if(msg.trim()&&!busy)send('chat',{text:msg})}
 return <aside className="social" aria-label="Общение и история"><div className="railTitle"><ScrollText/>История ходов<button onClick={hide} aria-label="Скрыть панель"><X/></button></div><div className="chronicle" ref={history}>{!log.length&&<p>Здесь появятся действия игроков.</p>}{log.map((e,i)=><div key={e.id??i}>{e.round>0&&e.round!==log[i-1]?.round&&<div className="stamp">{turnOf(e.round)||'Ход '+e.round}</div>}<div className="report">{e.card&&<button className="card" onClick={()=>card(e.card)}><img alt="Карта из истории" src={base+'c/'+e.card+'.webp'} loading="lazy"/></button>}<Detail entry={e}/></div></div>)}</div><div className="railTitle chatTitle"><MessageCircle/>Чат комнаты{below&&<button onClick={bottom}><ArrowDown/>Новые</button>}</div><div ref={feed} className="chatFeed" role="log" aria-label="Сообщения" onScroll={e=>{const el=e.currentTarget;follow.current=el.scrollTop+el.clientHeight>=el.scrollHeight-20;if(follow.current)setBelow(false)}}>{!chat.length&&<p>{g.players.every((p,i)=>p.bot||i===g.me)&&g.phase!=='lobby'?'За столом только ты и боты. Можно оставлять заметки.':'Обсуждайте карты и эффекты здесь.'}</p>}{chat.slice().reverse().map(e=><div key={e.id} className="bubble"><b style={{color:color[g.players.findIndex(x=>x.name===e.author)]}}>{e.author}</b> {e.message}</div>)}</div><form className="composer" onSubmit={submit}><input value={msg} autoComplete="off" maxLength={200} onChange={e=>W(e.target.value)} aria-label="Сообщение" placeholder="Написать в чат…"/><button className="primary" aria-label="Отправить" disabled={busy||!msg.trim()}><Send/></button></form></aside>
}
